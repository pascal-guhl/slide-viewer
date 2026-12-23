# E2E rules

- Mock with page.route() only. Never call the real bucket.
- Locators by role, label or text. Web-first assertions. No waiting by the clock.
- Start Chromium with WebGPU, see playwright.config.ts. A missing adapter fails the suite.
- Check the picture with coloured test tiles, not with real slides.
