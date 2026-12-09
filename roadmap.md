# Auditr mobile/PWA extension

- [ ] Adapt existing navigation, analysis, batch, report, and docs views for mobile without changing the open-access flow.
- [ ] Improve mobile recording, preview, pause/resume, file validation, and user feedback.
- [ ] Replace simulated verdicts with real FastAPI upload/job/result handling; `localhost` is device-local and not reachable by the hosted app, so this needs a publicly reachable service address and API contract.
- [ ] Add guarded installability/offline app-shell caching that excludes audio and private results.
- [ ] Verify desktop/mobile flows and record any backend-dependent checks that remain blocked.