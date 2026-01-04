import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, json, boolean } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  riskLevel: mysqlEnum("riskLevel", ["conservative", "moderate", "aggressive"]).default("moderate"),
  defaultLeverage: int("defaultLeverage").default(3),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Strategy configurations - stores user-defined trading strategies
 */
export const strategies = mysqlTable("strategies", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  strategyType: mysqlEnum("strategyType", [
    "rsi", "macd", "bollinger", "ema_cross", "scalping", 
    "trend_following", "momentum", "breakout", "multi_factor"
  ]).notNull(),
  timeframe: mysqlEnum("timeframe", ["1m", "5m", "15m", "1h", "4h", "1d"]).notNull(),
  symbol: varchar("symbol", { length: 20 }).notNull().default("BTC/USDT"),
  parameters: json("parameters").$type<StrategyParameters>(),
  leverage: int("leverage").default(1),
  stopLossPercent: decimal("stopLossPercent", { precision: 5, scale: 2 }).default("2.00"),
  takeProfitPercent: decimal("takeProfitPercent", { precision: 5, scale: 2 }).default("4.00"),
  maxPositionSize: decimal("maxPositionSize", { precision: 10, scale: 2 }).default("1000.00"),
  isActive: boolean("isActive").default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Strategy = typeof strategies.$inferSelect;
export type InsertStrategy = typeof strategies.$inferInsert;

/**
 * Strategy parameters type definition
 */
export interface StrategyParameters {
  // RSI parameters
  rsiPeriod?: number;
  rsiOverbought?: number;
  rsiOversold?: number;
  // MACD parameters
  macdFast?: number;
  macdSlow?: number;
  macdSignal?: number;
  // Bollinger Bands parameters
  bbPeriod?: number;
  bbStdDev?: number;
  // EMA parameters
  emaFast?: number;
  emaSlow?: number;
  // Multi-factor weights
  priceWeight?: number;
  volumeWeight?: number;
  volatilityWeight?: number;
  momentumWeight?: number;
}

/**
 * Backtest records - stores results of strategy backtests
 */
export const backtests = mysqlTable("backtests", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  strategyId: int("strategyId").notNull(),
  symbol: varchar("symbol", { length: 20 }).notNull(),
  timeframe: varchar("timeframe", { length: 10 }).notNull(),
  startDate: timestamp("startDate").notNull(),
  endDate: timestamp("endDate").notNull(),
  initialCapital: decimal("initialCapital", { precision: 15, scale: 2 }).notNull(),
  finalCapital: decimal("finalCapital", { precision: 15, scale: 2 }).notNull(),
  totalReturn: decimal("totalReturn", { precision: 10, scale: 4 }),
  maxDrawdown: decimal("maxDrawdown", { precision: 10, scale: 4 }),
  winRate: decimal("winRate", { precision: 5, scale: 2 }),
  totalTrades: int("totalTrades").default(0),
  winningTrades: int("winningTrades").default(0),
  losingTrades: int("losingTrades").default(0),
  sharpeRatio: decimal("sharpeRatio", { precision: 6, scale: 3 }),
  profitFactor: decimal("profitFactor", { precision: 6, scale: 3 }),
  equityCurve: json("equityCurve").$type<number[]>(),
  trades: json("trades").$type<BacktestTrade[]>(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Backtest = typeof backtests.$inferSelect;
export type InsertBacktest = typeof backtests.$inferInsert;

export interface BacktestTrade {
  entryTime: string;
  exitTime: string;
  entryPrice: number;
  exitPrice: number;
  side: "long" | "short";
  quantity: number;
  pnl: number;
  pnlPercent: number;
}

/**
 * Trading signals - stores generated buy/sell signals
 */
export const signals = mysqlTable("signals", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"),
  strategyId: int("strategyId"),
  symbol: varchar("symbol", { length: 20 }).notNull(),
  signalType: mysqlEnum("signalType", ["buy", "sell", "hold"]).notNull(),
  strength: mysqlEnum("strength", ["weak", "moderate", "strong"]).default("moderate"),
  price: decimal("price", { precision: 20, scale: 8 }).notNull(),
  suggestedEntry: decimal("suggestedEntry", { precision: 20, scale: 8 }),
  suggestedStopLoss: decimal("suggestedStopLoss", { precision: 20, scale: 8 }),
  suggestedTakeProfit: decimal("suggestedTakeProfit", { precision: 20, scale: 8 }),
  confidence: decimal("confidence", { precision: 5, scale: 2 }),
  indicators: json("indicators").$type<SignalIndicators>(),
  reasoning: text("reasoning"),
  expiresAt: timestamp("expiresAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Signal = typeof signals.$inferSelect;
export type InsertSignal = typeof signals.$inferInsert;

export interface SignalIndicators {
  rsi?: number;
  macd?: { value: number; signal: number; histogram: number };
  bollingerBands?: { upper: number; middle: number; lower: number };
  ema?: { fast: number; slow: number };
  volume?: number;
  volatility?: number;
}

/**
 * Trade history - records of actual or simulated trades
 */
export const tradeHistory = mysqlTable("tradeHistory", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  strategyId: int("strategyId"),
  signalId: int("signalId"),
  symbol: varchar("symbol", { length: 20 }).notNull(),
  side: mysqlEnum("side", ["long", "short"]).notNull(),
  entryPrice: decimal("entryPrice", { precision: 20, scale: 8 }).notNull(),
  exitPrice: decimal("exitPrice", { precision: 20, scale: 8 }),
  quantity: decimal("quantity", { precision: 20, scale: 8 }).notNull(),
  leverage: int("leverage").default(1),
  stopLoss: decimal("stopLoss", { precision: 20, scale: 8 }),
  takeProfit: decimal("takeProfit", { precision: 20, scale: 8 }),
  pnl: decimal("pnl", { precision: 15, scale: 2 }),
  pnlPercent: decimal("pnlPercent", { precision: 10, scale: 4 }),
  fees: decimal("fees", { precision: 10, scale: 4 }),
  status: mysqlEnum("status", ["open", "closed", "cancelled"]).default("open"),
  isSimulated: boolean("isSimulated").default(true),
  entryTime: timestamp("entryTime").defaultNow().notNull(),
  exitTime: timestamp("exitTime"),
  notes: text("notes"),
});

export type TradeHistory = typeof tradeHistory.$inferSelect;
export type InsertTradeHistory = typeof tradeHistory.$inferInsert;

/**
 * Market data cache - stores historical price data for faster backtesting
 */
export const marketDataCache = mysqlTable("marketDataCache", {
  id: int("id").autoincrement().primaryKey(),
  symbol: varchar("symbol", { length: 20 }).notNull(),
  timeframe: varchar("timeframe", { length: 10 }).notNull(),
  timestamp: timestamp("timestamp").notNull(),
  open: decimal("open", { precision: 20, scale: 8 }).notNull(),
  high: decimal("high", { precision: 20, scale: 8 }).notNull(),
  low: decimal("low", { precision: 20, scale: 8 }).notNull(),
  close: decimal("close", { precision: 20, scale: 8 }).notNull(),
  volume: decimal("volume", { precision: 25, scale: 8 }).notNull(),
});

export type MarketData = typeof marketDataCache.$inferSelect;
export type InsertMarketData = typeof marketDataCache.$inferInsert;
