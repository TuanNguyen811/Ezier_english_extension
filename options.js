// Options page script for Ezier Translate

// DOM elements
const fromLangSelect = document.getElementById('fromLang');
const toLangSelect = document.getElementById('toLang');
const hotkeyInput = document.getElementById('hotkey');
// saveBtn removed
const statusDiv = document.getElementById('status'); // acts as toast container

// TTS elements
const ttsVoiceSelect = document.getElementById('ttsVoice');
const ttsRateInput = document.getElementById('ttsRate');
const ttsRateValue = document.getElementById('ttsRateValue');
const ttsPlayHotkeyInput = document.getElementById('ttsPlayHotkey');
const ttsPauseHotkeyInput = document.getElementById('ttsPauseHotkey');
const ttsStopHotkeyInput = document.getElementById('ttsStopHotkey');
const highlight1HotkeyInput = document.getElementById('highlight1Hotkey');
const highlight2HotkeyInput = document.getElementById('highlight2Hotkey');
const highlight3HotkeyInput = document.getElementById('highlight3Hotkey');
const removeHighlightHotkeyInput = document.getElementById('removeHighlightHotkey');
const testTtsBtn = document.getElementById('testTtsBtn');

// Appearance elements
const autoPositionCheckbox = document.getElementById('autoPosition');

// Style elements
const fontSizeInput = document.getElementById('fontSize');
const bgColorInput = document.getElementById('bgColor');
const bgTransparentCheckbox = document.getElementById('bgTransparent');
const textColorInput = document.getElementById('textColor');
const borderColorInput = document.getElementById('borderColor');
const boxShadowCheckbox = document.getElementById('boxShadow');
const highlight1ColorInput = document.getElementById('highlight1Color');
const highlight2ColorInput = document.getElementById('highlight2Color');
const highlight3ColorInput = document.getElementById('highlight3Color');
const randomEnglishVoiceCheckbox = document.getElementById('randomEnglishVoice');
const favoriteVoicesGroup = document.getElementById('favoriteVoicesGroup');
const favoriteVoicesList = document.getElementById('favoriteVoicesList');
const DEFAULT_SETTINGS = {
  fromLang: 'auto',
  toLang: 'vi',
  hotkey: 'C',
  popupPosition: 'fixed',
  fontSize: 14,
  bgColor: '#ffffff',
  bgTransparent: false,
  textColor: '#333333',
  borderColor: '#cccccc',
  boxShadow: true,
  ttsVoice: '',
  ttsRate: 1.0,
  ttsPlayHotkey: '1',
  ttsPauseHotkey: '2',
  ttsStopHotkey: '3',
  highlight1Hotkey: '4',
  highlight2Hotkey: '5',
  highlight3Hotkey: '6',
  removeHighlightHotkey: '7',
  highlight1Color: '#ffeb3b',
  highlight2Color: '#4caf50',
  highlight3Color: '#2196f3',
  randomEnglishVoice: false,
  favoriteVoices: []
};

// Load settings from storage
async function loadSettings() {
  const data = await chrome.storage.local.get('settings');
  const settings = data.settings || DEFAULT_SETTINGS;

  fromLangSelect.value = settings.fromLang;
  toLangSelect.value = settings.toLang;
  hotkeyInput.value = settings.hotkey || 'C';
  autoPositionCheckbox.checked = settings.popupPosition === 'auto';
  fontSizeInput.value = settings.fontSize;
  bgColorInput.value = settings.bgColor;
  bgTransparentCheckbox.checked = settings.bgTransparent || false;
  textColorInput.value = settings.textColor;
  borderColorInput.value = settings.borderColor;
  boxShadowCheckbox.checked = settings.boxShadow !== false;
  highlight1ColorInput.value = settings.highlight1Color || '#ffeb3b';
  highlight2ColorInput.value = settings.highlight2Color || '#4caf50';
  highlight3ColorInput.value = settings.highlight3Color || '#2196f3';

  // TTS settings
  ttsRateInput.value = settings.ttsRate || 1.0;
  ttsRateValue.textContent = settings.ttsRate || 1.0;
  ttsPlayHotkeyInput.value = settings.ttsPlayHotkey || '1';
  ttsPauseHotkeyInput.value = settings.ttsPauseHotkey || '2';
  ttsStopHotkeyInput.value = settings.ttsStopHotkey || '3';
  highlight1HotkeyInput.value = settings.highlight1Hotkey || '4';
  highlight2HotkeyInput.value = settings.highlight2Hotkey || '5';
  highlight3HotkeyInput.value = settings.highlight3Hotkey || '6';
  removeHighlightHotkeyInput.value = settings.removeHighlightHotkey || '7';
  randomEnglishVoiceCheckbox.checked = settings.randomEnglishVoice || false;

  // Show/hide favorite voices based on checkbox
  favoriteVoicesGroup.style.display = randomEnglishVoiceCheckbox.checked ? 'block' : 'none';

  // Load voices then set selected voice and populate favorites
  await loadVoices();
  if (settings.ttsVoice) {
    ttsVoiceSelect.value = settings.ttsVoice;
  }

  // Mark favorite voices
  const savedFavorites = settings.favoriteVoices || [];
  document.querySelectorAll('#favoriteVoicesList input[type="checkbox"]').forEach(cb => {
    cb.checked = savedFavorites.includes(cb.value);
    if (cb.checked) {
      cb.parentElement.classList.add('checked');
    }
  });
}

// Load available TTS voices
function loadVoices() {
  return new Promise(resolve => {
    const populateVoices = () => {
      const voices = speechSynthesis.getVoices();
      if (voices.length === 0) {
        setTimeout(populateVoices, 100);
        return;
      }

      // Sort voices: English first, then by name
      const sortedVoices = [...voices].sort((a, b) => {
        const aIsEnglish = a.lang.startsWith('en');
        const bIsEnglish = b.lang.startsWith('en');

        if (aIsEnglish && !bIsEnglish) return -1;
        if (!aIsEnglish && bIsEnglish) return 1;

        // Microsoft voices priority
        const aIsMicrosoft = a.name.includes('Microsoft');
        const bIsMicrosoft = b.name.includes('Microsoft');
        if (aIsMicrosoft && !bIsMicrosoft) return -1;
        if (!aIsMicrosoft && bIsMicrosoft) return 1;

        return a.name.localeCompare(b.name);
      });

      // Filter English voices for favorite list
      const englishVoices = sortedVoices.filter(v => v.lang.startsWith('en'));

      // Populate favorite voices list
      favoriteVoicesList.innerHTML = '';
      englishVoices.forEach(voice => {
        const label = document.createElement('label');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = voice.name;
        checkbox.addEventListener('change', () => {
          label.classList.toggle('checked', checkbox.checked);
          saveSettings();
        });

        const voiceName = document.createElement('span');
        voiceName.className = 'voice-name';
        voiceName.textContent = `${voice.name} (${voice.lang})`;

        const testBtn = document.createElement('button');
        testBtn.type = 'button';
        testBtn.className = 'btn-test-voice';
        testBtn.textContent = '▶ Test';
        testBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          testVoice(voice);
        });

        label.appendChild(checkbox);
        label.appendChild(voiceName);
        label.appendChild(testBtn);
        favoriteVoicesList.appendChild(label);
      });

      ttsVoiceSelect.innerHTML = '';

      // Group by language
      let currentLang = '';
      sortedVoices.forEach(voice => {
        const langPrefix = voice.lang.split('-')[0];
        if (langPrefix !== currentLang) {
          currentLang = langPrefix;
          const optgroup = document.createElement('optgroup');
          optgroup.label = `── ${voice.lang.startsWith('en') ? '🇬🇧 English' : getLangName(langPrefix)} ──`;
          ttsVoiceSelect.appendChild(optgroup);
        }

        const option = document.createElement('option');
        option.value = voice.name;
        option.textContent = `${voice.name} (${voice.lang})`;
        ttsVoiceSelect.appendChild(option);
      });

      resolve();
    };

    // Chrome needs this event
    if (speechSynthesis.onvoiceschanged !== undefined) {
      speechSynthesis.onvoiceschanged = populateVoices;
    }
    populateVoices();
  });
}

// Get language name
function getLangName(code) {
  const names = {
    'vi': '🇻🇳 Vietnamese',
    'zh': '🇨🇳 Chinese',
    'ja': '🇯🇵 Japanese',
    'ko': '🇰🇷 Korean',
    'fr': '🇫🇷 French',
    'de': '🇩🇪 German',
    'es': '🇪🇸 Spanish',
    'it': '🇮🇹 Italian',
    'pt': '🇵🇹 Portuguese',
    'ru': '🇷🇺 Russian',
    'ar': '🇸🇦 Arabic',
    'th': '🇹🇭 Thai',
    'id': '🇮🇩 Indonesian',
    'hi': '🇮🇳 Hindi',
    'nl': '🇳🇱 Dutch',
    'pl': '🇵🇱 Polish',
    'tr': '🇹🇷 Turkish'
  };
  return names[code] || code.toUpperCase();
}

// Save settings to storage
async function saveSettings() {
  const settings = {
    fromLang: fromLangSelect.value,
    toLang: toLangSelect.value,
    hotkey: hotkeyInput.value || 'C',
    popupPosition: autoPositionCheckbox.checked ? 'auto' : 'fixed',
    fontSize: parseInt(fontSizeInput.value) || 14,
    bgColor: bgColorInput.value,
    bgTransparent: bgTransparentCheckbox.checked,
    textColor: textColorInput.value,
    borderColor: borderColorInput.value,
    boxShadow: boxShadowCheckbox.checked,
    ttsVoice: ttsVoiceSelect.value,
    ttsRate: parseFloat(ttsRateInput.value) || 1.0,
    ttsPlayHotkey: ttsPlayHotkeyInput.value || '1',
    ttsPauseHotkey: ttsPauseHotkeyInput.value || '2',
    ttsStopHotkey: ttsStopHotkeyInput.value || '3',
    highlight1Hotkey: highlight1HotkeyInput.value || '4',
    highlight2Hotkey: highlight2HotkeyInput.value || '5',
    highlight3Hotkey: highlight3HotkeyInput.value || '6',
    removeHighlightHotkey: removeHighlightHotkeyInput.value || '7',
    highlight1Color: highlight1ColorInput.value || '#ffeb3b',
    highlight2Color: highlight2ColorInput.value || '#4caf50',
    highlight3Color: highlight3ColorInput.value || '#2196f3',
    randomEnglishVoice: randomEnglishVoiceCheckbox.checked,
    favoriteVoices: Array.from(document.querySelectorAll('#favoriteVoicesList input[type="checkbox"]:checked')).map(cb => cb.value)
  };

  try {
    await chrome.storage.local.set({ settings });
    showToast('Đã lưu', 'success');
  } catch (error) {
    showToast('Lỗi lưu: ' + error.message, 'error');
  }
}

// Show toast message
function showToast(message, type) {
  // Create toast element
  const toast = document.createElement('div');
  toast.className = `toast ${type} show`;
  toast.textContent = message;

  statusDiv.appendChild(toast); // Append to container

  // Clean up previous toasts if needed? 
  // For simplicity, just append and let them stack or remove quickly.
  // Actually, statusDiv is now a container but the CSS was fixed.
  // Let's just make statusDiv THE toast element for single notification
  statusDiv.className = `toast ${type} show`;
  statusDiv.textContent = message;

  setTimeout(() => {
    statusDiv.classList.remove('show');
  }, 2000);
}

// Debounce helper
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Auto-save setup
function setupAutoSave() {
  // Direct save for Selects and Checkboxes
  const directInputs = [
    fromLangSelect, toLangSelect,
    bgTransparentCheckbox, boxShadowCheckbox, autoPositionCheckbox,
    randomEnglishVoiceCheckbox, ttsVoiceSelect
  ];

  directInputs.forEach(input => {
    if (input) input.addEventListener('change', () => saveSettings());
  });

  // Debounced save for Text, Number, Color inputs
  const debouncedSave = debounce(() => saveSettings(), 500);
  const debouncedInputs = [
    fontSizeInput, ttsRateInput,
    bgColorInput, textColorInput, borderColorInput,
    highlight1ColorInput, highlight2ColorInput, highlight3ColorInput
  ];

  debouncedInputs.forEach(input => {
    if (input) input.addEventListener('input', debouncedSave);
  });
}

// Event listeners
// Event listeners (removed saveBtn)

// TTS rate display update
ttsRateInput.addEventListener('input', () => {
  ttsRateValue.textContent = ttsRateInput.value + 'x';
});

// Toggle favorite voices list visibility
randomEnglishVoiceCheckbox.addEventListener('change', () => {
  favoriteVoicesGroup.style.display = randomEnglishVoiceCheckbox.checked ? 'block' : 'none';
});

// Test a specific voice
function testVoice(voice) {
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance('Hello, this is a test of this voice.');
  utterance.voice = voice;
  utterance.rate = parseFloat(ttsRateInput.value) || 1.0;
  speechSynthesis.speak(utterance);
}

// Hotkey input recording
function setupHotkeyInput(input) {
  input.addEventListener('focus', () => {
    input.classList.add('recording');
    input.placeholder = 'Nhấn phím...';
  });

  input.addEventListener('blur', () => {
    input.classList.remove('recording');
    input.placeholder = 'Click và nhấn phím...';
    // Save on blur to ensure value is committed
    saveSettings();
  });

  input.addEventListener('keydown', (e) => {
    e.preventDefault();
    e.stopPropagation();

    const parts = [];

    // Add modifiers
    if (e.ctrlKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    if (e.metaKey) parts.push('Meta');

    // Get the main key
    let key = e.key;

    // Normalize key names
    if (key === ' ') key = 'Space';
    else if (key.length === 1) key = key.toUpperCase();
    else if (key === 'Control' || key === 'Alt' || key === 'Shift' || key === 'Meta') {
      // If only modifier pressed, use it as the hotkey
      if (parts.length === 1) {
        input.value = parts[0];
        return;
      }
      return; // Wait for main key
    }

    // Don't add duplicate modifier as main key
    if (!['Control', 'Alt', 'Shift', 'Meta'].includes(key)) {
      parts.push(key);
    }

    input.value = parts.join('+');
    saveSettings(); // Save immediately when hotkey is set
  });
}

// Setup all hotkey inputs
setupHotkeyInput(hotkeyInput);
setupHotkeyInput(ttsPlayHotkeyInput);
setupHotkeyInput(ttsPauseHotkeyInput);
setupHotkeyInput(ttsStopHotkeyInput);
setupHotkeyInput(highlight1HotkeyInput);
setupHotkeyInput(highlight2HotkeyInput);
setupHotkeyInput(highlight3HotkeyInput);
setupHotkeyInput(removeHighlightHotkeyInput);

// Test TTS button
testTtsBtn.addEventListener('click', () => {
  speechSynthesis.cancel(); // Stop any current speech

  const utterance = new SpeechSynthesisUtterance('Hello! This is a test of the text to speech feature.');
  utterance.rate = parseFloat(ttsRateInput.value) || 1.0;

  // Find selected voice
  const voices = speechSynthesis.getVoices();
  const selectedVoice = voices.find(v => v.name === ttsVoiceSelect.value);
  if (selectedVoice) {
    utterance.voice = selectedVoice;
  }

  speechSynthesis.speak(utterance);
});

// Tab Switching Logic
function initTabs() {
  const navItems = document.querySelectorAll('.nav-item');
  if (!navItems.length) return;

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      // Remove active from all
      document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
      document.querySelectorAll('.section-content').forEach(el => el.classList.remove('active'));

      // Add active to current
      item.classList.add('active');
      const targetId = item.getAttribute('data-target');
      const targetSection = document.getElementById(targetId);
      if (targetSection) {
        targetSection.classList.add('active');
      }
    });
  });
}

// Enhance Hotkey UX: Focus input when wrapper is clicked
function initHotkeyWrappers() {
  document.querySelectorAll('.hotkey-wrapper').forEach(wrapper => {
    wrapper.addEventListener('click', (e) => {
      // Avoid conflict if clicking directly on the input
      if (e.target.tagName === 'INPUT') return;

      const input = wrapper.querySelector('input');
      if (input) {
        input.focus();
      }
    });
  });
}

// Load settings on page load and init tabs
document.addEventListener('DOMContentLoaded', () => {
  loadSettings();
  initTabs();
  initHotkeyWrappers();
  setupAutoSave();
});
