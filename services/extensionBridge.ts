import { Asset, Exchange, Side, TabConnectionState } from '../types';

declare const chrome: any;

// Helper to check if we are running in a Chrome Extension environment
const isExtension = () => {
  return typeof chrome !== 'undefined' && !!chrome.runtime && !!chrome.runtime.sendMessage;
};

export const checkTabsConnection = async (): Promise<TabConnectionState> => {
  if (!isExtension()) {
    // DEV MODE: Mock response for web preview
    return new Promise(resolve => {
      setTimeout(() => resolve({ variational: true, lighter: true }), 500);
    });
  }

  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: 'CHECK_CONNECTION' }, (response: any) => {
      resolve(response || { variational: false, lighter: false });
    });
  });
};

export const executeExtensionTrade = async (
  exchange: Exchange,
  asset: Asset,
  amount: number,
  side: Side
): Promise<{ success: boolean; txHash?: string; error?: string }> => {
  console.log(`[Extension] Requesting trade on ${exchange}: ${side} ${amount} ${asset}`);

  if (!isExtension()) {
    // DEV MODE: Mock execution
    return new Promise(resolve => setTimeout(() => resolve({ success: true, txHash: '0xMockTxHash...' }), 1500));
  }

  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ 
      type: 'EXECUTE_TRADE', 
      payload: { exchange, asset, amount, side } 
    }, (response: any) => {
      resolve(response);
    });
  });
};