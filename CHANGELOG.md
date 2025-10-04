# Changelog

All notable changes to this project will be documented in this file.

## [0.1.0] - 2025-10-04

### Added

-   **Initial Project Setup:**
    -   Set up a monorepo with a React frontend and a Go backend.
    -   Configured the project structure with separate `client` and `server` directories.
    -   Initialized a Go module for the server.
    -   Configured the React development server to proxy API requests to the Go backend to avoid CORS issues.

-   **Backend (Go):**
    -   Created a simple HTTP server with a health check endpoint (`/api/v1/healthz`).
    -   Implemented an endpoint (`/api/v1/balance-sheet`) to read a CSV file (`balance_years.csv`), parse it, and return the data as JSON.
    -   Added unit tests for the API handlers.
    -   Included logging for easier debugging.

-   **Frontend (React):**
    -   Replaced the default boilerplate with a functional component to display the balance sheet.
    -   Fetches data from the backend API and displays it in a table.
    -   Implemented UI features based on user feedback:
        -   Indentation for sub-accounts.
        -   Number formatting with comma separators.
        -   Color-coding for positive (green) and negative/zero (red) numbers.
        -   Ensured the "Account" column is always displayed first and other columns are sorted.

-   **Tooling & Scripts:**
    -   Added a `start.sh` script to run both the frontend and backend servers concurrently. The script also handles the termination of child processes.
    -   Created this `CHANGELOG.md` to document project progress.
    -   Added `CHECKPOINT.md` to track development status and next steps.

### Data File (`balance_years.csv`)

This application requires a CSV file named `balance_years.csv` to be present in the project's root directory.

-   **Generation:**
    The user should generate this file using their own financial data. An example command using `knut` is:
    ```sh
    knut balance -v CHF -m 2 --years journal.knut --csv > /path/to/knut-web-ui/balance_years.csv
    ```
    Replace `/path/to/knut-web-ui/` with the actual path to this project's root directory.

-   **Format:**
    The CSV file must have a header row, and all subsequent rows must have the same number of columns as the header. The first column must be named `Account`.

-   **.gitignore:**
    The `balance_years.csv` file is included in the root `.gitignore` file to prevent accidental commits of personal financial data.
