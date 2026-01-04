/**
 * Trading Strategy Engine
 * Implements various trading strategies: RSI, MACD, Bollinger, EMA Cross, etc.
 */

import type { Candle, TradingSignal, StrategyType, StrategyParameters, TechnicalIndicators } from "@shared/types";
import { calculateAllIndicators, getLatestIndicators } from "./indicators";

export interface StrategyResult {
  signal: TradingSignal;
  indicators: TechnicalIndicators;
}

/**
 * RSI Strategy
 * Buy when RSI < oversold, Sell when RSI > overbought
 */
export function rsiStrategy(
  candles: Candle[],
  params: StrategyParameters
): StrategyResult {
  const { rsiPeriod = 14, rsiOverbought = 70, rsiOversold = 30 } = params;
  const indicators = getLatestIndicators(candles, { rsiPeriod });
  const currentPrice = candles[candles.length - 1].close;
  const rsi = indicators.rsi || 50;
  
  let type: TradingSignal["type"] = "hold";
  let strength: TradingSignal["strength"] = "moderate";
  let reasoning = "";
  let confidence = 50;
  
  if (rsi < rsiOversold) {
    type = "buy";
    strength = rsi < rsiOversold - 10 ? "strong" : "moderate";
    confidence = Math.min(90, 50 + (rsiOversold - rsi) * 2);
    reasoning = `RSI (${rsi.toFixed(1)}) 处于超卖区域 (< ${rsiOversold})，建议买入`;
  } else if (rsi > rsiOverbought) {
    type = "sell";
    strength = rsi > rsiOverbought + 10 ? "strong" : "moderate";
    confidence = Math.min(90, 50 + (rsi - rsiOverbought) * 2);
    reasoning = `RSI (${rsi.toFixed(1)}) 处于超买区域 (> ${rsiOverbought})，建议卖出`;
  } else {
    reasoning = `RSI (${rsi.toFixed(1)}) 处于中性区域，建议观望`;
    confidence = 30;
  }
  
  return {
    signal: {
      type,
      strength,
      price: currentPrice,
      suggestedEntry: type !== "hold" ? currentPrice : undefined,
      suggestedStopLoss: type === "buy" ? currentPrice * 0.98 : type === "sell" ? currentPrice * 1.02 : undefined,
      suggestedTakeProfit: type === "buy" ? currentPrice * 1.04 : type === "sell" ? currentPrice * 0.96 : undefined,
      confidence,
      indicators,
      reasoning,
      timestamp: Date.now(),
    },
    indicators,
  };
}

/**
 * MACD Strategy
 * Buy on bullish crossover, Sell on bearish crossover
 */
export function macdStrategy(
  candles: Candle[],
  params: StrategyParameters
): StrategyResult {
  const { macdFast = 12, macdSlow = 26, macdSignal = 9 } = params;
  const allIndicators = calculateAllIndicators(candles, { macdFast, macdSlow, macdSignal });
  const current = allIndicators[allIndicators.length - 1];
  const previous = allIndicators[allIndicators.length - 2];
  const currentPrice = candles[candles.length - 1].close;
  
  let type: TradingSignal["type"] = "hold";
  let strength: TradingSignal["strength"] = "moderate";
  let reasoning = "";
  let confidence = 50;
  
  const currentHist = current.macd?.histogram || 0;
  const prevHist = previous?.macd?.histogram || 0;
  const macdValue = current.macd?.value || 0;
  
  // Bullish crossover (histogram turns positive)
  if (prevHist < 0 && currentHist > 0) {
    type = "buy";
    strength = Math.abs(currentHist) > Math.abs(prevHist) * 1.5 ? "strong" : "moderate";
    confidence = Math.min(85, 60 + Math.abs(currentHist) * 100);
    reasoning = `MACD 金叉信号：柱状图由负转正，MACD线 (${macdValue.toFixed(4)}) 上穿信号线`;
  }
  // Bearish crossover (histogram turns negative)
  else if (prevHist > 0 && currentHist < 0) {
    type = "sell";
    strength = Math.abs(currentHist) > Math.abs(prevHist) * 1.5 ? "strong" : "moderate";
    confidence = Math.min(85, 60 + Math.abs(currentHist) * 100);
    reasoning = `MACD 死叉信号：柱状图由正转负，MACD线 (${macdValue.toFixed(4)}) 下穿信号线`;
  }
  // Momentum confirmation
  else if (currentHist > 0 && currentHist > prevHist) {
    type = "buy";
    strength = "weak";
    confidence = 45;
    reasoning = `MACD 动量增强：柱状图持续为正且增大`;
  } else if (currentHist < 0 && currentHist < prevHist) {
    type = "sell";
    strength = "weak";
    confidence = 45;
    reasoning = `MACD 动量减弱：柱状图持续为负且减小`;
  } else {
    reasoning = `MACD 无明显信号，建议观望`;
    confidence = 30;
  }
  
  return {
    signal: {
      type,
      strength,
      price: currentPrice,
      suggestedEntry: type !== "hold" ? currentPrice : undefined,
      suggestedStopLoss: type === "buy" ? currentPrice * 0.97 : type === "sell" ? currentPrice * 1.03 : undefined,
      suggestedTakeProfit: type === "buy" ? currentPrice * 1.05 : type === "sell" ? currentPrice * 0.95 : undefined,
      confidence,
      indicators: current,
      reasoning,
      timestamp: Date.now(),
    },
    indicators: current,
  };
}

/**
 * Bollinger Bands Strategy
 * Buy near lower band, Sell near upper band
 */
export function bollingerStrategy(
  candles: Candle[],
  params: StrategyParameters
): StrategyResult {
  const { bbPeriod = 20, bbStdDev = 2 } = params;
  const indicators = getLatestIndicators(candles, { bbPeriod, bbStdDev });
  const currentPrice = candles[candles.length - 1].close;
  const bb = indicators.bollingerBands;
  
  let type: TradingSignal["type"] = "hold";
  let strength: TradingSignal["strength"] = "moderate";
  let reasoning = "";
  let confidence = 50;
  
  if (bb) {
    const bandWidth = bb.upper - bb.lower;
    const pricePosition = (currentPrice - bb.lower) / bandWidth;
    
    if (currentPrice <= bb.lower) {
      type = "buy";
      strength = "strong";
      confidence = 80;
      reasoning = `价格 (${currentPrice.toFixed(2)}) 触及布林带下轨 (${bb.lower.toFixed(2)})，超卖信号`;
    } else if (currentPrice >= bb.upper) {
      type = "sell";
      strength = "strong";
      confidence = 80;
      reasoning = `价格 (${currentPrice.toFixed(2)}) 触及布林带上轨 (${bb.upper.toFixed(2)})，超买信号`;
    } else if (pricePosition < 0.2) {
      type = "buy";
      strength = "moderate";
      confidence = 60;
      reasoning = `价格接近布林带下轨，位于带宽 ${(pricePosition * 100).toFixed(1)}% 位置`;
    } else if (pricePosition > 0.8) {
      type = "sell";
      strength = "moderate";
      confidence = 60;
      reasoning = `价格接近布林带上轨，位于带宽 ${(pricePosition * 100).toFixed(1)}% 位置`;
    } else {
      reasoning = `价格位于布林带中间区域 (${(pricePosition * 100).toFixed(1)}%)，建议观望`;
      confidence = 30;
    }
  }
  
  return {
    signal: {
      type,
      strength,
      price: currentPrice,
      suggestedEntry: type !== "hold" ? currentPrice : undefined,
      suggestedStopLoss: type === "buy" ? bb?.lower ? bb.lower * 0.99 : currentPrice * 0.97 : bb?.upper ? bb.upper * 1.01 : currentPrice * 1.03,
      suggestedTakeProfit: type === "buy" ? bb?.middle : bb?.middle,
      confidence,
      indicators,
      reasoning,
      timestamp: Date.now(),
    },
    indicators,
  };
}

/**
 * EMA Crossover Strategy
 * Buy when fast EMA crosses above slow EMA, Sell when crosses below
 */
export function emaCrossStrategy(
  candles: Candle[],
  params: StrategyParameters
): StrategyResult {
  const { emaFast = 9, emaSlow = 21 } = params;
  const allIndicators = calculateAllIndicators(candles, { emaFast, emaSlow });
  const current = allIndicators[allIndicators.length - 1];
  const previous = allIndicators[allIndicators.length - 2];
  const currentPrice = candles[candles.length - 1].close;
  
  let type: TradingSignal["type"] = "hold";
  let strength: TradingSignal["strength"] = "moderate";
  let reasoning = "";
  let confidence = 50;
  
  const currFast = current.ema?.fast || 0;
  const currSlow = current.ema?.slow || 0;
  const prevFast = previous?.ema?.fast || 0;
  const prevSlow = previous?.ema?.slow || 0;
  
  // Golden cross (fast crosses above slow)
  if (prevFast <= prevSlow && currFast > currSlow) {
    type = "buy";
    strength = "strong";
    confidence = 75;
    reasoning = `EMA 金叉：快线 (${emaFast}期: ${currFast.toFixed(2)}) 上穿慢线 (${emaSlow}期: ${currSlow.toFixed(2)})`;
  }
  // Death cross (fast crosses below slow)
  else if (prevFast >= prevSlow && currFast < currSlow) {
    type = "sell";
    strength = "strong";
    confidence = 75;
    reasoning = `EMA 死叉：快线 (${emaFast}期: ${currFast.toFixed(2)}) 下穿慢线 (${emaSlow}期: ${currSlow.toFixed(2)})`;
  }
  // Trend confirmation
  else if (currFast > currSlow && currentPrice > currFast) {
    type = "buy";
    strength = "weak";
    confidence = 55;
    reasoning = `上升趋势确认：价格在快线上方，快线在慢线上方`;
  } else if (currFast < currSlow && currentPrice < currFast) {
    type = "sell";
    strength = "weak";
    confidence = 55;
    reasoning = `下降趋势确认：价格在快线下方，快线在慢线下方`;
  } else {
    reasoning = `EMA 无明显交叉信号，建议观望`;
    confidence = 30;
  }
  
  return {
    signal: {
      type,
      strength,
      price: currentPrice,
      suggestedEntry: type !== "hold" ? currentPrice : undefined,
      suggestedStopLoss: type === "buy" ? currSlow * 0.99 : currSlow * 1.01,
      suggestedTakeProfit: type === "buy" ? currentPrice * 1.05 : currentPrice * 0.95,
      confidence,
      indicators: current,
      reasoning,
      timestamp: Date.now(),
    },
    indicators: current,
  };
}

/**
 * Scalping Strategy (for 1-15 minute timeframes)
 * Combines RSI and EMA for quick trades
 */
export function scalpingStrategy(
  candles: Candle[],
  params: StrategyParameters
): StrategyResult {
  const { rsiPeriod = 7, rsiOverbought = 80, rsiOversold = 20, emaFast = 5, emaSlow = 13 } = params;
  const indicators = getLatestIndicators(candles, { rsiPeriod, emaFast, emaSlow });
  const currentPrice = candles[candles.length - 1].close;
  const rsi = indicators.rsi || 50;
  const emaF = indicators.ema?.fast || currentPrice;
  const emaS = indicators.ema?.slow || currentPrice;
  
  let type: TradingSignal["type"] = "hold";
  let strength: TradingSignal["strength"] = "moderate";
  let reasoning = "";
  let confidence = 50;
  
  // Strong buy: RSI oversold + price above fast EMA + fast EMA above slow EMA
  if (rsi < rsiOversold && currentPrice > emaF && emaF > emaS) {
    type = "buy";
    strength = "strong";
    confidence = 85;
    reasoning = `剥头皮买入信号：RSI超卖 (${rsi.toFixed(1)}) + 价格在EMA上方 + 上升趋势`;
  }
  // Strong sell: RSI overbought + price below fast EMA + fast EMA below slow EMA
  else if (rsi > rsiOverbought && currentPrice < emaF && emaF < emaS) {
    type = "sell";
    strength = "strong";
    confidence = 85;
    reasoning = `剥头皮卖出信号：RSI超买 (${rsi.toFixed(1)}) + 价格在EMA下方 + 下降趋势`;
  }
  // Moderate buy: RSI oversold only
  else if (rsi < rsiOversold) {
    type = "buy";
    strength = "moderate";
    confidence = 65;
    reasoning = `RSI超卖 (${rsi.toFixed(1)})，等待趋势确认`;
  }
  // Moderate sell: RSI overbought only
  else if (rsi > rsiOverbought) {
    type = "sell";
    strength = "moderate";
    confidence = 65;
    reasoning = `RSI超买 (${rsi.toFixed(1)})，等待趋势确认`;
  } else {
    reasoning = `无明显剥头皮机会，RSI: ${rsi.toFixed(1)}`;
    confidence = 30;
  }
  
  return {
    signal: {
      type,
      strength,
      price: currentPrice,
      suggestedEntry: type !== "hold" ? currentPrice : undefined,
      suggestedStopLoss: type === "buy" ? currentPrice * 0.995 : currentPrice * 1.005,
      suggestedTakeProfit: type === "buy" ? currentPrice * 1.01 : currentPrice * 0.99,
      confidence,
      indicators,
      reasoning,
      timestamp: Date.now(),
    },
    indicators,
  };
}

/**
 * Trend Following Strategy (for 1-4 hour timeframes)
 * Uses EMA and MACD for trend identification
 */
export function trendFollowingStrategy(
  candles: Candle[],
  params: StrategyParameters
): StrategyResult {
  const { emaFast = 20, emaSlow = 50, macdFast = 12, macdSlow = 26, macdSignal = 9 } = params;
  const indicators = getLatestIndicators(candles, { emaFast, emaSlow, macdFast, macdSlow, macdSignal });
  const currentPrice = candles[candles.length - 1].close;
  
  const emaF = indicators.ema?.fast || currentPrice;
  const emaS = indicators.ema?.slow || currentPrice;
  const macdHist = indicators.macd?.histogram || 0;
  
  let type: TradingSignal["type"] = "hold";
  let strength: TradingSignal["strength"] = "moderate";
  let reasoning = "";
  let confidence = 50;
  
  // Strong uptrend: price > fast EMA > slow EMA + positive MACD histogram
  if (currentPrice > emaF && emaF > emaS && macdHist > 0) {
    type = "buy";
    strength = "strong";
    confidence = 80;
    reasoning = `强势上升趋势：价格 > EMA${emaFast} > EMA${emaSlow}，MACD柱状图为正`;
  }
  // Strong downtrend: price < fast EMA < slow EMA + negative MACD histogram
  else if (currentPrice < emaF && emaF < emaS && macdHist < 0) {
    type = "sell";
    strength = "strong";
    confidence = 80;
    reasoning = `强势下降趋势：价格 < EMA${emaFast} < EMA${emaSlow}，MACD柱状图为负`;
  }
  // Weak uptrend
  else if (emaF > emaS) {
    type = "buy";
    strength = "weak";
    confidence = 55;
    reasoning = `弱上升趋势：EMA${emaFast} > EMA${emaSlow}`;
  }
  // Weak downtrend
  else if (emaF < emaS) {
    type = "sell";
    strength = "weak";
    confidence = 55;
    reasoning = `弱下降趋势：EMA${emaFast} < EMA${emaSlow}`;
  } else {
    reasoning = `趋势不明确，建议观望`;
    confidence = 30;
  }
  
  return {
    signal: {
      type,
      strength,
      price: currentPrice,
      suggestedEntry: type !== "hold" ? currentPrice : undefined,
      suggestedStopLoss: type === "buy" ? emaS * 0.98 : emaS * 1.02,
      suggestedTakeProfit: type === "buy" ? currentPrice * 1.08 : currentPrice * 0.92,
      confidence,
      indicators,
      reasoning,
      timestamp: Date.now(),
    },
    indicators,
  };
}

/**
 * Momentum Strategy
 * Combines RSI momentum with MACD
 */
export function momentumStrategy(
  candles: Candle[],
  params: StrategyParameters
): StrategyResult {
  const { rsiPeriod = 14, macdFast = 12, macdSlow = 26, macdSignal = 9 } = params;
  const indicators = getLatestIndicators(candles, { rsiPeriod, macdFast, macdSlow, macdSignal });
  const currentPrice = candles[candles.length - 1].close;
  
  const rsi = indicators.rsi || 50;
  const macdHist = indicators.macd?.histogram || 0;
  
  let type: TradingSignal["type"] = "hold";
  let strength: TradingSignal["strength"] = "moderate";
  let reasoning = "";
  let confidence = 50;
  
  // Strong bullish momentum: RSI rising from oversold + positive MACD histogram
  if (rsi > 30 && rsi < 50 && macdHist > 0) {
    type = "buy";
    strength = "strong";
    confidence = 75;
    reasoning = `强劲上涨动量：RSI从超卖区回升 (${rsi.toFixed(1)})，MACD动量为正`;
  }
  // Strong bearish momentum: RSI falling from overbought + negative MACD histogram
  else if (rsi < 70 && rsi > 50 && macdHist < 0) {
    type = "sell";
    strength = "strong";
    confidence = 75;
    reasoning = `强劲下跌动量：RSI从超买区回落 (${rsi.toFixed(1)})，MACD动量为负`;
  }
  // Bullish momentum building
  else if (rsi > 50 && macdHist > 0) {
    type = "buy";
    strength = "moderate";
    confidence = 60;
    reasoning = `上涨动量形成：RSI (${rsi.toFixed(1)}) > 50，MACD为正`;
  }
  // Bearish momentum building
  else if (rsi < 50 && macdHist < 0) {
    type = "sell";
    strength = "moderate";
    confidence = 60;
    reasoning = `下跌动量形成：RSI (${rsi.toFixed(1)}) < 50，MACD为负`;
  } else {
    reasoning = `动量信号混合，建议观望`;
    confidence = 35;
  }
  
  return {
    signal: {
      type,
      strength,
      price: currentPrice,
      suggestedEntry: type !== "hold" ? currentPrice : undefined,
      suggestedStopLoss: type === "buy" ? currentPrice * 0.97 : currentPrice * 1.03,
      suggestedTakeProfit: type === "buy" ? currentPrice * 1.06 : currentPrice * 0.94,
      confidence,
      indicators,
      reasoning,
      timestamp: Date.now(),
    },
    indicators,
  };
}

/**
 * Breakout Strategy
 * Uses Bollinger Bands and RSI for breakout detection
 */
export function breakoutStrategy(
  candles: Candle[],
  params: StrategyParameters
): StrategyResult {
  const { bbPeriod = 20, bbStdDev = 2, rsiPeriod = 14 } = params;
  const indicators = getLatestIndicators(candles, { bbPeriod, bbStdDev, rsiPeriod });
  const currentPrice = candles[candles.length - 1].close;
  const prevPrice = candles[candles.length - 2].close;
  
  const bb = indicators.bollingerBands;
  const rsi = indicators.rsi || 50;
  
  let type: TradingSignal["type"] = "hold";
  let strength: TradingSignal["strength"] = "moderate";
  let reasoning = "";
  let confidence = 50;
  
  if (bb) {
    // Bullish breakout: price breaks above upper band with RSI confirmation
    if (currentPrice > bb.upper && prevPrice <= bb.upper && rsi > 50) {
      type = "buy";
      strength = "strong";
      confidence = 80;
      reasoning = `向上突破：价格突破布林带上轨 (${bb.upper.toFixed(2)})，RSI (${rsi.toFixed(1)}) 确认动量`;
    }
    // Bearish breakout: price breaks below lower band with RSI confirmation
    else if (currentPrice < bb.lower && prevPrice >= bb.lower && rsi < 50) {
      type = "sell";
      strength = "strong";
      confidence = 80;
      reasoning = `向下突破：价格突破布林带下轨 (${bb.lower.toFixed(2)})，RSI (${rsi.toFixed(1)}) 确认动量`;
    }
    // Potential breakout setup
    else if (currentPrice > bb.middle && rsi > 60) {
      type = "buy";
      strength = "weak";
      confidence = 50;
      reasoning = `潜在向上突破：价格在中轨上方，RSI (${rsi.toFixed(1)}) 显示动量`;
    } else if (currentPrice < bb.middle && rsi < 40) {
      type = "sell";
      strength = "weak";
      confidence = 50;
      reasoning = `潜在向下突破：价格在中轨下方，RSI (${rsi.toFixed(1)}) 显示动量`;
    } else {
      reasoning = `无明显突破信号，价格在布林带内震荡`;
      confidence = 30;
    }
  }
  
  return {
    signal: {
      type,
      strength,
      price: currentPrice,
      suggestedEntry: type !== "hold" ? currentPrice : undefined,
      suggestedStopLoss: type === "buy" ? bb?.middle || currentPrice * 0.97 : bb?.middle || currentPrice * 1.03,
      suggestedTakeProfit: type === "buy" ? currentPrice * 1.08 : currentPrice * 0.92,
      confidence,
      indicators,
      reasoning,
      timestamp: Date.now(),
    },
    indicators,
  };
}

/**
 * Multi-Factor Strategy
 * Combines multiple indicators with weighted scoring
 */
export function multiFactorStrategy(
  candles: Candle[],
  params: StrategyParameters
): StrategyResult {
  const {
    rsiPeriod = 14,
    macdFast = 12,
    macdSlow = 26,
    macdSignal = 9,
    bbPeriod = 20,
    bbStdDev = 2,
    emaFast = 9,
    emaSlow = 21,
    priceWeight = 0.3,
    volumeWeight = 0.2,
    volatilityWeight = 0.2,
    momentumWeight = 0.3,
  } = params;
  
  const indicators = getLatestIndicators(candles, {
    rsiPeriod, macdFast, macdSlow, macdSignal, bbPeriod, bbStdDev, emaFast, emaSlow
  });
  const currentPrice = candles[candles.length - 1].close;
  
  // Calculate factor scores (-1 to 1)
  let priceScore = 0;
  let volumeScore = 0;
  let volatilityScore = 0;
  let momentumScore = 0;
  
  // Price factor (EMA position)
  const emaF = indicators.ema?.fast || currentPrice;
  const emaS = indicators.ema?.slow || currentPrice;
  if (currentPrice > emaF && emaF > emaS) priceScore = 1;
  else if (currentPrice < emaF && emaF < emaS) priceScore = -1;
  else if (emaF > emaS) priceScore = 0.5;
  else if (emaF < emaS) priceScore = -0.5;
  
  // Volume factor
  const volume = indicators.volume || 0;
  const volumeMA = indicators.volumeMA || volume;
  if (volume > volumeMA * 1.5) volumeScore = 1;
  else if (volume > volumeMA) volumeScore = 0.5;
  else if (volume < volumeMA * 0.5) volumeScore = -0.5;
  
  // Volatility factor (Bollinger Bands position)
  const bb = indicators.bollingerBands;
  if (bb) {
    const bandWidth = bb.upper - bb.lower;
    const position = (currentPrice - bb.lower) / bandWidth;
    if (position < 0.2) volatilityScore = 1; // Near lower band - bullish
    else if (position > 0.8) volatilityScore = -1; // Near upper band - bearish
    else volatilityScore = 0;
  }
  
  // Momentum factor (RSI + MACD)
  const rsi = indicators.rsi || 50;
  const macdHist = indicators.macd?.histogram || 0;
  if (rsi < 30 && macdHist > 0) momentumScore = 1;
  else if (rsi > 70 && macdHist < 0) momentumScore = -1;
  else if (rsi < 40 || macdHist > 0) momentumScore = 0.5;
  else if (rsi > 60 || macdHist < 0) momentumScore = -0.5;
  
  // Calculate weighted total score
  const totalScore = 
    priceScore * priceWeight +
    volumeScore * volumeWeight +
    volatilityScore * volatilityWeight +
    momentumScore * momentumWeight;
  
  let type: TradingSignal["type"] = "hold";
  let strength: TradingSignal["strength"] = "moderate";
  let reasoning = "";
  let confidence = 50;
  
  if (totalScore > 0.5) {
    type = "buy";
    strength = totalScore > 0.7 ? "strong" : "moderate";
    confidence = Math.min(90, 50 + totalScore * 50);
    reasoning = `多因子买入信号 (综合得分: ${totalScore.toFixed(2)})：价格因子=${priceScore.toFixed(1)}, 成交量因子=${volumeScore.toFixed(1)}, 波动率因子=${volatilityScore.toFixed(1)}, 动量因子=${momentumScore.toFixed(1)}`;
  } else if (totalScore < -0.5) {
    type = "sell";
    strength = totalScore < -0.7 ? "strong" : "moderate";
    confidence = Math.min(90, 50 + Math.abs(totalScore) * 50);
    reasoning = `多因子卖出信号 (综合得分: ${totalScore.toFixed(2)})：价格因子=${priceScore.toFixed(1)}, 成交量因子=${volumeScore.toFixed(1)}, 波动率因子=${volatilityScore.toFixed(1)}, 动量因子=${momentumScore.toFixed(1)}`;
  } else {
    reasoning = `多因子信号中性 (综合得分: ${totalScore.toFixed(2)})，建议观望`;
    confidence = 30 + Math.abs(totalScore) * 20;
  }
  
  return {
    signal: {
      type,
      strength,
      price: currentPrice,
      suggestedEntry: type !== "hold" ? currentPrice : undefined,
      suggestedStopLoss: type === "buy" ? currentPrice * 0.97 : currentPrice * 1.03,
      suggestedTakeProfit: type === "buy" ? currentPrice * 1.06 : currentPrice * 0.94,
      confidence,
      indicators,
      reasoning,
      timestamp: Date.now(),
    },
    indicators,
  };
}

/**
 * Execute strategy by type
 */
export function executeStrategy(
  strategyType: StrategyType,
  candles: Candle[],
  params: StrategyParameters
): StrategyResult {
  switch (strategyType) {
    case "rsi":
      return rsiStrategy(candles, params);
    case "macd":
      return macdStrategy(candles, params);
    case "bollinger":
      return bollingerStrategy(candles, params);
    case "ema_cross":
      return emaCrossStrategy(candles, params);
    case "scalping":
      return scalpingStrategy(candles, params);
    case "trend_following":
      return trendFollowingStrategy(candles, params);
    case "momentum":
      return momentumStrategy(candles, params);
    case "breakout":
      return breakoutStrategy(candles, params);
    case "multi_factor":
      return multiFactorStrategy(candles, params);
    default:
      return rsiStrategy(candles, params);
  }
}
