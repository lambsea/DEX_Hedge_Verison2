import React, { useState, useEffect, useCallback } from 'react';
import { 
  LineChart, 
  Line, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { DashboardHeader } from './components/DashboardHeader';
import { TradingPanel } from './components/TradingPanel';
import { PositionCard } from './components/PositionCard';
import { 
  Exchange, 
  Asset, 
  Side, 
  MarketPrice, 
  HedgePosition, 
  PositionLeg,
  TradeHistoryItem,
  ChartData,
  TabConnectionState
} from './types';
import { getMarketPrices, simulateExecution } from './services/mockExchange';
import { checkTabsConnection, executeExtensionTrade } from './services/extensionBridge';
import { History, TrendingUp, AlertTriangle } from 'lucide-react';

const App: React.FC = () => {
  // Connection State (Tabs instead of Wallet)
  const [connectionState, setConnectionState] = useState<TabConnectionState>({ variational: false, lighter: false });

  // State
  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [positions, setPositions] = useState<HedgePosition[]>([]);
  const [history, setHistory] = useState<TradeHistoryItem[]>([]);
  const [isExecuting, setIsExecuting] = useState(false);
  const [pnlData, setPnlData] = useState<ChartData[]>([]);
  const [cumulativePnL, setCumulativePnL] = useState(0);

  // Check connection on load and periodically
  const checkConnection = useCallback(async () => {
    const status = await checkTabsConnection();
    setConnectionState(status);
  }, []);

  useEffect(() => {
    checkConnection();
    // Re-check every 5 seconds
    const interval = setInterval(checkConnection, 5000);
    return () => clearInterval(interval);
  }, [checkConnection]);

  // Price Feed (Simulation for UI)
  useEffect(() => {
    const tick = () => {
      const newPrices = getMarketPrices();
      setPrices(newPrices);
      updatePositions(newPrices);
    };

    tick(); 
    const interval = setInterval(tick, 1500); 
    return () => clearInterval(interval);
  }, []);

  const updatePositions = useCallback((currentPrices: MarketPrice[]) => {
    setPositions(prev => {
      return prev.map(pos => {
        const marketPrice = currentPrices.find(p => p.asset === pos.asset);
        if (!marketPrice) return pos;

        const newLegs = pos.legs.map(leg => {
          const currentPrice = marketPrice[leg.exchange];
          const quantity = leg.amount / leg.entryPrice;
          let pnl = 0;
          if (leg.side === Side.LONG) {
            pnl = (currentPrice - leg.entryPrice) * quantity;
          } else {
            pnl = (leg.entryPrice - currentPrice) * quantity;
          }
          const fundingCost = leg.amount * 0.00001; 
          
          return { ...leg, currentPrice, pnl: pnl - fundingCost };
        }) as [PositionLeg, PositionLeg];

        const totalPnL = newLegs.reduce((acc, leg) => acc + leg.pnl - leg.fees, 0);

        return { ...pos, legs: newLegs, totalPnL };
      });
    });
  }, []);

  // Auto-close check
  useEffect(() => {
    const checkAutoClose = () => {
      const now = Date.now();
      const expiredPositions = positions.filter(p => 
        p.durationSeconds > 0 && (now - p.openTimestamp) / 1000 >= p.durationSeconds
      );

      expiredPositions.forEach(p => closePosition(p.id));
    };

    const interval = setInterval(checkAutoClose, 1000);
    return () => clearInterval(interval);
  }, [positions]);

  // Handle Order Execution via Extension DOM Injection
  const executeHedge = async (asset: Asset, amount: number, durationMinutes: number) => {
    setIsExecuting(true);
    const marketPrice = prices.find(p => p.asset === asset);
    
    if (!marketPrice) {
      setIsExecuting(false);
      return;
    }

    try {
      const legAmount = amount / 2;

      // 1. Send Message to Variational Content Script
      const varResult = await executeExtensionTrade(Exchange.VARIATIONAL, asset, legAmount, Side.LONG);
      
      // 2. Send Message to Lighter Content Script
      const lighterResult = await executeExtensionTrade(Exchange.LIGHTER, asset, legAmount, Side.SHORT);

      // In a real extension, we would wait for actual confirmation from the DOM observer.
      // Here we use the simulation service for the numbers, but the trigger was the "extension call" above.
      
      const [longExec, shortExec] = await Promise.all([
        simulateExecution(asset, legAmount, Exchange.VARIATIONAL, marketPrice[Exchange.VARIATIONAL]),
        simulateExecution(asset, legAmount, Exchange.LIGHTER, marketPrice[Exchange.LIGHTER])
      ]);

      const longLeg: PositionLeg = {
        exchange: Exchange.VARIATIONAL,
        side: Side.LONG,
        entryPrice: longExec.price,
        currentPrice: longExec.price,
        amount: legAmount,
        pnl: -longExec.fees, 
        fees: longExec.fees
      };

      const shortLeg: PositionLeg = {
        exchange: Exchange.LIGHTER,
        side: Side.SHORT,
        entryPrice: shortExec.price,
        currentPrice: shortExec.price,
        amount: legAmount,
        pnl: -shortExec.fees,
        fees: shortExec.fees
      };

      const newPosition: HedgePosition = {
        id: crypto.randomUUID(),
        asset,
        legs: [longLeg, shortLeg],
        totalPnL: -(longExec.fees + shortExec.fees),
        openTimestamp: Date.now(),
        durationSeconds: durationMinutes * 60,
        status: 'OPEN'
      };

      setPositions(prev => [newPosition, ...prev]);

    } catch (error) {
      console.error("Execution failed", error);
      alert("Extension script failed to execute trade on one or both exchanges.");
    } finally {
      setIsExecuting(false);
    }
  };

  const closePosition = (id: string) => {
    setPositions(prev => {
      const target = prev.find(p => p.id === id);
      if (!target) return prev;

      // In real extension: Send CLOSE_TRADE message to content scripts
      console.log("Extension closing position:", id);

      // Add to history
      const historyItem: TradeHistoryItem = {
        id: target.id,
        timestamp: Date.now(),
        asset: target.asset,
        size: target.legs[0].amount + target.legs[1].amount,
        pnl: target.totalPnL,
        duration: (Date.now() - target.openTimestamp) / 1000,
        slippage: 0.05 
      };

      setHistory(h => [historyItem, ...h]);
      
      const newTotal = cumulativePnL + target.totalPnL;
      setCumulativePnL(newTotal);
      setPnlData(d => {
        const newData = [...d, { 
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit'}), 
          pnl: newTotal 
        }];
        return newData.slice(-20); 
      });

      return prev.filter(p => p.id !== id);
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans pb-20">
      
      {/* Simulation Banner */}
      <div className="bg-purple-500/10 border-b border-purple-500/20 px-4 py-2 text-center text-xs font-semibold text-purple-400 flex justify-center items-center gap-2">
        <AlertTriangle className="w-3 h-3" />
        CHROME EXTENSION MODE: This UI is designed to run as a side-panel or popup.
      </div>

      <DashboardHeader 
        connectionState={connectionState}
        onRefresh={checkConnection}
      />

      <main className="container mx-auto px-4 pt-6 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* LEFT COLUMN: Controls (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            <TradingPanel 
              prices={prices} 
              onExecute={executeHedge} 
              isExecuting={isExecuting}
              connectionState={connectionState}
            />
            
            {/* Quick Stats Panel */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" /> Performance
              </h3>
              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={pnlData.length > 0 ? pnlData : [{time: 'Now', pnl: 0}]}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }}
                      itemStyle={{ color: '#c084fc' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="pnl" 
                      stroke="#c084fc" 
                      strokeWidth={2} 
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-between mt-2 text-sm">
                <span className="text-slate-500">Realized PnL</span>
                <span className={`font-mono font-bold ${cumulativePnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {cumulativePnL >= 0 ? '+' : ''}{cumulativePnL.toFixed(2)} USD
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Active Positions & History (8 cols) */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Active Positions Section */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                  Active Positions
                  <span className="ml-2 bg-slate-800 text-slate-400 text-xs px-2 py-0.5 rounded-full border border-slate-700">
                    {positions.length}
                  </span>
                </h2>
              </div>
              
              {positions.length === 0 ? (
                <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-12 text-center text-slate-500 border-dashed">
                  No active hedges. Open the Variational and Lighter tabs to enable trading.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {positions.map(pos => (
                    <PositionCard key={pos.id} position={pos} onClose={closePosition} />
                  ))}
                </div>
              )}
            </div>

            {/* History Table */}
            <div>
               <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                 <History className="w-5 h-5 text-slate-400" />
                 Trade History
               </h2>
               <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
                 <div className="overflow-x-auto">
                   <table className="w-full text-left text-sm">
                     <thead className="bg-slate-950 text-slate-400 uppercase font-semibold text-xs border-b border-slate-800">
                       <tr>
                         <th className="px-6 py-4">Time</th>
                         <th className="px-6 py-4">Asset</th>
                         <th className="px-6 py-4">Size</th>
                         <th className="px-6 py-4">Duration</th>
                         <th className="px-6 py-4 text-right">Realized PnL</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-800">
                       {history.length === 0 ? (
                         <tr>
                           <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                             No closed trades yet.
                           </td>
                         </tr>
                       ) : (
                         history.map((item) => (
                           <tr key={item.id} className="hover:bg-slate-800/50 transition-colors">
                             <td className="px-6 py-4 text-slate-300 font-mono">
                               {new Date(item.timestamp).toLocaleTimeString()}
                             </td>
                             <td className="px-6 py-4 font-bold text-white">{item.asset}</td>
                             <td className="px-6 py-4 text-slate-300 font-mono">${item.size.toLocaleString()}</td>
                             <td className="px-6 py-4 text-slate-400 font-mono">
                               {(item.duration / 60).toFixed(1)}m
                             </td>
                             <td className={`px-6 py-4 text-right font-mono font-bold ${item.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                               {item.pnl >= 0 ? '+' : ''}{item.pnl.toFixed(2)}
                             </td>
                           </tr>
                         ))
                       )}
                     </tbody>
                   </table>
                 </div>
               </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
};

export default App;