import { BadgeCheck, Banknote, Mic2, PhoneCall, UserSearch, type LucideIcon } from "lucide-react";

export interface UseCase {
  id: "live-call" | "voice-note" | "recruitment" | "celebrity" | "financial";
  title: string;
  tagline: string;
  icon: LucideIcon;
  explanation: string;
  steps: Array<{ title: string; detail: string }>;
  cta: { label: string; to: string };
}

export const USE_CASES: UseCase[] = [
  {
    id: "live-call",
    title: "Live Call Screening",
    tagline: "Verify a suspicious caller in seconds",
    icon: PhoneCall,
    explanation:
      "Scammers now clone a relative's, boss's or banker's voice from a few seconds of audio. Screen the caller before you share a code, approve a payment or act on an urgent request.",
    steps: [
      { title: "Put the call on speaker", detail: "Operating systems don't let apps capture call audio, so use your microphone." },
      { title: "Ask for the challenge phrase", detail: "A random phrase can't be pre-recorded or pre-generated." },
      { title: "Record 5–15 seconds", detail: "Capture the caller's voice, or upload a recording you already have." },
      { title: "Get a risk decision", detail: "See risk score, deepfake probability, confidence and what to do next." },
    ],
    cta: { label: "Screen a caller", to: "/live-call-screening" },
  },
  {
    id: "voice-note",
    title: "Voice Note Verification",
    tagline: "Check voice notes before you trust them",
    icon: Mic2,
    explanation:
      "Voice notes on WhatsApp, Telegram or iMessage feel personal, which is exactly why they're used in fraud. Check whether the speaker is genuine before you send money or forward the message.",
    steps: [
      { title: "Save the voice note", detail: "Export it as WAV, MP3, M4A or AAC from your messaging app." },
      { title: "Drop it into Auditr", detail: "Drag and drop, or pick the file from your device." },
      { title: "Watch the analysis", detail: "Progress shows each stage from feature extraction to scoring." },
      { title: "Read the report", detail: "Authenticity score, deepfake probability, signal quality and a summary." },
    ],
    cta: { label: "Verify a voice note", to: "/voice-note-verification" },
  },
  {
    id: "recruitment",
    title: "Recruitment Verification",
    tagline: "Make sure the candidate is who they say they are",
    icon: BadgeCheck,
    explanation:
      "Remote hiring is a target for impersonation, from voice-cloned phone screens to fake references. Check interview and screening audio so hiring decisions rest on a real person.",
    steps: [
      { title: "Collect the audio", detail: "Use a recorded screening call, voicemail or submitted voice introduction." },
      { title: "Analyse it", detail: "Run it through Single Analysis, or Batch Analysis for a whole pipeline." },
      { title: "Review flagged results", detail: "Filter your saved analyses by risk to focus on what needs a closer look." },
      { title: "Follow up live", detail: "Ask flagged candidates for a live, unscripted video call." },
    ],
    cta: { label: "Analyse interview audio", to: "/dashboard" },
  },
  {
    id: "celebrity",
    title: "Celebrity Deepfake Detection",
    tagline: "Spot fake endorsements and viral audio clips",
    icon: UserSearch,
    explanation:
      "Synthetic voices of public figures spread fake endorsements, scam adverts and misinformation. Check a clip's audio before you share it or report it.",
    steps: [
      { title: "Get the clip's audio", detail: "Extract the audio track from the video or social post." },
      { title: "Analyse the voice", detail: "Auditr looks for synthesis artefacts, not who the speaker is." },
      { title: "Check the indicators", detail: "See which signals drove the verdict, such as flat pitch or spectral anomalies." },
      { title: "Save a report", detail: "Download a report to support a takedown or fact-check." },
    ],
    cta: { label: "Check a viral clip", to: "/dashboard" },
  },
  {
    id: "financial",
    title: "Financial Fraud Prevention",
    tagline: "Stop voice-cloned payment requests",
    icon: Banknote,
    explanation:
      "Fraudsters impersonate executives and customers to push through transfers and reset accounts. Add an audio check to high-risk approvals and call-backs.",
    steps: [
      { title: "Flag the request", detail: "Any urgent payment, limit change or credential reset by voice." },
      { title: "Screen the voice", detail: "Capture a short sample and run call screening." },
      { title: "Apply your policy", detail: "Suspicious or worse means a call-back on a number you already trust." },
      { title: "Keep an audit trail", detail: "Saved reports record what was checked and when." },
    ],
    cta: { label: "Screen a payment request", to: "/live-call-screening" },
  },
];
