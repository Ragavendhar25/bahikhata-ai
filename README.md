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

## Project layout

```text
.
├── .github/workflows/  # Automated test workflow
├── ai_parser.py        # Voice transcription and AI parsing
├── auth.py             # Shop authentication
├── corrector.py        # Item-name correction
├── database.py         # SQLite connection and sessions
├── main.py             # FastAPI routes
├── models.py           # Database models
├── test_app.py         # Backend tests
└── frontend/           # React application
    └── src/            # UI components and API client
```
