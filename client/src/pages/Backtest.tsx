import TradingLayout from "@/components/TradingLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState } from "react";
import { toast } from "sonner";
import { 
  Play, 
  TrendingUp, 
  TrendingDown,
  BarChart3,
  Target,
  Percent,
  DollarSign,
  Activity,
  Loader2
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
  Area,
  BarChart,
  Bar
} from "recharts";
import { SUPPORTED_SYMBOLS, STRATEGY_NAMES, type StrategyType, type Timeframe } from "@shared/types";

const TIMEFRAMES: { value: Timeframe; label: string }[] = [
  { value: "1m", label: "1分钟" },
  { value: "5m", label: "5分钟" },
  { value: "15m", label: "15分钟" },
  { value: "1h", label: "1小时" },
  { value: "4h", label: "4小时" },
  { value: "1d", label: "1天" },
];

const STRATEGY_OPTIONS: { value: StrategyType; label: string }[] = [
  { value: "rsi", label: "RSI策略" },
  { value: "macd", label: "MACD策略" },
  { value: "bollinger", label: "布林带策略" },
  { value: "ema_cross", label: "EMA交叉策略" },
  { value: "scalping", label: "剥头皮策略" },
  { value: "trend_following", label: "趋势跟踪策略" },
  { value: "momentum", label: "动量交易策略" },
  { value: "breakout", label: "突破交易策略" },
  { value: "multi_factor", label: "多因子策略" },
];

export default function Backtest() {
  const [symbol, setSymbol] = useState<string>("BTC/USDT");
  const [timeframe, setTimeframe] = useState<Timeframe>("1h");
  const [strategyType, setStrategyType] = useState<StrategyType>("multi_factor");
  const [initialCapital, setInitialCapital] = useState(10000);
  const [leverage, setLeverage] = useState(1);
  const [stopLoss, setStopLoss] = useState(2);
  const [takeProfit, setTakeProfit] = useState(4);
  const [candleLimit, setCandleLimit] = useState(500);
  
  const [backtestResult, setBacktestResult] = useState<any>(null);

  const backtestMutation = trpc.backtest.run.useMutation({
    onSuccess: (data) => {
      setBacktestResult(data);
      toast.success("回测完成！");
    },
    onError: (error) => {
      toast.error(`回测失败: ${error.message}`);
    },
  });

  const compareMutation = trpc.backtest.compare.useMutation({
    onSuccess: (data) => {
      setBacktestResult(data);
      toast.success("策略对比完成！");
    },
    onError: (error) => {
      toast.error(`对比失败: ${error.message}`);
    },
  });

  const runBacktest = () => {
    backtestMutation.mutate({
      symbol,
      timeframe,
      strategyType,
      strategyName: STRATEGY_NAMES[strategyType],
      initialCapital,
      leverage,
      stopLossPercent: stopLoss,
      takeProfitPercent: takeProfit,
      candleLimit,
    });
  };

  const compareStrategies = () => {
    compareMutation.mutate({
      symbol,
      timeframe,
      strategyTypes: ["rsi", "macd", "bollinger", "ema_cross", "multi_factor"],
      initialCapital,
      leverage,
      stopLossPercent: stopLoss,
      takeProfitPercent: takeProfit,
      candleLimit,
    });
  };

  const formatEquityCurve = (data: any) => {
    if (!data?.equityCurve) return [];
    return data.equityCurve.map((point: any, index: number) => ({
      index,
      time: new Date(point.timestamp).toLocaleDateString('zh-CN'),
      equity: point.equity,
    }));
  };

  const formatTradesForChart = (trades: any[]) => {
    if (!trades) return [];
    return trades.map((trade, index) => ({
      index: index + 1,
      pnl: trade.pnl,
      pnlPercent: trade.pnlPercent,
      side: trade.side,
    }));
  };

  const isLoading = backtestMutation.isPending || compareMutation.isPending;

  return (
    <TradingLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-bold">策略回测</h1>
          <p className="text-muted-foreground">使用历史数据测试和验证交易策略</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Configuration Panel */}
          <Card className="trading-card">
            <CardHeader>
              <CardTitle className="text-lg">回测配置</CardTitle>
              <CardDescription>设置回测参数</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Symbol Selection */}
              <div className="space-y-2">
                <Label>交易对</Label>
                <Select value={symbol} onValueChange={setSymbol}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SUPPORTED_SYMBOLS.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Timeframe Selection */}
              <div className="space-y-2">
                <Label>时间框架</Label>
                <Select value={timeframe} onValueChange={(v) => setTimeframe(v as Timeframe)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMEFRAMES.map((tf) => (
                      <SelectItem key={tf.value} value={tf.value}>{tf.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Strategy Selection */}
              <div className="space-y-2">
                <Label>策略类型</Label>
                <Select value={strategyType} onValueChange={(v) => setStrategyType(v as StrategyType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STRATEGY_OPTIONS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Initial Capital */}
              <div className="space-y-2">
                <Label>初始资金 (USDT)</Label>
                <Input 
                  type="number" 
                  value={initialCapital} 
                  onChange={(e) => setInitialCapital(Number(e.target.value))}
                  min={100}
                  max={1000000}
                />
              </div>

              {/* Leverage */}
              <div className="space-y-2">
                <Label>杠杆倍数: {leverage}x</Label>
                <Slider
                  value={[leverage]}
                  onValueChange={(v) => setLeverage(v[0])}
                  min={1}
                  max={20}
                  step={1}
                />
              </div>

              {/* Stop Loss */}
              <div className="space-y-2">
                <Label>止损比例: {stopLoss}%</Label>
                <Slider
                  value={[stopLoss]}
                  onValueChange={(v) => setStopLoss(v[0])}
                  min={0.5}
                  max={10}
                  step={0.5}
                />
              </div>

              {/* Take Profit */}
              <div className="space-y-2">
                <Label>止盈比例: {takeProfit}%</Label>
                <Slider
                  value={[takeProfit]}
                  onValueChange={(v) => setTakeProfit(v[0])}
                  min={1}
                  max={20}
                  step={0.5}
                />
              </div>

              {/* Data Points */}
              <div className="space-y-2">
                <Label>数据点数量: {candleLimit}</Label>
                <Slider
                  value={[candleLimit]}
                  onValueChange={(v) => setCandleLimit(v[0])}
                  min={100}
                  max={1000}
                  step={100}
                />
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-4">
                <Button 
                  className="w-full" 
                  onClick={runBacktest}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="mr-2 h-4 w-4" />
                  )}
                  运行回测
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={compareStrategies}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <BarChart3 className="mr-2 h-4 w-4" />
                  )}
                  对比多策略
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Results Panel */}
          <div className="lg:col-span-2 space-y-6">
            {backtestResult && !Array.isArray(backtestResult) ? (
              <>
                {/* Summary Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card className="stat-card">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span className="stat-label">最终资金</span>
                      </div>
                      <div className={`stat-value ${backtestResult.totalReturn >= 0 ? 'price-up' : 'price-down'}`}>
                        ${backtestResult.finalCapital.toFixed(2)}
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="stat-card">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Percent className="h-4 w-4 text-muted-foreground" />
                        <span className="stat-label">总收益率</span>
                      </div>
                      <div className={`stat-value ${backtestResult.totalReturnPercent >= 0 ? 'price-up' : 'price-down'}`}>
                        {backtestResult.totalReturnPercent >= 0 ? '+' : ''}{backtestResult.totalReturnPercent.toFixed(2)}%
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="stat-card">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Target className="h-4 w-4 text-muted-foreground" />
                        <span className="stat-label">胜率</span>
                      </div>
                      <div className="stat-value">
                        {backtestResult.winRate.toFixed(1)}%
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="stat-card">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingDown className="h-4 w-4 text-muted-foreground" />
                        <span className="stat-label">最大回撤</span>
                      </div>
                      <div className="stat-value price-down">
                        -{backtestResult.maxDrawdownPercent.toFixed(2)}%
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Detailed Stats */}
                <Card className="trading-card">
                  <CardHeader>
                    <CardTitle className="text-lg">详细统计</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <div className="text-sm text-muted-foreground">总交易次数</div>
                        <div className="text-lg font-semibold">{backtestResult.totalTrades}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">盈利交易</div>
                        <div className="text-lg font-semibold price-up">{backtestResult.winningTrades}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">亏损交易</div>
                        <div className="text-lg font-semibold price-down">{backtestResult.losingTrades}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">盈亏比</div>
                        <div className="text-lg font-semibold">{backtestResult.profitFactor.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">夏普比率</div>
                        <div className="text-lg font-semibold">{backtestResult.sharpeRatio.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">平均盈利</div>
                        <div className="text-lg font-semibold price-up">${backtestResult.averageWin.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">平均亏损</div>
                        <div className="text-lg font-semibold price-down">-${backtestResult.averageLoss.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">最大回撤</div>
                        <div className="text-lg font-semibold price-down">-${backtestResult.maxDrawdown.toFixed(2)}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Equity Curve */}
                <Card className="trading-card">
                  <CardHeader>
                    <CardTitle className="text-lg">资金曲线</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={formatEquityCurve(backtestResult)}>
                          <defs>
                            <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="oklch(0.65 0.18 145)" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="oklch(0.65 0.18 145)" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.01 260)" />
                          <XAxis dataKey="time" stroke="oklch(0.60 0.01 260)" fontSize={12} />
                          <YAxis 
                            stroke="oklch(0.60 0.01 260)" 
                            fontSize={12}
                            tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: 'oklch(0.16 0.01 260)', 
                              border: '1px solid oklch(0.25 0.01 260)',
                              borderRadius: '8px'
                            }}
                            formatter={(value: number) => [`$${value.toFixed(2)}`, '资金']}
                          />
                          <Area 
                            type="monotone" 
                            dataKey="equity" 
                            stroke="oklch(0.65 0.18 145)" 
                            fillOpacity={1}
                            fill="url(#colorEquity)"
                            strokeWidth={2}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Trade PnL Chart */}
                <Card className="trading-card">
                  <CardHeader>
                    <CardTitle className="text-lg">交易盈亏分布</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[200px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={formatTradesForChart(backtestResult.trades)}>
                          <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.01 260)" />
                          <XAxis dataKey="index" stroke="oklch(0.60 0.01 260)" fontSize={12} />
                          <YAxis 
                            stroke="oklch(0.60 0.01 260)" 
                            fontSize={12}
                            tickFormatter={(v) => `$${v.toFixed(0)}`}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: 'oklch(0.16 0.01 260)', 
                              border: '1px solid oklch(0.25 0.01 260)',
                              borderRadius: '8px'
                            }}
                            formatter={(value: number) => [`$${value.toFixed(2)}`, '盈亏']}
                          />
                          <Bar 
                            dataKey="pnl" 
                            fill="oklch(0.65 0.18 145)"
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : Array.isArray(backtestResult) ? (
              /* Strategy Comparison Results */
              <Card className="trading-card">
                <CardHeader>
                  <CardTitle className="text-lg">策略对比结果</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>策略</th>
                          <th>总收益率</th>
                          <th>胜率</th>
                          <th>最大回撤</th>
                          <th>夏普比率</th>
                          <th>交易次数</th>
                        </tr>
                      </thead>
                      <tbody>
                        {backtestResult.map((result: any, index: number) => (
                          <tr key={index}>
                            <td className="font-medium">{result.strategyName}</td>
                            <td className={result.totalReturnPercent >= 0 ? 'price-up' : 'price-down'}>
                              {result.totalReturnPercent >= 0 ? '+' : ''}{result.totalReturnPercent.toFixed(2)}%
                            </td>
                            <td>{result.winRate.toFixed(1)}%</td>
                            <td className="price-down">-{result.maxDrawdownPercent.toFixed(2)}%</td>
                            <td>{result.sharpeRatio.toFixed(2)}</td>
                            <td>{result.totalTrades}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            ) : (
              /* Empty State */
              <Card className="trading-card">
                <CardContent className="p-12 text-center">
                  <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">开始回测</h3>
                  <p className="text-muted-foreground">
                    配置参数后点击"运行回测"按钮，查看策略在历史数据上的表现
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </TradingLayout>
  );
}
