import { Router } from "express";

const router = Router();

const BASE_PRICES: Record<string, { price: number; change24h: number; volume: number }> = {
  "BTCUSDT": { price: 67432.5, change24h: 2.34, volume: 28_450_000_000 },
  "ETHUSDT": { price: 3521.8, change24h: -1.12, volume: 14_200_000_000 },
  "BNBUSDT": { price: 598.4, change24h: 0.87, volume: 1_870_000_000 },
  "SOLUSDT": { price: 182.6, change24h: 4.21, volume: 3_560_000_000 },
  "ADAUSDT": { price: 0.4812, change24h: -0.56, volume: 542_000_000 },
  "XRPUSDT": { price: 0.5843, change24h: 1.78, volume: 1_230_000_000 },
  "DOGEUSDT": { price: 0.1643, change24h: 5.43, volume: 2_100_000_000 },
  "AVAXUSDT": { price: 41.23, change24h: 3.12, volume: 760_000_000 },
  "DOTUSDT": { price: 8.765, change24h: -2.34, volume: 342_000_000 },
  "MATICUSDT": { price: 0.9234, change24h: 1.23, volume: 432_000_000 },
  "LTCUSDT": { price: 87.45, change24h: 0.34, volume: 421_000_000 },
  "LINKUSDT": { price: 18.76, change24h: 2.87, volume: 673_000_000 },
  "UNIUSDT": { price: 12.34, change24h: -1.45, volume: 234_000_000 },
  "ATOMUSDT": { price: 10.45, change24h: 0.67, volume: 187_000_000 },
  "NEARUSDT": { price: 7.123, change24h: 3.45, volume: 298_000_000 },
};

router.get("/prices", (req, res): void => {
  const now = Date.now();
  const prices = Object.entries(BASE_PRICES).map(([symbol, data]) => {
    // Add slight randomness to simulate live prices
    const noise = (Math.sin(now / 5000 + symbol.length) * 0.002);
    const price = parseFloat((data.price * (1 + noise)).toFixed(data.price > 100 ? 2 : 4));
    return {
      symbol,
      price,
      change24h: parseFloat((data.change24h + Math.sin(now / 10000) * 0.1).toFixed(2)),
      volume: data.volume,
    };
  });

  res.json(prices);
});

export default router;
