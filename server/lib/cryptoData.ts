/**
 * Cryptocurrency Data Service
 * Fetches real-time and historical data from exchanges
 */

import type { Candle, MarketOverview, Timeframe } from "@shared/types";

// Binance API endpoints
const BINANCE_API = "https://api.binance.com/api/v3";

// Convert our timeframe to Binance interval
const TIMEFRAME_MAP: Record<Timeframe, string> = {
  "1m": "1m",
  "5m": "5m",
  "15m": "15m",
  "1h": "1h",
  "4h": "4h",
  "1d": "1d",
};

// Convert symbol format (BTC/USDT -> BTCUSDT)
function formatSymbol(symbol: string): string {
  return symbol.replace("/", "");
}

/**
 * Fetch current price for a symbol
 */
export async function getCurrentPrice(symbol: string): Promise<number> {
  try {
    const formattedSymbol = formatSymbol(symbol);
    const response = await fetch(`${BINANCE_API}/ticker/price?symbol=${formattedSymbol}`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch price: ${response.statusText}`);
    }
    
    const data = await response.json();
    return parseFloat(data.price);
  } catch (error) {
    console.error(`Error fetching price for ${symbol}:`, error);
    throw error;
  }
}

/**
 * Fetch 24h ticker data for market overview
 */
export async function getMarketOverview(symbol: string): Promise<MarketOverview> {
  try {
    const formattedSymbol = formatSymbol(symbol);
    const response = await fetch(`${BINANCE_API}/ticker/24hr?symbol=${formattedSymbol}`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch ticker: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    return {
      symbol,
      price: parseFloat(data.lastPrice),
      change24h: parseFloat(data.priceChange),
      changePercent24h: parseFloat(data.priceChangePercent),
      high24h: parseFloat(data.highPrice),
      low24h: parseFloat(data.lowPrice),
      volume24h: parseFloat(data.volume),
    };
  } catch (error) {
    console.error(`Error fetching market overview for ${symbol}:`, error);
    throw error;
  }
}

/**
 * Fetch multiple market overviews
 */
export async function getMultipleMarketOverviews(symbols: string[]): Promise<MarketOverview[]> {
  try {
    // Fetch all tickers at once for efficiency
    const response = await fetch(`${BINANCE_API}/ticker/24hr`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch tickers: ${response.statusText}`);
    }
    
    const allTickers = await response.json();
    const formattedSymbols = symbols.map(formatSymbol);
    
    const results: MarketOverview[] = [];
    
    for (const ticker of allTickers) {
      const index = formattedSymbols.indexOf(ticker.symbol);
      if (index !== -1) {
        results.push({
          symbol: symbols[index],
          price: parseFloat(ticker.lastPrice),
          change24h: parseFloat(ticker.priceChange),
          changePercent24h: parseFloat(ticker.priceChangePercent),
          high24h: parseFloat(ticker.highPrice),
          low24h: parseFloat(ticker.lowPrice),
          volume24h: parseFloat(ticker.volume),
        });
      }
    }
    
    return results;
  } catch (error) {
    console.error("Error fetching multiple market overviews:", error);
    throw error;
  }
}

/**
 * Fetch historical candlestick data
 */
export async function getHistoricalCandles(
  symbol: string,
  timeframe: Timeframe,
  limit: number = 500
): Promise<Candle[]> {
  try {
    const formattedSymbol = formatSymbol(symbol);
    const interval = TIMEFRAME_MAP[timeframe];
    
    const response = await fetch(
      `${BINANCE_API}/klines?symbol=${formattedSymbol}&interval=${interval}&limit=${limit}`
    );
    
    if (!response.ok) {
      throw new Error(`Failed to fetch candles: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    return data.map((kline: any[]) => ({
      timestamp: kline[0],
      open: parseFloat(kline[1]),
      high: parseFloat(kline[2]),
      low: parseFloat(kline[3]),
      close: parseFloat(kline[4]),
      volume: parseFloat(kline[5]),
    }));
  } catch (error) {
    console.error(`Error fetching candles for ${symbol}:`, error);
    throw error;
  }
}

/**
 * Fetch historical candles with date range
 */
export async function getHistoricalCandlesRange(
  symbol: string,
  timeframe: Timeframe,
  startTime: number,
  endTime: number
): Promise<Candle[]> {
  try {
    const formattedSymbol = formatSymbol(symbol);
    const interval = TIMEFRAME_MAP[timeframe];
    
    const allCandles: Candle[] = [];
    let currentStart = startTime;
    
    // Binance limits to 1000 candles per request
    while (currentStart < endTime) {
      const response = await fetch(
        `${BINANCE_API}/klines?symbol=${formattedSymbol}&interval=${interval}&startTime=${currentStart}&endTime=${endTime}&limit=1000`
      );
      
      if (!response.ok) {
        throw new Error(`Failed to fetch candles: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      if (data.length === 0) break;
      
      const candles = data.map((kline: any[]) => ({
        timestamp: kline[0],
        open: parseFloat(kline[1]),
        high: parseFloat(kline[2]),
        low: parseFloat(kline[3]),
        close: parseFloat(kline[4]),
        volume: parseFloat(kline[5]),
      }));
      
      allCandles.push(...candles);
      
      // Move to next batch
      currentStart = data[data.length - 1][0] + 1;
      
      // Rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    return allCandles;
  } catch (error) {
    console.error(`Error fetching candles range for ${symbol}:`, error);
    throw error;
  }
}

/**
 * Get order book depth
 */
export async function getOrderBook(symbol: string, limit: number = 20): Promise<{
  bids: Array<{ price: number; quantity: number }>;
  asks: Array<{ price: number; quantity: number }>;
}> {
  try {
    const formattedSymbol = formatSymbol(symbol);
    const response = await fetch(`${BINANCE_API}/depth?symbol=${formattedSymbol}&limit=${limit}`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch order book: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    return {
      bids: data.bids.map((bid: string[]) => ({
        price: parseFloat(bid[0]),
        quantity: parseFloat(bid[1]),
      })),
      asks: data.asks.map((ask: string[]) => ({
        price: parseFloat(ask[0]),
        quantity: parseFloat(ask[1]),
      })),
    };
  } catch (error) {
    console.error(`Error fetching order book for ${symbol}:`, error);
    throw error;
  }
}

/**
 * Get recent trades
 */
export async function getRecentTrades(symbol: string, limit: number = 50): Promise<Array<{
  id: number;
  price: number;
  quantity: number;
  time: number;
  isBuyerMaker: boolean;
}>> {
  try {
    const formattedSymbol = formatSymbol(symbol);
    const response = await fetch(`${BINANCE_API}/trades?symbol=${formattedSymbol}&limit=${limit}`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch trades: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    return data.map((trade: any) => ({
      id: trade.id,
      price: parseFloat(trade.price),
      quantity: parseFloat(trade.qty),
      time: trade.time,
      isBuyerMaker: trade.isBuyerMaker,
    }));
  } catch (error) {
    console.error(`Error fetching trades for ${symbol}:`, error);
    throw error;
  }
}

/**
 * Get exchange info (trading rules)
 */
export async function getExchangeInfo(): Promise<{
  symbols: Array<{
    symbol: string;
    baseAsset: string;
    quoteAsset: string;
    status: string;
  }>;
}> {
  try {
    const response = await fetch(`${BINANCE_API}/exchangeInfo`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch exchange info: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    return {
      symbols: data.symbols.map((s: any) => ({
        symbol: s.symbol,
        baseAsset: s.baseAsset,
        quoteAsset: s.quoteAsset,
        status: s.status,
      })),
    };
  } catch (error) {
    console.error("Error fetching exchange info:", error);
    throw error;
  }
}

/**
 * Calculate timeframe in milliseconds
 */
export function getTimeframeMs(timeframe: Timeframe): number {
  const map: Record<Timeframe, number> = {
    "1m": 60 * 1000,
    "5m": 5 * 60 * 1000,
    "15m": 15 * 60 * 1000,
    "1h": 60 * 60 * 1000,
    "4h": 4 * 60 * 60 * 1000,
    "1d": 24 * 60 * 60 * 1000,
  };
  return map[timeframe];
}
