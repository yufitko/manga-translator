document.addEventListener("DOMContentLoaded", function () {
  const translateBtn = document.getElementById("translateBtn");
  const clearBtn = document.getElementById("clearBtn");
  const targetLang = document.getElementById("targetLang");
  const statusEl = document.getElementById("status");

  // Load saved target language
  chrome.storage.sync.get(["targetLang"], function (data) {
    if (data.targetLang) {
      targetLang.value = data.targetLang;
    }
  });

  // Save target language when changed
  targetLang.addEventListener("change", function () {
    chrome.storage.sync.set({ targetLang: targetLang.value });
  });

  // Translate button click handler
  translateBtn.addEventListener("click", function () {
    statusEl.textContent = "Translating...";

    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      chrome.tabs.sendMessage(
        tabs[0].id,
        {
          action: "translate",
          targetLang: targetLang.value,
        },
        function (response) {
          if (chrome.runtime.lastError) {
            statusEl.textContent = "Error: " + chrome.runtime.lastError.message;
            return;
          }

          if (response && response.status === "success") {
            statusEl.textContent = "Translation complete!";
          } else {
            statusEl.textContent = response?.error || "Translation failed";
          }
        }
      );
    });
  });

  // Clear translations button click handler
  clearBtn.addEventListener("click", function () {
    statusEl.textContent = "Clearing translations...";

    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      chrome.tabs.sendMessage(
        tabs[0].id,
        { action: "clear" },
        function (response) {
          if (response && response.status === "success") {
            statusEl.textContent = "Translations cleared!";
          } else {
            statusEl.textContent = "Failed to clear translations";
          }
        }
      );
    });
  });
});
