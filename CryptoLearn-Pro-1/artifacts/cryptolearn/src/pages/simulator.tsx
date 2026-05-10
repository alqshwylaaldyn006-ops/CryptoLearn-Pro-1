import { useState, useEffect, useRef, useCallback } from "react";
import { useGetSimulatorPrices, getGetSimulatorPricesQueryKey } from "@workspace/api-client-react";
import { TrendingUp, TrendingDown, ChevronDown, X, Plus } from "lucide-react";
import Navbar from "@/components/navbar";

// ── Types ──────────────────────────────────────────────────────────────────────
type Candle = { o: number; h: number; l: number; c: number; v: number; t: number };
type Position = { id: string; pair: string; side: "buy" | "sell"; entry: number; size: number; sl: number | null; tp: number | null };
type OrderType = "market" | "limit";
type TimeFrame = "1م" | "5م" | "15م" | "1س" | "4س" | "يوم" | "أسبوع";

const PAIRS = ["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT", "XRPUSDT", "DOGEUSDT", "ADAUSDT", "AVAXUSDT", "DOTUSDT", "MATICUSDT"];
const TF_LABELS: TimeFrame[] = ["1م", "5م", "15م", "1س", "4س", "يوم", "أسبوع"];

const BASE_PRICES: Record<string, number> = {
  BTCUSDT: 67500, ETHUSDT: 3450, BNBUSDT: 590, SOLUSDT: 175,
  XRPUSDT: 0.58, DOGEUSDT: 0.16, ADAUSDT: 0.48, AVAXUSDT: 38,
  DOTUSDT: 7.8, MATICUSDT: 0.9,
};

function fmtPrice(p: number) {
  if (p >= 1000) return p.toLocaleString("en", { maximumFractionDigits: 1 });
  if (p >= 1) return p.toFixed(2);
  return p.toFixed(4);
}
function fmtPct(p: number) {
  return (p >= 0 ? "+" : "") + p.toFixed(2) + "%";
}
function fmtPnl(p: number) {
  return (p >= 0 ? "+" : "") + p.toFixed(2) + " USDT";
}

// ── Chart ──────────────────────────────────────────────────────────────────────
function generateCandles(base: number, count = 80): Candle[] {
  const candles: Candle[] = [];
  let price = base * (0.88 + Math.random() * 0.1);
  const now = Date.now();
  for (let i = 0; i < count; i++) {
    const change = (Math.random() - 0.48) * 0.022 * price;
    const open = price;
    const close = price + change;
    const high = Math.max(open, close) * (1 + Math.random() * 0.008);
    const low = Math.min(open, close) * (1 - Math.random() * 0.008);
    const vol = 500 + Math.random() * 2000;
    candles.push({ o: open, h: high, l: low, c: close, v: vol, t: now - (count - i) * 60000 });
    price = close;
  }
  return candles;
}

function drawChart(canvas: HTMLCanvasElement, candles: Candle[], currentPrice: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  const volH = 50;
  const chartH = H - volH - 10;
  const PAD_L = 65, PAD_R = 8, PAD_T = 15, PAD_B = 25;

  ctx.fillStyle = "#0b0e11";
  ctx.fillRect(0, 0, W, H);

  if (!candles.length) return;

  const highs = candles.map((c) => c.h);
  const lows = candles.map((c) => c.l);
  const maxP = Math.max(...highs) * 1.002;
  const minP = Math.min(...lows) * 0.998;
  const maxV = Math.max(...candles.map((c) => c.v));

  const scaleY = (p: number) => PAD_T + ((maxP - p) / (maxP - minP)) * (chartH - PAD_T - PAD_B);
  const volY = (v: number) => H - PAD_B - (v / maxV) * volH;

  const barW = Math.max(2, (W - PAD_L - PAD_R) / candles.length - 1.5);
  const barSpacing = (W - PAD_L - PAD_R) / candles.length;
  const candleX = (i: number) => PAD_L + i * barSpacing + barSpacing / 2;

  // Grid
  ctx.strokeStyle = "#1e2329";
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= 5; i++) {
    const y = PAD_T + (i / 5) * (chartH - PAD_T - PAD_B);
    ctx.beginPath();
    ctx.moveTo(PAD_L, y);
    ctx.lineTo(W - PAD_R, y);
    ctx.stroke();
    const price = maxP - (i / 5) * (maxP - minP);
    ctx.fillStyle = "#4a5568";
    ctx.font = "10px monospace";
    ctx.textAlign = "right";
    ctx.fillText(fmtPrice(price), PAD_L - 3, y + 3);
  }

  // Volume bars
  candles.forEach((c, i) => {
    const x = candleX(i) - barW / 2;
    const y = volY(c.v);
    const ht = H - PAD_B - y;
    ctx.fillStyle = c.c >= c.o ? "rgba(14,203,129,0.3)" : "rgba(246,70,93,0.3)";
    ctx.fillRect(x, y, barW, ht);
  });

  // MA lines
  const maColors: Record<string, string> = { ma20: "#f0b90b", ma50: "#3b82f6", ma200: "#ef4444" };
  const maLengths: Record<string, number> = { ma20: 20, ma50: 50, ma200: 200 };
  Object.entries(maLengths).forEach(([key, len]) => {
    if (candles.length < len) return;
    ctx.beginPath();
    ctx.strokeStyle = maColors[key];
    ctx.lineWidth = 1;
    for (let i = len - 1; i < candles.length; i++) {
      const avg = candles.slice(i - len + 1, i + 1).reduce((s, c) => s + c.c, 0) / len;
      const x = candleX(i);
      const y = scaleY(avg);
      if (i === len - 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  });

  // Candles
  candles.forEach((c, i) => {
    const x = candleX(i);
    const isUp = c.c >= c.o;
    const color = isUp ? "#0ecb81" : "#f6465d";
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1;

    // Wick
    ctx.beginPath();
    ctx.moveTo(x, scaleY(c.h));
    ctx.lineTo(x, scaleY(c.l));
    ctx.stroke();

    // Body
    const bodyTop = scaleY(Math.max(c.o, c.c));
    const bodyBot = scaleY(Math.min(c.o, c.c));
    const bodyH = Math.max(1, bodyBot - bodyTop);
    ctx.fillRect(x - barW / 2, bodyTop, barW, bodyH);
  });

  // Current price line
  const priceY = scaleY(currentPrice);
  if (priceY > PAD_T && priceY < chartH) {
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#f0b90b80";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD_L, priceY);
    ctx.lineTo(W - PAD_R, priceY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#f0b90b";
    ctx.fillRect(W - PAD_R, priceY - 9, PAD_R + 2, 18);
    ctx.fillStyle = "#0b0e11";
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "center";
    ctx.fillText(fmtPrice(currentPrice), W - PAD_R / 2 + 1, priceY + 3);
  }
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function SimulatorPage() {
  const [pair, setPair] = useState("BTCUSDT");
  const [tf, setTf] = useState<TimeFrame>("15م");
  const [balance, setBalance] = useState(10000);
  const [orderType, setOrderType] = useState<OrderType>("market");
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [qty, setQty] = useState("");
  const [limitPrice, setLimitPrice] = useState("");
  const [slPrice, setSlPrice] = useState("");
  const [tpPrice, setTpPrice] = useState("");
  const [leverage, setLeverage] = useState(1);
  const [positions, setPositions] = useState<Position[]>([]);
  const [historyTab, setHistoryTab] = useState<"positions" | "history">("positions");
  const [closedHistory, setClosedHistory] = useState<(Position & { exitPrice: number; pnl: number })[]>([]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [candles, setCandles] = useState<Record<string, Candle[]>>({});
  const [prices, setPrices] = useState<Record<string, number>>({ ...BASE_PRICES });
  const [changes, setChanges] = useState<Record<string, number>>({});

  const { data: serverPrices } = useGetSimulatorPrices({
    query: {
      queryKey: getGetSimulatorPricesQueryKey(),
      refetchInterval: 3000,
    },
  });

  // Init candles
  useEffect(() => {
    const init: Record<string, Candle[]> = {};
    PAIRS.forEach((p) => { init[p] = generateCandles(BASE_PRICES[p]); });
    setCandles(init);
  }, []);

  // Update prices from server or simulate
  useEffect(() => {
    if (serverPrices && serverPrices.length > 0) {
      const newPrices: Record<string, number> = { ...prices };
      const newChanges: Record<string, number> = { ...changes };
      serverPrices.forEach((pp) => {
        newPrices[pp.symbol] = pp.price;
        newChanges[pp.symbol] = pp.change24h;
      });
      setPrices(newPrices);
      setChanges(newChanges);
    }
  }, [serverPrices]);

  // Live candle update every 2 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCandles((prev) => {
        const next = { ...prev };
        PAIRS.forEach((p) => {
          if (!next[p]?.length) return;
          const last = next[p][next[p].length - 1];
          const drift = (Math.random() - 0.49) * 0.018 * last.c;
          const newClose = Math.max(last.c * 0.95, last.c + drift);
          const updated = { ...last, c: newClose, h: Math.max(last.h, newClose), l: Math.min(last.l, newClose) };
          next[p] = [...next[p].slice(0, -1), updated];
          if (Math.random() < 0.15) {
            const newC: Candle = {
              o: newClose,
              h: newClose * (1 + Math.random() * 0.005),
              l: newClose * (1 - Math.random() * 0.005),
              c: newClose,
              v: 300 + Math.random() * 1500,
              t: Date.now(),
            };
            next[p] = [...next[p].slice(1), newC];
          }
        });
        return next;
      });
      setPrices((prev) => {
        const next = { ...prev };
        PAIRS.forEach((p) => {
          const change = (Math.random() - 0.49) * 0.003;
          next[p] = Math.max(BASE_PRICES[p] * 0.5, prev[p] * (1 + change));
        });
        return next;
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // Draw chart
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !candles[pair]) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.scale(dpr, dpr);
    drawChart(canvas, candles[pair], prices[pair]);
  }, [candles, pair, prices]);

  const currentPrice = prices[pair] ?? 0;
  const change24h = changes[pair] ?? ((Math.random() - 0.5) * 8);

  const handleTrade = () => {
    const price = orderType === "market" ? currentPrice : (parseFloat(limitPrice) || currentPrice);
    const amount = parseFloat(qty);
    if (!amount || amount <= 0) return;
    const cost = (amount * price) / leverage;
    if (cost > balance) return;
    setBalance((b) => b - cost);
    const pos: Position = {
      id: Date.now().toString(),
      pair,
      side,
      entry: price,
      size: amount,
      sl: parseFloat(slPrice) || null,
      tp: parseFloat(tpPrice) || null,
    };
    setPositions((p) => [...p, pos]);
    setQty("");
  };

  const closePosition = (pos: Position) => {
    const exitPrice = prices[pos.pair] ?? pos.entry;
    const pnl = pos.side === "buy"
      ? (exitPrice - pos.entry) * pos.size
      : (pos.entry - exitPrice) * pos.size;
    setBalance((b) => b + (pos.entry * pos.size) / leverage + pnl);
    setPositions((p) => p.filter((x) => x.id !== pos.id));
    setClosedHistory((h) => [...h, { ...pos, exitPrice, pnl }]);
  };

  const setPct = (pct: number) => {
    const maxQty = (balance * leverage) / currentPrice * pct;
    setQty(maxQty.toFixed(4));
  };

  return (
    <div className="h-screen flex flex-col bg-[#0b0e11] overflow-hidden">
      <Navbar />

      {/* Top bar */}
      <div className="flex items-center gap-3 px-3 py-1.5 border-b border-[#1e2329] bg-[#0f1217] overflow-x-auto flex-shrink-0">
        {PAIRS.slice(0, 6).map((p) => {
          const chg = changes[p] ?? 0;
          const pr = prices[p] ?? BASE_PRICES[p];
          const isActive = p === pair;
          return (
            <button
              key={p}
              onClick={() => setPair(p)}
              data-testid={`button-pair-${p}`}
              className={`flex-shrink-0 flex items-center gap-2 rounded px-3 py-1 text-xs transition-colors ${isActive ? "bg-[#f0b90b]/15 border border-[#f0b90b]/30" : "hover:bg-white/5"}`}
            >
              <span className={`font-bold ${isActive ? "text-[#f0b90b]" : "text-white"}`}>{p.replace("USDT", "/USDT")}</span>
              <span className="text-gray-300 font-mono text-[10px]">{fmtPrice(pr)}</span>
              <span className={`text-[10px] ${chg >= 0 ? "text-[#0ecb81]" : "text-[#f6465d]"}`}>{fmtPct(chg)}</span>
            </button>
          );
        })}
        <div className="mr-auto flex items-center gap-4 flex-shrink-0 text-xs text-gray-400">
          <span>الرصيد: <strong className="text-[#f0b90b] font-mono">{balance.toLocaleString("en", { maximumFractionDigits: 2 })} USDT</strong></span>
        </div>
      </div>

      {/* Main grid */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Chart area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* TF bar */}
          <div className="flex items-center gap-1 px-3 py-1.5 border-b border-[#1e2329] bg-[#0f1217]">
            {TF_LABELS.map((t) => (
              <button
                key={t}
                onClick={() => setTf(t)}
                data-testid={`button-tf-${t}`}
                className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${tf === t ? "bg-[#f0b90b] text-black" : "text-gray-400 hover:text-white"}`}
              >
                {t}
              </button>
            ))}
            <div className="mr-auto text-xs text-gray-500">
              <span className="text-white font-mono font-bold text-sm">{fmtPrice(currentPrice)}</span>
              <span className={`mr-2 text-xs ${change24h >= 0 ? "text-[#0ecb81]" : "text-[#f6465d]"}`}>{fmtPct(change24h)}</span>
            </div>
          </div>

          {/* Canvas */}
          <div className="flex-1 min-h-0 relative">
            <canvas
              ref={canvasRef}
              className="w-full h-full block"
              data-testid="canvas-chart"
            />
          </div>

          {/* Positions/History */}
          <div className="h-36 border-t border-[#1e2329] bg-[#0f1217] flex flex-col flex-shrink-0">
            <div className="flex border-b border-[#1e2329]">
              {(["positions", "history"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setHistoryTab(t)}
                  data-testid={`button-tab-${t}`}
                  className={`px-4 py-1.5 text-xs font-medium transition-colors ${historyTab === t ? "text-[#f0b90b] border-b border-[#f0b90b]" : "text-gray-500 hover:text-gray-300"}`}
                >
                  {t === "positions" ? `المراكز المفتوحة (${positions.length})` : "التاريخ"}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-auto">
              {historyTab === "positions" ? (
                positions.length === 0 ? (
                  <p className="text-center text-xs text-gray-600 py-4">لا توجد مراكز مفتوحة</p>
                ) : (
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-gray-500">
                        {["الزوج", "الاتجاه", "السعر", "الحجم", "PnL", "إغلاق"].map((h) => (
                          <th key={h} className="px-3 py-1.5 text-right font-medium">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {positions.map((pos) => {
                        const cp = prices[pos.pair] ?? pos.entry;
                        const pnl = pos.side === "buy" ? (cp - pos.entry) * pos.size : (pos.entry - cp) * pos.size;
                        return (
                          <tr key={pos.id} className="border-t border-[#1e2329]">
                            <td className="px-3 py-1.5 text-white font-medium">{pos.pair.replace("USDT", "/USDT")}</td>
                            <td className={`px-3 py-1.5 font-bold ${pos.side === "buy" ? "text-[#0ecb81]" : "text-[#f6465d]"}`}>
                              {pos.side === "buy" ? "شراء" : "بيع"}
                            </td>
                            <td className="px-3 py-1.5 text-gray-300 font-mono">{fmtPrice(pos.entry)}</td>
                            <td className="px-3 py-1.5 text-gray-300 font-mono">{pos.size}</td>
                            <td className={`px-3 py-1.5 font-mono font-bold ${pnl >= 0 ? "text-[#0ecb81]" : "text-[#f6465d]"}`}>{fmtPnl(pnl)}</td>
                            <td className="px-3 py-1.5">
                              <button onClick={() => closePosition(pos)} className="rounded border border-[#f6465d]/50 px-2 py-0.5 text-[#f6465d] hover:bg-[#f6465d]/10 transition-colors" data-testid={`button-close-position-${pos.id}`}>
                                <X className="h-3 w-3" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )
              ) : (
                closedHistory.length === 0 ? (
                  <p className="text-center text-xs text-gray-600 py-4">لا يوجد تاريخ</p>
                ) : (
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-gray-500">
                        {["الزوج", "الاتجاه", "الدخول", "الخروج", "PnL"].map((h) => (
                          <th key={h} className="px-3 py-1.5 text-right font-medium">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {closedHistory.map((h) => (
                        <tr key={h.id} className="border-t border-[#1e2329]">
                          <td className="px-3 py-1.5 text-white">{h.pair.replace("USDT", "/USDT")}</td>
                          <td className={`px-3 py-1.5 font-bold ${h.side === "buy" ? "text-[#0ecb81]" : "text-[#f6465d]"}`}>{h.side === "buy" ? "شراء" : "بيع"}</td>
                          <td className="px-3 py-1.5 text-gray-300 font-mono">{fmtPrice(h.entry)}</td>
                          <td className="px-3 py-1.5 text-gray-300 font-mono">{fmtPrice(h.exitPrice)}</td>
                          <td className={`px-3 py-1.5 font-mono font-bold ${h.pnl >= 0 ? "text-[#0ecb81]" : "text-[#f6465d]"}`}>{fmtPnl(h.pnl)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}
            </div>
          </div>
        </div>

        {/* Right panel */}
        <div className="w-64 flex-shrink-0 border-r border-[#1e2329] flex flex-col">
          {/* Order book mock */}
          <div className="flex-shrink-0 border-b border-[#1e2329] px-2 py-2">
            <p className="text-xs font-bold text-gray-400 mb-2">دفتر الأوامر</p>
            <div className="space-y-0.5">
              {Array.from({ length: 5 }).map((_, i) => {
                const askP = currentPrice * (1 + (5 - i) * 0.0005);
                const askQ = (1 + Math.random() * 3).toFixed(3);
                return (
                  <div key={i} className="flex justify-between text-[10px] font-mono">
                    <span className="text-[#f6465d]">{fmtPrice(askP)}</span>
                    <span className="text-gray-500">{askQ}</span>
                  </div>
                );
              })}
              <div className="py-0.5 text-center">
                <span className={`text-xs font-bold font-mono ${change24h >= 0 ? "text-[#0ecb81]" : "text-[#f6465d]"}`}>{fmtPrice(currentPrice)}</span>
              </div>
              {Array.from({ length: 5 }).map((_, i) => {
                const bidP = currentPrice * (1 - (i + 1) * 0.0005);
                const bidQ = (1 + Math.random() * 3).toFixed(3);
                return (
                  <div key={i} className="flex justify-between text-[10px] font-mono">
                    <span className="text-[#0ecb81]">{fmtPrice(bidP)}</span>
                    <span className="text-gray-500">{bidQ}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Trade panel */}
          <div className="flex-1 overflow-auto p-2 space-y-2">
            {/* Buy/Sell tabs */}
            <div className="flex gap-1">
              <button
                onClick={() => setSide("buy")}
                data-testid="button-side-buy"
                className={`flex-1 rounded py-1.5 text-xs font-bold transition-colors ${side === "buy" ? "bg-[#0ecb81] text-black" : "bg-[#0ecb81]/10 text-[#0ecb81] hover:bg-[#0ecb81]/20"}`}
              >
                شراء
              </button>
              <button
                onClick={() => setSide("sell")}
                data-testid="button-side-sell"
                className={`flex-1 rounded py-1.5 text-xs font-bold transition-colors ${side === "sell" ? "bg-[#f6465d] text-white" : "bg-[#f6465d]/10 text-[#f6465d] hover:bg-[#f6465d]/20"}`}
              >
                بيع
              </button>
            </div>

            {/* Order type */}
            <div className="flex gap-1">
              {(["market", "limit"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setOrderType(t)}
                  data-testid={`button-order-type-${t}`}
                  className={`flex-1 rounded border py-1 text-[10px] transition-colors ${orderType === t ? "border-[#f0b90b]/50 bg-[#f0b90b]/10 text-[#f0b90b]" : "border-[#2b3139] text-gray-500 hover:text-gray-300"}`}
                >
                  {t === "market" ? "سوق" : "محدد"}
                </button>
              ))}
            </div>

            {/* Leverage */}
            <div>
              <label className="text-[10px] text-gray-500 block mb-1">الرافعة المالية: <span className="text-[#f0b90b] font-bold">{leverage}x</span></label>
              <input
                type="range" min={1} max={100} value={leverage}
                onChange={(e) => setLeverage(Number(e.target.value))}
                className="w-full accent-[#f0b90b]"
                data-testid="input-leverage"
              />
            </div>

            {/* Price (limit) */}
            {orderType === "limit" && (
              <div>
                <label className="text-[10px] text-gray-500 block mb-1">السعر</label>
                <input
                  type="number" value={limitPrice} onChange={(e) => setLimitPrice(e.target.value)}
                  placeholder={fmtPrice(currentPrice)}
                  className="w-full rounded border border-[#2b3139] bg-[#1e2329] px-2 py-1.5 text-xs text-white placeholder-gray-600 focus:border-[#f0b90b]/50 focus:outline-none"
                  data-testid="input-limit-price"
                />
              </div>
            )}

            {/* Quantity */}
            <div>
              <label className="text-[10px] text-gray-500 block mb-1">الكمية</label>
              <input
                type="number" value={qty} onChange={(e) => setQty(e.target.value)}
                placeholder="0.001"
                className="w-full rounded border border-[#2b3139] bg-[#1e2329] px-2 py-1.5 text-xs text-white placeholder-gray-600 focus:border-[#f0b90b]/50 focus:outline-none"
                data-testid="input-qty"
              />
              <div className="flex gap-1 mt-1">
                {[0.25, 0.5, 0.75, 1].map((p) => (
                  <button key={p} onClick={() => setPct(p)} className="flex-1 rounded border border-[#2b3139] py-0.5 text-[10px] text-gray-500 hover:border-[#f0b90b]/40 hover:text-white transition-colors" data-testid={`button-pct-${p * 100}`}>
                    {p * 100}%
                  </button>
                ))}
              </div>
            </div>

            {/* TP/SL */}
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="text-[10px] text-gray-500 block mb-1">TP</label>
                <input
                  type="number" value={tpPrice} onChange={(e) => setTpPrice(e.target.value)}
                  placeholder="اختياري"
                  className="w-full rounded border border-[#2b3139] bg-[#1e2329] px-2 py-1.5 text-[10px] text-white placeholder-gray-600 focus:border-[#0ecb81]/50 focus:outline-none"
                  data-testid="input-tp"
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-500 block mb-1">SL</label>
                <input
                  type="number" value={slPrice} onChange={(e) => setSlPrice(e.target.value)}
                  placeholder="اختياري"
                  className="w-full rounded border border-[#2b3139] bg-[#1e2329] px-2 py-1.5 text-[10px] text-white placeholder-gray-600 focus:border-[#f6465d]/50 focus:outline-none"
                  data-testid="input-sl"
                />
              </div>
            </div>

            {/* Available */}
            <div className="text-[10px] text-gray-500">
              المتاح: <span className="text-white font-mono">{balance.toFixed(2)} USDT</span>
            </div>

            {/* Execute button */}
            <button
              onClick={handleTrade}
              disabled={!qty || parseFloat(qty) <= 0}
              data-testid={`button-trade-${side}`}
              className={`w-full rounded py-2.5 text-xs font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                side === "buy"
                  ? "bg-[#0ecb81] text-black hover:bg-[#0bba74]"
                  : "bg-[#f6465d] text-white hover:bg-[#e03d53]"
              }`}
            >
              {side === "buy" ? "شراء" : "بيع"} {pair.replace("USDT", "")}
            </button>
          </div>

          {/* Market watch (mini) */}
          <div className="flex-shrink-0 border-t border-[#1e2329] max-h-44 overflow-auto">
            <p className="text-[10px] font-bold text-gray-500 px-2 py-1.5">السوق</p>
            {PAIRS.map((p) => {
              const pr = prices[p] ?? BASE_PRICES[p];
              const chg = changes[p] ?? 0;
              return (
                <button
                  key={p}
                  onClick={() => setPair(p)}
                  data-testid={`button-market-${p}`}
                  className={`w-full flex items-center justify-between px-2 py-1 hover:bg-white/5 transition-colors text-left ${p === pair ? "bg-[#f0b90b]/5" : ""}`}
                >
                  <span className={`text-[10px] font-medium ${p === pair ? "text-[#f0b90b]" : "text-gray-300"}`}>{p.replace("USDT", "/USDT")}</span>
                  <div className="text-right">
                    <div className="text-[10px] font-mono text-white">{fmtPrice(pr)}</div>
                    <div className={`text-[9px] ${chg >= 0 ? "text-[#0ecb81]" : "text-[#f6465d]"}`}>{fmtPct(chg)}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
