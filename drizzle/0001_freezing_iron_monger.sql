CREATE TABLE `backtests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`strategyId` int NOT NULL,
	`symbol` varchar(20) NOT NULL,
	`timeframe` varchar(10) NOT NULL,
	`startDate` timestamp NOT NULL,
	`endDate` timestamp NOT NULL,
	`initialCapital` decimal(15,2) NOT NULL,
	`finalCapital` decimal(15,2) NOT NULL,
	`totalReturn` decimal(10,4),
	`maxDrawdown` decimal(10,4),
	`winRate` decimal(5,2),
	`totalTrades` int DEFAULT 0,
	`winningTrades` int DEFAULT 0,
	`losingTrades` int DEFAULT 0,
	`sharpeRatio` decimal(6,3),
	`profitFactor` decimal(6,3),
	`equityCurve` json,
	`trades` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `backtests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `marketDataCache` (
	`id` int AUTO_INCREMENT NOT NULL,
	`symbol` varchar(20) NOT NULL,
	`timeframe` varchar(10) NOT NULL,
	`timestamp` timestamp NOT NULL,
	`open` decimal(20,8) NOT NULL,
	`high` decimal(20,8) NOT NULL,
	`low` decimal(20,8) NOT NULL,
	`close` decimal(20,8) NOT NULL,
	`volume` decimal(25,8) NOT NULL,
	CONSTRAINT `marketDataCache_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `signals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`strategyId` int,
	`symbol` varchar(20) NOT NULL,
	`signalType` enum('buy','sell','hold') NOT NULL,
	`strength` enum('weak','moderate','strong') DEFAULT 'moderate',
	`price` decimal(20,8) NOT NULL,
	`suggestedEntry` decimal(20,8),
	`suggestedStopLoss` decimal(20,8),
	`suggestedTakeProfit` decimal(20,8),
	`confidence` decimal(5,2),
	`indicators` json,
	`reasoning` text,
	`expiresAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `signals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `strategies` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`description` text,
	`strategyType` enum('rsi','macd','bollinger','ema_cross','scalping','trend_following','momentum','breakout','multi_factor') NOT NULL,
	`timeframe` enum('1m','5m','15m','1h','4h','1d') NOT NULL,
	`symbol` varchar(20) NOT NULL DEFAULT 'BTC/USDT',
	`parameters` json,
	`leverage` int DEFAULT 1,
	`stopLossPercent` decimal(5,2) DEFAULT '2.00',
	`takeProfitPercent` decimal(5,2) DEFAULT '4.00',
	`maxPositionSize` decimal(10,2) DEFAULT '1000.00',
	`isActive` boolean DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `strategies_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tradeHistory` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`strategyId` int,
	`signalId` int,
	`symbol` varchar(20) NOT NULL,
	`side` enum('long','short') NOT NULL,
	`entryPrice` decimal(20,8) NOT NULL,
	`exitPrice` decimal(20,8),
	`quantity` decimal(20,8) NOT NULL,
	`leverage` int DEFAULT 1,
	`stopLoss` decimal(20,8),
	`takeProfit` decimal(20,8),
	`pnl` decimal(15,2),
	`pnlPercent` decimal(10,4),
	`fees` decimal(10,4),
	`status` enum('open','closed','cancelled') DEFAULT 'open',
	`isSimulated` boolean DEFAULT true,
	`entryTime` timestamp NOT NULL DEFAULT (now()),
	`exitTime` timestamp,
	`notes` text,
	CONSTRAINT `tradeHistory_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `riskLevel` enum('conservative','moderate','aggressive') DEFAULT 'moderate';--> statement-breakpoint
ALTER TABLE `users` ADD `defaultLeverage` int DEFAULT 3;