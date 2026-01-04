import { describe, expect, it } from "vitest";
import { 
  calculateSMA, 
  calculateEMA, 
  calculateRSI, 
  calculateMACD, 
  calculateBollingerBands,
  calculateATR,
  calculateAllIndicators
} from "./lib/indicators";
import type { Candle } from "@shared/types";

// Generate sample candle data for testing
function generateTestCandles(count: number, basePrice: number = 100): Candle[] {
  const candles: Candle[] = [];
  let price = basePrice;
  
  for (let i = 0; i < count; i++) {
    // Add some randomness to simulate real price movement
    const change = (Math.random() - 0.5) * 4;
    price = Math.max(price + change, 1);
    
    const open = price;
    const high = price * (1 + Math.random() * 0.02);
    const low = price * (1 - Math.random() * 0.02);
    const close = low + Math.random() * (high - low);
    
    candles.push({
      timestamp: Date.now() - (count - i) * 60000,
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

describe("Technical Indicators", () => {
  describe("calculateSMA", () => {
    it("calculates simple moving average correctly", () => {
      const prices = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
      const smaArray = calculateSMA(prices, 5);
      
      // SMA returns an array, get the last value
      const lastSMA = smaArray[smaArray.length - 1];
      // SMA of last 5 values: (16+17+18+19+20)/5 = 18
      expect(lastSMA).toBeCloseTo(18, 2);
    });

    it("returns NaN for early values with insufficient data", () => {
      const prices = [10, 11, 12, 13, 14];
      const smaArray = calculateSMA(prices, 5);
      
      // First 4 values should be NaN
      expect(smaArray[0]).toBeNaN();
      expect(smaArray[1]).toBeNaN();
      expect(smaArray[2]).toBeNaN();
      expect(smaArray[3]).toBeNaN();
      // Last value should be valid
      expect(smaArray[4]).toBeCloseTo(12, 2);
    });
  });

  describe("calculateEMA", () => {
    it("calculates exponential moving average", () => {
      const prices = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
      const emaArray = calculateEMA(prices, 5);
      
      // Get the last EMA value
      const lastEMA = emaArray[emaArray.length - 1];
      // EMA should be a number close to recent prices
      expect(lastEMA).toBeGreaterThan(15);
      expect(lastEMA).toBeLessThan(21);
    });

    it("returns NaN for early values with insufficient data", () => {
      const prices = [10, 11, 12, 13, 14];
      const emaArray = calculateEMA(prices, 5);
      
      // First 4 values should be NaN
      expect(emaArray[0]).toBeNaN();
      expect(emaArray[3]).toBeNaN();
      // Last value should be valid
      expect(typeof emaArray[4]).toBe("number");
      expect(emaArray[4]).not.toBeNaN();
    });
  });

  describe("calculateRSI", () => {
    it("calculates RSI within valid range", () => {
      const candles = generateTestCandles(50);
      const closes = candles.map(c => c.close);
      const rsiArray = calculateRSI(closes, 14);
      
      // Get the last valid RSI value
      const lastRSI = rsiArray[rsiArray.length - 1];
      expect(lastRSI).toBeGreaterThanOrEqual(0);
      expect(lastRSI).toBeLessThanOrEqual(100);
    });

    it("returns NaN for early values", () => {
      const candles = generateTestCandles(20);
      const closes = candles.map(c => c.close);
      const rsiArray = calculateRSI(closes, 14);
      
      // First 14 values should be NaN
      expect(rsiArray[0]).toBeNaN();
      expect(rsiArray[13]).toBeNaN();
    });
  });

  describe("calculateMACD", () => {
    it("calculates MACD with macd, signal, and histogram arrays", () => {
      const candles = generateTestCandles(50);
      const closes = candles.map(c => c.close);
      const macd = calculateMACD(closes, 12, 26, 9);
      
      expect(macd).toHaveProperty("macd");
      expect(macd).toHaveProperty("signal");
      expect(macd).toHaveProperty("histogram");
      expect(Array.isArray(macd.macd)).toBe(true);
      expect(Array.isArray(macd.signal)).toBe(true);
      expect(Array.isArray(macd.histogram)).toBe(true);
    });

    it("histogram equals macd minus signal", () => {
      const candles = generateTestCandles(50);
      const closes = candles.map(c => c.close);
      const macd = calculateMACD(closes, 12, 26, 9);
      
      // Check last valid values
      const lastIdx = macd.histogram.length - 1;
      if (!isNaN(macd.histogram[lastIdx])) {
        expect(macd.histogram[lastIdx]).toBeCloseTo(macd.macd[lastIdx] - macd.signal[lastIdx], 5);
      }
    });
  });

  describe("calculateBollingerBands", () => {
    it("calculates upper, middle, and lower bands arrays", () => {
      const candles = generateTestCandles(50);
      const closes = candles.map(c => c.close);
      const bb = calculateBollingerBands(closes, 20, 2);
      
      expect(bb).toHaveProperty("upper");
      expect(bb).toHaveProperty("middle");
      expect(bb).toHaveProperty("lower");
      expect(Array.isArray(bb.upper)).toBe(true);
    });

    it("upper band is greater than middle, middle is greater than lower", () => {
      const candles = generateTestCandles(50);
      const closes = candles.map(c => c.close);
      const bb = calculateBollingerBands(closes, 20, 2);
      
      // Check last valid values
      const lastIdx = bb.upper.length - 1;
      expect(bb.upper[lastIdx]).toBeGreaterThan(bb.middle[lastIdx]);
      expect(bb.middle[lastIdx]).toBeGreaterThan(bb.lower[lastIdx]);
    });
  });

  describe("calculateATR", () => {
    it("calculates ATR as an array with positive values", () => {
      const candles = generateTestCandles(50);
      const atrArray = calculateATR(candles, 14);
      
      // Get the last valid ATR value
      const lastATR = atrArray[atrArray.length - 1];
      expect(lastATR).toBeGreaterThan(0);
    });
  });

  describe("calculateAllIndicators", () => {
    it("returns all indicators for sufficient data", () => {
      const candles = generateTestCandles(100);
      const indicators = calculateAllIndicators(candles, {
        rsiPeriod: 14,
        macdFast: 12,
        macdSlow: 26,
        macdSignal: 9,
        bbPeriod: 20,
        bbStdDev: 2,
        emaFast: 9,
        emaSlow: 21,
      });
      
      expect(indicators.length).toBeGreaterThan(0);
      
      const lastIndicator = indicators[indicators.length - 1];
      expect(lastIndicator).toHaveProperty("rsi");
      expect(lastIndicator).toHaveProperty("macd");
      expect(lastIndicator).toHaveProperty("bollingerBands");
      expect(lastIndicator).toHaveProperty("ema");
    });
  });
});
