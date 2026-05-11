import os
import uuid
import threading
import pyttsx3
from gtts import gTTS
from deep_translator import GoogleTranslator
from flask import Flask, render_template, request, jsonify, send_from_directory

app = Flask(__name__)
OUTPUT_FOLDER = 'outputs'
os.makedirs(OUTPUT_FOLDER, exist_ok=True)
os.makedirs(os.path.join('voices', 'custom'), exist_ok=True)

# pyttsx3 is not thread-safe, use a lock
_tts_lock = threading.Lock()


def get_pyttsx3_voices():
    """Return list of available offline voices with clean labels."""
    engine = pyttsx3.init()
    voices = engine.getProperty('voices')
    engine.stop()
    result = []
    for v in voices:
        name = v.name if v.name else v.id
        # Detect gender from name
        name_lower = name.lower()
        if any(x in name_lower for x in ['david', 'mark', 'james', 'george', 'richard']):
            gender = 'Male'
            icon = '👨'
        elif any(x in name_lower for x in ['zira', 'hazel', 'susan', 'linda', 'helen', 'eva', 'anna']):
            gender = 'Female'
            icon = '👩'
        else:
            gender = 'Unknown'
            icon = '🎙️'
        # Extract language
        lang = v.languages[0] if v.languages else 'en'
        if isinstance(lang, bytes):
            lang = lang.decode('utf-8', errors='ignore')
        result.append({
            'id': v.id,
            'name': name,
            'gender': gender,
            'icon': icon,
            'lang': lang,
        })
    return result


def generate_offline(text, voice_id, rate, volume, pitch, filename):
    """Generate audio using pyttsx3 (offline, Windows SAPI voices)."""
    with _tts_lock:
        engine = pyttsx3.init()
        engine.setProperty('voice', voice_id)
        engine.setProperty('rate', int(rate))
        engine.setProperty('volume', float(volume))
        # pyttsx3 doesn't support pitch natively on SAPI, but we store it for future use
        out_path = os.path.join(OUTPUT_FOLDER, filename)
        engine.save_to_file(text, out_path)
        engine.runAndWait()
        engine.stop()


def generate_online(text, lang, filename):
    """Translate text to target language then generate audio using gTTS."""
    translated_text = text
    if lang != 'en':
        try:
            translated_text = GoogleTranslator(source='auto', target=lang).translate(text)
        except Exception:
            pass  # fallback: use original text if translation fails
    tts = gTTS(text=translated_text, lang=lang)
    out_path = os.path.join(OUTPUT_FOLDER, filename)
    tts.save(out_path)
    return translated_text if lang != 'en' else None


# ── Routes ────────────────────────────────────────────────────────────────────

@app.route('/')
def index():
    voices = get_pyttsx3_voices()
    gtts_langs = [
        {'code': 'en', 'name': 'English'},
        {'code': 'ur', 'name': 'Urdu'},
        {'code': 'ar', 'name': 'Arabic'},
        {'code': 'fr', 'name': 'French'},
        {'code': 'de', 'name': 'German'},
        {'code': 'es', 'name': 'Spanish'},
        {'code': 'it', 'name': 'Italian'},
        {'code': 'zh', 'name': 'Chinese'},
        {'code': 'ja', 'name': 'Japanese'},
        {'code': 'hi', 'name': 'Hindi'},
    ]
    return render_template('index.html', voices=voices, gtts_langs=gtts_langs)


@app.route('/generate', methods=['POST'])
def generate():
    data    = request.get_json()
    text    = data.get('text', '').strip()
    engine  = data.get('engine', 'offline')   # 'offline' or 'online'
    voice_id = data.get('voice_id', '')
    rate    = data.get('rate', 150)
    volume  = data.get('volume', 1.0)
    pitch   = data.get('pitch', 1.0)
    lang    = data.get('lang', 'en')

    if not text:
        return jsonify({'error': 'Text cannot be empty.'}), 400
    if len(text) > 2000:
        return jsonify({'error': 'Text too long (max 2000 chars).'}), 400

    try:
        filename = f"{uuid.uuid4().hex}.{'wav' if engine == 'offline' else 'mp3'}"
        translated_text = None

        if engine == 'offline':
            generate_offline(text, voice_id, rate, volume, pitch, filename)
        else:
            translated_text = generate_online(text, lang, filename)

        return jsonify({
            'audio_url': f'/outputs/{filename}',
            'filename': filename,
            'engine': engine,
            'translated_text': translated_text,
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/voices')
def list_voices():
    return jsonify(get_pyttsx3_voices())


@app.route('/outputs/<filename>')
def serve_output(filename):
    return send_from_directory(OUTPUT_FOLDER, filename)


if __name__ == '__main__':
    print("Starting TTS Studio at http://localhost:5000")
    app.run(host='0.0.0.0', port=5000, debug=False)
