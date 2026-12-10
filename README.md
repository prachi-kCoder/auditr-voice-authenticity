
# Auditr: Deepfake Voice Forensics 🔍🎙️
## Project info
<img width="952" height="450" alt="image" src="https://github.com/user-attachments/assets/cbc57dc8-187c-4eea-b8fd-b4d2a12421e4" />
<img width="942" height="479" alt="image" src="https://github.com/user-attachments/assets/dfcfdc76-2191-46a7-9da8-985d86db3d3a" />
<img width="931" height="476" alt="image" src="https://github.com/user-attachments/assets/f5b86515-08e0-4d73-b3c7-f92ce0fa60a7" />

**Verify suspicious voices. Assess audio authenticity. Make voice-based decisions with greater confidence.**

Auditr is a multi-input voice-forensics platform that helps users assess whether an audio sample is likely to contain authentic human speech or AI-generated / manipulated speech. Instead of requiring users to record and upload a video, Auditr supports practical audio-first workflows such as direct microphone recording, voice-note upload, and audio extraction from video.

The platform combines a responsive React experience with an API-driven analysis workflow designed to connect to a deepfake-detection inference service. It is intended for individual users, fraud and security teams, and organizations that need an accessible way to review suspicious voice samples.

> **Important:** Auditr provides an automated assessment, not a guarantee of authenticity. Results should be interpreted alongside audio quality, source context, and human review.

---

## At a glance

- **Product:** Multi-input deepfake voice forensics
- **Primary workflow:** Capture or select audio → submit for analysis → review the assessment
- **Frontend:** React, Tailwind CSS
- **API integration:** Configurable FastAPI-compatible analysis service
- **Asynchronous processing:** Celery and Redis (backend integration)
- **ML approach:** CNN–LSTM-based audio classification (inference service)
- **Current repository scope:** Auditr frontend and API integration layer; the trained ML model is not included in this repository.

## Key features

### 1. Multiple ways to submit audio

Auditr is designed around how people actually encounter suspicious voice content.

- **Voice-note verification:** Select or drag and drop supported audio files, including WAV, MP3, M4A and AAC.
- **Microphone recording:** Record a sample directly in the browser, preview it, and submit it for analysis.
- **Video audio extraction:** Upload a supported video and extract its audio track for voice analysis, rather than requiring the video itself to be analyzed.
- **Live-call screening workflow:** Submit a short recording or uploaded sample for assessment. The interface explains that mobile operating systems generally restrict third-party apps from directly capturing another app's call audio.
- **Mobile-friendly sharing workflow:** Designed to reduce friction when users bring supported audio files into Auditr from their device's available file and sharing flows.

All supported input methods converge on the same analysis experience, so users do not need to learn separate workflows.

### 2. Voice authenticity assessment

The analysis experience is designed to present:

- Estimated AI-generated / deepfake likelihood
- Estimated human-speech likelihood, where returned by the analysis service
- Verdict and risk level
- Model confidence or confidence metadata, where available
- Audio duration and signal-quality information
- A human-readable explanation or summary
- Processing status and analysis history

Scores are model outputs, not proof. A probability should only be displayed as a calibrated probability if the inference service has been evaluated for calibration on representative, held-out data. Unsupported, noisy, or insufficiently long samples should be eligible for an **inconclusive** outcome.

### 3. Dashboard and forensic history

The dashboard provides a central place to review analysis activity, including:

- Usage overview and analysis statistics
- Risk distribution and source breakdown
- Recent analyses
- Search and filtering by risk or input source
- Saved reports and report downloads
- Historical activity overview, including a 14-day usage view

### 4. Use-case explorer

The `/use-cases` page and landing page introduce practical scenarios for voice authenticity analysis. Each scenario includes an explanation, a workflow, and a route into the relevant product experience.

### 5. Security-conscious design

- Authentication UI and JWT-oriented backend integration
- Audit-friendly analysis metadata
- Audio is not stored in browser history records
- Private audio, reports, and authentication data should not be cached by the service worker
- API credentials must remain server-side and must never be exposed through public `VITE_` environment variables

---

## Application routes

| Page | Route | Purpose |
|---|---|---|
| Landing page | `/` | Product overview and entry points into Auditr |
| Live Call Screening | `/live-call-screening` | Submit a short sample or recording for a call-related voice assessment |
| Voice Note Verification | `/voice-note-verification` | Upload and analyze a supported audio file |
| Use Case Explorer | `/use-cases` | Explore supported scenarios and workflows |
| Dashboard | `/dashboard` | Review statistics, recent analyses, filters, and saved reports |
| API documentation | `/api-docs` | Review the expected analysis API contract |

---

## How it works

```text
             AUDITR INPUTS
  ┌──────────────┬──────────────┬──────────────┐
  │ Audio upload │ Microphone   │ Video upload │
  │              │ recording    │ + extraction │
  └──────────────┴──────────────┴──────────────┘
                         │
                         ▼
              Audio validation and
               format normalization
                         │
                         ▼
                 Auditr frontend
                         │
                         ▼
                  FastAPI service
                         │
              ┌──────────┴──────────┐
              ▼                     ▼
         Task creation         Secure storage
              │                (e.g. S3)
              ▼
          Redis queue
              │
              ▼
        Celery worker
              │
              ▼
       CNN–LSTM inference
              │
              ▼
       Result and metadata
              │
              ▼
       Auditr analysis UI
```

The frontend supports a configurable analysis API. The inference and asynchronous-processing components are supplied by the connected backend service; they are not bundled as a trained model in this frontend repository.

### Analysis lifecycle

1. A user records, selects, or shares a supported audio source.
2. The application validates the input and prepares audio for submission.
3. The frontend sends the sample to the configured analysis service.
4. The service creates an analysis task and performs inference, synchronously or asynchronously.
5. The frontend displays processing progress and retrieves the completed assessment.
6. The result can be reviewed and, where supported, saved or downloaded.

---

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Tailwind CSS |
| Build tooling | Vite |
| Testing | Vitest |
| API layer | FastAPI-compatible REST API |
| ML inference | CNN, LSTM and anti-spoofing model integration |
| Asynchronous jobs | Celery, Redis |
| Data layer | PostgreSQL for structured forensic metadata (backend integration) |
| Cloud / infrastructure | AWS integration, including object storage where configured |
| Delivery | Docker, Kubernetes and GitHub Actions where configured |

> The technology list distinguishes the frontend repository from the connected inference/backend infrastructure. Only components configured and deployed in a given environment are active.

---

## Model and evaluation

The project uses a CNN–LSTM-based approach for audio classification, with anti-spoofing model integration as part of the broader detection pipeline.

A benchmark accuracy figure of **95.2%** has been reported for the model evaluation. Treat this as a dataset- and evaluation-specific result, not a guarantee of performance on arbitrary real-world recordings. Meaningful evaluation should include:

- Held-out speakers and recording sessions
- Human and synthetic samples from sources not used during training
- Compression and messaging-app transcoding
- Different microphones, background noise, languages, and codecs
- False-positive and false-negative rates, precision, recall, and calibration
- An explicit inconclusive path for low-quality or out-of-distribution audio

The frontend displays the assessment returned by the configured inference service; it does not train or execute the CNN–LSTM model locally.

---

## Getting started

### Prerequisites

- Node.js and npm
- Access to the Auditr frontend repository
- Optional: Supabase project credentials for the sign-in experience
- Optional: a running Auditr-compatible analysis API for live inference

### 1. Clone the repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd <YOUR_PROJECT_DIRECTORY>
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example environment file:

```bash
cp .env.example .env
```

Configure the values required by your environment:

```env
VITE_AUDITR_API_URL=
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

- `VITE_AUDITR_API_URL`: Base URL of the Auditr-compatible analysis service. Leave unset if you only want to explore the demo experience.
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`: Required only for the sign-in pages. Without them, the rest of the application remains usable and the authentication pages display an explanatory notice.

**Security:** Vite exposes `VITE_` variables to the browser bundle. Never place private API keys, service-role keys, database passwords, or other secrets in these variables. Keep credentials on the server and use an authenticated backend proxy.

### 4. Start the development server

```bash
npm run dev
```

Open the local URL printed by Vite in your terminal.

### 5. Run tests

```bash
npm test
```

The Vitest suite covers the verdict model, demo engine, live API response mapping, analysis service, and history/filter/statistics logic.

---

## Demo mode and live mode

Auditr distinguishes between **Demo** and **Live** analysis.

### Demo mode

- Produces deterministic simulated results in the browser based on file metadata.
- Clearly labels results as demo output.
- Does not upload the selected audio to an inference backend.
- Is intended for exploring the interface and user journey, not for evaluating real audio.

### Live mode

To receive real model assessments, configure `VITE_AUDITR_API_URL` to point to a backend implementing the endpoints described in the application's `/api-docs` page.

The frontend expects the analysis service to support:

- `POST /v1/screen`
- `POST /v1/analyze`

The exact request and response schemas should be taken from `/api-docs` and kept consistent with the deployed backend. The UI maps API responses into the common analysis-result experience.

If the backend requires a private API key, route requests through a server-side proxy. Do not expose the key in a frontend environment variable.

---

## Data storage and migration notes

### Browser-side history

The current frontend stores analysis history and saved-report metadata in browser `localStorage` under:

```text
auditr:history:v1
```

The history stores scores and metadata only; it does **not** store audio files. This is suitable for a local/demo experience, but it is not a substitute for server-side, cross-device user history.

### Production persistence

For authenticated, multi-device history, move analysis records to a user-scoped backend table. A possible PostgreSQL/Supabase schema is:

```sql
create table analyses (
  id uuid primary key,
  user_id uuid not null references auth.users,
  created_at timestamptz not null default now(),
  source text,
  file_name text,
  mode text,
  saved boolean not null default false,
  result jsonb
);
```

Apply row-level security so users can access only their own records. If using Supabase account deletion, include the table in the account-deletion workflow and ensure associated audio objects are removed according to the product's retention policy.

No database migration is required for the existing browser-only history implementation.

---

## Privacy, safety and responsible use

Voice recordings can contain personal and sensitive information. A production deployment should:

- Obtain clear user consent before microphone recording or submission.
- Explain what is uploaded, why it is processed, and how long it is retained.
- Encrypt audio in transit and at rest.
- Restrict access to recordings and reports by authenticated user and role.
- Provide a way to delete analysis records and associated audio objects.
- Avoid caching private recordings, reports, or authentication responses.
- Avoid presenting model scores as certainty or using them as the sole basis for high-impact decisions.
- Clearly distinguish demo results from live inference results.

**Call-audio limitation:** Auditr's live-call screening workflow does not imply silent or direct access to another app's phone-call audio. Mobile operating systems impose restrictions on call-audio capture. Users must provide a recording or sample through a supported, consent-based workflow.

---

## Testing

Run the automated test suite:

```bash
npm test
```

Current tests cover:

- Verdict and result mapping
- Deterministic demo analysis
- Live API response mapping
- Analysis service behavior
- History, filtering, and dashboard statistics

For release validation, also test microphone permissions, audio formats, video-to-audio extraction, upload failures, long-running analysis tasks, mobile browser behavior, and the live backend contract.

---

## Roadmap

Potential next steps for the platform include:

- Native share-sheet integrations for supported Android and iOS workflows
- Browser extension for user-initiated audio verification
- Developer API, API keys, usage limits, and webhooks
- Organization workspaces and team-level audit trails
- More robust model calibration and out-of-distribution detection
- Expanded evaluation across languages, codecs, devices, and synthetic voice-generation methods

---

## Why Auditr?

Auditr brings voice authenticity analysis into practical workflows. By supporting direct recording, voice-note upload, video audio extraction, and a unified analysis experience, it reduces the friction between encountering suspicious audio and assessing it.

**Auditr — bringing greater visibility and trust to the voice-first world.**
