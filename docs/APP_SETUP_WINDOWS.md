# Run the Briefcraft app on Windows

The app runs only on your own computer (`localhost`). Nothing is deployed and nothing is public.

## One-time setup
1. Install **Node.js 22 or newer** from https://nodejs.org (the LTS installer is fine). Restart your terminal afterwards.
2. Get the project: `git clone https://github.com/dashleonard123-ops/briefcraft.git`, then in that folder run `git checkout claude/briefcraft-working-app`.

## Start it
Double-click **`start-app.bat`**. It installs what it needs the first time, creates a `.env` file and opens http://localhost:8787/app/.

Or by hand in Command Prompt or PowerShell, inside the project folder:

```
npm install
copy .env.example .env
npm run app
```

Then open http://localhost:8787/app/ . The marketing site is at http://localhost:8787/ . Press Ctrl+C in the terminal to stop.

## Modes
- **Offline sample (default).** `BRIEFCRAFT_PROVIDER=mock` in `.env`. No AI is called and no key is needed. Every brief is about a fixed sample product (a canvas tote). It exercises the real pipeline, checks and workspace so you can try everything safely.
- **Live generation (costs tokens, needs your approval each time you use it).** In `.env` set `BRIEFCRAFT_PROVIDER=nvidia` and `NVIDIA_API_KEY=your key`, then restart. The key stays on the server. A full brief takes about one to two minutes.

## Where things are saved
Briefs are saved as files in `.briefcraft-data` inside the project folder, one folder per browser workspace. Delete that folder to erase them. It is ignored by git.

## If something goes wrong
- *Port already in use:* set `BRIEFCRAFT_PORT=8788` in `.env` and open that port instead.
- *"npm is not recognized":* Node isn't installed or the terminal needs restarting.
- *Brief fails in live mode:* the message on the page says whether it's the key, a rate limit or a timeout.
