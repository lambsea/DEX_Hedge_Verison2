
// This script runs inside the lighter.xyz page
console.log('HedgeMaster Pro: Lighter Script Injected');

// Listen for messages from the Extension Popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'EXECUTE_TRADE' && request.payload.exchange === 'Lighter') {
    executeDomTrade(request.payload);
    sendResponse({ success: true, status: 'Triggered DOM actions' });
  }
  return true; 
});

async function executeDomTrade({ asset, amount, side }) {
    console.log(`[Lighter] Attempting to auto-trade ${side} ${amount} of ${asset}`);
    
    // NOTE: Lighter.xyz DOM structure is different. 
    // You must inspect the actual Lighter OrderBook UI to find correct IDs.
    
    try {
        // Example logic for Lighter's UI
        
        // 1. Switch to Limit/Market Order tab
        // const orderTypeBtn = document.querySelector('button[data-testid="market-order-btn"]');
        // if(orderTypeBtn) orderTypeBtn.click();

        // 2. Input Amount (USDC)
        const amountInput = document.querySelector('input[name="amount"]');
        if(amountInput) {
            const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
            nativeInputValueSetter.call(amountInput, amount);
            amountInput.dispatchEvent(new Event('input', { bubbles: true }));
        }

        // 3. Click Buy/Sell Button
        // Lighter usually has color-coded buttons
        const btnSelector = side === 'LONG' ? 'button.bg-green-500' : 'button.bg-red-500';
        const actionBtn = document.querySelector(btnSelector);
        
        if(actionBtn) {
            actionBtn.click();
            // confirm modal if exists...
        }

    } catch(e) {
        console.error("Lighter DOM Automation Error:", e);
    }
}
