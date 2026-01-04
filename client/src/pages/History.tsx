import TradingLayout from "@/components/TradingLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  History as HistoryIcon, 
  TrendingUp, 
  TrendingDown,
  Activity,
  Target,
  DollarSign,
  Percent,
  ArrowUpRight,
  ArrowDownRight,
  Clock
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";

export default function History() {
  const { user } = useAuth();

  // Fetch trade history
  const { data: allTrades, isLoading: tradesLoading } = trpc.trades.list.useQuery(
    { limit: 50 },
    { enabled: !!user }
  );

  const { data: openTrades } = trpc.trades.list.useQuery(
    { status: "open", limit: 20 },
    { enabled: !!user }
  );

  const { data: closedTrades } = trpc.trades.list.useQuery(
    { status: "closed", limit: 30 },
    { enabled: !!user }
  );

  // Fetch trade statistics
  const { data: stats, isLoading: statsLoading } = trpc.trades.stats.useQuery(
    undefined,
    { enabled: !!user }
  );

  const formatDate = (date: Date | string | null) => {
    if (!date) return "-";
    return new Date(date).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatPrice = (price: string | null) => {
    if (!price) return "-";
    const num = parseFloat(price);
    return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const formatPnl = (pnl: string | null) => {
    if (!pnl) return "-";
    const num = parseFloat(pnl);
    return num >= 0 ? `+$${num.toFixed(2)}` : `-$${Math.abs(num).toFixed(2)}`;
  };

  // Prepare chart data
  const pnlChartData = closedTrades?.slice(0, 20).map((trade, index) => ({
    index: index + 1,
    pnl: parseFloat(trade.pnl || "0"),
    side: trade.side,
  })).reverse() || [];

  const pieData = [
    { name: "盈利", value: stats?.winningTrades || 0, color: "oklch(0.65 0.18 145)" },
    { name: "亏损", value: stats?.losingTrades || 0, color: "oklch(0.60 0.20 25)" },
  ];

  if (!user) {
    return (
      <TradingLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Card className="trading-card max-w-md">
            <CardContent className="p-8 text-center">
              <HistoryIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">需要登录</h3>
              <p className="text-muted-foreground">
                请登录后查看您的交易历史
              </p>
            </CardContent>
          </Card>
        </div>
      </TradingLayout>
    );
  }

  return (
    <TradingLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-bold">交易历史</h1>
          <p className="text-muted-foreground">查看您的交易记录和统计数据</p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {statsLoading ? (
            Array(5).fill(0).map((_, i) => (
              <Card key={i} className="stat-card">
                <CardContent className="p-4">
                  <Skeleton className="h-4 w-16 mb-2" />
                  <Skeleton className="h-8 w-20" />
                </CardContent>
              </Card>
            ))
          ) : (
            <>
              <Card className="stat-card">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Activity className="h-4 w-4 text-muted-foreground" />
                    <span className="stat-label">总交易</span>
                  </div>
                  <div className="stat-value">{stats?.totalTrades || 0}</div>
                </CardContent>
              </Card>
              <Card className="stat-card">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    <span className="stat-label">盈利交易</span>
                  </div>
                  <div className="stat-value price-up">{stats?.winningTrades || 0}</div>
                </CardContent>
              </Card>
              <Card className="stat-card">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingDown className="h-4 w-4 text-muted-foreground" />
                    <span className="stat-label">亏损交易</span>
                  </div>
                  <div className="stat-value price-down">{stats?.losingTrades || 0}</div>
                </CardContent>
              </Card>
              <Card className="stat-card">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="h-4 w-4 text-muted-foreground" />
                    <span className="stat-label">胜率</span>
                  </div>
                  <div className="stat-value">{stats?.winRate.toFixed(1) || 0}%</div>
                </CardContent>
              </Card>
              <Card className="stat-card">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <span className="stat-label">总盈亏</span>
                  </div>
                  <div className={`stat-value ${(stats?.totalPnl || 0) >= 0 ? 'price-up' : 'price-down'}`}>
                    {(stats?.totalPnl || 0) >= 0 ? '+' : ''}{(stats?.totalPnl || 0).toFixed(2)}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {/* Charts Row */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* PnL Chart */}
          <Card className="trading-card lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">盈亏分布</CardTitle>
              <CardDescription>最近20笔交易的盈亏情况</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[250px]">
                {pnlChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={pnlChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.01 260)" />
                      <XAxis dataKey="index" stroke="oklch(0.60 0.01 260)" fontSize={12} />
                      <YAxis 
                        stroke="oklch(0.60 0.01 260)" 
                        fontSize={12}
                        tickFormatter={(v) => `$${v}`}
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
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    暂无交易数据
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Win Rate Pie */}
          <Card className="trading-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">胜率分析</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[250px]">
                {stats && stats.totalTrades > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'oklch(0.16 0.01 260)', 
                          border: '1px solid oklch(0.25 0.01 260)',
                          borderRadius: '8px'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    暂无数据
                  </div>
                )}
              </div>
              <div className="flex justify-center gap-6 mt-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-primary" />
                  <span className="text-sm">盈利</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-destructive" />
                  <span className="text-sm">亏损</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Trade History Table */}
        <Card className="trading-card">
          <CardHeader>
            <CardTitle className="text-lg">交易记录</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="all">
              <TabsList className="mb-4">
                <TabsTrigger value="all">全部</TabsTrigger>
                <TabsTrigger value="open">持仓中</TabsTrigger>
                <TabsTrigger value="closed">已平仓</TabsTrigger>
              </TabsList>
              
              <TabsContent value="all">
                <TradeTable trades={allTrades} isLoading={tradesLoading} formatDate={formatDate} formatPrice={formatPrice} formatPnl={formatPnl} />
              </TabsContent>
              
              <TabsContent value="open">
                <TradeTable trades={openTrades} isLoading={tradesLoading} formatDate={formatDate} formatPrice={formatPrice} formatPnl={formatPnl} />
              </TabsContent>
              
              <TabsContent value="closed">
                <TradeTable trades={closedTrades} isLoading={tradesLoading} formatDate={formatDate} formatPrice={formatPrice} formatPnl={formatPnl} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </TradingLayout>
  );
}

function TradeTable({ 
  trades, 
  isLoading, 
  formatDate, 
  formatPrice, 
  formatPnl 
}: { 
  trades: any[] | undefined;
  isLoading: boolean;
  formatDate: (date: Date | string | null) => string;
  formatPrice: (price: string | null) => string;
  formatPnl: (pnl: string | null) => string;
}) {
  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array(5).fill(0).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (!trades || trades.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <HistoryIcon className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p>暂无交易记录</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th>交易对</th>
            <th>方向</th>
            <th>入场价</th>
            <th>出场价</th>
            <th>数量</th>
            <th>杠杆</th>
            <th>盈亏</th>
            <th>状态</th>
            <th>时间</th>
          </tr>
        </thead>
        <tbody>
          {trades.map((trade) => (
            <tr key={trade.id}>
              <td className="font-medium">{trade.symbol}</td>
              <td>
                <Badge className={trade.side === "long" ? "signal-buy" : "signal-sell"}>
                  {trade.side === "long" ? (
                    <><ArrowUpRight className="h-3 w-3 mr-1" />做多</>
                  ) : (
                    <><ArrowDownRight className="h-3 w-3 mr-1" />做空</>
                  )}
                </Badge>
              </td>
              <td className="tabular-nums">${formatPrice(trade.entryPrice)}</td>
              <td className="tabular-nums">{trade.exitPrice ? `$${formatPrice(trade.exitPrice)}` : "-"}</td>
              <td className="tabular-nums">{parseFloat(trade.quantity || "0").toFixed(4)}</td>
              <td>{trade.leverage}x</td>
              <td className={`tabular-nums font-medium ${
                parseFloat(trade.pnl || "0") >= 0 ? 'price-up' : 'price-down'
              }`}>
                {trade.pnl ? formatPnl(trade.pnl) : "-"}
              </td>
              <td>
                <Badge variant={
                  trade.status === "open" ? "default" : 
                  trade.status === "closed" ? "secondary" : "outline"
                }>
                  {trade.status === "open" ? "持仓中" : 
                   trade.status === "closed" ? "已平仓" : "已取消"}
                </Badge>
              </td>
              <td className="text-muted-foreground text-xs">
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDate(trade.entryTime)}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
