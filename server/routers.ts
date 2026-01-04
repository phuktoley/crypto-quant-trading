import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import * as db from "./db";
import { 
  getHistoricalCandles, 
  getMarketOverview, 
  getMultipleMarketOverviews,
  getOrderBook,
  getRecentTrades,
} from "./lib/cryptoData";
import { executeStrategy } from "./lib/strategies";
import { runBacktest, generateSampleData } from "./lib/backtest";
import { calculateAllIndicators, getLatestIndicators } from "./lib/indicators";
import type { StrategyType, Timeframe, StrategyParameters } from "@shared/types";
import { DEFAULT_STRATEGY_PARAMS, SUPPORTED_SYMBOLS } from "@shared/types";

// Zod schemas for validation
const strategyTypeSchema = z.enum([
  "rsi", "macd", "bollinger", "ema_cross", "scalping",
  "trend_following", "momentum", "breakout", "multi_factor"
]);

const timeframeSchema = z.enum(["1m", "5m", "15m", "1h", "4h", "1d"]);

const strategyParamsSchema = z.object({
  rsiPeriod: z.number().optional(),
  rsiOverbought: z.number().optional(),
  rsiOversold: z.number().optional(),
  macdFast: z.number().optional(),
  macdSlow: z.number().optional(),
  macdSignal: z.number().optional(),
  bbPeriod: z.number().optional(),
  bbStdDev: z.number().optional(),
  emaFast: z.number().optional(),
  emaSlow: z.number().optional(),
  priceWeight: z.number().optional(),
  volumeWeight: z.number().optional(),
  volatilityWeight: z.number().optional(),
  momentumWeight: z.number().optional(),
}).optional();

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // Market Data Router
  market: router({
    // Get market overview for a single symbol
    getOverview: publicProcedure
      .input(z.object({ symbol: z.string() }))
      .query(async ({ input }) => {
        try {
          return await getMarketOverview(input.symbol);
        } catch (error) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: `Failed to fetch market data for ${input.symbol}`,
          });
        }
      }),

    // Get market overviews for multiple symbols
    getMultipleOverviews: publicProcedure
      .input(z.object({ symbols: z.array(z.string()) }))
      .query(async ({ input }) => {
        try {
          return await getMultipleMarketOverviews(input.symbols);
        } catch (error) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to fetch market data",
          });
        }
      }),

    // Get historical candles
    getCandles: publicProcedure
      .input(z.object({
        symbol: z.string(),
        timeframe: timeframeSchema,
        limit: z.number().min(1).max(1000).default(500),
      }))
      .query(async ({ input }) => {
        try {
          return await getHistoricalCandles(input.symbol, input.timeframe, input.limit);
        } catch (error) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: `Failed to fetch candles for ${input.symbol}`,
          });
        }
      }),

    // Get order book
    getOrderBook: publicProcedure
      .input(z.object({
        symbol: z.string(),
        limit: z.number().min(5).max(100).default(20),
      }))
      .query(async ({ input }) => {
        try {
          return await getOrderBook(input.symbol, input.limit);
        } catch (error) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: `Failed to fetch order book for ${input.symbol}`,
          });
        }
      }),

    // Get recent trades
    getRecentTrades: publicProcedure
      .input(z.object({
        symbol: z.string(),
        limit: z.number().min(1).max(100).default(50),
      }))
      .query(async ({ input }) => {
        try {
          return await getRecentTrades(input.symbol, input.limit);
        } catch (error) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: `Failed to fetch trades for ${input.symbol}`,
          });
        }
      }),

    // Get supported symbols
    getSupportedSymbols: publicProcedure.query(() => SUPPORTED_SYMBOLS),
  }),

  // Technical Analysis Router
  analysis: router({
    // Calculate indicators for a symbol
    getIndicators: publicProcedure
      .input(z.object({
        symbol: z.string(),
        timeframe: timeframeSchema,
        limit: z.number().min(50).max(500).default(200),
        params: strategyParamsSchema,
      }))
      .query(async ({ input }) => {
        try {
          const candles = await getHistoricalCandles(input.symbol, input.timeframe, input.limit);
          const indicators = calculateAllIndicators(candles, input.params || {});
          return {
            candles,
            indicators,
            latest: indicators[indicators.length - 1],
          };
        } catch (error) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: `Failed to calculate indicators for ${input.symbol}`,
          });
        }
      }),

    // Generate trading signal
    getSignal: publicProcedure
      .input(z.object({
        symbol: z.string(),
        timeframe: timeframeSchema,
        strategyType: strategyTypeSchema,
        params: strategyParamsSchema,
      }))
      .query(async ({ input }) => {
        try {
          const candles = await getHistoricalCandles(input.symbol, input.timeframe, 200);
          const params = input.params || DEFAULT_STRATEGY_PARAMS[input.strategyType];
          const result = executeStrategy(input.strategyType, candles, params);
          return {
            signal: result.signal,
            indicators: result.indicators,
            symbol: input.symbol,
            timeframe: input.timeframe,
            strategyType: input.strategyType,
          };
        } catch (error) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: `Failed to generate signal for ${input.symbol}`,
          });
        }
      }),

    // Get signals for multiple strategies
    getMultipleSignals: publicProcedure
      .input(z.object({
        symbol: z.string(),
        timeframe: timeframeSchema,
        strategyTypes: z.array(strategyTypeSchema),
      }))
      .query(async ({ input }) => {
        try {
          const candles = await getHistoricalCandles(input.symbol, input.timeframe, 200);
          
          return input.strategyTypes.map(strategyType => {
            const params = DEFAULT_STRATEGY_PARAMS[strategyType];
            const result = executeStrategy(strategyType, candles, params);
            return {
              strategyType,
              signal: result.signal,
              indicators: result.indicators,
            };
          });
        } catch (error) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: `Failed to generate signals for ${input.symbol}`,
          });
        }
      }),

    // Get default strategy parameters
    getDefaultParams: publicProcedure
      .input(z.object({ strategyType: strategyTypeSchema }))
      .query(({ input }) => DEFAULT_STRATEGY_PARAMS[input.strategyType]),
  }),

  // Backtest Router
  backtest: router({
    // Run a backtest
    run: publicProcedure
      .input(z.object({
        symbol: z.string(),
        timeframe: timeframeSchema,
        strategyType: strategyTypeSchema,
        strategyName: z.string(),
        initialCapital: z.number().min(100).default(10000),
        leverage: z.number().min(1).max(20).default(1),
        stopLossPercent: z.number().min(0.1).max(20).default(2),
        takeProfitPercent: z.number().min(0.1).max(50).default(4),
        maxPositionSizePercent: z.number().min(1).max(100).default(50),
        tradingFeePercent: z.number().min(0).max(1).default(0.1),
        params: strategyParamsSchema,
        candleLimit: z.number().min(100).max(1000).default(500),
      }))
      .mutation(async ({ input }) => {
        try {
          const candles = await getHistoricalCandles(input.symbol, input.timeframe, input.candleLimit);
          
          if (candles.length < 100) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Not enough historical data for backtest",
            });
          }

          const result = runBacktest(candles, {
            strategyType: input.strategyType,
            strategyName: input.strategyName,
            symbol: input.symbol,
            timeframe: input.timeframe,
            initialCapital: input.initialCapital,
            leverage: input.leverage,
            stopLossPercent: input.stopLossPercent,
            takeProfitPercent: input.takeProfitPercent,
            maxPositionSizePercent: input.maxPositionSizePercent,
            tradingFeePercent: input.tradingFeePercent,
            parameters: input.params || DEFAULT_STRATEGY_PARAMS[input.strategyType],
          });

          return result;
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to run backtest",
          });
        }
      }),

    // Compare multiple strategies
    compare: publicProcedure
      .input(z.object({
        symbol: z.string(),
        timeframe: timeframeSchema,
        strategyTypes: z.array(strategyTypeSchema),
        initialCapital: z.number().min(100).default(10000),
        leverage: z.number().min(1).max(20).default(1),
        stopLossPercent: z.number().min(0.1).max(20).default(2),
        takeProfitPercent: z.number().min(0.1).max(50).default(4),
        candleLimit: z.number().min(100).max(1000).default(500),
      }))
      .mutation(async ({ input }) => {
        try {
          const candles = await getHistoricalCandles(input.symbol, input.timeframe, input.candleLimit);
          
          const results = input.strategyTypes.map(strategyType => {
            return runBacktest(candles, {
              strategyType,
              strategyName: strategyType,
              symbol: input.symbol,
              timeframe: input.timeframe,
              initialCapital: input.initialCapital,
              leverage: input.leverage,
              stopLossPercent: input.stopLossPercent,
              takeProfitPercent: input.takeProfitPercent,
              maxPositionSizePercent: 50,
              tradingFeePercent: 0.1,
              parameters: DEFAULT_STRATEGY_PARAMS[strategyType],
            });
          });

          return results;
        } catch (error) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to compare strategies",
          });
        }
      }),

    // Save backtest result (protected)
    save: protectedProcedure
      .input(z.object({
        strategyId: z.number(),
        symbol: z.string(),
        timeframe: z.string(),
        startDate: z.date(),
        endDate: z.date(),
        initialCapital: z.string(),
        finalCapital: z.string(),
        totalReturn: z.string().optional(),
        maxDrawdown: z.string().optional(),
        winRate: z.string().optional(),
        totalTrades: z.number().optional(),
        winningTrades: z.number().optional(),
        losingTrades: z.number().optional(),
        sharpeRatio: z.string().optional(),
        profitFactor: z.string().optional(),
        equityCurve: z.array(z.number()).optional(),
        trades: z.array(z.any()).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const backtestId = await db.createBacktest({
          userId: ctx.user.id,
          ...input,
        });
        return { id: backtestId };
      }),

    // Get user's backtest history
    getHistory: protectedProcedure
      .input(z.object({ limit: z.number().min(1).max(100).default(20) }))
      .query(async ({ ctx, input }) => {
        return db.getUserBacktests(ctx.user.id, input.limit);
      }),
  }),

  // Strategy Management Router
  strategy: router({
    // Create a new strategy
    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1).max(100),
        description: z.string().optional(),
        strategyType: strategyTypeSchema,
        timeframe: timeframeSchema,
        symbol: z.string().default("BTC/USDT"),
        parameters: strategyParamsSchema,
        leverage: z.number().min(1).max(20).default(1),
        stopLossPercent: z.string().default("2.00"),
        takeProfitPercent: z.string().default("4.00"),
        maxPositionSize: z.string().default("1000.00"),
      }))
      .mutation(async ({ ctx, input }) => {
        const strategyId = await db.createStrategy({
          userId: ctx.user.id,
          name: input.name,
          description: input.description,
          strategyType: input.strategyType,
          timeframe: input.timeframe,
          symbol: input.symbol,
          parameters: input.parameters || DEFAULT_STRATEGY_PARAMS[input.strategyType],
          leverage: input.leverage,
          stopLossPercent: input.stopLossPercent,
          takeProfitPercent: input.takeProfitPercent,
          maxPositionSize: input.maxPositionSize,
        });
        return { id: strategyId };
      }),

    // Get user's strategies
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserStrategies(ctx.user.id);
    }),

    // Get strategy by ID
    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const strategy = await db.getStrategyById(input.id);
        if (!strategy || strategy.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Strategy not found" });
        }
        return strategy;
      }),

    // Update strategy
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).max(100).optional(),
        description: z.string().optional(),
        parameters: strategyParamsSchema,
        leverage: z.number().min(1).max(20).optional(),
        stopLossPercent: z.string().optional(),
        takeProfitPercent: z.string().optional(),
        maxPositionSize: z.string().optional(),
        isActive: z.boolean().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const strategy = await db.getStrategyById(input.id);
        if (!strategy || strategy.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Strategy not found" });
        }
        
        const { id, ...updates } = input;
        await db.updateStrategy(id, updates);
        return { success: true };
      }),

    // Delete strategy
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const strategy = await db.getStrategyById(input.id);
        if (!strategy || strategy.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Strategy not found" });
        }
        
        await db.deleteStrategy(input.id);
        return { success: true };
      }),
  }),

  // Trade History Router
  trades: router({
    // Get user's trade history
    list: protectedProcedure
      .input(z.object({
        status: z.enum(["open", "closed", "cancelled"]).optional(),
        limit: z.number().min(1).max(100).default(50),
      }))
      .query(async ({ ctx, input }) => {
        return db.getUserTrades(ctx.user.id, input.status, input.limit);
      }),

    // Get trade statistics
    stats: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserTradeStats(ctx.user.id);
    }),

    // Create a simulated trade
    create: protectedProcedure
      .input(z.object({
        symbol: z.string(),
        side: z.enum(["long", "short"]),
        entryPrice: z.string(),
        quantity: z.string(),
        leverage: z.number().min(1).max(20).default(1),
        stopLoss: z.string().optional(),
        takeProfit: z.string().optional(),
        strategyId: z.number().optional(),
        signalId: z.number().optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const tradeId = await db.createTrade({
          userId: ctx.user.id,
          ...input,
          isSimulated: true,
          status: "open",
        });
        return { id: tradeId };
      }),

    // Close a trade
    close: protectedProcedure
      .input(z.object({
        id: z.number(),
        exitPrice: z.number(),
      }))
      .mutation(async ({ ctx, input }) => {
        const trades = await db.getUserTrades(ctx.user.id, "open", 100);
        const trade = trades.find(t => t.id === input.id);
        
        if (!trade) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Trade not found" });
        }

        const entryPrice = parseFloat(trade.entryPrice);
        const quantity = parseFloat(trade.quantity);
        const leverage = trade.leverage || 1;
        
        let pnl: number;
        if (trade.side === "long") {
          pnl = (input.exitPrice - entryPrice) * quantity;
        } else {
          pnl = (entryPrice - input.exitPrice) * quantity;
        }
        
        const pnlPercent = (pnl / (entryPrice * quantity)) * 100 * leverage;
        
        await db.closeTrade(input.id, input.exitPrice, pnl, pnlPercent);
        return { success: true, pnl, pnlPercent };
      }),
  }),

  // User Preferences Router
  user: router({
    // Update user preferences
    updatePreferences: protectedProcedure
      .input(z.object({
        riskLevel: z.enum(["conservative", "moderate", "aggressive"]).optional(),
        defaultLeverage: z.number().min(1).max(20).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        await db.updateUserPreferences(ctx.user.id, input);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
