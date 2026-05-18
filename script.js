/**
 * MY DICTIONARY — Application Logic
 *
 * Mapping from FlutterFlow spec:
 *   Global Variable   → palavra  (search term sent to API)
 *   Page State vars   → palavra1, imagem, fonema, erro, descrever, exibir
 *   API               → https://api.dictionaryapi.dev/api/v2/entries/en/{palavra}
 *   Mutable Image     → https://image.pollinations.ai/prompt/{palavra1}
 *   Fixed Image       → Collins dictionary background
 *   JSON paths        → $[0].word, $[0].phonetics[0].text,
 *                        $[0].meanings[0].definitions[0].definition, $.title
 */

// ══════════════════════════════════════════════
// Global variable
// ══════════════════════════════════════════════
let palavra = '';

// ══════════════════════════════════════════════
// Page‑state (local) variables
// ══════════════════════════════════════════════
let palavra1  = '';      // resolved word from API
let imagem    = '';      // URL for the mutable image
let fonema    = '';      // phonetic transcription
let erro      = '';      // error message ($.title)
let descrever = '';      // definition text
let exibir    = false;   // true = success, false = error/idle

// ══════════════════════════════════════════════
// DOM references
// ══════════════════════════════════════════════
const elImgMutable  = document.getElementById('img-mutable');
const elValWord     = document.getElementById('val-word');
const elValPhonetic = document.getElementById('val-phonetic');
const elValDef      = document.getElementById('val-definition');
const elInfoError   = document.getElementById('info-error');
const elValError    = document.getElementById('val-error');
const elInput       = document.getElementById('input-search');
const elBtnSearch   = document.getElementById('btn-search');
const elBtnClear    = document.getElementById('btn-clear');
const elImgStack    = document.getElementById('container-images');

// Info lines for animation
const infoLines     = document.querySelectorAll('.info-line');

// ══════════════════════════════════════════════
// Spinner overlay (injected once)
// ══════════════════════════════════════════════
const spinnerOverlay = document.createElement('div');
spinnerOverlay.className = 'spinner-overlay';
spinnerOverlay.innerHTML = '<div class="spinner"></div>';
elImgStack.appendChild(spinnerOverlay);

// ══════════════════════════════════════════════
// API base URLs
// ══════════════════════════════════════════════
const DICTIONARY_API = 'https://api.dictionaryapi.dev/api/v2/entries/en/';
const IMAGE_API      = 'https://image.pollinations.ai/prompt/';
const ERROR_IMAGE    = 'https://image.pollinations.ai/prompt/red%20alert%20rotating%20beacon%20warning%20light%20gif';

// ══════════════════════════════════════════════
// Core functions
// ══════════════════════════════════════════════

/**
 * Updates the UI to reflect current page‑state variables.
 */
function updateUI() {
  // Word, phonetics, definition
  elValWord.textContent     = exibir ? palavra1 : '—';
  elValPhonetic.textContent = exibir ? (fonema || '—') : '—';
  elValDef.textContent      = exibir ? (descrever || '—') : '—';

  // Error line
  if (erro) {
    elValError.textContent = erro;
    elInfoError.classList.remove('hidden');
  } else {
    elInfoError.classList.add('hidden');
  }

  // Mutable image
  if (exibir) {
    // Success → show word image
    imagem = `${IMAGE_API}${encodeURIComponent(palavra1)}`;
    elImgMutable.classList.remove('error-state');
  } else if (erro) {
    // Error → show alert image
    imagem = ERROR_IMAGE;
    elImgMutable.classList.add('error-state');
  }

  if (imagem) {
    elImgMutable.classList.add('loading');
    elImgMutable.src = imagem;
  }

  // Animate info lines
  triggerInfoReveal();
}

/**
 * Animate the info lines appearing one by one.
 */
function triggerInfoReveal() {
  infoLines.forEach((line) => {
    line.classList.remove('reveal', 'shown');
    // force reflow
    void line.offsetWidth;
    line.classList.add('reveal');
  });
}

/**
 * Fetches word data from the free dictionary API.
 * JSON paths used:
 *   $[0].word                              → palavra1
 *   $[0].phonetics[0].text                 → fonema
 *   $[0].meanings[0].definitions[0].definition → descrever
 *   $.title                                → erro
 */
async function searchWord() {
  palavra = elInput.value.trim();
  if (!palavra) return;

  // Reset state
  palavra1 = '';
  fonema   = '';
  descrever = '';
  erro     = '';
  exibir   = false;

  // Show loading spinner
  spinnerOverlay.classList.add('active');

  try {
    const response = await fetch(`${DICTIONARY_API}${encodeURIComponent(palavra)}`);
    const data = await response.json();

    if (response.ok && Array.isArray(data) && data.length > 0) {
      // ── Success paths ───────────────────────
      // $[0].word
      palavra1 = data[0].word || palavra;

      // $[0].phonetics[0].text
      if (data[0].phonetics && data[0].phonetics.length > 0) {
        // Try to find a phonetic with text
        const phoneticWithText = data[0].phonetics.find(p => p.text);
        fonema = phoneticWithText ? phoneticWithText.text : '';
      }

      // $[0].meanings[0].definitions[0].definition
      if (
        data[0].meanings &&
        data[0].meanings.length > 0 &&
        data[0].meanings[0].definitions &&
        data[0].meanings[0].definitions.length > 0
      ) {
        descrever = data[0].meanings[0].definitions[0].definition;
      }

      exibir = true;
    } else {
      // ── Error path ──────────────────────────
      // $.title
      erro   = data.title || 'Word not found.';
      exibir = false;
    }
  } catch (networkErr) {
    erro   = 'Network error — please check your connection.';
    exibir = false;
  } finally {
    spinnerOverlay.classList.remove('active');
    updateUI();
  }
}

/**
 * Clears all state and resets the UI to initial.
 */
function clearResults() {
  palavra   = '';
  palavra1  = '';
  imagem    = '';
  fonema    = '';
  erro      = '';
  descrever = '';
  exibir    = false;

  elInput.value = '';
  elValWord.textContent     = '—';
  elValPhonetic.textContent = '—';
  elValDef.textContent      = '—';
  elInfoError.classList.add('hidden');

  // Reset mutable image to default
  elImgMutable.src = `${IMAGE_API}dictionary%20book%20on%20a%20table`;
  elImgMutable.classList.remove('error-state', 'loading');

  // Reset info line animations
  infoLines.forEach((line) => {
    line.classList.remove('reveal', 'shown');
    void line.offsetWidth;
    line.classList.add('reveal');
  });

  elInput.focus();
}

// ══════════════════════════════════════════════
// Image load handler — remove loading shimmer
// ══════════════════════════════════════════════
elImgMutable.addEventListener('load', () => {
  elImgMutable.classList.remove('loading');
});

elImgMutable.addEventListener('error', () => {
  elImgMutable.classList.remove('loading');
});

// ══════════════════════════════════════════════
// Event listeners
// ══════════════════════════════════════════════
elBtnSearch.addEventListener('click', searchWord);

elInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') searchWord();
});

elBtnClear.addEventListener('click', clearResults);

// ══════════════════════════════════════════════
// Initial reveal animation for placeholder text
// ══════════════════════════════════════════════
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    infoLines.forEach((line) => line.classList.add('reveal'));
  }, 600);
});
