# NextShort

NextShort is a small browser extension for YouTube Shorts. When a Short ends, it moves to the next one automatically.

## What it does

- Works on `youtube.com/shorts/*`
- Detects when the current Short finishes (including looped playback)
- Opens the next Short for you
- Has one toggle in the popup to turn auto-next on or off

## Install locally

### Chrome

1. Open `chrome://extensions`
2. Turn on **Developer mode**
3. Click **Load unpacked**
4. Select the `NextShort` folder

### Firefox

1. Open `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on...**
3. Select `manifest.json` from the `NextShort` folder

## Project files

- `manifest.json` — extension manifest (MV3)
- `content.js` — watches Shorts playback and moves to the next video
- `popup.html`, `popup.css`, `popup.js` — popup UI and toggle state
- `icons/` — extension icons
- `logo.svg` — project logo

## Publish to GitHub

```bash
git init
git add .
git commit -m "Initial commit: NextShort extension"
git branch -M main
git remote add origin https://github.com/<your-username>/next-short.git
git push -u origin main
```

If you use GitHub CLI:

```bash
gh repo create next-short --public --source=. --remote=origin --push
```

## License

MIT
