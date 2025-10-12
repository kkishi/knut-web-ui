package main

import (
	"bytes"
	"encoding/csv"
	"encoding/json"
	"fmt"
	"io/ioutil"
	"log"
	"net/http"
	"os/exec"
	"regexp"
	"sort"
	"strconv"
	"strings"
)

type Config struct {
	KnutJournalFilePath string `json:"KnutJournalFilePath"`
}

var appConfig Config
var availableCommodities []string

func getAvailableCommodities() error {
	cmd := exec.Command("knut", "balance", appConfig.KnutJournalFilePath, "--csv")
	var out bytes.Buffer
	var stderr bytes.Buffer
	cmd.Stdout = &out
	cmd.Stderr = &stderr

	log.Printf("Running command to get commodities: %s", cmd.String())

	if err := cmd.Run(); err != nil {
		log.Printf("Error executing knut balance command for commodities: %v\nStderr: %s", err, stderr.String())
		return fmt.Errorf("could not get available commodities: %w", err)
	}

	reader := csv.NewReader(&out)
	records, err := reader.ReadAll()
	if err != nil {
		log.Printf("Error parsing CSV from knut balance output for commodities: %v", err)
		return fmt.Errorf("could not parse commodities from balance output: %w", err)
	}

	if len(records) < 2 { // Expecting at least a header and one data row
		return fmt.Errorf("no records found in knut balance output for commodities")
	}

	header := records[0]
	commIndex := -1
	for i, h := range header {
		if h == "Comm" {
			commIndex = i
			break
		}
	}

	if commIndex == -1 {
		return fmt.Errorf("'Comm' column not found in knut balance output header")
	}

	commodities := make(map[string]bool)
	for _, row := range records[1:] { // Skip header row
		if commIndex < len(row) {
			commodity := strings.TrimSpace(row[commIndex])
			if commodity != "" {
				commodities[commodity] = true
			}
		}
	}

	for commodity := range commodities {
		availableCommodities = append(availableCommodities, commodity)
	}
	return nil
}

func healthzHandler(w http.ResponseWriter, r *http.Request) {
	fmt.Fprintf(w, "Hello, World!")
}

func balanceSheetHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		level := r.URL.Query().Get("level")
		if level == "" {
			level = "2" // Default level
		}

		period := r.URL.Query().Get("period")
		if period == "" {
			period = "--years" // Default period
		}

		from := r.URL.Query().Get("from")
		to := r.URL.Query().Get("to")
		commodity := r.URL.Query().Get("commodity")

		args := []string{"balance", "-m", level, period, appConfig.KnutJournalFilePath, "--csv", "--full-name"}

		if commodity != "" && commodity != "None" {
			args = append(args, "-v", commodity)
		}

		if from != "" {
			args = append(args, "--from", from)
		}
		if to != "" {
			args = append(args, "--to", to)
		}

		// Execute the knut command
		cmd := exec.Command("knut", args...)
		var out bytes.Buffer
		var stderr bytes.Buffer
		cmd.Stdout = &out
		cmd.Stderr = &stderr

		log.Printf("Running command: %s", cmd.String())

		if err := cmd.Run(); err != nil {
			log.Printf("Error executing knut command: %v\nStderr: %s", err, stderr.String())
			http.Error(w, "Could not generate balance sheet data", http.StatusInternalServerError)
			return
		}

		reader := csv.NewReader(&out)
		records, err := reader.ReadAll()
		if err != nil {
			log.Printf("Error parsing CSV from knut output: %v", err)
			http.Error(w, "Could not parse balance sheet data", http.StatusInternalServerError)
			return
		}

		if len(records) < 2 { // Expecting at least a header and one data row
			json.NewEncoder(w).Encode([]map[string]string{})
			return
		}

		header := records[0]
		var data []map[string]string
		for _, row := range records[1:] {
			item := make(map[string]string)
			for i, value := range row {
				if i < len(header) {
					item[header[i]] = value
				}
			}
			data = append(data, item)
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(data)
	}
}

func main() {
	// Load configuration
	configPath := "./config.json"
	configData, err := ioutil.ReadFile(configPath)
	if err != nil {
		log.Fatalf("Error reading config file %s: %v", configPath, err)
	}

	if err := json.Unmarshal(configData, &appConfig); err != nil {
		log.Fatalf("Error unmarshaling config data: %v", err)
	}

	// Populate available commodities
	if err := getAvailableCommodities(); err != nil {
		log.Fatalf("Error getting available commodities: %v", err)
	}

	http.HandleFunc("/api/v1/healthz", healthzHandler)
	http.HandleFunc("/api/v1/balance-sheet", balanceSheetHandler())
	http.HandleFunc("/api/v1/commodities", commoditiesHandler)
	http.HandleFunc("/api/v1/journal", journalHandler)

	fmt.Println("Server starting on port 8080...")
	if err := http.ListenAndServe(":8080", nil); err != nil {
		fmt.Printf("Error starting server: %s\n", err)
	}
}

func commoditiesHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(availableCommodities)
}

type StructuredTransaction struct {
	Date        string  `json:"date"`
	Description string  `json:"description"`
	Payer       string  `json:"payer"`
	Payee       string  `json:"payee"`
	Amount      float64 `json:"amount"`
	Commodity   string  `json:"commodity"`
}

func journalHandler(w http.ResponseWriter, r *http.Request) {
	cmd := exec.Command("knut", "print", appConfig.KnutJournalFilePath)
	var out bytes.Buffer
	var stderr bytes.Buffer
	cmd.Stdout = &out
	cmd.Stderr = &stderr

	if err := cmd.Run(); err != nil {
		log.Printf("Error executing knut print command: %v\nStderr: %s", err, stderr.String())
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(map[string]string{"error": stderr.String()})
		return
	}

	structuredTransactions := parseJournal(out.String())

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(structuredTransactions)
}

func parseJournal(journalContent string) []StructuredTransaction {
	var transactions []StructuredTransaction
	blocks := strings.Split(journalContent, "\n\n")

	for _, block := range blocks {
		if block == "" {
			continue
		}

		lines := strings.Split(block, "\n")
		if len(lines) < 2 {
			continue
		}

		firstLine := lines[0]
		date := ""
		description := ""
		postingsStart := 1

		if strings.HasPrefix(firstLine, "@performance") {
			if len(lines) > 1 {
				firstLine = lines[1]
				postingsStart = 2
			}
		}

		dateRegex := regexp.MustCompile(`^(\d{4}-\d{2}-\d{2})`)
		dateMatch := dateRegex.FindStringSubmatch(firstLine)
		if len(dateMatch) > 1 {
			date = dateMatch[1]
		}

		descRegex := regexp.MustCompile(`"(.*?)"`)
		descMatch := descRegex.FindStringSubmatch(firstLine)
		if len(descMatch) > 1 {
			description = descMatch[1]
		}

		if date == "" {
			continue
		}

		for i := postingsStart; i < len(lines); i++ {
			line := lines[i]
			parts := regexp.MustCompile(`\s{2,}`).Split(line, -1)
			if len(parts) == 3 {
				amountAndCommodity := strings.Fields(parts[2])
				if len(amountAndCommodity) == 2 {
					amount, err := strconv.ParseFloat(amountAndCommodity[0], 64)
					if err != nil {
						continue
					}
					transactions = append(transactions, StructuredTransaction{
						Date:        date,
						Description: description,
						Payer:       strings.TrimSpace(parts[0]),
						Payee:       strings.TrimSpace(parts[1]),
						Amount:      amount,
						Commodity:   amountAndCommodity[1],
					})
				}
			}
		}
	}

	sort.Slice(transactions, func(i, j int) bool {
		return transactions[i].Date > transactions[j].Date
	})

	return transactions
}
