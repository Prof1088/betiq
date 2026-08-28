@echo off
cd /d E:\BETIQ
rem --- remove validation/diagnostic scratch files (mine + repo scratch) ---
del /q build-check.cmd diag.ps1 diag-done.txt procs.txt node-procs.txt next-dir.txt top-procs.txt cpu-load.txt tsc-out.txt tsc-exit.txt build-out.txt build-exit.txt final-check.js check-status.cmd tsc-check.cmd count.txt 2>nul
rem --- commit & push deploy-prep changes ---
git add -A > git-out.txt 2>&1
git commit -m "Deploy prep: API-Football widget, Vercel cron, build-safe worker, landing dedupe" -m "- Add embeddable API-Sports leagues widget on /fixtures (key via NEXT_PUBLIC_APISPORTS_WIDGET_KEY, public by design)
- Add vercel.json daily cron (03:00 UTC / 06:00 EAT) hitting /api/cron; Vercel auto-sends Authorization: Bearer $CRON_SECRET
- Fix worker self-start matching Next's jest-worker paths (no DB calls during next build); boot cycle now has .catch
- Dedupe landing sample cards by fixtureId (fixes React duplicate-key console error)
- Add postinstall prisma generate for Vercel builds
- Document NEXT_PUBLIC_APISPORTS_WIDGET_KEY in .env.example" >> git-out.txt 2>&1
git push >> git-out.txt 2>&1
echo %ERRORLEVEL% > git-exit.txt
