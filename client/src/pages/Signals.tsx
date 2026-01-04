import TradingLayout from "@/components/TradingLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState, useEffect } from "react";
import { 
  Zap, 
  TrendingUp, 
  TrendingDown,
  Activity,
  RefreshCw,
  AlertTriangle,
  Target,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  ReferenceLine
} from "recharts";
import { SUPPORTED_SYMBOLS, STRATEGY_NAMES, TIMEFRAME_NAMES, type StrategyType, type Timeframe } from "@shared/types";

const ALL_STRATEGIES: StrategyType[] = [
  "rsi", "macd", "bollinger", "ema_cross", "scalping",
  "trend_following", "momentum", "breakout", "multi_factor"
];

export default function Signals() {
  const [symbol, setSymbol] = useState<string>("BTC/USDT");
  const [timeframe, setTimeframe] = useState<Timeframe>("1h");
  const [selectedStrategy, setSelectedStrategy] = useState<StrategyType>("multi_factor");

  // Fetch signals for all strategies
  const { data: allSignals, isLoading: signalsLoading, refetch: refetchSignals } = trpc.analysis.getMultipleSignals.useQuery({
    symbol,
    timeframe,
    strategyTypes: ALL_STRATEGIES,
  }, {
    refetchInterval: 60000, // Refresh every minute
  });

  // Fetch detailed signal for selected strategy
  const { data: detailedSignal, isLoading: detailLoading } = trpc.analysis.getSignal.useQuery({
    symbol,
    timeframe,
    strategyType: selectedStrategy,
  }, {
    refetchInterval: 60000,
  });

  // Fetch market overview
  const { data: marketData } = trpc.market.getOverview.useQuery({ symbol }, {
    refetchInterval: 30000,
  });

  // Fetch candles for chart
  const { data: candles } = trpc.market.getCandles.useQuery({
    symbol,
    timeframe,
    limit: 50,
  }, {
    refetchInterval: 60000,
  });

  const getSignalBadge = (type: string, strength: string) => {
    if (type === "buy") {
      return (
        <Badge className="signal-buy text-sm px-3 py-1">
          <ArrowUpRight className="h-3 w-3 mr-1" />
          {strength === "strong" ? "强烈买入" : strength === "moderate" ? "买入" : "弱买入"}
        </Badge>
      );
    } else if (type === "sell") {
      return (
        <Badge className="signal-sell text-sm px-3 py-1">
          <ArrowDownRight className="h-3 w-3 mr-1" />
          {strength === "strong" ? "强烈卖出" : strength === "moderate" ? "卖出" : "弱卖出"}
        </Badge>
      );
    }
    return <Badge className="signal-hold text-sm px-3 py-1">观望</Badge>;
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 70) return "text-primary";
    if (confidence >= 50) return "text-warning";
    return "text-muted-foreground";
  };

  const chartData = candles?.map(candle => ({
    time: new Date(candle.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
    price: candle.close,
    high: candle.high,
    low: candle.low,
  })) || [];

  // Count signals by type
  const buySignals = allSignals?.filter(s => s.signal.type === "buy").length || 0;
  const sellSignals = allSignals?.filter(s => s.signal.type === "sell").length || 0;
  const holdSignals = allSignals?.filter(s => s.signal.type === "hold").length || 0;

  // Calculate consensus
  const getConsensus = () => {
    if (!allSignals) return { type: "hold", strength: "weak" };
    
    const buyScore = allSignals.filter(s => s.signal.type === "buy")
      .reduce((sum, s) => sum + s.signal.confidence, 0);
    const sellScore = allSignals.filter(s => s.signal.type === "sell")
      .reduce((sum, s) => sum + s.signal.confidence, 0);
    
    if (buyScore > sellScore && buyScore > 200) {
      return { type: "buy", strength: buyScore > 350 ? "strong" : "moderate" };
    } else if (sellScore > buyScore && sellScore > 200) {
      return { type: "sell", strength: sellScore > 350 ? "strong" : "moderate" };
    }
    return { type: "hold", strength: "weak" };
  };

  const consensus = getConsensus();

  return (
    <TradingLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">交易信号</h1>
            <p className="text-muted-foreground">实时生成的量化交易信号</p>
          </div>
          <div className="flex items-center gap-3">
            <Select value={symbol} onValueChange={setSymbol}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SUPPORTED_SYMBOLS.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={timeframe} onValueChange={(v) => setTimeframe(v as Timeframe)}>
              <SelectTrigger className="w-[100px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(TIMEFRAME_NAMES).map(([value, label]) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" onClick={() => refetchSignals()}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Market Overview */}
        {marketData && (
          <Card className="trading-card">
            <CardContent className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div>
                    <div className="text-sm text-muted-foreground">{symbol}</div>
                    <div className="text-2xl font-bold tabular-nums">
                      ${marketData.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className={`flex items-center gap-1 ${marketData.changePercent24h >= 0 ? 'price-up' : 'price-down'}`}>
                    {marketData.changePercent24h >= 0 ? (
                      <TrendingUp className="h-5 w-5" />
                    ) : (
                      <TrendingDown className="h-5 w-5" />
                    )}
                    <span className="text-lg font-semibold">
                      {marketData.changePercent24h >= 0 ? '+' : ''}{marketData.changePercent24h.toFixed(2)}%
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div>
                    <div className="text-xs text-muted-foreground">综合信号</div>
                    {getSignalBadge(consensus.type, consensus.strength)}
                  </div>
                  <div className="flex gap-4 text-sm">
                    <div className="text-center">
                      <div className="price-up font-semibold">{buySignals}</div>
                      <div className="text-xs text-muted-foreground">买入</div>
                    </div>
                    <div className="text-center">
                      <div className="text-muted-foreground font-semibold">{holdSignals}</div>
                      <div className="text-xs text-muted-foreground">观望</div>
                    </div>
                    <div className="text-center">
                      <div className="price-down font-semibold">{sellSignals}</div>
                      <div className="text-xs text-muted-foreground">卖出</div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Signal List */}
          <Card className="trading-card lg:col-span-1">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" />
                策略信号
              </CardTitle>
              <CardDescription>点击查看详情</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {signalsLoading ? (
                  Array(9).fill(0).map((_, i) => (
                    <div key={i} className="p-3 rounded-lg border border-border/50">
                      <Skeleton className="h-4 w-24 mb-2" />
                      <Skeleton className="h-6 w-16" />
                    </div>
                  ))
                ) : (
                  allSignals?.map((item, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedStrategy(item.strategyType)}
                      className={`w-full p-3 rounded-lg border text-left transition-colors ${
                        selectedStrategy === item.strategyType 
                          ? 'border-primary bg-primary/5' 
                          : 'border-border/50 hover:border-border hover:bg-muted/30'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">
                          {STRATEGY_NAMES[item.strategyType]}
                        </span>
                        <span className={`text-xs ${getConfidenceColor(item.signal.confidence)}`}>
                          {item.signal.confidence.toFixed(0)}%
                        </span>
                      </div>
                      {getSignalBadge(item.signal.type, item.signal.strength)}
                    </button>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Signal Detail */}
          <div className="lg:col-span-2 space-y-6">
            {/* Price Chart */}
            <Card className="trading-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">价格走势</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.01 260)" />
                      <XAxis dataKey="time" stroke="oklch(0.60 0.01 260)" fontSize={12} />
                      <YAxis 
                        stroke="oklch(0.60 0.01 260)" 
                        fontSize={12}
                        domain={['auto', 'auto']}
                        tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'oklch(0.16 0.01 260)', 
                          border: '1px solid oklch(0.25 0.01 260)',
                          borderRadius: '8px'
                        }}
                      />
                      {detailedSignal?.signal.suggestedEntry && (
                        <ReferenceLine 
                          y={detailedSignal.signal.suggestedEntry} 
                          stroke="oklch(0.65 0.18 145)" 
                          strokeDasharray="5 5"
                          label={{ value: '入场', fill: 'oklch(0.65 0.18 145)', fontSize: 12 }}
                        />
                      )}
                      {detailedSignal?.signal.suggestedStopLoss && (
                        <ReferenceLine 
                          y={detailedSignal.signal.suggestedStopLoss} 
                          stroke="oklch(0.60 0.20 25)" 
                          strokeDasharray="5 5"
                          label={{ value: '止损', fill: 'oklch(0.60 0.20 25)', fontSize: 12 }}
                        />
                      )}
                      {detailedSignal?.signal.suggestedTakeProfit && (
                        <ReferenceLine 
                          y={detailedSignal.signal.suggestedTakeProfit} 
                          stroke="oklch(0.55 0.15 200)" 
                          strokeDasharray="5 5"
                          label={{ value: '止盈', fill: 'oklch(0.55 0.15 200)', fontSize: 12 }}
                        />
                      )}
                      <Line 
                        type="monotone" 
                        dataKey="price" 
                        stroke="oklch(0.65 0.18 145)" 
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Signal Details */}
            {detailLoading ? (
              <Card className="trading-card">
                <CardContent className="p-6">
                  <Skeleton className="h-6 w-32 mb-4" />
                  <Skeleton className="h-20 w-full" />
                </CardContent>
              </Card>
            ) : detailedSignal ? (
              <Card className="trading-card">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">
                      {STRATEGY_NAMES[selectedStrategy]} 详情
                    </CardTitle>
                    {getSignalBadge(detailedSignal.signal.type, detailedSignal.signal.strength)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Signal Reasoning */}
                  <div className="p-4 rounded-lg bg-muted/30 border border-border/50">
                    <div className="text-sm text-muted-foreground mb-1">分析说明</div>
                    <p className="text-sm">{detailedSignal.signal.reasoning}</p>
                  </div>

                  {/* Trading Suggestions */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="stat-card">
                      <div className="stat-label">置信度</div>
                      <div className={`stat-value ${getConfidenceColor(detailedSignal.signal.confidence)}`}>
                        {detailedSignal.signal.confidence.toFixed(0)}%
                      </div>
                    </div>
                    {detailedSignal.signal.suggestedEntry && (
                      <div className="stat-card">
                        <div className="stat-label">建议入场</div>
                        <div className="stat-value text-primary">
                          ${detailedSignal.signal.suggestedEntry.toFixed(2)}
                        </div>
                      </div>
                    )}
                    {detailedSignal.signal.suggestedStopLoss && (
                      <div className="stat-card">
                        <div className="stat-label">建议止损</div>
                        <div className="stat-value price-down">
                          ${detailedSignal.signal.suggestedStopLoss.toFixed(2)}
                        </div>
                      </div>
                    )}
                    {detailedSignal.signal.suggestedTakeProfit && (
                      <div className="stat-card">
                        <div className="stat-label">建议止盈</div>
                        <div className="stat-value price-up">
                          ${detailedSignal.signal.suggestedTakeProfit.toFixed(2)}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Technical Indicators */}
                  <div>
                    <div className="text-sm font-medium mb-2">技术指标</div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {detailedSignal.indicators.rsi !== undefined && (
                        <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
                          <div className="text-xs text-muted-foreground">RSI</div>
                          <div className={`text-lg font-semibold ${
                            detailedSignal.indicators.rsi > 70 ? 'price-down' : 
                            detailedSignal.indicators.rsi < 30 ? 'price-up' : ''
                          }`}>
                            {detailedSignal.indicators.rsi.toFixed(1)}
                          </div>
                        </div>
                      )}
                      {detailedSignal.indicators.macd && (
                        <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
                          <div className="text-xs text-muted-foreground">MACD</div>
                          <div className={`text-lg font-semibold ${
                            detailedSignal.indicators.macd.histogram > 0 ? 'price-up' : 'price-down'
                          }`}>
                            {detailedSignal.indicators.macd.histogram.toFixed(2)}
                          </div>
                        </div>
                      )}
                      {detailedSignal.indicators.bollingerBands && (
                        <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
                          <div className="text-xs text-muted-foreground">BB位置</div>
                          <div className="text-lg font-semibold">
                            {((detailedSignal.signal.price - detailedSignal.indicators.bollingerBands.lower) / 
                              (detailedSignal.indicators.bollingerBands.upper - detailedSignal.indicators.bollingerBands.lower) * 100).toFixed(0)}%
                          </div>
                        </div>
                      )}
                      {detailedSignal.indicators.atr !== undefined && (
                        <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
                          <div className="text-xs text-muted-foreground">ATR</div>
                          <div className="text-lg font-semibold">
                            {detailedSignal.indicators.atr.toFixed(2)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Warning */}
                  <div className="flex items-start gap-2 p-3 rounded-lg bg-warning/10 border border-warning/20">
                    <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                    <p className="text-xs text-muted-foreground">
                      交易信号仅供参考，不构成投资建议。加密货币市场波动剧烈，请谨慎决策并做好风险管理。
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      </div>
    </TradingLayout>
  );
}
