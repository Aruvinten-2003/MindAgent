# Call-Agent

Call-Agent is a local AI agent web application with a static HTML/CSS/JavaScript frontend, a Flask backend, and MongoDB storage. The app currently supports registration, login, chat sending, chat history endpoints, user settings, dark theme controls, and a local AI fallback response. You can add your real AI API key later in the backend `.env` file.

## Project Structure

```text
C:\Users\ARUVINTEN RAMANATAHN\Dropbox\Call-Agent
+-- backend
|   +-- app.py
|   +-- config.py
|   +-- database.py
|   +-- requirements.txt
|   +-- .env.example
|   +-- models
|   +-- routes
|   +-- schemas
|   +-- services
|   +-- utils
+-- frontend
|   +-- index.html
|   +-- login.html
|   +-- register.html
|   +-- dashboard.html
|   +-- history.html
|   +-- settings.html
|   +-- css
|   +-- js
|   +-- assets
+-- openapi
|   +-- openapi.yaml
|   +-- examples
+-- docs
```

## Requirements

- Python 3.14 is used by the current local virtual environment.
- MongoDB running locally on `mongodb://localhost:27017`.
- MongoDB Compass is optional, but useful for checking collections.
- A modern browser such as Chrome, Edge, or Firefox.
- Optional: an AI API key, added manually to `backend\.env`.

## 1. Open The Project

Open PowerShell and go to the project folder:

```powershell
cd "C:\Users\ARUVINTEN RAMANATAHN\Dropbox\Call-Agent"
```

## 2. Create The Backend Virtual Environment

Go to the backend folder:

```powershell
cd "C:\Users\ARUVINTEN RAMANATAHN\Dropbox\Call-Agent\backend"
```

Create a virtual environment:

```powershell
python -m venv .venv
```

Activate it:

```powershell
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation, run this once in the same terminal and try activation again:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

Install dependencies:

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

## 3. Create The Backend Environment File

Copy the example environment file:

```powershell
copy .env.example .env
```

Open `backend\.env` and use this structure:

```env
MONGODB_URI=mongodb://localhost:27017
MONGODB_DATABASE=Call_Agent
SECRET_KEY=replace-with-a-local-secret
JWT_SECRET=replace-with-a-local-jwt-secret
JWT_ALGORITHM=HS256
JWT_EXPIRY_HOURS=24
FLASK_HOST=127.0.0.1
FLASK_PORT=5000
FLASK_DEBUG=false
CORS_ORIGINS=*
OPENAI_API_KEY=
```

Keep `OPENAI_API_KEY` empty until you are ready to connect a real AI provider. Do not put API keys inside frontend JavaScript files.

## 4. Set Up MongoDB

Start MongoDB locally, then open MongoDB Compass and connect to:

```text
mongodb://localhost:27017
```

Create this database:

```text
Call_Agent
```

Recommended collections:

```text
users
chats
messages
agent_memory
calls
contacts
settings
```

The backend can also create and fill collections automatically when you register a user or send chat messages. The main collections used first are `users`, `chats`, and `messages`.

## 5. Start The Backend

From the backend folder:

```powershell
cd "C:\Users\ARUVINTEN RAMANATAHN\Dropbox\Call-Agent\backend"
.\.venv\Scripts\python.exe app.py
```

The backend should start on:

```text
http://127.0.0.1:5000
```

Check the health endpoint in your browser:

```text
http://127.0.0.1:5000/api/health
```

Expected response:

```json
{
  "database": "Call_Agent",
  "status": "running",
  "success": true
}
```

Keep this terminal open while using the website.

## 6. Start The Frontend

Open a second PowerShell window:

```powershell
cd "C:\Users\ARUVINTEN RAMANATAHN\Dropbox\Call-Agent\frontend"
python -m http.server 5500
```

Open the website:

```text
http://127.0.0.1:5500/index.html
```

You can also open `frontend\index.html` directly in a browser, but the local server is the cleaner setup for testing.

## 7. Use The Website

1. Open `register.html` and create an account.
2. The backend stores the user in MongoDB `Call_Agent.users`.
3. Log in from `login.html`.
4. Open `dashboard.html` and send a message.
5. The backend stores chat data in `chats` and `messages`.
6. Open `settings.html` to change profile preferences and background colour.

## Backend API Endpoints

```text
GET  /api/health
POST /api/register
POST /api/login
GET  /api/profile
POST /api/settings
POST /api/chat/send
GET  /api/chat/history
GET  /api/chat/<chat_id>/messages
```

The frontend expects the backend at:

```text
http://localhost:5000
```

## OpenAPI

The OpenAPI contract is here:

```text
openapi\openapi.yaml
```

Example request and response files are in:

```text
openapi\examples
```

Use the OpenAPI file to keep future backend routes and frontend requests consistent.

## Class Diagrams And Documentation

Project diagrams are stored in:

```text
docs
```

Model-specific diagrams are stored in:

```text
docs\models
```

## AI Service

The current backend file:

```text
backend\services\ai_agent.py
```

returns a local fallback response when no API key is configured. After you manually add your API key to `OPENAI_API_KEY` in `.env`, connect the real model call inside `ai_agent.py`.

## Troubleshooting

### Website Says Backend Not Running

Make sure the backend terminal is running:

```powershell
cd "C:\Users\ARUVINTEN RAMANATAHN\Dropbox\Call-Agent\backend"
.\.venv\Scripts\python.exe app.py
```

Then check:

```text
http://127.0.0.1:5000/api/health
```

### MongoDB Does Not Show New Data

Check that `backend\.env` has:

```env
MONGODB_DATABASE=Call_Agent
```

Also make sure MongoDB is running on:

```text
mongodb://localhost:27017
```

### Port 5000 Is Already In Use

Find the process:

```powershell
netstat -ano | findstr :5000
```

Then either stop that process or change `FLASK_PORT` in `backend\.env`.

### PowerShell Will Not Activate The Virtual Environment

Run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

Then:

```powershell
.\.venv\Scripts\Activate.ps1
```

### Package Install Problems

Make sure you are inside the backend folder and the virtual environment is active:

```powershell
cd "C:\Users\ARUVINTEN RAMANATAHN\Dropbox\Call-Agent\backend"
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## Development Notes

- Do not commit `backend\.env`.
- Keep secrets in environment variables, not in source code.
- Keep MongoDB document logic in `backend\models`.
- Keep request and response validation in `backend\schemas`.
- Keep route functions in `backend\routes`.
- Keep business logic in `backend\services`.
- Keep frontend API calls in `frontend\js`.
