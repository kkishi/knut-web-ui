package main

import (
	"encoding/csv"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"path/filepath"
)

func healthzHandler(w http.ResponseWriter, r *http.Request) {
	fmt.Fprintf(w, "Hello, World!")
}

func balanceSheetHandler(filePath string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		wd, err := os.Getwd()
		if err != nil {
			log.Printf("Error getting working directory: %v", err)
		}
		log.Printf("Current working directory: %s", wd)

		absPath, err := filepath.Abs(filePath)
		if err != nil {
			log.Printf("Error getting absolute path: %v", err)
		}
		log.Printf("Trying to open file at: %s", absPath)

		file, err := os.Open(filePath)
		if err != nil {
			log.Printf("Error opening file: %v", err)
			http.Error(w, "Could not open CSV file", http.StatusInternalServerError)
			return
		}
		defer file.Close()

		reader := csv.NewReader(file)
		records, err := reader.ReadAll()
		if err != nil {
			log.Printf("Error parsing CSV: %v", err)
			http.Error(w, "Could not parse CSV file", http.StatusInternalServerError)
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
	http.HandleFunc("/api/v1/healthz", healthzHandler)
	http.HandleFunc("/api/v1/balance-sheet", balanceSheetHandler("../balance_years.csv"))

	fmt.Println("Server starting on port 8080...")
	if err := http.ListenAndServe(":8080", nil); err != nil {
		fmt.Printf("Error starting server: %s\n", err)
	}
}
