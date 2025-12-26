// Set default settings when the extension is installed
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    // Set default settings
    chrome.storage.sync.set({
      targetLang: "en",
    });
  }
});

// Context menu for translating selected text
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "translateText",
    title: 'Translate "%s"',
    contexts: ["selection"],
  });
});

// Helper function to handle translation
function handleTranslation(tab, text) {
  if (!text) return;

  // Get the target language from storage
  chrome.storage.sync.get(["targetLang"], function (data) {
    const targetLang = data.targetLang || "en";

    // Actually translate the text
    translateText(text, "ja", targetLang)
      .then((translatedText) => {
        // Send translated result back to content script
        chrome.tabs.sendMessage(tab.id, {
          action: "showTranslation",
          originalText: text,
          translatedText: translatedText,
        });
      })
      .catch((error) => {
        console.error("Translation error:", error);
        // Send fallback if translation fails
        chrome.tabs.sendMessage(tab.id, {
          action: "showTranslation",
          originalText: text,
          translatedText: `[Translation failed: ${error.message}]`,
        });
      });
  });
}

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "translateText" && info.selectionText) {
    // Get the selected text
    const selectedText = info.selectionText.trim();
    handleTranslation(tab, selectedText);
  }
});

// Handle translation requests
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "translateImageText") {
    chrome.storage.sync.get(["targetLang"], (data) => {
      const targetLang = data.targetLang || "en";

      // Actually translate the text
      console.log("Background: Translating text:", request.text);
      translateText(request.text, "ja", targetLang)
        .then((translatedText) => {
          console.log("Background: Translation result:", translatedText);
          // Send translation result back to content script
          chrome.tabs.sendMessage(sender.tab.id, {
            action: "showTranslation",
            originalText: request.text,
            translatedText: translatedText,
          });
        })
        .catch((error) => {
          console.error("Translation error:", error);
          // Send fallback if translation fails
          chrome.tabs.sendMessage(sender.tab.id, {
            action: "showTranslation",
            originalText: request.text,
            translatedText: `[Translation failed: ${error.message}]`,
          });
        });
    });
  } else if (request.action === "translatePageText") {
    // Handle page text translation
    translateText(request.text, "ja", request.targetLang)
      .then((translatedText) => {
        sendResponse({ translatedText: translatedText });
      })
      .catch((error) => {
        console.error("Page translation error:", error);
        sendResponse({ translatedText: `[Translation failed]` });
      });
    return true; // Keep message channel open for async response
  }
});

// Function to translate text using MyMemory API (no CORS issues)
async function translateText(text, sourceLang, targetLang) {
  try {
    // Use MyMemory Translation API - free and no CORS issues
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      text
    )}&langpair=${sourceLang}|${targetLang}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Translation API error: ${response.status}`);
    }

    const data = await response.json();

    if (data.responseStatus === 200 && data.responseData.translatedText) {
      return data.responseData.translatedText;
    } else {
      throw new Error(data.responseDetails || "Translation failed");
    }
  } catch (error) {
    console.error("Translation API error:", error);

    // Fallback: Try Google Translate via a proxy service
    try {
      const proxyUrl = `https://cors-anywhere.herokuapp.com/https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(
        text
      )}`;

      const response = await fetch(proxyUrl, {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data && data[0] && data[0][0] && data[0][0][0]) {
          return data[0][0][0];
        }
      }
    } catch (proxyError) {
      console.error("Proxy translation also failed:", proxyError);
    }

    // Final fallback - return original text with note
    return `[Translation unavailable]: ${text}`;
  }
}

// Handle keyboard shortcuts
chrome.commands.onCommand.addListener((command) => {
  if (command === "translate-page") {
    // Get the current tab
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      // Get the target language from storage
      chrome.storage.sync.get(["targetLang"], function (data) {
        const targetLang = data.targetLang || "en";

        // Send message to content script to translate the page
        chrome.tabs.sendMessage(tabs[0].id, {
          action: "translate",
          targetLang: targetLang,
        });
      });
    });
  }
});
