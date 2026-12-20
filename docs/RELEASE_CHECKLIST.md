# ARYAN AI — Public Release Checklist

- [ ] Run `npm run lint` with zero TypeScript errors.
- [ ] Run `npm test` and confirm all automated tests pass.
- [ ] Run `npm run build` and verify `dist/` includes `sw.js`, `manifest.webmanifest`, and PNG icons.
- [ ] Update `YOUR_USER/YOUR_REPO` and support email inside `download-center/index.html`.
- [ ] Configure `GEMINI_API_KEY` solely as a server-side environment secret (never in frontend files).
- [ ] Tag release (`git tag v1.0.0 && git push --tags`) to trigger `.github/workflows/release.yml`.
- [ ] Verify Windows `ARYAN-AI-Setup.exe` installs cleanly on Windows 10/11 and record its SHA-256 checksum.
- [ ] Sign and test `ARYAN-AI.apk` on a physical Android device (check splash screen, offline startup, back navigation).
- [ ] Enable GitHub Pages from GitHub Actions for `download-center/` and verify public download links work with zero broken URLs.
- [ ] Publish release notes and keep old versions archived on GitHub Releases.
