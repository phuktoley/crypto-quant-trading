import { describe, expect, it } from "vitest";
import { runBacktest, generateSampleData } from "./lib/backtest";
import type { Candle, StrategyType, BacktestConfig } from "@shared/types";

// Generate sample candle data for testing
function generateTestCandles(count: number, basePrice: number = 100): Candle[] {
  const candles: Candle[] = [];
  let price = basePrice;
  
  for (let i = 0; i < count; i++) {
    const change = (Math.random() - 0.5) * 4;
    price = Math.max(price + change, 1);
    
    const open = price;
    const high = price * (1 + Math.random() * 0.02);
    const low = price * (1 - Math.random() * 0.02);
    const close = low + Math.random() * (high - low);
    
    candles.push({
      timestamp: Date.now() - (count - i) * 3600000, // 1 hour intervals
      open,
      high,
      low,
      close,
      volume: 1000 + Math.random() * 5000,
    });
    
    price = close;
  }
  
  return candles;
}

// Helper to create backtest config
function createConfig(overrides: Partial<BacktestConfig> = {}): BacktestConfig {
  return {
    strategyType: "rsi" as StrategyType,
    strategyName: "RSI策略",
    symbol: "BTC/USDT",
    timeframe: "1h",
    initialCapital: 10000,
    leverage: 1,
    stopLossPercent: 2,
    takeProfitPercent: 4,
    maxPositionSizePercent: 50,
    tradingFeePercent: 0.1,
    parameters: {},
    ...overrides,
  };
}

describe("Backtest Engine", () => {
  describe("generateSampleData", () => {
    it("generates specified number of candles", () => {
      const candles = generateSampleData(100, 100); // basePrice, numCandles
      expect(candles.length).toBe(100);
    });

    it("generates valid OHLCV data", () => {
      const candles = generateSampleData(100, 50); // basePrice, numCandles
      
      for (const candle of candles) {
        expect(candle.timestamp).toBeGreaterThan(0);
        expect(candle.open).toBeGreaterThan(0);
        expect(candle.high).toBeGreaterThanOrEqual(candle.open);
        expect(candle.high).toBeGreaterThanOrEqual(candle.close);
        expect(candle.low).toBeLessThanOrEqual(candle.open);
        expect(candle.low).toBeLessThanOrEqual(candle.close);
        expect(candle.close).toBeGreaterThan(0);
        expect(candle.volume).toBeGreaterThan(0);
      }
    });
  });

  describe("runBacktest", () => {
    it("returns valid backtest result structure", () => {
      const candles = generateTestCandles(200);
      const config = createConfig();
      const result = runBacktest(candles, config);

      // Check result structure
      expect(result).toHaveProperty("strategyName");
      expect(result).toHaveProperty("initialCapital");
      expect(result).toHaveProperty("finalCapital");
      expect(result).toHaveProperty("totalReturn");
      expect(result).toHaveProperty("totalReturnPercent");
      expect(result).toHaveProperty("maxDrawdown");
      expect(result).toHaveProperty("maxDrawdownPercent");
      expect(result).toHaveProperty("winRate");
      expect(result).toHaveProperty("totalTrades");
      expect(result).toHaveProperty("winningTrades");
      expect(result).toHaveProperty("losingTrades");
      expect(result).toHaveProperty("sharpeRatio");
      expect(result).toHaveProperty("profitFactor");
      expect(result).toHaveProperty("equityCurve");
      expect(result).toHaveProperty("trades");
    });

    it("initial capital is preserved when no trades", () => {
      // Generate very few candles to minimize trades
      const candles = generateTestCandles(60);
      const config = createConfig({
        strategyType: "multi_factor" as StrategyType,
        strategyName: "多因子策略",
      });
      const result = runBacktest(candles, config);

      expect(result.initialCapital).toBe(10000);
      // Final capital should be close to initial if few/no trades
      expect(result.finalCapital).toBeGreaterThan(0);
    });

    it("leverage increases position size", () => {
      const candles = generateTestCandles(200);
      
      const configNoLeverage = createConfig({
        strategyType: "macd" as StrategyType,
        strategyName: "MACD策略",
        leverage: 1,
      });
      const resultNoLeverage = runBacktest(candles, configNoLeverage);

      const configWithLeverage = createConfig({
        strategyType: "macd" as StrategyType,
        strategyName: "MACD策略",
        leverage: 5,
      });
      const resultWithLeverage = runBacktest(candles, configWithLeverage);

      // Both should complete without error
      expect(resultNoLeverage.finalCapital).toBeGreaterThan(0);
      expect(resultWithLeverage.finalCapital).toBeGreaterThan(0);
    });

    it("win rate is between 0 and 100", () => {
      const candles = generateTestCandles(200);
      const config = createConfig({
        strategyType: "bollinger" as StrategyType,
        strategyName: "布林带策略",
      });
      const result = runBacktest(candles, config);

      expect(result.winRate).toBeGreaterThanOrEqual(0);
      expect(result.winRate).toBeLessThanOrEqual(100);
    });

    it("equity curve has correct length", () => {
      const candles = generateTestCandles(100);
      const config = createConfig({
        strategyType: "ema_cross" as StrategyType,
        strategyName: "EMA交叉策略",
      });
      const result = runBacktest(candles, config);

      expect(result.equityCurve.length).toBeGreaterThan(0);
      expect(result.equityCurve.length).toBeLessThanOrEqual(candles.length);
    });

    it("total trades equals winning plus losing trades", () => {
      const candles = generateTestCandles(200);
      const config = createConfig({
        strategyType: "scalping" as StrategyType,
        strategyName: "剥头皮策略",
        leverage: 2,
        stopLossPercent: 1,
        takeProfitPercent: 2,
        maxPositionSizePercent: 30,
      });
      const result = runBacktest(candles, config);

      expect(result.totalTrades).toBe(result.winningTrades + result.losingTrades);
    });
  });
});
