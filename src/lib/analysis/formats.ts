/** Audio formats accepted by the call-screening and voice-note uploaders. */
export const MESSAGING_AUDIO = {
  extensions: ["wav", "mp3", "m4a", "aac"],
  mimeTypes: [
    "audio/wav",
    "audio/x-wav",
    "audio/wave",
    "audio/vnd.wave",
    "audio/mpeg",
    "audio/mp3",
    "audio/mp4",
    "audio/x-m4a",
    "audio/m4a",
    "audio/aac",
    "audio/x-aac",
    "audio/aacp",
  ],
  accept: ".wav,.mp3,.m4a,.aac,audio/wav,audio/x-wav,audio/mpeg,audio/mp4,audio/x-m4a,audio/aac",
  label: "WAV, MP3, M4A, AAC",
} as const;
