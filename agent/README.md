# Bahikhata Invoice Delivery Agent

Python + LangChain agent that generates GST invoice PDFs and sends them by email with attachments.

## What it does

1. Fetches invoice data from MongoDB (same database as the Bahikhata server)
2. Renders a GST-compliant PDF (Jinja2 + xhtml2pdf)
3. Composes a professional email (LangChain LLM when configured, template fallback otherwise)
4. Sends email with PDF attached (SMTP in production, local outbox in dev)
5. Marks the invoice as **Sent** and logs each step to `agent_run_log`

## Setup

```bash
cd agent
python -m venv .venv
.venv\Scripts\activate   # Windows
pip install -r requirements.txt
copy .env.example .env
```

Edit `.env`:

- `MONGODB_URI` / `MONGODB_DB_NAME` — same as `server/.env`
- `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` — optional; without these the agent uses a deterministic pipeline
- `SMTP_*` — optional; without SMTP, emails are saved to `storage/outbox/` for testing

## Run

```bash
python run.py
```

Service listens on `http://localhost:8000`.

## API

| Endpoint | Description |
|---|---|
| `GET /health` | Health check |
| `POST /run` | `{ "invoice_id": "..." }` — generate PDF and send email |
| `POST /webhook/invoice-ready` | Async webhook trigger (PRD contract) |

## Website integration

The Express server exposes `POST /api/invoices/:id/send`, which proxies to this agent.
The website **Send by email** button now calls that endpoint instead of opening the mail client.

Start both services:

```bash
# Terminal 1 — API
cd server && npm run dev

# Terminal 2 — Agent
cd agent && python run.py

# Terminal 3 — Website
cd invoiceProject && npm run dev
```

## Dev mode (no SMTP)

When `SMTP_HOST` is empty, the agent writes each "sent" email to `storage/outbox/<timestamp>_<email>/` with:

- `meta.json` — recipient, subject, paths
- `body.txt` — email body
- `<invoice>.pdf` — attached PDF

This lets you verify the full flow without configuring email.
