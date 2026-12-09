# Auditr mobile and installable experience

## Goal
Extend the existing Auditr React app for mobile use and installation without replacing its current design or public, no-sign-in access.

## Work
1. Make existing navigation, landing page, single-analysis, batch-analysis, reports, and API reference usable across phone, tablet, and desktop sizes without horizontal overflow.
2. Improve mobile audio capture with supported-format detection, record/pause/resume/stop, duration, playback preview, discard, reliable cleanup, and clear microphone/format errors. Keep file upload and batch selection touch-friendly.
3. Replace random single/batch demo verdicts with real service requests and truthful queued/processing/completed/failed states. Use the existing FastAPI contract, track jobs across refresh when the service supports it, and never cache audio or private reports. This project currently has no configured API address or documented live job contract; integration and real-result verification depend on the service address supplied by the user.
4. Add installability and offline app-shell support using the PWA skill's guarded service-worker setup. Cache only static app assets; do not cache audio, reports, or authentication data. Preserve the existing Auditr theme and create matching app icons.
5. Verify the public app at mobile and desktop sizes, exercise recording/upload interactions and installation metadata, and run any relevant checks. Report anything that cannot be end-to-end verified because the live service is unavailable.

## Existing behavior to preserve
- Keep the current landing page, visual identity, report visualizations, and API documentation.
- Keep analysis openly accessible; authentication pages remain static and no route or CTA requires sign-in.
- Do not add a backend, a replacement ML model, or mock analysis results.

## Technical decisions
- Reuse existing React components, Recharts, and the browser MediaRecorder API.
- Use `vite-plugin-pwa` for offline support, with registration guarded from development and Lovable previews per the PWA skill.
- Keep service-specific upload and task handling in a focused frontend API module; only implement against the actual service contract.