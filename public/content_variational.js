// This script runs inside the variational.io page
console.log('HedgeMaster Pro: Variational Script Injected');

// Listen for messages from the Extension Popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'EXECUTE_TRADE' && request.payload.exchange === 'Variational') {
    executeDomTrade(request.payload);
    sendResponse({ success: true, status: 'Triggered DOM actions' });
  }
  return true; 
});

async function executeDomTrade({ asset, amount, side }) {
    console.log(`Attempting to auto-trade ${side} ${amount} of ${asset}`);
    
    // NOTE: These selectors are hypothetical. You MUST inspect the actual Variational DOM 
    // to get the correct IDs/Classes for inputs and buttons.
    
    try {
        // 1. Select Asset (if needed)
        // document.querySelector('.asset-selector').click();
        
        // 2. Input Amount
        const amountInput = document.querySelector('input[placeholder="Size"]');
        if(amountInput) {
            // React inputs often need native value setters to trigger state updates
            const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
            nativeInputValueSetter.call(amountInput, amount);
            amountInput.dispatchEvent(new Event('input', { bubbles: true }));
        }

        // 3. Select Side (Long/Short)
        const sideButton = document.querySelector(side === 'LONG' ? '.btn-long' : '.btn-short');
        if(sideButton) sideButton.click();

        // 4. Submit Order
        await new Promise(r => setTimeout(r, 500)); // Wait for UI update
        const submitBtn = document.querySelector('.btn-submit-order');
        if(submitBtn) submitBtn.click();

    } catch(e) {
        console.error("DOM Automation Error:", e);
    }
}