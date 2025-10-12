# Changelog

All notable changes to this project will be documented in this file.

## [0.1.3] - 2025-10-12

### Added

- **Journal Page:**
  - Created a new "Journal" page to display transactions.
  - Backend endpoint (`/api/v1/journal`) to serve transaction data.
  - Parsing logic on the backend to extract structured data from `knut print` output.
  - Unit test for the journal parsing logic.
  - Frontend table to display transactions with columns: Date, Description, Payer, Payee, Amount.
  - Transactions are sorted by date in descending order (most recent first).
  - Pagination with 100 items per page.
  - Filtering by Payer and Payee using dropdowns with pre-populated account names.

### Changed

- **Sunburst Chart:**
  - Made the chart responsive to fit the screen.
  - Added labels directly onto the chart slices and increased font size.
- **UI:**
  - The balance sheet filter form is now only visible on the balance sheet page.

## [0.1.2] - 2025-10-11

### Added

- **Pre-commit Hooks:**
  - Set up a Python virtual environment (`.venv`) to manage project dependencies.
  - Installed and configured `pre-commit` to automatically format Go and JavaScript code before each commit.
  - Added `gofmt` for Go and `prettier` for JavaScript formatting.
  - Created a `requirements.txt` file for Python dependencies.
  - Updated `.gitignore` to exclude the `.venv` directory.

## [0.1.1] - 2025-10-05

### Added

- **Balance Sheet UI Controls:**
  - Added a UI option to change the detail level (`-m $level`) for the balance sheet.
  - Implemented a UI control for switching between different periods (`--days`, `--weeks`, `--months`, `--quarters`, `--years`).
  - Added UI controls for specifying `--from` and `--to` dates for the balance sheet.
  - Implemented dynamic commodity selection based on `knut balance` output.

## [0.1.0] - 2025-10-04

### Added

- **Initial Project Setup:**

  - Set up a monorepo with a React frontend and a Go backend.
  - Configured the project structure with separate `client` and `server` directories.
  - Initialized a Go module for the server.
  - Configured the React development server to proxy API requests to the Go backend to avoid CORS issues.

- **Backend (Go):**

  - Created a simple HTTP server with a health check endpoint (`/api/v1/healthz`).
  - Implemented an endpoint (`/api/v1/balance-sheet`) to dynamically generate balance sheet data by executing the `knut` command and returning the output as JSON.
  - Added a `server/config.json` file to specify the path to the `knut` journal file.
  - Added unit tests for the API handlers.
  - Included logging for easier debugging.

- **Frontend (React):**

  - Replaced the default boilerplate with a functional component to display the balance sheet.
  - Fetches data from the backend API and displays it in a table.
  - Implemented UI features based on user feedback:
    - Indentation for sub-accounts.
    - Number formatting with comma separators.
    - Color-coding for positive (green) and negative/zero (red) numbers.
    - Ensured the "Account" column is always displayed first and other columns are sorted.

- **Tooling & Scripts:**
  - Added a `start.sh` script to run both the frontend and backend servers concurrently. The script also handles the termination of child processes.
  - Created this `CHANGELOG.md` to document project progress.
  - Added `CHECKPOINT.md` to track development status and next steps.

### Configuration (`server/config.json`)

- The `server/config.json` file is used to specify the path to your `knut` journal file. An example configuration is:

  ```json
  {
    "KnutJournalFilePath": "/home/keisuke/projects/knut-journal/journal.knut"
  }
  ```

  **Important:** You must update `KnutJournalFilePath` to the actual absolute path of your `journal.knut` file.

- **.gitignore:**
  The `balance_years.csv` and `balance_years_original.csv` files are included in the root `.gitignore` file to prevent accidental commits of personal financial data, as they are now dynamically generated or used for reference.
