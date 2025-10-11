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

	fmt.Println("Server starting on port 8080...")
	if err := http.ListenAndServe(":8080", nil); err != nil {
		fmt.Printf("Error starting server: %s\n", err)
	}
}

func commoditiesHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(availableCommodities)
}
