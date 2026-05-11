/* ── Tab navigation ─────────────────────────────────────────────────────── */
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
  });
});

/* ── Engine switch ──────────────────────────────────────────────────────── */
let currentEngine = 'offline';

function switchEngine(engine) {
  currentEngine = engine;
  document.getElementById('btn-offline').classList.toggle('active', engine === 'offline');
  document.getElementById('btn-online').classList.toggle('active', engine === 'online');
  document.getElementById('offline-options').classList.toggle('hidden', engine !== 'offline');
  document.getElementById('online-options').classList.toggle('hidden', engine !== 'online');
}

/* ── Voice actor selection ──────────────────────────────────────────────── */
function selectVoice(card) {
  document.querySelectorAll('.voice-card').forEach(c => c.classList.remove('selected'));
  card.classList.add('selected');
  document.getElementById('voice-id').value = card.dataset.id;
}

/* ── Language selection ─────────────────────────────────────────────────── */
function selectLang(card) {
  document.querySelectorAll('.lang-card').forEach(c => c.classList.remove('selected'));
  card.classList.add('selected');
  document.getElementById('lang-code').value = card.dataset.code;
}

/* ── Stability label ────────────────────────────────────────────────────── */
const stabilityLabels = { '1': 'Expressive', '2': 'Medium', '3': 'Stable' };
function updateStability(val) {
  document.getElementById('stability-val').textContent = stabilityLabels[val] || 'Medium';
}

/* ── Presets ────────────────────────────────────────────────────────────── */
const presets = {
  calm:      { rate: 120, volume: 0.8, stability: 3 },
  energetic: { rate: 200, volume: 1.0, stability: 1 },
  slow:      { rate:  80, volume: 0.9, stability: 3 },
  default:   { rate: 150, volume: 1.0, stability: 2 },
};

function applyPreset(name) {
  const p = presets[name];
  if (!p) return;
  document.getElementById('rate-input').value    = p.rate;
  document.getElementById('volume-input').value  = p.volume;
  document.getElementById('stability-input').value = p.stability;
  document.getElementById('rate-val').textContent   = p.rate;
  document.getElementById('vol-val').textContent    = p.volume.toFixed(1);
  updateStability(p.stability);
}

/* ── Char counter ───────────────────────────────────────────────────────── */
const textInput = document.getElementById('text-input');
textInput.addEventListener('input', () => {
  document.getElementById('char-num').textContent = textInput.value.length;
});

/* ── Generate ───────────────────────────────────────────────────────────── */
const generateBtn = document.getElementById('generate-btn');
const loading     = document.getElementById('loading');
const resultCard  = document.getElementById('result-card');
const audioPlayer = document.getElementById('audio-player');
const downloadBtn = document.getElementById('download-btn');
const errorBox    = document.getElementById('error-box');
const historyList = document.getElementById('history-list');

generateBtn.addEventListener('click', async () => {
  const text = textInput.value.trim();
  errorBox.classList.add('hidden');
  resultCard.classList.add('hidden');

  if (!text) { showError('Please enter some text first.'); return; }

  generateBtn.disabled = true;
  loading.classList.remove('hidden');

  // Get selected voice name for display
  const selectedCard = document.querySelector('.voice-card.selected');
  const voiceName = selectedCard ? selectedCard.querySelector('.vc-name').textContent.trim() : 'Default';

  const payload = {
    text,
    engine:   currentEngine,
    voice_id: document.getElementById('voice-id')?.value   || '',
    rate:     document.getElementById('rate-input')?.value  || 150,
    volume:   document.getElementById('volume-input')?.value || 1.0,
    pitch:    document.getElementById('stability-input')?.value || 2,
    lang:     document.getElementById('lang-code')?.value   || 'en',
  };

  try {
    const res  = await fetch('/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Generation failed.');

    audioPlayer.src      = data.audio_url;
    downloadBtn.href     = data.audio_url;
    downloadBtn.download = data.filename;

    // Show translated text if available
    const translatedBox  = document.getElementById('translated-box');
    const translatedText = document.getElementById('translated-text');
    if (data.translated_text) {
      translatedText.textContent = data.translated_text;
      translatedBox.classList.remove('hidden');
    } else {
      translatedBox.classList.add('hidden');
    }

    resultCard.classList.remove('hidden');
    audioPlayer.play();

    addHistory({
      text,
      engine:    data.engine,
      voiceName: currentEngine === 'offline' ? voiceName : document.querySelector('.lang-card.selected .lang-name')?.textContent || 'English',
      audio_url: data.audio_url,
      filename:  data.filename,
    });

  } catch (err) {
    showError(err.message);
  } finally {
    generateBtn.disabled = false;
    loading.classList.add('hidden');
  }
});

/* ── History ────────────────────────────────────────────────────────────── */
function addHistory(item) {
  const empty = historyList.querySelector('.empty-state');
  if (empty) empty.remove();

  const el = document.createElement('div');
  el.className = 'history-item';
  el.innerHTML = `
    <div class="history-meta">
      <span>${new Date().toLocaleTimeString()}</span>
      <div style="display:flex;gap:6px;">
        <span class="badge badge-engine">${item.engine === 'offline' ? '💻 Offline' : '🌐 Online'}</span>
        <span class="badge badge-voice">🎭 ${esc(item.voiceName)}</span>
      </div>
    </div>
    <div class="history-text">${esc(item.text.slice(0, 140))}${item.text.length > 140 ? '…' : ''}</div>
    <audio controls src="${item.audio_url}" style="width:100%;border-radius:8px;margin-bottom:10px;accent-color:#7c6af7;"></audio>
    <a href="${item.audio_url}" download="${item.filename}" class="btn-download" style="margin:0;padding:7px 16px;font-size:0.82rem;">⬇ Download</a>
  `;
  historyList.prepend(el);
}

/* ── Helpers ────────────────────────────────────────────────────────────── */
function showError(msg) {
  errorBox.textContent = '⚠ ' + msg;
  errorBox.classList.remove('hidden');
}
function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
