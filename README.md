# BahiKhata.AI

![Tests](https://github.com/Ragavendhar25/bahikhata-ai/actions/workflows/main.yml/badge.svg)

BahiKhata.AI is a digital ledger for small shops. Shopkeepers can manage customers, record purchases and payments, review balances, and create ledger entries by speaking in Tamil, Hindi, or English.

## Features

- Shop registration and login
- Customer records with individual ledgers
- Manual purchase and payment entry
- Voice-based purchase entry with language auto-detection or Tamil, Hindi, and English selection
- AI-assisted speech transcription and item parsing, with item-name correction
- Customer balance summaries and WhatsApp bill links
- Automated backend tests with GitHub Actions

## How voice entry works

The browser records audio and sends it to the FastAPI backend. Groq transcription converts the audio to text, an AI parser extracts the item, quantity, and price, and the result is saved to the shop's ledger.

## Tech stack

- **Frontend:** React, Vite
- **Backend:** Python, FastAPI, SQLAlchemy, SQLite
- **Voice and parsing:** Groq, RapidFuzz
- **Tests and CI:** pytest, GitHub Actions

## Requirements

- Python 3.12 (the CI-tested version)
- Node.js and npm compatible with Vite 8
- A Groq API key for voice transcription and AI-assisted parsing

## Run locally

Run the backend and frontend in separate terminals from the repository root.

### 1. Configure the backend

Create a `.env` file in the repository root:

```env
GROQ_API_KEY=your-groq-api-key
JWT_SECRET=replace-with-a-long-random-secret
```

Keep this file private; it is excluded from Git.

### 2. Install and start the backend

Create and activate a virtual environment, then install the Python dependencies:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn main:app --reload
```

The API is available at `http://127.0.0.1:8000`. Interactive API documentation is at `http://127.0.0.1:8000/docs`. The SQLite database file, `bahikhata.db`, is created automatically in the repository root.

### 3. Install and start the frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The frontend currently sends API requests to `http://127.0.0.1:8000`. Allow microphone access in the browser to use voice entry.

## Tests and checks

Run the backend tests from the repository root:

```powershell
pytest
```

Run frontend linting and create a production build from the `frontend` directory:

```powershell
npm run lint
npm run build
```

## Project layout

```text
.
├── main.py             # FastAPI routes
├── models.py           # Database models
├── database.py         # SQLite connection
├── test_app.py         # Backend tests
└── frontend/           # React application
```
