import { Asset, Exchange, MarketPrice } from '../types';

// Initial base prices
const BASE_PRICES: Record<Asset, number> = {
  [Asset.BTC]: 64000,
  [Asset.ETH]: 3400,
  [Asset.SOL]: 145,
};

// Simulate slight price divergence between exchanges
export const getMarketPrices = (): MarketPrice[] => {
  return Object.values(Asset).map((asset) => {
    const base = BASE_PRICES[asset];
    // Random fluctuation
    const volatility = base * 0.0005; // 0.05% moves
    const vPrice = base + (Math.random() - 0.5) * volatility;
    // Lighter might be slightly different (arb opportunity/risk)
    const lPrice = vPrice + (Math.random() - 0.5) * (base * 0.0002); 

    // Update base for next tick drift
    BASE_PRICES[asset] = vPrice;

    return {
      asset,
      [Exchange.VARIATIONAL]: vPrice,
      [Exchange.LIGHTER]: lPrice,
    };
  });
};

export const simulateExecution = async (
  asset: Asset,
  amountUSD: number,
  exchange: Exchange,
  currentMarketPrice: number
): Promise<{ price: number; fees: number }> => {
  // Simulate network latency
  await new Promise((resolve) => setTimeout(resolve, 600 + Math.random() * 400));

  // Simulate slippage based on size (simplified)
  // Larger size = more slippage. 
  // Slippage is usually worse for the taker.
  const slippageRate = 0.0001 + (amountUSD / 1000000) * 0.001; 
  const slippage = currentMarketPrice * slippageRate * (Math.random() > 0.5 ? 1 : -1);
  
  const executedPrice = currentMarketPrice + slippage;
  
  // 0.05% fee
  const fees = amountUSD * 0.0005; 

  return { price: executedPrice, fees };
};