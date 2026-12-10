
# Auditr: Deepfake Voice Forensics 🔍🎙️
## Project info
<img width="1819" height="855" alt="image" src="https://github.com/user-attachments/assets/406e24fd-9111-4b3a-b84b-582bedfc6fb6" />
<img width="790" height="395" alt="image" src="https://github.com/user-attachments/assets/fd1ce90c-9405-46b4-b0b3-3d7b511c5b1e" />


## Overview
Auditr is a **multi‑model forensic platform** designed to differentiate between authentic human speech and AI‑generated deepfake audio. Built for **financial security, compliance, and trust**, it provides real‑time screening, forensic audit trails, and explainable AI (XAI) visualizations.

## Features
- 🎯 **Deepfake Detection**: CNN‑LSTM pipeline achieving **95.2% accuracy** on benchmark datasets (LibriSpeech, ASVspoof).
- ⚡ **Real‑Time Screening API**: FastAPI backend delivering liveness checks in **<1 second**.
- 📊 **Explainable Forensics (XAI)**: SHAP/LIME‑based visualizations for transparent decision‑making.
- 🔄 **Scalable Processing**: Asynchronous ML workload orchestration with **Celery + Redis**.
- 🔐 **Authentication & Security**: JWT‑based user management with audit logging.
- 🗄️ **Database Integration**: PostgreSQL for structured forensic metadata; extensible for cloud storage.
- 🌐 **Frontend**: React.js dashboard for interactive reports and monitoring.

## Tech Stack
- **Backend**: FastAPI, Celery, Redis, PostgreSQL  
- **Frontend**: React.js, TailwindCSS  
- **ML Models**: CNN, LSTM, HuggingFace anti‑spoof models  
- **DevOps**: Docker, Kubernetes, GitHub Actions CI/CD  
- **Cloud**: AWS (Cloud Practitioner Essentials certified)

## Architecture
```text
Frontend (React.js) → REST API (FastAPI) → ML Engine (CNN/LSTM) → 
Async Queue (Celery/Redis) → Database (PostgreSQL) → XAI Reports



---

## Voice authenticity features (added)

| Page | Route | What it does |
|---|---|---|
| Live Call Screening | `/live-call-screening` | Challenge phrase, record or upload a short sample, get risk score, deepfake probability, confidence and a decision explanation. Includes a notice that phone OSes don't allow call-audio capture. |
| Voice Note Verification | `/voice-note-verification` | Drag-and-drop WAV/MP3/M4A/AAC, progress indicator, authenticity score, deepfake probability, signal quality, summary. |
| Use Case Explorer | `/use-cases` and the landing page | Five scenarios, each with illustration, explanation, 4-step workflow and CTA. |
| Dashboard | `/dashboard` | Overview (stats, risk distribution, source mix, 14-day usage), recent analyses, search, risk and source filters, saved reports, report download. |

### Demo vs Live

Every result carries a `mode`. **Demo** results are simulated in the browser from the file's name and size
(deterministic) and are labelled as such everywhere; nothing is uploaded. There is no ML model in this repository.
To get real results, set `VITE_AUDITR_API_URL` (see `.env.example`) to a service implementing `POST /v1/screen` and
`POST /v1/analyze` as documented on `/api-docs`; the UI then offers a Demo/Live switch. Never put an API key in a
`VITE_` variable: those are public. Use a server-side proxy that holds credentials.

### Environment

Copy `.env.example` to `.env`. `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` are only needed for the sign-in pages;
without them the rest of the app works and the auth pages show a friendly notice.

### Data & migration notes

- History and saved reports live in the browser (`localStorage`, key `auditr:history:v1`): scores and metadata only, never audio.
  **No database migration is required.**
- When you add authentication, replace `src/lib/analysis/history.ts` with a per-user table behind the same interface, e.g.
  `analyses(id uuid pk, user_id uuid references auth.users, created_at, source, file_name, mode, saved bool, result jsonb)`
  with RLS `user_id = auth.uid()`, and add the table to `USER_OWNED_TABLES` in `supabase/functions/delete-account`.

### Tests

`npm test` (Vitest) covers the verdict model, demo engine, live-API response mapping, analysis service and history/filter/stat logic.
