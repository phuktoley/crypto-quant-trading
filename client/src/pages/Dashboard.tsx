import TradingLayout from "@/components/TradingLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  TrendingUp, 
  TrendingDown, 
  Activity,
  DollarSign,
  BarChart3,
  Zap
} from "lucide-react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts";
import { SUPPORTED_SYMBOLS } from "@shared/types";

export default function Dashboard() {
  // Fetch market data for top symbols
  const { data: marketData, isLoading: marketLoading } = trpc.market.getMultipleOverviews.useQuery({
    symbols: [...SUPPORTED_SYMBOLS].slice(0, 6),
  }, {
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch signals for BTC
  const { data: btcSignals, isLoading: signalsLoading } = trpc.analysis.getMultipleSignals.useQuery({
    symbol: "BTC/USDT",
    timeframe: "1h",
    strategyTypes: ["rsi", "macd", "bollinger", "ema_cross", "multi_factor"],
  }, {
    refetchInterval: 60000,
  });

  // Fetch BTC candles for chart
  const { data: btcCandles } = trpc.market.getCandles.useQuery({
    symbol: "BTC/USDT",
    timeframe: "1h",
    limit: 24,
  }, {
    refetchInterval: 60000,
  });

  const chartData = btcCandles?.map(candle => ({
    time: new Date(candle.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
    price: candle.close,
    volume: candle.volume / 1000000,
  })) || [];

  const getSignalBadge = (type: string, strength: string) => {
    if (type === "buy") {
      return <Badge className="signal-buy">{strength === "strong" ? "强烈买入" : "买入"}</Badge>;
    } else if (type === "sell") {
      return <Badge className="signal-sell">{strength === "strong" ? "强烈卖出" : "卖出"}</Badge>;
    }
    return <Badge className="signal-hold">观望</Badge>;
  };

  const formatPrice = (price: number) => {
    if (price >= 1000) return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (price >= 1) return price.toFixed(4);
    return price.toFixed(6);
  };

  const formatVolume = (volume: number) => {
    if (volume >= 1e9) return `${(volume / 1e9).toFixed(2)}B`;
    if (volume >= 1e6) return `${(volume / 1e6).toFixed(2)}M`;
    if (volume >= 1e3) return `${(volume / 1e3).toFixed(2)}K`;
    return volume.toFixed(2);
  };

  return (
    <TradingLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">市场概览</h1>
            <p className="text-muted-foreground">实时加密货币行情和交易信号</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Activity className="h-4 w-4 text-primary animate-pulse" />
            <span>实时更新中</span>
          </div>
        </div>

        {/* Market Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {marketLoading ? (
            Array(6).fill(0).map((_, i) => (
              <Card key={i} className="trading-card">
                <CardContent className="p-4">
                  <Skeleton className="h-6 w-24 mb-2" />
                  <Skeleton className="h-8 w-32 mb-2" />
                  <Skeleton className="h-4 w-20" />
                </CardContent>
              </Card>
            ))
          ) : (
            marketData?.map((market) => (
              <Card key={market.symbol} className="trading-card hover:border-primary/30 transition-colors">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{market.symbol}</span>
                    <div className={`flex items-center gap-1 ${market.changePercent24h >= 0 ? 'price-up' : 'price-down'}`}>
                      {market.changePercent24h >= 0 ? (
                        <TrendingUp className="h-4 w-4" />
                      ) : (
                        <TrendingDown className="h-4 w-4" />
                      )}
                      <span className="text-sm font-medium">
                        {market.changePercent24h >= 0 ? '+' : ''}{market.changePercent24h.toFixed(2)}%
                      </span>
                    </div>
                  </div>
                  <div className="text-2xl font-bold tabular-nums mb-1">
                    ${formatPrice(market.price)}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>24h高: ${formatPrice(market.high24h)}</span>
                    <span>24h低: ${formatPrice(market.low24h)}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    成交量: {formatVolume(market.volume24h)}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Charts and Signals Row */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Price Chart */}
          <Card className="trading-card lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                BTC/USDT 价格走势 (24h)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="oklch(0.65 0.18 145)" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="oklch(0.65 0.18 145)" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.01 260)" />
                    <XAxis 
                      dataKey="time" 
                      stroke="oklch(0.60 0.01 260)"
                      fontSize={12}
                    />
                    <YAxis 
                      stroke="oklch(0.60 0.01 260)"
                      fontSize={12}
                      domain={['auto', 'auto']}
                      tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'oklch(0.16 0.01 260)', 
                        border: '1px solid oklch(0.25 0.01 260)',
                        borderRadius: '8px'
                      }}
                      labelStyle={{ color: 'oklch(0.95 0.01 260)' }}
                      formatter={(value: number) => [`$${formatPrice(value)}`, '价格']}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="price" 
                      stroke="oklch(0.65 0.18 145)" 
                      fillOpacity={1}
                      fill="url(#colorPrice)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Trading Signals */}
          <Card className="trading-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" />
                BTC 交易信号
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {signalsLoading ? (
                  Array(5).fill(0).map((_, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-border/50">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-6 w-16" />
                    </div>
                  ))
                ) : (
                  btcSignals?.map((item, index) => (
                    <div key={index} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                      <div>
                        <span className="text-sm font-medium capitalize">
                          {item.strategyType.replace('_', ' ')}
                        </span>
                        <div className="text-xs text-muted-foreground">
                          置信度: {item.signal.confidence.toFixed(0)}%
                        </div>
                      </div>
                      {getSignalBadge(item.signal.type, item.signal.strength)}
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="stat-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <span className="stat-label">BTC 当前价格</span>
              </div>
              <div className="stat-value">
                ${marketData?.[0]?.price.toLocaleString('en-US', { maximumFractionDigits: 0 }) || '--'}
              </div>
            </CardContent>
          </Card>
          <Card className="stat-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                <span className="stat-label">24h 涨跌</span>
              </div>
              <div className={`stat-value ${(marketData?.[0]?.changePercent24h || 0) >= 0 ? 'price-up' : 'price-down'}`}>
                {(marketData?.[0]?.changePercent24h || 0) >= 0 ? '+' : ''}
                {marketData?.[0]?.changePercent24h.toFixed(2) || '--'}%
              </div>
            </CardContent>
          </Card>
          <Card className="stat-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="h-4 w-4 text-muted-foreground" />
                <span className="stat-label">活跃策略</span>
              </div>
              <div className="stat-value">9</div>
            </CardContent>
          </Card>
          <Card className="stat-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="h-4 w-4 text-muted-foreground" />
                <span className="stat-label">今日信号</span>
              </div>
              <div className="stat-value">{btcSignals?.filter(s => s.signal.type !== 'hold').length || 0}</div>
            </CardContent>
          </Card>
        </div>
      </div>
    </TradingLayout>
  );
}
