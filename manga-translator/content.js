// Store translated elements
const translatedElements = new Map();

// Add image click handler for text extraction
document.addEventListener("click", async (event) => {
  if (event.target.tagName.toLowerCase() === "img" && event.ctrlKey) {
    event.preventDefault();
    const img = event.target;

    // Show loading message
    const loadingDiv = document.createElement("div");
    loadingDiv.style.cssText = `
      position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
      background: white; padding: 20px; border-radius: 8px; z-index: 10000;
      font-family: Arial, sans-serif; box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    `;
    loadingDiv.textContent = "Extracting text from image...";
    document.body.appendChild(loadingDiv);

    // Extract text
    const text = await extractTextFromImage(img);
    document.body.removeChild(loadingDiv);

    if (text.trim()) {
      console.log("OCR extracted text:", text);
      showNotification(
        `Text found: "${text.substring(0, 50)}..." - Translating...`
      );

      // Send to background for translation
      chrome.runtime.sendMessage({
        action: "translateImageText",
        text: text,
      });
    } else {
      console.log("OCR found no text in image");
      showNotification("No text found in image");
    }
  }
});

// Add test functionality
document.addEventListener("DOMContentLoaded", () => {
  // Create test button
  const testButton = document.createElement("button");
  testButton.textContent = "Test Manga Translator";
  testButton.style.cssText = `
    position: fixed; top: 10px; left: 10px; z-index: 10000;
    background: #4CAF50; color: white; padding: 10px 15px;
    border: none; border-radius: 5px; cursor: pointer; font-size: 12px;
  `;

  testButton.addEventListener("click", async () => {
    showNotification("Testing translation with sample text...");

    // Test with sample Japanese text
    const testText = "こんにちは世界";
    chrome.runtime.sendMessage({
      action: "translateImageText",
      text: testText,
    });
  });

  document.body.appendChild(testButton);

  // Log that extension is loaded
  console.log("Manga Translator extension loaded successfully");
  console.log("Usage: Ctrl+Click on any image to extract and translate text");
});

// Function to extract text from images using OCR
async function extractTextFromImage(imgElement) {
  try {
    console.log("Starting OCR for image:", imgElement.src);

    // Check if Tesseract is loaded
    if (typeof Tesseract === "undefined") {
      throw new Error("Tesseract.js is not loaded");
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    // Get image dimensions
    const width = imgElement.naturalWidth || imgElement.width || 800;
    const height = imgElement.naturalHeight || imgElement.height || 600;

    console.log(`Image dimensions: ${width}x${height}`);

    canvas.width = width;
    canvas.height = height;

    // Draw image to canvas
    ctx.drawImage(imgElement, 0, 0);

    // Get image data
    const imageData = canvas.toDataURL("image/png");
    console.log("Image data created, starting OCR...");

    // Perform OCR with Japanese language
    const result = await Tesseract.recognize(imageData, "jpn", {
      logger: (m) => {
        if (m.status === "recognizing text") {
          console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`);
        }
      },
    });

    console.log("OCR Result:", result.data.text);
    return result.data.text;
  } catch (error) {
    console.error("Error extracting text from image:", error);
    showNotification(`OCR Error: ${error.message}`);
    return "";
  }
}

// Function to show notifications
function showNotification(message) {
  const notification = document.createElement("div");
  notification.style.cssText = `
    position: fixed; top: 20px; right: 20px; background: #333; color: white;
    padding: 12px 20px; border-radius: 6px; z-index: 10000;
    font-family: Arial, sans-serif; font-size: 14px;
  `;
  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => {
    document.body.removeChild(notification);
  }, 3000);
}

// Listen for messages from the popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "translate") {
    translatePage(request.targetLang)
      .then(() => {
        sendResponse({ status: "success" });
      })
      .catch((error) => {
        console.error("Translation error:", error);
        sendResponse({ status: "error", error: error.message });
      });
    return true; // Will respond asynchronously
  } else if (request.action === "clear") {
    clearTranslations();
    sendResponse({ status: "success" });
  } else if (request.action === "showTranslation") {
    // Debug: Log what we received
    console.log("Translation received:", {
      original: request.originalText,
      translated: request.translatedText,
    });

    // Show translation result in a popup
    showTranslationPopup(request.originalText, request.translatedText);
    sendResponse({ status: "success" });
  }
  return false;
});

// Function to show translation popup
function showTranslationPopup(originalText, translatedText) {
  // Remove existing popup if any
  const existingPopup = document.getElementById("manga-translator-popup");
  if (existingPopup) {
    existingPopup.remove();
  }

  // Create popup container
  const popup = document.createElement("div");
  popup.id = "manga-translator-popup";
  popup.style.cssText = `
    position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
    background: white; padding: 20px; border-radius: 8px; z-index: 10000;
    box-shadow: 0 4px 20px rgba(0,0,0,0.3); max-width: 400px; font-family: Arial, sans-serif;
  `;

  popup.innerHTML = `
    <div style="margin-bottom: 15px;">
      <h3 style="margin: 0 0 10px 0; color: #333;">Translation Result</h3>
      <div style="background: #f5f5f5; padding: 10px; border-radius: 4px; margin-bottom: 10px;">
        <strong>Original:</strong><br>
        <div style="color: #666; font-size: 14px;">${originalText}</div>
      </div>
      <div style="background: #e8f5e8; padding: 10px; border-radius: 4px;">
        <strong>Translated:</strong><br>
        <div style="color: #333; font-size: 14px;">${translatedText}</div>
      </div>
    </div>
    <button style="background: #4CAF50; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer;">Close</button>
  `;

  // Add close button functionality
  popup.querySelector("button").addEventListener("click", () => {
    popup.remove();
  });

  document.body.appendChild(popup);
}

// Function to extract text from the page
function extractTextElements() {
  // Common selectors for manga text
  const selectors = [
    "p",
    "div",
    "span",
    "figcaption",
    "img[alt]",
    '[class*="text"]',
    '[class*="content"]',
    '[class*="manga"]',
    '[class*="speech"]',
    '[class*="bubble"]',
    '[class*="caption"]',
    ".manga-text",
    ".text",
    ".content",
    ".speech",
    ".bubble",
  ];

  return Array.from(document.querySelectorAll(selectors.join(","))).filter(
    (el) => {
      // Filter out elements that are likely to contain text
      const hasText =
        el.textContent.trim().length > 0 ||
        (el.tagName.toLowerCase() === "img" && el.alt);
      const isVisible = !!(
        el.offsetWidth ||
        el.offsetHeight ||
        el.getClientRects().length
      );
      return hasText && isVisible;
    }
  );
}

// Translation is now handled in background.js to avoid CORS issues

// Main translation function
async function translatePage(targetLang) {
  const elements = extractTextElements();

  // Process elements in chunks to avoid overwhelming the browser
  const chunkSize = 3;
  for (let i = 0; i < elements.length; i += chunkSize) {
    const chunk = elements.slice(i, i + chunkSize);
    await Promise.all(
      chunk.map(async (element) => {
        if (translatedElements.has(element)) return;

        try {
          // Check if element still exists in DOM
          if (!element || !element.parentNode) return;

          const originalText = element.alt || element.textContent.trim();
          if (!originalText) return;

          // Store original text
          translatedElements.set(element, {
            original: originalText,
            isImage: element.tagName.toLowerCase() === "img",
          });

          // Send translation request to background script
          chrome.runtime.sendMessage(
            {
              action: "translatePageText",
              text: originalText,
              targetLang: targetLang,
            },
            (response) => {
              if (response && response.translatedText) {
                // Update the element with translated text (only if element still exists)
                if (element && element.parentNode) {
                  if (element.tagName.toLowerCase() === "img") {
                    element.alt = response.translatedText;
                  } else {
                    element.setAttribute("data-original-text", originalText);
                    element.textContent = response.translatedText;
                  }

                  // Add styling to indicate translated text
                  element.style.borderBottom = "1px dashed #4CAF50";
                  element.style.paddingBottom = "2px";
                }
              }
            }
          );
        } catch (error) {
          console.error("Error translating element:", error);
        }
      })
    );

    // Small delay between chunks to prevent rate limiting
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

// Function to clear all translations
function clearTranslations() {
  for (const [element, data] of translatedElements.entries()) {
    if (data.isImage) {
      element.alt = data.original;
    } else {
      element.textContent = data.original;
      element.removeAttribute("data-original-text");
    }
    element.style.borderBottom = "";
    element.style.paddingBottom = "";
  }
  translatedElements.clear();
}
