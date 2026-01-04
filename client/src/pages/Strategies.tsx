import TradingLayout from "@/components/TradingLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { toast } from "sonner";
import { 
  Plus, 
  Settings, 
  Trash2, 
  Edit,
  Play,
  Pause,
  Copy,
  Activity,
  Loader2
} from "lucide-react";
import { SUPPORTED_SYMBOLS, STRATEGY_NAMES, TIMEFRAME_NAMES, DEFAULT_STRATEGY_PARAMS, type StrategyType, type Timeframe } from "@shared/types";

export default function Strategies() {
  const { user } = useAuth();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingStrategy, setEditingStrategy] = useState<any>(null);
  
  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [strategyType, setStrategyType] = useState<StrategyType>("multi_factor");
  const [timeframe, setTimeframe] = useState<Timeframe>("1h");
  const [symbol, setSymbol] = useState("BTC/USDT");
  const [leverage, setLeverage] = useState(1);
  const [stopLoss, setStopLoss] = useState("2.00");
  const [takeProfit, setTakeProfit] = useState("4.00");
  const [maxPositionSize, setMaxPositionSize] = useState("1000.00");

  const utils = trpc.useUtils();

  // Fetch user's strategies
  const { data: strategies, isLoading } = trpc.strategy.list.useQuery(undefined, {
    enabled: !!user,
  });

  // Create strategy mutation
  const createMutation = trpc.strategy.create.useMutation({
    onSuccess: () => {
      toast.success("策略创建成功！");
      setIsCreateOpen(false);
      resetForm();
      utils.strategy.list.invalidate();
    },
    onError: (error) => {
      toast.error(`创建失败: ${error.message}`);
    },
  });

  // Update strategy mutation
  const updateMutation = trpc.strategy.update.useMutation({
    onSuccess: () => {
      toast.success("策略更新成功！");
      setEditingStrategy(null);
      utils.strategy.list.invalidate();
    },
    onError: (error) => {
      toast.error(`更新失败: ${error.message}`);
    },
  });

  // Delete strategy mutation
  const deleteMutation = trpc.strategy.delete.useMutation({
    onSuccess: () => {
      toast.success("策略已删除");
      utils.strategy.list.invalidate();
    },
    onError: (error) => {
      toast.error(`删除失败: ${error.message}`);
    },
  });

  const resetForm = () => {
    setName("");
    setDescription("");
    setStrategyType("multi_factor");
    setTimeframe("1h");
    setSymbol("BTC/USDT");
    setLeverage(1);
    setStopLoss("2.00");
    setTakeProfit("4.00");
    setMaxPositionSize("1000.00");
  };

  const handleCreate = () => {
    if (!name.trim()) {
      toast.error("请输入策略名称");
      return;
    }
    
    createMutation.mutate({
      name,
      description,
      strategyType,
      timeframe,
      symbol,
      leverage,
      stopLossPercent: stopLoss,
      takeProfitPercent: takeProfit,
      maxPositionSize,
      parameters: DEFAULT_STRATEGY_PARAMS[strategyType],
    });
  };

  const handleUpdate = () => {
    if (!editingStrategy) return;
    
    updateMutation.mutate({
      id: editingStrategy.id,
      name,
      description,
      leverage,
      stopLossPercent: stopLoss,
      takeProfitPercent: takeProfit,
      maxPositionSize,
    });
  };

  const handleEdit = (strategy: any) => {
    setEditingStrategy(strategy);
    setName(strategy.name);
    setDescription(strategy.description || "");
    setStrategyType(strategy.strategyType);
    setTimeframe(strategy.timeframe);
    setSymbol(strategy.symbol);
    setLeverage(strategy.leverage || 1);
    setStopLoss(strategy.stopLossPercent || "2.00");
    setTakeProfit(strategy.takeProfitPercent || "4.00");
    setMaxPositionSize(strategy.maxPositionSize || "1000.00");
  };

  const handleToggleActive = (strategy: any) => {
    updateMutation.mutate({
      id: strategy.id,
      isActive: !strategy.isActive,
    });
  };

  if (!user) {
    return (
      <TradingLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Card className="trading-card max-w-md">
            <CardContent className="p-8 text-center">
              <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">需要登录</h3>
              <p className="text-muted-foreground">
                请登录后管理您的交易策略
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">策略配置</h1>
            <p className="text-muted-foreground">管理您的量化交易策略</p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => { resetForm(); setIsCreateOpen(true); }}>
                <Plus className="mr-2 h-4 w-4" />
                新建策略
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>创建新策略</DialogTitle>
                <DialogDescription>配置您的量化交易策略参数</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>策略名称</Label>
                  <Input 
                    value={name} 
                    onChange={(e) => setName(e.target.value)}
                    placeholder="例如：BTC短线RSI策略"
                  />
                </div>
                <div className="space-y-2">
                  <Label>描述（可选）</Label>
                  <Textarea 
                    value={description} 
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="策略说明..."
                    rows={2}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>策略类型</Label>
                    <Select value={strategyType} onValueChange={(v) => setStrategyType(v as StrategyType)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(STRATEGY_NAMES).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>时间框架</Label>
                    <Select value={timeframe} onValueChange={(v) => setTimeframe(v as Timeframe)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(TIMEFRAME_NAMES).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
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
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>止损 (%)</Label>
                    <Input 
                      type="number" 
                      value={stopLoss} 
                      onChange={(e) => setStopLoss(e.target.value)}
                      step="0.1"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>止盈 (%)</Label>
                    <Input 
                      type="number" 
                      value={takeProfit} 
                      onChange={(e) => setTakeProfit(e.target.value)}
                      step="0.1"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>最大仓位</Label>
                    <Input 
                      type="number" 
                      value={maxPositionSize} 
                      onChange={(e) => setMaxPositionSize(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsCreateOpen(false)}>取消</Button>
                <Button onClick={handleCreate} disabled={createMutation.isPending}>
                  {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  创建
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Strategy List */}
        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array(3).fill(0).map((_, i) => (
              <Card key={i} className="trading-card">
                <CardContent className="p-6">
                  <div className="h-32 bg-muted animate-pulse rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : strategies && strategies.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {strategies.map((strategy) => (
              <Card key={strategy.id} className={`trading-card ${strategy.isActive ? 'border-primary/50' : ''}`}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{strategy.name}</CardTitle>
                      <CardDescription className="text-xs mt-1">
                        {STRATEGY_NAMES[strategy.strategyType as StrategyType]}
                      </CardDescription>
                    </div>
                    <Badge variant={strategy.isActive ? "default" : "secondary"}>
                      {strategy.isActive ? "运行中" : "已停止"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {strategy.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {strategy.description}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">交易对:</span>
                      <span className="ml-1 font-medium">{strategy.symbol}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">周期:</span>
                      <span className="ml-1 font-medium">{TIMEFRAME_NAMES[strategy.timeframe as Timeframe]}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">杠杆:</span>
                      <span className="ml-1 font-medium">{strategy.leverage}x</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">止损:</span>
                      <span className="ml-1 font-medium">{strategy.stopLossPercent}%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border/50">
                    <div className="flex items-center gap-2">
                      <Switch 
                        checked={strategy.isActive || false}
                        onCheckedChange={() => handleToggleActive(strategy)}
                      />
                      <span className="text-xs text-muted-foreground">
                        {strategy.isActive ? "运行" : "停止"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => handleEdit(strategy)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => {
                          if (confirm("确定要删除此策略吗？")) {
                            deleteMutation.mutate({ id: strategy.id });
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="trading-card">
            <CardContent className="p-12 text-center">
              <Settings className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">暂无策略</h3>
              <p className="text-muted-foreground mb-4">
                创建您的第一个量化交易策略
              </p>
              <Button onClick={() => setIsCreateOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                新建策略
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Edit Dialog */}
        <Dialog open={!!editingStrategy} onOpenChange={(open) => !open && setEditingStrategy(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>编辑策略</DialogTitle>
              <DialogDescription>修改策略参数</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>策略名称</Label>
                <Input 
                  value={name} 
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>描述</Label>
                <Textarea 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                />
              </div>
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
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>止损 (%)</Label>
                  <Input 
                    type="number" 
                    value={stopLoss} 
                    onChange={(e) => setStopLoss(e.target.value)}
                    step="0.1"
                  />
                </div>
                <div className="space-y-2">
                  <Label>止盈 (%)</Label>
                  <Input 
                    type="number" 
                    value={takeProfit} 
                    onChange={(e) => setTakeProfit(e.target.value)}
                    step="0.1"
                  />
                </div>
                <div className="space-y-2">
                  <Label>最大仓位</Label>
                  <Input 
                    type="number" 
                    value={maxPositionSize} 
                    onChange={(e) => setMaxPositionSize(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingStrategy(null)}>取消</Button>
              <Button onClick={handleUpdate} disabled={updateMutation.isPending}>
                {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                保存
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Strategy Templates */}
        <Card className="trading-card">
          <CardHeader>
            <CardTitle className="text-lg">策略模板</CardTitle>
            <CardDescription>快速创建常用策略</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              {[
                { type: "scalping" as StrategyType, desc: "适合1-15分钟短线交易", timeframe: "5m" as Timeframe },
                { type: "trend_following" as StrategyType, desc: "适合1-4小时趋势交易", timeframe: "1h" as Timeframe },
                { type: "multi_factor" as StrategyType, desc: "综合多因子分析", timeframe: "4h" as Timeframe },
              ].map((template) => (
                <div key={template.type} className="p-4 rounded-lg border border-border/50 hover:border-primary/50 transition-colors">
                  <h4 className="font-medium mb-1">{STRATEGY_NAMES[template.type]}</h4>
                  <p className="text-xs text-muted-foreground mb-3">{template.desc}</p>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      setStrategyType(template.type);
                      setTimeframe(template.timeframe);
                      setName(`${STRATEGY_NAMES[template.type]} - BTC`);
                      setIsCreateOpen(true);
                    }}
                  >
                    <Copy className="mr-2 h-3 w-3" />
                    使用模板
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </TradingLayout>
  );
}
