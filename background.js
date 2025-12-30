// Background Service Worker for Ezier Translate

// Default settings
const DEFAULT_SETTINGS = {
  fromLang: 'auto',
  toLang: 'vi',
  hotkey: 'Alt',
  popupPosition: 'fixed',
  fontSize: 14,
  bgColor: '#ffffff',
  textColor: '#333333',
  borderColor: '#cccccc'
};

// Initialize settings on install
chrome.runtime.onInstalled.addListener(async () => {
  const settings = await chrome.storage.local.get('settings');
  if (!settings.settings) {
    await chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
  }
});

// Open options page when extension icon is clicked
chrome.action.onClicked.addListener(() => {
  chrome.runtime.openOptionsPage();
});

// Handle translation requests from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'translate') {
    translateText(request.text, request.fromLang, request.toLang)
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ error: error.message }));
    return true; // Keep the message channel open for async response
  }

  if (request.action === 'getSettings') {
    chrome.storage.local.get('settings').then(data => {
      sendResponse(data.settings || DEFAULT_SETTINGS);
    });
    return true;
  }
});

// Translate text using Google Translate API
async function translateText(text, fromLang, toLang) {
  const encodedText = encodeURIComponent(text.trim());

  // Try primary API first
  const urls = [
    `https://clients5.google.com/translate_a/single?dj=1&dt=t&dt=bd&client=dict-chrome-ex&sl=${fromLang}&tl=${toLang}&q=${encodedText}`,
    `https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&dt=bd&dj=1&sl=${fromLang}&tl=${toLang}&q=${encodedText}`
  ];

  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        return parseTranslation(data, text);
      }
    } catch (e) {
      console.error('Translation API error:', e);
    }
  }

  return { error: 'Translation failed. Please try again.' };
}

// Parse translation response
function parseTranslation(data, originalText) {
  let translation = '';
  let detectedLang = data.src || 'unknown';

  // Extract translation from sentences
  if (data.sentences && data.sentences.length > 0) {
    translation = data.sentences
      .filter(s => s.trans)
      .map(s => s.trans)
      .join('');
  }

  // Check if translation is same as original (no translation found)
  if (!translation || translation.toLowerCase().trim() === originalText.toLowerCase().trim()) {
    // Try to get from dictionary if available
    if (data.dict && data.dict.length > 0) {
      const meanings = [];
      data.dict.forEach(entry => {
        if (entry.pos && entry.entry) {
          const words = entry.entry.slice(0, 5).map(e => e.word).join(', ');
          meanings.push(`<b>${entry.pos}</b>: ${words}`);
        }
      });
      if (meanings.length > 0) {
        translation = meanings.join('<br>');
      }
    }
  }

  if (!translation) {
    return { error: 'No translation found' };
  }

  return {
    translation: translation,
    detectedLang: detectedLang,
    originalText: originalText
  };
}
