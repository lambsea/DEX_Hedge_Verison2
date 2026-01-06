import React, { useState } from 'react';
import { Asset, Exchange, Side, MarketPrice, TabConnectionState } from '../types';
import { ArrowRightLeft, Clock, DollarSign, ShieldAlert, Zap } from 'lucide-react';

interface TradingPanelProps {
  prices: MarketPrice[];
  onExecute: (asset: Asset, amount: number, durationMinutes: number) => void;
  isExecuting: boolean;
  connectionState: TabConnectionState;
}

export const TradingPanel: React.FC<TradingPanelProps> = ({ 
  prices, 
  onExecute, 
  isExecuting,
  connectionState
}) => {
  const [selectedAsset, setSelectedAsset] = useState<Asset>(Asset.ETH);
  const [amount, setAmount] = useState<string>('100');
  const [duration, setDuration] = useState<string>('60'); // Minutes
  const [slippageTol, setSlippageTol] = useState<string>('1.0');

  const isReady = connectionState.variational && connectionState.lighter;

  const currentPrice = prices.find(p => p.asset === selectedAsset);
  
  // Calculate spread (simplified arb check)
  const spread = currentPrice ? Math.abs(currentPrice[Exchange.VARIATIONAL] - currentPrice[Exchange.LIGHTER]) : 0;
  const spreadPercent = currentPrice ? (spread / currentPrice[Exchange.VARIATIONAL]) * 100 : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isReady) return;
    onExecute(selectedAsset, parseFloat(amount), parseFloat(duration));
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl relative overflow-hidden">
      {!isReady && (
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-slate-800 via-purple-500 to-slate-800 opacity-50"></div>
      )}
      
      <h2 className="text-lg font-semibold text-white mb-6 flex items-center justify-between">
        <span className="flex items-center">
            <ArrowRightLeft className="w-5 h-5 mr-2 text-purple-400" />
            New Hedge Position
        </span>
        {!isReady && (
            <span className="text-[10px] text-amber-400 bg-amber-500/10 px-2 py-1 rounded border border-amber-500/20 animate-pulse">
                Open Exchange Tabs
            </span>
        )}
      </h2>

      <form onSubmit={handleSubmit} className={`space-y-6 transition-opacity ${!isReady ? 'opacity-60' : ''}`}>
        {/* Asset Selection */}
        <div className="space-y-2">
          <label className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Asset Pair</label>
          <div className="grid grid-cols-3 gap-2">
            {Object.values(Asset).map((asset) => (
              <button
                key={asset}
                type="button"
                onClick={() => setSelectedAsset(asset)}
                className={`py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                  selectedAsset === asset
                    ? 'bg-purple-500/20 text-purple-400 border border-purple-500/50'
                    : 'bg-slate-800 text-slate-400 border border-transparent hover:bg-slate-700'
                }`}
              >
                {asset}
              </button>
            ))}
          </div>
          <div className="flex justify-between text-xs text-slate-500 font-mono mt-1 px-1">
             <span>Spread: {spread.toFixed(2)}</span>
             <span className={spreadPercent > 0.1 ? "text-emerald-400" : "text-slate-500"}>
               {spreadPercent.toFixed(3)}%
             </span>
          </div>
        </div>

        {/* Amount Input */}
        <div className="space-y-2">
          <label className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Total Size (USDC)</label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:border-purple-500 transition-colors font-mono"
              placeholder="0.00"
            />
          </div>
          <p className="text-[10px] text-slate-500 text-right">Takes {parseFloat(amount || '0')/2} USD position on each side</p>
        </div>

        {/* Strategy Settings */}
        <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
                <label className="text-xs uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Auto-Close (Min)
                </label>
                <input
                    type="number"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg py-3 px-4 text-white focus:outline-none focus:border-purple-500 font-mono text-sm"
                />
            </div>
            <div className="space-y-2">
                <label className="text-xs uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3" /> DOM Slippage %
                </label>
                <input
                    type="number"
                    step="0.1"
                    value={slippageTol}
                    onChange={(e) => setSlippageTol(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg py-3 px-4 text-white focus:outline-none focus:border-purple-500 font-mono text-sm"
                />
            </div>
        </div>

        {/* Execution Details */}
        <div className="bg-slate-950/50 rounded-lg p-4 border border-slate-800 space-y-2 text-xs font-mono">
            <div className="flex justify-between">
                <span className="text-slate-400">Variational (DOM Injection)</span>
                <span className="text-emerald-400">LONG</span>
            </div>
            <div className="flex justify-between">
                <span className="text-slate-400">Lighter (DOM Injection)</span>
                <span className="text-red-400">SHORT</span>
            </div>
        </div>
      </form>
      
      {!isReady ? (
          <div className="mt-6 p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-200 text-xs text-center">
            Please open both Variational and Lighter trading pages in this browser window to enable execution.
          </div>
      ) : (
          <button
            onClick={handleSubmit}
            disabled={isExecuting || !amount}
            className={`w-full mt-6 py-4 rounded-lg font-bold text-lg tracking-wide uppercase transition-all shadow-lg shadow-purple-900/20
                ${isExecuting 
                    ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
                    : 'bg-purple-600 hover:bg-purple-500 text-white hover:shadow-purple-500/20'
                }`}
            >
            {isExecuting ? (
                <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Injecting Orders...
                </span>
            ) : (
                <span className="flex items-center justify-center gap-2">
                    <Zap className="w-5 h-5 fill-current" />
                    Execute Hedge
                </span>
            )}
            </button>
      )}
    </div>
  );
};