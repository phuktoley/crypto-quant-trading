/**
 * Backtesting Engine
 * Simulates trading strategies on historical data
 */

import type { Candle, StrategyType, StrategyParameters, BacktestResult, TradeRecord, Timeframe } from "@shared/types";
import { executeStrategy } from "./strategies";
import { nanoid } from "nanoid";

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

interface Position {
  side: "long" | "short";
  entryPrice: number;
  entryTime: number;
  quantity: number;
  stopLoss: number;
  takeProfit: number;
}

/**
 * Run backtest on historical candle data
 */
export function runBacktest(
  candles: Candle[],
  config: BacktestConfig
): BacktestResult {
  const {
    strategyType,
    strategyName,
    symbol,
    timeframe,
    initialCapital,
    leverage,
    stopLossPercent,
    takeProfitPercent,
    maxPositionSizePercent,
    tradingFeePercent,
    parameters,
  } = config;

  let capital = initialCapital;
  let position: Position | null = null;
  const trades: TradeRecord[] = [];
  const equityCurve: { timestamp: number; equity: number }[] = [];
  
  let maxEquity = initialCapital;
  let maxDrawdown = 0;
  let maxDrawdownPercent = 0;
  
  // Need at least 50 candles for indicator calculation
  const startIndex = Math.max(50, Math.floor(candles.length * 0.1));
  
  for (let i = startIndex; i < candles.length; i++) {
    const currentCandle = candles[i];
    const historicalCandles = candles.slice(0, i + 1);
    
    // Calculate current equity
    let currentEquity = capital;
    if (position) {
      const unrealizedPnL = calculatePnL(
        position.side,
        position.entryPrice,
        currentCandle.close,
        position.quantity,
        leverage
      );
      currentEquity = capital + unrealizedPnL;
    }
    
    // Track equity curve
    equityCurve.push({
      timestamp: currentCandle.timestamp,
      equity: currentEquity,
    });
    
    // Track max drawdown
    if (currentEquity > maxEquity) {
      maxEquity = currentEquity;
    }
    const drawdown = maxEquity - currentEquity;
    const drawdownPercent = (drawdown / maxEquity) * 100;
    if (drawdownPercent > maxDrawdownPercent) {
      maxDrawdown = drawdown;
      maxDrawdownPercent = drawdownPercent;
    }
    
    // Check stop loss / take profit for existing position
    if (position) {
      let shouldClose = false;
      let exitPrice = currentCandle.close;
      
      if (position.side === "long") {
        if (currentCandle.low <= position.stopLoss) {
          shouldClose = true;
          exitPrice = position.stopLoss;
        } else if (currentCandle.high >= position.takeProfit) {
          shouldClose = true;
          exitPrice = position.takeProfit;
        }
      } else {
        if (currentCandle.high >= position.stopLoss) {
          shouldClose = true;
          exitPrice = position.stopLoss;
        } else if (currentCandle.low <= position.takeProfit) {
          shouldClose = true;
          exitPrice = position.takeProfit;
        }
      }
      
      if (shouldClose) {
        const pnl = calculatePnL(
          position.side,
          position.entryPrice,
          exitPrice,
          position.quantity,
          leverage
        );
        const fees = position.quantity * exitPrice * (tradingFeePercent / 100) * 2; // Entry + exit fees
        const netPnl = pnl - fees;
        
        trades.push({
          id: nanoid(),
          entryTime: position.entryTime,
          exitTime: currentCandle.timestamp,
          entryPrice: position.entryPrice,
          exitPrice,
          side: position.side,
          quantity: position.quantity,
          pnl: netPnl,
          pnlPercent: (netPnl / (position.quantity * position.entryPrice)) * 100,
          fees,
        });
        
        capital += netPnl;
        position = null;
      }
    }
    
    // Generate signal and potentially open new position
    if (!position && i < candles.length - 1) {
      const { signal } = executeStrategy(strategyType, historicalCandles, parameters);
      
      if (signal.type !== "hold" && signal.confidence >= 50) {
        const positionSize = Math.min(
          capital * (maxPositionSizePercent / 100),
          capital * 0.95 // Never use more than 95% of capital
        );
        
        const quantity = (positionSize * leverage) / currentCandle.close;
        
        let stopLoss: number;
        let takeProfit: number;
        
        if (signal.type === "buy") {
          stopLoss = currentCandle.close * (1 - stopLossPercent / 100);
          takeProfit = currentCandle.close * (1 + takeProfitPercent / 100);
          position = {
            side: "long",
            entryPrice: currentCandle.close,
            entryTime: currentCandle.timestamp,
            quantity,
            stopLoss,
            takeProfit,
          };
        } else {
          stopLoss = currentCandle.close * (1 + stopLossPercent / 100);
          takeProfit = currentCandle.close * (1 - takeProfitPercent / 100);
          position = {
            side: "short",
            entryPrice: currentCandle.close,
            entryTime: currentCandle.timestamp,
            quantity,
            stopLoss,
            takeProfit,
          };
        }
      }
    }
  }
  
  // Close any remaining position at the end
  if (position) {
    const lastCandle = candles[candles.length - 1];
    const pnl = calculatePnL(
      position.side,
      position.entryPrice,
      lastCandle.close,
      position.quantity,
      leverage
    );
    const fees = position.quantity * lastCandle.close * (tradingFeePercent / 100) * 2;
    const netPnl = pnl - fees;
    
    trades.push({
      id: nanoid(),
      entryTime: position.entryTime,
      exitTime: lastCandle.timestamp,
      entryPrice: position.entryPrice,
      exitPrice: lastCandle.close,
      side: position.side,
      quantity: position.quantity,
      pnl: netPnl,
      pnlPercent: (netPnl / (position.quantity * position.entryPrice)) * 100,
      fees,
    });
    
    capital += netPnl;
  }
  
  // Calculate statistics
  const winningTrades = trades.filter(t => t.pnl > 0);
  const losingTrades = trades.filter(t => t.pnl <= 0);
  const totalReturn = capital - initialCapital;
  const totalReturnPercent = (totalReturn / initialCapital) * 100;
  const winRate = trades.length > 0 ? (winningTrades.length / trades.length) * 100 : 0;
  
  const averageWin = winningTrades.length > 0
    ? winningTrades.reduce((sum, t) => sum + t.pnl, 0) / winningTrades.length
    : 0;
  const averageLoss = losingTrades.length > 0
    ? Math.abs(losingTrades.reduce((sum, t) => sum + t.pnl, 0) / losingTrades.length)
    : 0;
  
  const profitFactor = averageLoss > 0
    ? (winningTrades.reduce((sum, t) => sum + t.pnl, 0)) / Math.abs(losingTrades.reduce((sum, t) => sum + t.pnl, 0) || 1)
    : winningTrades.length > 0 ? Infinity : 0;
  
  // Calculate Sharpe Ratio (simplified)
  const returns = equityCurve.map((e, i) => 
    i > 0 ? (e.equity - equityCurve[i - 1].equity) / equityCurve[i - 1].equity : 0
  ).slice(1);
  
  const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
  const stdReturn = Math.sqrt(
    returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length
  );
  const sharpeRatio = stdReturn > 0 ? (avgReturn / stdReturn) * Math.sqrt(252) : 0; // Annualized
  
  return {
    strategyName,
    symbol,
    timeframe,
    startDate: new Date(candles[startIndex].timestamp),
    endDate: new Date(candles[candles.length - 1].timestamp),
    initialCapital,
    finalCapital: capital,
    totalReturn,
    totalReturnPercent,
    maxDrawdown,
    maxDrawdownPercent,
    winRate,
    totalTrades: trades.length,
    winningTrades: winningTrades.length,
    losingTrades: losingTrades.length,
    sharpeRatio,
    profitFactor,
    averageWin,
    averageLoss,
    equityCurve,
    trades,
  };
}

/**
 * Calculate PnL for a position
 */
function calculatePnL(
  side: "long" | "short",
  entryPrice: number,
  exitPrice: number,
  quantity: number,
  leverage: number
): number {
  if (side === "long") {
    return (exitPrice - entryPrice) * quantity;
  } else {
    return (entryPrice - exitPrice) * quantity;
  }
}

/**
 * Generate sample historical data for testing
 */
export function generateSampleData(
  basePrice: number,
  numCandles: number,
  volatility: number = 0.02,
  trend: number = 0.0001
): Candle[] {
  const candles: Candle[] = [];
  let price = basePrice;
  const now = Date.now();
  const interval = 60 * 60 * 1000; // 1 hour
  
  for (let i = 0; i < numCandles; i++) {
    const timestamp = now - (numCandles - i) * interval;
    
    // Random walk with trend
    const change = (Math.random() - 0.5) * 2 * volatility + trend;
    price = price * (1 + change);
    
    const open = price;
    const high = price * (1 + Math.random() * volatility * 0.5);
    const low = price * (1 - Math.random() * volatility * 0.5);
    const close = low + Math.random() * (high - low);
    const volume = 1000000 + Math.random() * 5000000;
    
    candles.push({
      timestamp,
      open,
      high,
      low,
      close,
      volume,
    });
    
    price = close;
  }
  
  return candles;
}

/**
 * Compare multiple strategies
 */
export function compareStrategies(
  candles: Candle[],
  strategies: Array<{
    type: StrategyType;
    name: string;
    parameters: StrategyParameters;
  }>,
  baseConfig: Omit<BacktestConfig, "strategyType" | "strategyName" | "parameters">
): BacktestResult[] {
  return strategies.map(strategy => 
    runBacktest(candles, {
      ...baseConfig,
      strategyType: strategy.type,
      strategyName: strategy.name,
      parameters: strategy.parameters,
    })
  );
}
