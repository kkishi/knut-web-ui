package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"reflect"
	"testing"
)

func TestHealthzHandler(t *testing.T) {
	req, err := http.NewRequest("GET", "/api/v1/healthz", nil)
	if err != nil {
		t.Fatal(err)
	}

	rr := httptest.NewRecorder()
	handler := http.HandlerFunc(healthzHandler)

	handler.ServeHTTP(rr, req)

	if status := rr.Code; status != http.StatusOK {
		t.Errorf("handler returned wrong status code: got %v want %v",
			status, http.StatusOK)
	}

	expected := "Hello, World!"
	if rr.Body.String() != expected {
		t.Errorf("handler returned unexpected body: got %v want %v",
			rr.Body.String(), expected)
	}
}

func TestBalanceSheetHandler(t *testing.T) {
	csvContent := `Account,2023,2024
Assets,100,200
Liabilities,50,75
`
	tmpFile, err := os.CreateTemp(t.TempDir(), "test.csv")
	if err != nil {
		t.Fatal(err)
	}
	// defer os.Remove(tmpFile.Name()) // t.TempDir() handles cleanup

	if _, err := tmpFile.Write([]byte(csvContent)); err != nil {
		t.Fatal(err)
	}
	if err := tmpFile.Close(); err != nil {
		t.Fatal(err)
	}

	req, err := http.NewRequest("GET", "/api/v1/balance-sheet", nil)
	if err != nil {
		t.Fatal(err)
	}

	rr := httptest.NewRecorder()
	handler := balanceSheetHandler(tmpFile.Name())
	handler.ServeHTTP(rr, req)

	if status := rr.Code; status != http.StatusOK {
		t.Errorf("handler returned wrong status code: got %v want %v",
			status, http.StatusOK)
	}

	var got []map[string]string
	if err := json.Unmarshal(rr.Body.Bytes(), &got); err != nil {
		t.Fatalf("could not unmarshal response body: %v", err)
	}

	expected := []map[string]string{
		{"Account": "Assets", "2023": "100", "2024": "200"},
		{"Account": "Liabilities", "2023": "50", "2024": "75"},
	}

	if !reflect.DeepEqual(got, expected) {
		t.Errorf("handler returned unexpected body: got %v want %v",
			got, expected)
	}
}
