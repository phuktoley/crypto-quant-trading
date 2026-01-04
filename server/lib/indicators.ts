/**
 * Technical Indicators Calculation Engine
 * Implements RSI, MACD, Bollinger Bands, EMA, SMA, ATR
 */

import type { Candle, TechnicalIndicators } from "@shared/types";

/**
 * Calculate Simple Moving Average (SMA)
 */
export function calculateSMA(data: number[], period: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else {
      const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      result.push(sum / period);
    }
  }
  return result;
}

/**
 * Calculate Exponential Moving Average (EMA)
 */
export function calculateEMA(data: number[], period: number): number[] {
  const result: number[] = [];
  const multiplier = 2 / (period + 1);
  
  // First EMA is SMA
  let ema = data.slice(0, period).reduce((a, b) => a + b, 0) / period;
  
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else if (i === period - 1) {
      result.push(ema);
    } else {
      ema = (data[i] - ema) * multiplier + ema;
      result.push(ema);
    }
  }
  return result;
}

/**
 * Calculate Relative Strength Index (RSI)
 */
export function calculateRSI(closes: number[], period: number = 14): number[] {
  const result: number[] = [];
  const gains: number[] = [];
  const losses: number[] = [];
  
  // Calculate price changes
  for (let i = 1; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1];
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? Math.abs(change) : 0);
  }
  
  // First RSI value needs 'period' data points
  for (let i = 0; i < period; i++) {
    result.push(NaN);
  }
  
  // Calculate first average gain/loss
  let avgGain = gains.slice(0, period).reduce((a, b) => a + b, 0) / period;
  let avgLoss = losses.slice(0, period).reduce((a, b) => a + b, 0) / period;
  
  // First RSI
  let rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
  result.push(100 - (100 / (1 + rs)));
  
  // Subsequent RSI values using smoothed averages
  for (let i = period; i < gains.length; i++) {
    avgGain = (avgGain * (period - 1) + gains[i]) / period;
    avgLoss = (avgLoss * (period - 1) + losses[i]) / period;
    rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    result.push(100 - (100 / (1 + rs)));
  }
  
  return result;
}

/**
 * Calculate MACD (Moving Average Convergence Divergence)
 */
export function calculateMACD(
  closes: number[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): { macd: number[]; signal: number[]; histogram: number[] } {
  const fastEMA = calculateEMA(closes, fastPeriod);
  const slowEMA = calculateEMA(closes, slowPeriod);
  
  // MACD Line = Fast EMA - Slow EMA
  const macdLine: number[] = fastEMA.map((fast, i) => fast - slowEMA[i]);
  
  // Signal Line = EMA of MACD Line
  const validMacd = macdLine.filter(v => !isNaN(v));
  const signalEMA = calculateEMA(validMacd, signalPeriod);
  
  // Pad signal line to match original length
  const signalLine: number[] = [];
  let signalIndex = 0;
  for (let i = 0; i < macdLine.length; i++) {
    if (isNaN(macdLine[i])) {
      signalLine.push(NaN);
    } else {
      signalLine.push(signalEMA[signalIndex] || NaN);
      signalIndex++;
    }
  }
  
  // Histogram = MACD Line - Signal Line
  const histogram: number[] = macdLine.map((macd, i) => macd - signalLine[i]);
  
  return { macd: macdLine, signal: signalLine, histogram };
}

/**
 * Calculate Bollinger Bands
 */
export function calculateBollingerBands(
  closes: number[],
  period: number = 20,
  stdDev: number = 2
): { upper: number[]; middle: number[]; lower: number[] } {
  const middle = calculateSMA(closes, period);
  const upper: number[] = [];
  const lower: number[] = [];
  
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1) {
      upper.push(NaN);
      lower.push(NaN);
    } else {
      const slice = closes.slice(i - period + 1, i + 1);
      const mean = middle[i];
      const variance = slice.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / period;
      const std = Math.sqrt(variance);
      upper.push(mean + stdDev * std);
      lower.push(mean - stdDev * std);
    }
  }
  
  return { upper, middle, lower };
}

/**
 * Calculate Average True Range (ATR)
 */
export function calculateATR(candles: Candle[], period: number = 14): number[] {
  const trueRanges: number[] = [];
  
  for (let i = 0; i < candles.length; i++) {
    if (i === 0) {
      trueRanges.push(candles[i].high - candles[i].low);
    } else {
      const tr = Math.max(
        candles[i].high - candles[i].low,
        Math.abs(candles[i].high - candles[i - 1].close),
        Math.abs(candles[i].low - candles[i - 1].close)
      );
      trueRanges.push(tr);
    }
  }
  
  return calculateEMA(trueRanges, period);
}

/**
 * Calculate Volume Moving Average
 */
export function calculateVolumeMA(volumes: number[], period: number = 20): number[] {
  return calculateSMA(volumes, period);
}

/**
 * Calculate all technical indicators for a given candle series
 */
export function calculateAllIndicators(
  candles: Candle[],
  params: {
    rsiPeriod?: number;
    macdFast?: number;
    macdSlow?: number;
    macdSignal?: number;
    bbPeriod?: number;
    bbStdDev?: number;
    emaFast?: number;
    emaSlow?: number;
    atrPeriod?: number;
  } = {}
): TechnicalIndicators[] {
  const {
    rsiPeriod = 14,
    macdFast = 12,
    macdSlow = 26,
    macdSignal = 9,
    bbPeriod = 20,
    bbStdDev = 2,
    emaFast = 9,
    emaSlow = 21,
    atrPeriod = 14,
  } = params;
  
  const closes = candles.map(c => c.close);
  const volumes = candles.map(c => c.volume);
  
  const rsi = calculateRSI(closes, rsiPeriod);
  const macd = calculateMACD(closes, macdFast, macdSlow, macdSignal);
  const bb = calculateBollingerBands(closes, bbPeriod, bbStdDev);
  const emaFastArr = calculateEMA(closes, emaFast);
  const emaSlowArr = calculateEMA(closes, emaSlow);
  const atr = calculateATR(candles, atrPeriod);
  const volumeMA = calculateVolumeMA(volumes, 20);
  
  const results: TechnicalIndicators[] = [];
  
  for (let i = 0; i < candles.length; i++) {
    results.push({
      rsi: rsi[i],
      macd: {
        value: macd.macd[i],
        signal: macd.signal[i],
        histogram: macd.histogram[i],
      },
      bollingerBands: {
        upper: bb.upper[i],
        middle: bb.middle[i],
        lower: bb.lower[i],
      },
      ema: {
        fast: emaFastArr[i],
        slow: emaSlowArr[i],
      },
      atr: atr[i],
      volume: volumes[i],
      volumeMA: volumeMA[i],
    });
  }
  
  return results;
}

/**
 * Get the latest indicator values
 */
export function getLatestIndicators(candles: Candle[], params?: Parameters<typeof calculateAllIndicators>[1]): TechnicalIndicators {
  const all = calculateAllIndicators(candles, params);
  return all[all.length - 1];
}
