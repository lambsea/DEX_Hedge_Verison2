import React, { useEffect, useState } from 'react';
import { HedgePosition, Side, Exchange } from '../types';
import { Timer, TrendingUp, TrendingDown, XCircle } from 'lucide-react';

interface PositionCardProps {
  position: HedgePosition;
  onClose: (id: string) => void;
}

export const PositionCard: React.FC<PositionCardProps> = ({ position, onClose }) => {
  const [timeLeft, setTimeLeft] = useState<number>(0);

  useEffect(() => {
    if (position.durationSeconds === 0) return;

    const calculateTimeLeft = () => {
      const elapsed = (Date.now() - position.openTimestamp) / 1000;
      const remaining = Math.max(0, position.durationSeconds - elapsed);
      setTimeLeft(remaining);
      
      // Note: Actual auto-close logic is handled in App.tsx to ensure central state management,
      // this local state is just for the countdown UI.
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(interval);
  }, [position.openTimestamp, position.durationSeconds]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const isProfitable = position.totalPnL >= 0;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden group hover:border-slate-700 transition-colors">
      {/* Background Gradient for PnL */}
      <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-transparent to-${isProfitable ? 'emerald' : 'rose'}-500/10 rounded-bl-full pointer-events-none`}></div>

      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-white">{position.asset}</h3>
            <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded border border-slate-700">HEDGE</span>
          </div>
          <p className="text-xs text-slate-500 font-mono mt-1">ID: {position.id.slice(0, 8)}</p>
        </div>
        <div className="text-right">
          <div className={`text-xl font-mono font-bold ${isProfitable ? 'text-emerald-400' : 'text-rose-400'}`}>
            {isProfitable ? '+' : ''}{position.totalPnL.toFixed(2)} USD
          </div>
          {position.durationSeconds > 0 && (
            <div className="flex items-center justify-end gap-1 text-xs text-orange-400 font-mono mt-1">
              <Timer className="w-3 h-3" />
              <span>{formatTime(timeLeft)}</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        {position.legs.map((leg, idx) => (
          <div key={idx} className="bg-slate-950/50 rounded p-3 border border-slate-800">
             <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-semibold text-slate-400 uppercase">{leg.exchange}</span>
                <span className={`text-xs font-bold px-1.5 rounded ${leg.side === Side.LONG ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                    {leg.side}
                </span>
             </div>
             <div className="space-y-1">
                 <div className="flex justify-between text-xs text-slate-500">
                    <span>Entry</span>
                    <span className="font-mono text-slate-300">{leg.entryPrice.toFixed(2)}</span>
                 </div>
                 <div className="flex justify-between text-xs text-slate-500">
                    <span>Mark</span>
                    <span className="font-mono text-slate-300">{leg.currentPrice.toFixed(2)}</span>
                 </div>
                 <div className="flex justify-between text-xs pt-2 border-t border-slate-800 mt-2">
                    <span>PnL</span>
                    <span className={`font-mono ${leg.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {leg.pnl >= 0 ? '+' : ''}{leg.pnl.toFixed(2)}
                    </span>
                 </div>
             </div>
          </div>
        ))}
      </div>

      <button
        onClick={() => onClose(position.id)}
        className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium rounded-lg border border-slate-700 hover:border-slate-600 transition-all flex items-center justify-center gap-2"
      >
        <XCircle className="w-4 h-4" />
        Close Position
      </button>
    </div>
  );
};