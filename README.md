# 🐢 Tortoise TTS Studio

A beautiful Flask web UI for running Tortoise TTS locally.

## Setup & Run

### 1. Install dependencies
```bash
pip install -r requirements.txt
```

### 2. Start the server
```bash
python app.py
```
Or just double-click **run.bat**

### 3. Open in browser
```
http://localhost:5000
```

## Project Structure
```
├── model/                  ← TTS model weights
│   ├── clap.pt
│   ├── clvp.pt
│   └── clvp_mel_norms.pth
├── static/
│   ├── css/style.css
│   └── js/app.js
├── templates/index.html
├── outputs/                ← Generated audio files
├── voices/custom/          ← Your custom voice samples
├── app.py                  ← Flask server
├── requirements.txt
└── run.bat                 ← Windows quick-start
```

## Features
- 🎙️ Text-to-speech with 4 quality presets
- 🎭 20+ built-in voices
- ⭐ Custom voice cloning (upload your own audio)
- 📂 Session history with playback
- ⬇️ Download generated WAV files
