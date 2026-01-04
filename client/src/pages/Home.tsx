import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import { 
  Activity, 
  TrendingUp, 
  LineChart, 
  Zap, 
  Shield, 
  BarChart3,
  ArrowRight,
  CheckCircle
} from "lucide-react";
import { useLocation } from "wouter";

export default function Home() {
  const { user, loading } = useAuth();
  const [, setLocation] = useLocation();

  const features = [
    {
      icon: LineChart,
      title: "策略回测",
      description: "支持RSI、MACD、布林带等多种主流量化策略的历史回测分析"
    },
    {
      icon: Zap,
      title: "实时信号",
      description: "分钟级和小时级短线交易信号，支持杠杆交易参数配置"
    },
    {
      icon: TrendingUp,
      title: "多因子模型",
      description: "价格、成交量、波动率、动量等多因子综合分析"
    },
    {
      icon: Shield,
      title: "风险管理",
      description: "止损止盈设置、仓位管理、单笔风险控制"
    },
    {
      icon: BarChart3,
      title: "可视化分析",
      description: "收益曲线、最大回撤、胜率等关键指标展示"
    },
    {
      icon: Activity,
      title: "实时数据",
      description: "接入Binance等主流交易所，获取实时行情数据"
    }
  ];

  const strategies = [
    "RSI超买超卖策略",
    "MACD金叉死叉策略",
    "布林带突破策略",
    "EMA交叉策略",
    "剥头皮策略",
    "趋势跟踪策略",
    "动量交易策略",
    "突破交易策略",
    "多因子综合策略"
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/95 backdrop-blur sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <Activity className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold text-gradient">CryptoQuant Pro</span>
          </div>
          <div className="flex items-center gap-4">
            {loading ? (
              <div className="h-9 w-20 bg-muted animate-pulse rounded-md" />
            ) : user ? (
              <Button onClick={() => setLocation("/dashboard")}>
                进入仪表盘
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={() => window.location.href = getLoginUrl()}>
                登录
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 md:py-32">
        <div className="container">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
              专业的
              <span className="text-gradient"> 加密货币量化交易 </span>
              分析平台
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              集成主流量化策略回测、实时交易信号、多因子分析模型，
              借鉴幻方量化等顶级机构的策略思路，助您做出更明智的投资决策
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {user ? (
                <Button size="lg" onClick={() => setLocation("/dashboard")} className="text-lg px-8">
                  开始使用
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              ) : (
                <Button size="lg" onClick={() => window.location.href = getLoginUrl()} className="text-lg px-8">
                  免费开始
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              )}
              <Button size="lg" variant="outline" onClick={() => setLocation("/dashboard")} className="text-lg px-8">
                查看演示
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 bg-card/30">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">核心功能</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              全方位的量化交易分析工具，从策略回测到实时信号，一站式解决您的交易需求
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <div 
                key={index} 
                className="trading-card hover:border-primary/50 transition-colors group"
              >
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Strategies Section */}
      <section className="py-20">
        <div className="container">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold mb-4">支持多种主流策略</h2>
              <p className="text-muted-foreground mb-6">
                内置9种经过验证的量化交易策略，涵盖技术指标分析、趋势跟踪、动量交易等多种类型，
                支持分钟级和小时级时间框架，满足不同交易风格的需求。
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {strategies.map((strategy, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-primary shrink-0" />
                    <span className="text-sm">{strategy}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="trading-card p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">策略类型</span>
                  <span className="text-sm font-medium">多因子综合策略</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">时间框架</span>
                  <span className="text-sm font-medium">1小时</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">交易对</span>
                  <span className="text-sm font-medium">BTC/USDT</span>
                </div>
                <div className="h-px bg-border my-4" />
                <div className="grid grid-cols-2 gap-4">
                  <div className="stat-card">
                    <div className="stat-label">胜率</div>
                    <div className="stat-value text-primary">68.5%</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">盈亏比</div>
                    <div className="stat-value">1.85</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">最大回撤</div>
                    <div className="stat-value text-destructive">-12.3%</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">夏普比率</div>
                    <div className="stat-value">1.42</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-card/30">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-4">开始您的量化交易之旅</h2>
            <p className="text-muted-foreground mb-8">
              立即注册，获取实时交易信号和专业的策略分析工具
            </p>
            {user ? (
              <Button size="lg" onClick={() => setLocation("/dashboard")} className="text-lg px-8">
                进入仪表盘
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            ) : (
              <Button size="lg" onClick={() => window.location.href = getLoginUrl()} className="text-lg px-8">
                免费注册
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border/50">
        <div className="container">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              <span className="font-semibold">CryptoQuant Pro</span>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2025 CryptoQuant Pro. 仅供学习研究使用，不构成投资建议。
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
