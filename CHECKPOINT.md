# Gemini-CLI Development Checkpoint

**Project:** Full-Stack Web Application with React and Golang
**Status:** Backend development in progress
**Date:** 2025-10-04

## 1. Project Goal

To build a modern web application using a React frontend and a Golang backend, organized within a single monorepo for simplified management and deployment.

## 2. Current Directory Structure

The project has been scaffolded with a clean separation between the `client` and `server` directories.

```
/knut-web-ui
├── .git/               # Main Git repository initialized at the root.
├── .gitignore          # Root .gitignore for global and backend rules.
│
├── client/
│   ├── .gitignore      # Client-specific .gitignore (kept for separation of concerns).
│   ├── build/          # (Will be ignored by git)
│   ├── node_modules/   # (Will be ignored by git)
│   ├── public/
│   ├── src/
│   └── package.json
│
└── server/
    ├── cmd/
    │   └── api/
    │       └── main.go # Main application entry point.
    ├── go.mod          # Go module file.
    └── internal/       # For internal application logic.
```

## 3. Key Decisions & Configuration

### Git Repository Reconciliation
-   **Action Taken:** The nested `.git` directory created by `create-react-app` inside the `/client` folder was **removed**.
-   **Reason:** This allows the single, root `.git` repository to track all files across both the frontend and backend, which is the correct approach for a monorepo.

### `.gitignore` Strategy
-   **Action Taken:** We adopted the **"Keep Both Files"** approach. The `client/.gitignore` provided by `create-react-app` was kept as-is, and a separate `.gitignore` was created at the project root.
-   **Reason:** This provides a clear separation of concerns. The root `.gitignore` handles backend and project-wide ignores (like IDE folders), while `client/.gitignore` handles frontend-specific ignores (like `node_modules` and `build`).

### Key File Contents

#### Root `.gitignore`
```gitignore
# IDE / Editor folders
.idea/
.vscode/

# OS files
.DS_Store

# Go build artifacts
/server/knut-web-ui-binary
*.exe
```

#### `client/package.json` (Proxy Setup)
To prevent CORS issues during development, a proxy has been configured.
```json
{
  "name": "client",
  "version": "0.1.0",
  "private": true,
  "dependencies": {
    // ... react dependencies
  },
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build",
    "test": "react-scripts test",
    "eject": "react-scripts eject"
  },
  "proxy": "http://localhost:8080"
}
```

#### `server/go.mod`
```go
module github.com/kkishi/knut-web-ui/server

go 1.21 // Or your Go version

// Dependencies will be added here via 'go mod tidy'
```

## 4. Current Status & Git State

-   The root Git repository has been initialized.
-   The Golang server structure is in place.
-   A basic HTTP server has been implemented in `server/cmd/api/main.go`.
-   An integration test for the server has been created and passed.
-   The React client has been created using `create-react-app`.
-   The nested `client/.git` directory has been deleted.
-   All initial files have been committed to the main branch.

**Last Commit Message:** `Initial commit: Scaffold React client and Go server in monorepo`

## 5. Next Steps

### Backend Development (`/server`)
- [x] **Create a simple HTTP server** in `server/cmd/api/main.go`.
- [x] **Set up routing** using the standard `net/http` package.
- [ ] **Define Models.** Create the primary data structures for the application in a new `server/internal/models` directory.
- [ ] **Implement Handlers.** Create handler functions in a `server/internal/handlers` directory to manage incoming HTTP requests for your models.

### Frontend Development (`/client`)
1.  **Clean up boilerplate.** Remove the default logo and text from `client/src/App.js`.
2.  **Create a service for API calls.** Create a file like `client/src/services/api.js` to handle `fetch` or `axios` requests to the backend.
3.  **Fetch data from the backend.** Use the `useEffect` hook in `App.js` to call the `/api/v1/healthz` endpoint and display the server status on the page. This will confirm the proxy is working correctly.
4.  **Component Structure.** Begin creating a component tree inside `client/src/components/` for the main UI elements.

### First Development Goal
-   **Task:** Create a simple "To-Do" feature.
    -   **Backend:** Implement `GET /api/v1/todos` and `POST /api/v1/todos` endpoints. Use an in-memory slice to store the to-do items for now (no database needed yet).
    -   **Frontend:** Create a `TodoList` component that fetches and displays the to-do items, and an `AddTodoForm` component to add new items.
