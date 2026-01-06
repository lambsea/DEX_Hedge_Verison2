export enum Exchange {
  VARIATIONAL = 'Variational',
  LIGHTER = 'Lighter'
}

export enum Asset {
  BTC = 'BTC-PERP',
  ETH = 'ETH-PERP',
  SOL = 'SOL-PERP'
}

export enum Side {
  LONG = 'LONG',
  SHORT = 'SHORT'
}

export interface MarketPrice {
  asset: Asset;
  [Exchange.VARIATIONAL]: number;
  [Exchange.LIGHTER]: number;
}

export interface PositionLeg {
  exchange: Exchange;
  side: Side;
  entryPrice: number;
  currentPrice: number;
  amount: number; // in USD
  pnl: number;
  fees: number;
}

export interface HedgePosition {
  id: string;
  asset: Asset;
  legs: [PositionLeg, PositionLeg];
  totalPnL: number;
  openTimestamp: number;
  durationSeconds: number; // 0 if manual close only
  status: 'OPEN' | 'CLOSED';
}

export interface TradeHistoryItem {
  id: string;
  timestamp: number;
  asset: Asset;
  size: number;
  pnl: number;
  duration: number; // seconds held
  slippage: number; // percentage
}

export interface ChartData {
  time: string;
  pnl: number;
}

// --- Extension Specific Types ---

export type ConnectionStatus = 'DISCONNECTED' | 'CONNECTED' | 'MISSING_TABS';

export interface ExtensionMessage {
  type: 'CHECK_CONNECTION' | 'EXECUTE_TRADE' | 'GET_PRICES';
  payload?: any;
}

export interface TradeRequest {
  asset: Asset;
  amount: number;
  side: Side;
}

export interface TabConnectionState {
  variational: boolean;
  lighter: boolean;
}