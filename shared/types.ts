/**
 * Unified type exports
 * Import shared types from this single entry point.
 */

export type * from "../drizzle/schema";
export * from "./_core/errors";


/**
 * CryptoQuant Pro - Shared Types
 */

// Candlestick/OHLCV data
export interface Candle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// Technical indicator results
export interface TechnicalIndicators {
  rsi?: number;
  macd?: {
    value: number;
    signal: number;
    histogram: number;
  };
  bollingerBands?: {
    upper: number;
    middle: number;
    lower: number;
  };
  ema?: {
    fast: number;
    slow: number;
  };
  sma?: {
    short: number;
    long: number;
  };
  atr?: number;
  volume?: number;
  volumeMA?: number;
}

// Trading signal
export interface TradingSignal {
  type: "buy" | "sell" | "hold";
  strength: "weak" | "moderate" | "strong";
  price: number;
  suggestedEntry?: number;
  suggestedStopLoss?: number;
  suggestedTakeProfit?: number;
  confidence: number;
  indicators: TechnicalIndicators;
  reasoning: string;
  timestamp: number;
}

// Strategy types
export type StrategyType = 
  | "rsi" 
  | "macd" 
  | "bollinger" 
  | "ema_cross" 
  | "scalping" 
  | "trend_following" 
  | "momentum" 
  | "breakout" 
  | "multi_factor";

// Timeframe options
export type Timeframe = "1m" | "5m" | "15m" | "1h" | "4h" | "1d";

// Risk level
export type RiskLevel = "conservative" | "moderate" | "aggressive";

// Backtest result summary
export interface BacktestResult {
  strategyName: string;
  symbol: string;
  timeframe: Timeframe;
  startDate: Date;
  endDate: Date;
  initialCapital: number;
  finalCapital: number;
  totalReturn: number;
  totalReturnPercent: number;
  maxDrawdown: number;
  maxDrawdownPercent: number;
  winRate: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  sharpeRatio: number;
  profitFactor: number;
  averageWin: number;
  averageLoss: number;
  equityCurve: { timestamp: number; equity: number }[];
  trades: TradeRecord[];
}

// Individual trade record
export interface TradeRecord {
  id: string;
  entryTime: number;
  exitTime: number;
  entryPrice: number;
  exitPrice: number;
  side: "long" | "short";
  quantity: number;
  pnl: number;
  pnlPercent: number;
  fees: number;
}

// Market overview data
export interface MarketOverview {
  symbol: string;
  price: number;
  change24h: number;
  changePercent24h: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  marketCap?: number;
}

// Strategy configuration
export interface StrategyConfig {
  name: string;
  type: StrategyType;
  timeframe: Timeframe;
  symbol: string;
  leverage: number;
  stopLossPercent: number;
  takeProfitPercent: number;
  maxPositionSize: number;
  parameters: StrategyParameters;
}

// Strategy parameters
export interface StrategyParameters {
  // RSI
  rsiPeriod?: number;
  rsiOverbought?: number;
  rsiOversold?: number;
  // MACD
  macdFast?: number;
  macdSlow?: number;
  macdSignal?: number;
  // Bollinger Bands
  bbPeriod?: number;
  bbStdDev?: number;
  // EMA
  emaFast?: number;
  emaSlow?: number;
  // Multi-factor weights
  priceWeight?: number;
  volumeWeight?: number;
  volatilityWeight?: number;
  momentumWeight?: number;
}

// Backtest configuration
export interface BacktestConfig {
  strategyType: StrategyType;
  strategyName: string;
  symbol: string;
  timeframe: Timeframe;
  initialCapital: number;
  leverage: number;
  stopLossPercent: number;
  takeProfitPercent: number;
  maxPositionSizePercent: number;
  tradingFeePercent: number;
  parameters: StrategyParameters;
}

// Risk management settings
export interface RiskSettings {
  maxLeverage: number;
  maxPositionSizePercent: number;
  maxDailyLossPercent: number;
  defaultStopLossPercent: number;
  defaultTakeProfitPercent: number;
  trailingStopEnabled: boolean;
  trailingStopPercent?: number;
}

// Supported trading pairs
export const SUPPORTED_SYMBOLS = [
  "BTC/USDT",
  "ETH/USDT",
  "BNB/USDT",
  "SOL/USDT",
  "XRP/USDT",
  "ADA/USDT",
  "DOGE/USDT",
  "AVAX/USDT",
  "DOT/USDT",
  "LINK/USDT",
] as const;

export type SupportedSymbol = typeof SUPPORTED_SYMBOLS[number];

// Default strategy parameters
export const DEFAULT_STRATEGY_PARAMS: Record<StrategyType, StrategyParameters> = {
  rsi: {
    rsiPeriod: 14,
    rsiOverbought: 70,
    rsiOversold: 30,
  },
  macd: {
    macdFast: 12,
    macdSlow: 26,
    macdSignal: 9,
  },
  bollinger: {
    bbPeriod: 20,
    bbStdDev: 2,
  },
  ema_cross: {
    emaFast: 9,
    emaSlow: 21,
  },
  scalping: {
    rsiPeriod: 7,
    rsiOverbought: 80,
    rsiOversold: 20,
    emaFast: 5,
    emaSlow: 13,
  },
  trend_following: {
    emaFast: 20,
    emaSlow: 50,
    macdFast: 12,
    macdSlow: 26,
    macdSignal: 9,
  },
  momentum: {
    rsiPeriod: 14,
    macdFast: 12,
    macdSlow: 26,
    macdSignal: 9,
  },
  breakout: {
    bbPeriod: 20,
    bbStdDev: 2,
    rsiPeriod: 14,
  },
  multi_factor: {
    rsiPeriod: 14,
    macdFast: 12,
    macdSlow: 26,
    macdSignal: 9,
    bbPeriod: 20,
    bbStdDev: 2,
    emaFast: 9,
    emaSlow: 21,
    priceWeight: 0.3,
    volumeWeight: 0.2,
    volatilityWeight: 0.2,
    momentumWeight: 0.3,
  },
};


// Strategy display names
export const STRATEGY_NAMES: Record<StrategyType, string> = {
  rsi: "RSI策略",
  macd: "MACD策略",
  bollinger: "布林带策略",
  ema_cross: "EMA交叉策略",
  scalping: "剥头皮策略",
  trend_following: "趋势跟踪策略",
  momentum: "动量交易策略",
  breakout: "突破交易策略",
  multi_factor: "多因子策略",
};

// Timeframe display names
export const TIMEFRAME_NAMES: Record<Timeframe, string> = {
  "1m": "1分钟",
  "5m": "5分钟",
  "15m": "15分钟",
  "1h": "1小时",
  "4h": "4小时",
  "1d": "1天",
};
