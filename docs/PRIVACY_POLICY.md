# ARYAN AI — Privacy Policy

**Effective Date:** December 2026 · **Version:** 1.0.0

## 1. Local-First Philosophy

ARYAN AI is engineered to process your files and store your workspace records directly on your own device whenever technically possible.

## 2. Information That Stays on Your Device

- **PDF Studio:** Uploaded and generated PDFs are parsed and modified strictly inside local memory. Files are never uploaded.
- **Data Studio:** CSV and Excel spreadsheets are read, audited, cleaned, charted, and exported directly on your device.
- **File Tools:** File metadata, SHA-256 checksums, batch renames, ZIP archives, and supported format conversions stay strictly on-device.
- **Notes & Preferences:** Notes, favorites, theme, language, and tool history are stored locally in IndexedDB.
- **AI Chat History:** Saved conversations remain inside local IndexedDB storage on your device.

## 3. Optional Online Services

When you are online and explicitly press **Send** in **ARYAN AI Assistant**, your prompt and recent conversation context (up to the last 10 messages) are sent through the application's server endpoint to the configured Gemini AI backend solely to generate your reply. No private API keys are stored in the browser or embedded in public source code.

## 4. Tracking, Ads & Data Collection

- No advertising networks or behavioral tracking scripts.
- No hidden telemetry or background file uploads.
- You may export or permanently erase all local IndexedDB records anytime in **Settings**.
