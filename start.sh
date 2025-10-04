#!/bin/bash

# Exit on error
set -e

# Trap to kill child processes on exit
trap 'kill $(jobs -p)' EXIT

# Start the server
echo "Starting Go server..."
(cd server && go run ./cmd/api/main.go) &
SERVER_PID=$!

# Start the client
echo "Starting React client..."
(cd client && npm start) &
CLIENT_PID=$!

# Wait for any process to exit
wait -n
