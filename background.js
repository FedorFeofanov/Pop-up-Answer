// background.js - Handles extension initialization and message passing

// Set up context menu item when extension is installed
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "answer",
    title: "Answer",
    contexts: ["selection", "image"]
  });
});

// Handle context menu click
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "answer" || !tab?.id) return;

  const sendToTab = (payload) => {
    chrome.tabs.sendMessage(tab.id, payload, () => {
      if (chrome.runtime.lastError) {
        console.warn("Could not reach content script:", chrome.runtime.lastError.message);
      }
    });
  };

  if (info.mediaType === "image") {
    try {
      const response = await fetch(info.srcUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
        reader.onerror = () => reject(new Error("Failed to read image data"));
        reader.readAsDataURL(blob);
      });

      sendToTab({
        action: "answer",
        image: base64,
        mimeType: blob.type
      });
    } catch (error) {
      console.error("Error fetching image:", error);
      sendToTab({
        action: "answer",
        error: "Failed to load image: " + error.message
      });
    }
  } else if (info.selectionText) {
    sendToTab({
      action: "answer",
      text: info.selectionText
    });
  }
});


