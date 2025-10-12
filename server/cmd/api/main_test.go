package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"

	"github.com/google/go-cmp/cmp"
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

	want := "Hello, World!"
	if rr.Body.String() != want {
		t.Errorf("handler returned unexpected body: got %v want %v",
			rr.Body.String(), want)
	}
}

func TestBalanceSheetHandler(t *testing.T) {
	tmpFile, err := os.CreateTemp(t.TempDir(), "journal.knut")
	if err != nil {
		t.Fatal(err)
	}
	appConfig.KnutJournalFilePath = tmpFile.Name()
	defer func() {
		appConfig.KnutJournalFilePath = ""
	}()

	if _, err := tmpFile.Write([]byte(`2023-01-01 open Assets
2023-01-01 open Equity:Previous

2023-01-01 "Opening balance"
Equity:Previous Assets 100 CHF
`)); err != nil {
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
	handler := balanceSheetHandler()
	handler.ServeHTTP(rr, req)

	if status := rr.Code; status != http.StatusOK {
		t.Errorf("handler returned wrong status code: got %v want %v",
			status, http.StatusOK)
	}

	var got []map[string]string
	if err := json.Unmarshal(rr.Body.Bytes(), &got); err != nil {
		t.Fatalf("could not unmarshal response body: %v", err)
	}

	want := []map[string]string{
		{"2023-01-01": "100", "Account": "Assets", "Comm": "CHF"},
		{"2023-01-01": "100", "Account": "Total (A+L)", "Comm": "CHF"},
		{"2023-01-01": "", "Account": "Equity", "Comm": ""},
		{"2023-01-01": "100", "Account": "Equity:Previous", "Comm": "CHF"},
		{"2023-01-01": "100", "Account": "Total (E+I+E)", "Comm": "CHF"},
		{"2023-01-01": "0", "Account": "Delta", "Comm": "CHF"},
	}

	if diff := cmp.Diff(want, got); diff != "" {
		t.Errorf("handler returned unexpected diff (-want, +got):\n%s", diff)
	}
}

func TestParseJournal(t *testing.T) {
	journalContent := `2017-07-19 price USD 0.95507 CHF

2017-12-01 open Assets:InteractiveBrokers

@performance(VT,USD)
2018-01-16 "Buy 200 VT @ 77.52 USD"
Equity:InteractiveBrokers           Assets:InteractiveBrokers                  200 VT
Assets:InteractiveBrokers           Equity:InteractiveBrokers                15504 USD
Assets:InteractiveBrokers           Expenses:Fee:InteractiveBrokers              1 USD

2018-05-02 "Wizard Of The Coast"
Assets:Revolut:Keisuke              Expenses:TBD                             99.99 USD

2018-05-02 balance Assets:Revolut:Keisuke 0.01 USD

2024-10-03 "COOP"
Assets:Swisscard                    Expenses:Grocery:Coop                     3.25 CHF`

	want := []StructuredTransaction{
		{
			Date:        "2024-10-03",
			Description: "COOP",
			Payer:       "Assets:Swisscard",
			Payee:       "Expenses:Grocery:Coop",
			Amount:      3.25,
			Commodity:   "CHF",
		},
		{
			Date:        "2018-05-02",
			Description: "Wizard Of The Coast",
			Payer:       "Assets:Revolut:Keisuke",
			Payee:       "Expenses:TBD",
			Amount:      99.99,
			Commodity:   "USD",
		},
		{
			Date:        "2018-01-16",
			Description: "Buy 200 VT @ 77.52 USD",
			Payer:       "Equity:InteractiveBrokers",
			Payee:       "Assets:InteractiveBrokers",
			Amount:      200,
			Commodity:   "VT",
		},
		{
			Date:        "2018-01-16",
			Description: "Buy 200 VT @ 77.52 USD",
			Payer:       "Assets:InteractiveBrokers",
			Payee:       "Equity:InteractiveBrokers",
			Amount:      15504,
			Commodity:   "USD",
		},
		{
			Date:        "2018-01-16",
			Description: "Buy 200 VT @ 77.52 USD",
			Payer:       "Assets:InteractiveBrokers",
			Payee:       "Expenses:Fee:InteractiveBrokers",
			Amount:      1,
			Commodity:   "USD",
		},
	}

	got := parseJournal(journalContent)

	if diff := cmp.Diff(want, got); diff != "" {
		t.Errorf("parseJournal returned unexpected diff (-want, +got):\n%s", diff)
	}
}
