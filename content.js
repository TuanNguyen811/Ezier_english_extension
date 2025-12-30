// Content Script for Ezier Translate

let settings = null;
let popup = null;
let ttsPopup = null;
let isHotkeyPressed = false;
let isSpeaking = false;
let isPaused = false;
let currentUtterance = null;
let currentText = null;
let highlightedElements = [];

// Load settings
async function loadSettings() {
  return new Promise(resolve => {
    chrome.runtime.sendMessage({ action: 'getSettings' }, response => {
      settings = response;
      resolve(settings);
    });
  });
}

// Initialize
loadSettings();

// Listen for storage changes to update settings
chrome.storage.onChanged.addListener((changes) => {
  if (changes.settings) {
    settings = changes.settings.newValue;
    updatePopupStyles();
  }
});

// Create popup element
function createPopup() {
  if (popup) return popup;

  popup = document.createElement('div');
  popup.id = 'ezier-translate-popup';
  popup.style.display = 'none';
  document.body.appendChild(popup);

  updatePopupStyles();
  return popup;
}


// Create TTS popup element - redesigned
function createTtsPopup() {
  if (ttsPopup) return ttsPopup;

  ttsPopup = document.createElement('div');
  ttsPopup.id = 'ezier-tts-popup';

  // New internal structure for logo and animations
  ttsPopup.innerHTML = `
    <div class="ezier-tts-logo">E</div>
    <div class="ezier-wave-container">
      <div class="ezier-bar"></div>
      <div class="ezier-bar"></div>
      <div class="ezier-bar"></div>
      <div class="ezier-bar"></div>
    </div>
    <div class="ezier-icon-play"></div>
  `;

  document.body.appendChild(ttsPopup);
  return ttsPopup;
}

// Update TTS Popup state
function setTtsState(state) {
  if (!ttsPopup && state !== 'hidden') createTtsPopup();
  if (!ttsPopup) return;

  // Reset classes
  ttsPopup.classList.remove('loading', 'playing', 'paused', 'visible');

  if (state === 'hidden') {
    // Just removing 'visible' will trigger fade out via CSS
    return;
  }

  // Add visible and specific state
  ttsPopup.classList.add('visible');
  ttsPopup.classList.add(state);
}


// Update popup styles from settings
function updatePopupStyles() {
  if (!popup || !settings) return;

  popup.style.fontSize = `${settings.fontSize || 14}px`;

  // Handle background transparency
  if (settings.bgTransparent) {
    popup.style.backgroundColor = 'rgba(255, 255, 255, 0.95)';
  } else {
    popup.style.backgroundColor = settings.bgColor || '#ffffff';
  }

  popup.style.color = settings.textColor || '#333333';
  popup.style.borderColor = settings.borderColor || '#cccccc';

  // Handle box shadow
  if (settings.boxShadow !== false) {
    popup.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
  } else {
    popup.style.boxShadow = 'none';
  }
}

// Show popup with translation
function showPopup(content, x, y) {
  if (!popup) createPopup();

  popup.innerHTML = content;
  popup.style.display = 'block';
  popup.style.position = 'fixed';

  // Use settings to decide position logic
  const positionMode = settings?.popupPosition || 'fixed';

  if (positionMode === 'auto' && typeof x === 'number' && typeof y === 'number') {
    const padding = 20;
    const gap = 12;

    popup.style.bottom = 'auto';
    popup.style.right = 'auto';

    // Set a provisional position, then measure and clamp
    popup.style.left = '0px';
    popup.style.top = '0px';

    const popupRect = popup.getBoundingClientRect();

    let left = x;
    let top = y + gap;

    // If it would overflow bottom, place above selection
    if (top + popupRect.height > window.innerHeight - padding) {
      top = y - popupRect.height - gap;
    }

    left = Math.min(Math.max(left, padding), window.innerWidth - popupRect.width - padding);
    top = Math.min(Math.max(top, padding), window.innerHeight - popupRect.height - padding);

    popup.style.left = `${Math.round(left)}px`;
    popup.style.top = `${Math.round(top)}px`;
  } else {
    // FIXED POSITION: Always bottom-left
    popup.style.left = '20px';
    popup.style.bottom = '20px';
    popup.style.top = 'auto';
    popup.style.right = 'auto';
  }
}

// Hide popup
function hidePopup() {
  if (popup) {
    popup.style.display = 'none';
  }
}

// Get selected text
function getSelectedText() {
  const selection = window.getSelection();
  return selection ? selection.toString().trim() : '';
}

// Get selection position
function getSelectionPosition() {
  const selection = window.getSelection();
  if (selection.rangeCount > 0) {
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    return {
      // Viewport coordinates (work with position: fixed)
      x: rect.left,
      y: rect.bottom
    };
  }
  return { x: 0, y: 0 };
}

// Translate selected text
async function translateSelection() {
  const text = getSelectedText();
  if (!text || text.length > 5000) return;

  if (!settings) {
    await loadSettings();
  }

  const pos = getSelectionPosition();

  // Show loading
  showPopup('<div class="ezier-loading">Đang dịch...</div>', pos.x, pos.y);

  // Request translation
  chrome.runtime.sendMessage({
    action: 'translate',
    text: text,
    fromLang: settings.fromLang || 'auto',
    toLang: settings.toLang || 'vi'
  }, response => {
    if (response.error) {
      showPopup(`<div class="ezier-error">${response.error}</div>`, pos.x, pos.y);
    } else {
      let html = `<div class="ezier-translation">${response.translation}</div>`;
      showPopup(html, pos.x, pos.y);
    }
  });
}

// Check if hotkey matches
function isHotkeyMatch(event) {
  if (!settings) return false;

  const hotkey = settings.hotkey || 'C';
  return matchHotkey(event, hotkey);
}

// Keydown event - detect hotkey press
document.addEventListener('keydown', async (event) => {
  // Check highlight hotkeys
  if (isHighlight1HotkeyMatch(event)) {
    event.preventDefault();
    highlightSelectedText(settings?.highlight1Color || '#ffeb3b');
    return;
  }

  if (isHighlight2HotkeyMatch(event)) {
    event.preventDefault();
    highlightSelectedText(settings?.highlight2Color || '#4caf50');
    return;
  }

  if (isHighlight3HotkeyMatch(event)) {
    event.preventDefault();
    highlightSelectedText(settings?.highlight3Color || '#2196f3');
    return;
  }

  // Check remove highlight hotkey
  if (isRemoveHighlightHotkeyMatch(event)) {
    event.preventDefault();
    removeHighlightAtCursor();
    return;
  }

  // Check TTS stop hotkey
  if (isTtsStopHotkeyMatch(event)) {
    event.preventDefault();
    stopSpeechCompletely();
    return;
  }

  // Check TTS pause/resume hotkey
  if (isTtsPauseHotkeyMatch(event)) {
    event.preventDefault();
    togglePauseResume();
    return;
  }

  // Check TTS play hotkey
  if (isTtsPlayHotkeyMatch(event)) {
    event.preventDefault();
    const text = getSelectedText();
    if (text) {
      speakText(text);
    }
    return;
  }

  // Translation hotkey
  if (isHotkeyMatch(event) && !isHotkeyPressed) {
    isHotkeyPressed = true;
    const text = getSelectedText();
    if (text) {
      event.preventDefault();
      await translateSelection();
    }
  }
});

// Generic hotkey matcher
function matchHotkey(event, hotkeyString) {
  if (!hotkeyString) return false;

  const parts = hotkeyString.split('+').map(p => p.trim());

  // Check modifiers
  const needsCtrl = parts.includes('Ctrl');
  const needsAlt = parts.includes('Alt');
  const needsShift = parts.includes('Shift');
  const needsMeta = parts.includes('Meta');

  // Get main key (last non-modifier part)
  const mainKey = parts.filter(p => !['Ctrl', 'Alt', 'Shift', 'Meta'].includes(p))[0];

  // If hotkey is just a modifier (like "Alt")
  if (!mainKey) {
    const modifier = parts[0];
    switch (modifier) {
      case 'Ctrl': return event.ctrlKey && event.key === 'Control';
      case 'Alt': return event.altKey && event.key === 'Alt';
      case 'Shift': return event.shiftKey && event.key === 'Shift';
      case 'Meta': return event.metaKey && event.key === 'Meta';
    }
  }

  // Check if modifiers match
  if (needsCtrl !== event.ctrlKey) return false;
  if (needsAlt !== event.altKey) return false;
  if (needsShift !== event.shiftKey) return false;
  if (needsMeta !== event.metaKey) return false;

  // Check main key
  const pressedKey = event.key.length === 1 ? event.key.toUpperCase() : event.key;
  return pressedKey === mainKey || pressedKey === mainKey.toUpperCase();
}

// Check if TTS play hotkey matches
function isTtsPlayHotkeyMatch(event) {
  if (!settings) return false;
  const hotkey = settings.ttsPlayHotkey || '1';
  return matchHotkey(event, hotkey);
}

// Check if TTS pause/resume hotkey matches
function isTtsPauseHotkeyMatch(event) {
  if (!settings) return false;
  const hotkey = settings.ttsPauseHotkey || '2';
  return matchHotkey(event, hotkey);
}

// Check if TTS stop hotkey matches
function isTtsStopHotkeyMatch(event) {
  if (!settings) return false;
  const hotkey = settings.ttsStopHotkey || '3';
  return matchHotkey(event, hotkey);
}

// Check if highlight 1 hotkey matches
function isHighlight1HotkeyMatch(event) {
  if (!settings) return false;
  const hotkey = settings.highlight1Hotkey || '4';
  return matchHotkey(event, hotkey);
}

// Check if highlight 2 hotkey matches
function isHighlight2HotkeyMatch(event) {
  if (!settings) return false;
  const hotkey = settings.highlight2Hotkey || '5';
  return matchHotkey(event, hotkey);
}

// Check if highlight 3 hotkey matches
function isHighlight3HotkeyMatch(event) {
  if (!settings) return false;
  const hotkey = settings.highlight3Hotkey || '6';
  return matchHotkey(event, hotkey);
}

// Check if remove highlight hotkey matches
function isRemoveHighlightHotkeyMatch(event) {
  if (!settings) return false;
  const hotkey = settings.removeHighlightHotkey || '7';
  return matchHotkey(event, hotkey);
}

// Highlight selected text
function highlightSelectedText(highlightColor) {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return;

  const range = selection.getRangeAt(0);
  if (range.collapsed) return; // No text selected

  // Create highlight span
  const span = document.createElement('span');
  span.style.backgroundColor = highlightColor;
  span.style.color = '#000000'; // Set text color to black
  span.className = 'ezier-highlight';

  try {
    range.surroundContents(span);
    highlightedElements.push(span);

    // Clear selection
    selection.removeAllRanges();
  } catch (e) {
    // If surroundContents fails (e.g., selection spans multiple elements),
    // use a different approach
    const fragment = range.extractContents();
    span.appendChild(fragment);
    range.insertNode(span);
    highlightedElements.push(span);
    selection.removeAllRanges();
  }
}

// Remove highlight at cursor position
function removeHighlightAtCursor() {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return;

  // Get the element at cursor position
  const range = selection.getRangeAt(0);
  let node = range.startContainer;

  // If text node, get parent
  if (node.nodeType === Node.TEXT_NODE) {
    node = node.parentElement;
  }

  // Check if it's a highlight or contains highlight
  let highlightElement = null;

  if (node && node.classList && node.classList.contains('ezier-highlight')) {
    highlightElement = node;
  } else if (node) {
    // Check parent
    highlightElement = node.closest('.ezier-highlight');
  }

  if (highlightElement) {
    // Remove highlight by replacing with text content
    const parent = highlightElement.parentNode;
    const textNode = document.createTextNode(highlightElement.textContent);
    parent.replaceChild(textNode, highlightElement);

    // Remove from tracked elements
    const index = highlightedElements.indexOf(highlightElement);
    if (index > -1) {
      highlightedElements.splice(index, 1);
    }
  }
}

// Speak text using Web Speech API
function speakText(text) {
  if (!text) return;

  // Always stop current speech and start new (allow re-reading)
  stopSpeechCompletely();

  // Show loading indicator
  setTtsState('loading');

  currentText = text;
  currentUtterance = new SpeechSynthesisUtterance(text);
  currentUtterance.rate = settings?.ttsRate || 1.0;

  // Find voice
  const voices = speechSynthesis.getVoices();

  if (settings?.randomEnglishVoice) {
    // Random English voice mode
    let voicePool = [];

    // Use favorite voices if available, otherwise all English voices
    if (settings?.favoriteVoices && settings.favoriteVoices.length > 0) {
      voicePool = voices.filter(v => settings.favoriteVoices.includes(v.name));
    }

    // Fallback to all English voices if no favorites selected
    if (voicePool.length === 0) {
      voicePool = voices.filter(v => v.lang.startsWith('en'));
    }

    if (voicePool.length > 0) {
      const randomIndex = Math.floor(Math.random() * voicePool.length);
      currentUtterance.voice = voicePool[randomIndex];
    }
  } else if (settings?.ttsVoice) {
    // Use selected voice
    const selectedVoice = voices.find(v => v.name === settings.ttsVoice);
    if (selectedVoice) {
      currentUtterance.voice = selectedVoice;
    }
  }

  currentUtterance.onstart = () => {
    isSpeaking = true;
    isPaused = false;
    setTtsState('playing');
  };

  currentUtterance.onend = (event) => {
    // Only handle if this event belongs to the current active utterance
    if (currentUtterance === event.target) {
      handleSpeechEnd();
    }
  };

  currentUtterance.onerror = (event) => {
    // Only handle if this event belongs to the current active utterance
    if (currentUtterance === event.target) {
      console.error('TTS Error:', event);
      handleSpeechEnd();
    }
  };

  speechSynthesis.speak(currentUtterance);
}

// Helper to clean up after speech ends
function handleSpeechEnd() {
  isSpeaking = false;
  isPaused = false;
  currentUtterance = null;
  currentText = null;
  setTtsState('hidden');
}

// Pause speech
function pauseSpeech() {
  if (isSpeaking && !isPaused) {
    speechSynthesis.pause();
    isPaused = true;
    setTtsState('paused');
  }
}

// Resume speech
function resumeSpeech() {
  if (isPaused) {
    speechSynthesis.resume();
    isPaused = false;
    setTtsState('playing');
  }
}

// Toggle pause/resume
function togglePauseResume() {
  if (!isSpeaking && !isPaused) {
    // Nothing is playing, do nothing
    return;
  }

  if (isPaused) {
    resumeSpeech();
  } else {
    pauseSpeech();
  }
}

// Stop speech completely
function stopSpeechCompletely() {
  speechSynthesis.cancel();
  isSpeaking = false;
  isPaused = false;
  currentUtterance = null;
  currentText = null;
  setTtsState('hidden');
}

// Deprecated functions removed (showTtsPopup, hideTtsPopup)

// Keyup event - reset hotkey state
document.addEventListener('keyup', (event) => {
  // Reset hotkey pressed state
  isHotkeyPressed = false;
});

// Click event - hide popup
document.addEventListener('click', (event) => {
  if (popup && !popup.contains(event.target)) {
    hidePopup();
  }
});

// Create popup on load
document.addEventListener('DOMContentLoaded', () => {
  createPopup();
  createTtsPopup();
});

// Also create popup if DOM already loaded
if (document.readyState !== 'loading') {
  createPopup();
  createTtsPopup();
}
