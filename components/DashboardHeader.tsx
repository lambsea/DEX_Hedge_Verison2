import React from 'react';
import { Layers, Puzzle, ExternalLink, CheckCircle2, XCircle } from 'lucide-react';
import { TabConnectionState } from '../types';

interface DashboardHeaderProps {
  connectionState: TabConnectionState;
  onRefresh: () => void;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({ 
  connectionState, 
  onRefresh
}) => {
  const allConnected = connectionState.variational && connectionState.lighter;

  return (
    <header className="flex items-center justify-between px-6 py-4 bg-slate-900 border-b border-slate-800 sticky top-0 z-50">
      <div className="flex items-center space-x-3">
        <div className="bg-purple-500/10 p-2 rounded-lg border border-purple-500/20">
          <Layers className="w-6 h-6 text-purple-400" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-100 tracking-tight">HedgeMaster<span className="text-purple-400">Pro</span></h1>
          <div className="flex items-center space-x-2">
            <p className="text-xs text-slate-400 font-mono">EXTENSION MODE</p>
            <span className="bg-cyan-500/10 text-cyan-500 text-[10px] px-1.5 py-0.5 rounded border border-cyan-500/20 flex items-center gap-1">
               <Puzzle className="w-3 h-3" /> CHROME
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center space-x-6">
        {/* Connection Status Indicators */}
        <div className="flex items-center gap-4 bg-slate-950 px-4 py-2 rounded-lg border border-slate-800">
            <div className="flex items-center gap-2">
                {connectionState.variational ? <CheckCircle2 className="w-4 h-4 text-emerald-500"/> : <XCircle className="w-4 h-4 text-slate-600"/>}
                <span className={`text-xs font-bold ${connectionState.variational ? 'text-slate-200' : 'text-slate-600'}`}>Variational</span>
            </div>
            <div className="w-[1px] h-4 bg-slate-800"></div>
            <div className="flex items-center gap-2">
                {connectionState.lighter ? <CheckCircle2 className="w-4 h-4 text-emerald-500"/> : <XCircle className="w-4 h-4 text-slate-600"/>}
                <span className={`text-xs font-bold ${connectionState.lighter ? 'text-slate-200' : 'text-slate-600'}`}>Lighter</span>
            </div>
        </div>
        
        {!allConnected && (
            <button 
                onClick={onRefresh}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold py-2 px-4 rounded-full transition-all border border-slate-700 flex items-center gap-2"
            >
                <ExternalLink className="w-3 h-3" />
                Check Tabs
            </button>
        )}
      </div>
    </header>
  );
};