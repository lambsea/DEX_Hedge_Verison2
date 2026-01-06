// Background Service Worker

// 1. Handle Connection Check
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'CHECK_CONNECTION') {
    checkTabs(sendResponse);
    return true; // Keep channel open for async response
  }
  
  if (message.type === 'EXECUTE_TRADE') {
    forwardTradeToTab(message, sendResponse);
    return true;
  }
});

async function checkTabs(sendResponse) {
  const tabs = await chrome.tabs.query({});
  const status = {
    variational: tabs.some(t => t.url && t.url.includes('variational.io')),
    lighter: tabs.some(t => t.url && t.url.includes('lighter.xyz'))
  };
  sendResponse(status);
}

async function forwardTradeToTab(message, sendResponse) {
  const { exchange } = message.payload;
  const urlPart = exchange === 'Variational' ? 'variational.io' : 'lighter.xyz';
  
  const tabs = await chrome.tabs.query({ url: `*://*.${urlPart}/*` });
  
  if (tabs.length === 0) {
    sendResponse({ success: false, error: 'Tab not found' });
    return;
  }

  // Send to the first matching tab found
  chrome.tabs.sendMessage(tabs[0].id, message, (response) => {
    sendResponse(response);
  });
}