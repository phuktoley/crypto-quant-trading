import { eq, desc, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, users, 
  strategies, InsertStrategy, Strategy,
  backtests, InsertBacktest, Backtest,
  signals, InsertSignal, Signal,
  tradeHistory, InsertTradeHistory, TradeHistory,
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ==================== User Functions ====================

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateUserPreferences(
  userId: number, 
  preferences: { riskLevel?: "conservative" | "moderate" | "aggressive"; defaultLeverage?: number }
) {
  const db = await getDb();
  if (!db) return;

  await db.update(users)
    .set(preferences)
    .where(eq(users.id, userId));
}

// ==================== Strategy Functions ====================

export async function createStrategy(strategy: InsertStrategy): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(strategies).values(strategy);
  return result[0].insertId;
}

export async function getUserStrategies(userId: number): Promise<Strategy[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select()
    .from(strategies)
    .where(eq(strategies.userId, userId))
    .orderBy(desc(strategies.createdAt));
}

export async function getStrategyById(strategyId: number): Promise<Strategy | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(strategies)
    .where(eq(strategies.id, strategyId))
    .limit(1);
  
  return result[0];
}

export async function updateStrategy(
  strategyId: number, 
  updates: Partial<InsertStrategy>
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db.update(strategies)
    .set(updates)
    .where(eq(strategies.id, strategyId));
}

export async function deleteStrategy(strategyId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db.delete(strategies).where(eq(strategies.id, strategyId));
}

// ==================== Backtest Functions ====================

export async function createBacktest(backtest: InsertBacktest): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(backtests).values(backtest);
  return result[0].insertId;
}

export async function getUserBacktests(userId: number, limit: number = 20): Promise<Backtest[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select()
    .from(backtests)
    .where(eq(backtests.userId, userId))
    .orderBy(desc(backtests.createdAt))
    .limit(limit);
}

export async function getBacktestById(backtestId: number): Promise<Backtest | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select()
    .from(backtests)
    .where(eq(backtests.id, backtestId))
    .limit(1);
  
  return result[0];
}

// ==================== Signal Functions ====================

export async function createSignal(signal: InsertSignal): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(signals).values(signal);
  return result[0].insertId;
}

export async function getLatestSignals(
  userId: number | null, 
  symbol?: string, 
  limit: number = 20
): Promise<Signal[]> {
  const db = await getDb();
  if (!db) return [];

  let query = db.select().from(signals);
  
  if (userId) {
    query = query.where(eq(signals.userId, userId)) as typeof query;
  }
  
  if (symbol) {
    query = query.where(eq(signals.symbol, symbol)) as typeof query;
  }

  return query.orderBy(desc(signals.createdAt)).limit(limit);
}

export async function getActiveSignals(symbol?: string): Promise<Signal[]> {
  const db = await getDb();
  if (!db) return [];

  const now = new Date();
  let query = db.select().from(signals);
  
  if (symbol) {
    query = query.where(eq(signals.symbol, symbol)) as typeof query;
  }

  const allSignals = await query.orderBy(desc(signals.createdAt)).limit(50);
  
  // Filter active signals (not expired)
  return allSignals.filter(s => !s.expiresAt || new Date(s.expiresAt) > now);
}

// ==================== Trade History Functions ====================

export async function createTrade(trade: InsertTradeHistory): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(tradeHistory).values(trade);
  return result[0].insertId;
}

export async function getUserTrades(
  userId: number, 
  status?: "open" | "closed" | "cancelled",
  limit: number = 50
): Promise<TradeHistory[]> {
  const db = await getDb();
  if (!db) return [];

  if (status) {
    return db.select()
      .from(tradeHistory)
      .where(and(
        eq(tradeHistory.userId, userId),
        eq(tradeHistory.status, status)
      ))
      .orderBy(desc(tradeHistory.entryTime))
      .limit(limit);
  }

  return db.select()
    .from(tradeHistory)
    .where(eq(tradeHistory.userId, userId))
    .orderBy(desc(tradeHistory.entryTime))
    .limit(limit);
}

export async function updateTrade(
  tradeId: number,
  updates: Partial<InsertTradeHistory>
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db.update(tradeHistory)
    .set(updates)
    .where(eq(tradeHistory.id, tradeId));
}

export async function closeTrade(
  tradeId: number,
  exitPrice: number,
  pnl: number,
  pnlPercent: number
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db.update(tradeHistory)
    .set({
      exitPrice: exitPrice.toString(),
      pnl: pnl.toString(),
      pnlPercent: pnlPercent.toString(),
      status: "closed",
      exitTime: new Date(),
    })
    .where(eq(tradeHistory.id, tradeId));
}

// ==================== Statistics Functions ====================

export async function getUserTradeStats(userId: number): Promise<{
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  totalPnl: number;
  winRate: number;
}> {
  const db = await getDb();
  if (!db) return { totalTrades: 0, winningTrades: 0, losingTrades: 0, totalPnl: 0, winRate: 0 };

  const trades = await db.select()
    .from(tradeHistory)
    .where(and(
      eq(tradeHistory.userId, userId),
      eq(tradeHistory.status, "closed")
    ) as any);

  const totalTrades = trades.length;
  const winningTrades = trades.filter(t => parseFloat(t.pnl || "0") > 0).length;
  const losingTrades = trades.filter(t => parseFloat(t.pnl || "0") <= 0).length;
  const totalPnl = trades.reduce((sum, t) => sum + parseFloat(t.pnl || "0"), 0);
  const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;

  return { totalTrades, winningTrades, losingTrades, totalPnl, winRate };
}
