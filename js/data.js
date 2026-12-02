/* ===================================================
   STACKMARKET PRO - MARKET DATA & STATE ENGINE
   Real-time stock mock data, order execution state,
   and portfolio management stored in localStorage
   =================================================== */

const MARKET_STOCKS = [
  {
    symbol: "NVDA",
    name: "NVIDIA Corporation",
    category: "tech",
    price: 128.45,
    change: 4.82,
    changePercent: 3.90,
    high52: 140.76,
    low52: 45.12,
    volume: "58.4M",
    peRatio: 64.2,
    marketCap: "3.16T",
    description: "Global pioneer in GPU-accelerated computing and artificial intelligence chips.",
    history1D: [123.6, 124.1, 124.8, 125.2, 126.5, 126.9, 127.8, 128.45]
  },
  {
    symbol: "AAPL",
    name: "Apple Inc.",
    category: "tech",
    price: 224.23,
    change: 2.15,
    changePercent: 0.97,
    high52: 237.23,
    low52: 164.08,
    volume: "42.1M",
    peRatio: 33.8,
    marketCap: "3.44T",
    description: "Consumer technology leader designing smartphones, personal computers, and cloud services.",
    history1D: [222.0, 222.8, 223.4, 223.1, 223.9, 224.1, 224.23]
  },
  {
    symbol: "MSFT",
    name: "Microsoft Corp.",
    category: "tech",
    price: 448.90,
    change: -1.35,
    changePercent: -0.30,
    high52: 468.35,
    low52: 309.45,
    volume: "21.6M",
    peRatio: 36.5,
    marketCap: "3.33T",
    description: "Cloud infrastructure (Azure), enterprise software, AI, and consumer operating systems.",
    history1D: [451.2, 450.4, 449.8, 448.5, 449.1, 448.90]
  },
  {
    symbol: "TSLA",
    name: "Tesla, Inc.",
    category: "tech",
    price: 248.50,
    change: 8.40,
    changePercent: 3.50,
    high52: 271.00,
    low52: 138.80,
    volume: "74.8M",
    peRatio: 68.1,
    marketCap: "792.4B",
    description: "Electric vehicle design, autonomous driving intelligence, solar energy, and battery storage.",
    history1D: [240.1, 241.5, 243.8, 246.2, 247.9, 248.50]
  },
  {
    symbol: "AMZN",
    name: "Amazon.com, Inc.",
    category: "consumer",
    price: 186.72,
    change: 1.84,
    changePercent: 1.00,
    high52: 201.20,
    low52: 118.35,
    volume: "33.2M",
    peRatio: 41.2,
    marketCap: "1.94T",
    description: "E-commerce marketplace, Amazon Web Services (AWS) cloud computing, and digital streaming.",
    history1D: [184.8, 185.3, 185.9, 186.2, 186.72]
  },
  {
    symbol: "GOOGL",
    name: "Alphabet Inc.",
    category: "tech",
    price: 179.35,
    change: -0.92,
    changePercent: -0.51,
    high52: 191.75,
    low52: 120.21,
    volume: "22.9M",
    peRatio: 25.4,
    marketCap: "2.22T",
    description: "Google Search engine, YouTube advertising, Android ecosystem, and Gemini AI.",
    history1D: [180.5, 180.1, 179.8, 179.2, 179.35]
  },
  {
    symbol: "JPM",
    name: "JPMorgan Chase & Co.",
    category: "finance",
    price: 218.40,
    change: 1.60,
    changePercent: 0.74,
    high52: 225.48,
    low52: 139.75,
    volume: "11.2M",
    peRatio: 12.1,
    marketCap: "624.1B",
    description: "Leading multinational investment bank and financial services provider.",
    history1D: [216.8, 217.2, 217.9, 218.40]
  },
  {
    symbol: "BTC/USD",
    name: "Bitcoin",
    category: "crypto",
    price: 67450.00,
    change: 1820.00,
    changePercent: 2.77,
    high52: 73750.00,
    low52: 26500.00,
    volume: "$28.4B",
    peRatio: "-",
    marketCap: "1.33T",
    description: "Decentralized digital currency powered by proof-of-work blockchain network.",
    history1D: [65630, 66100, 66450, 66900, 67200, 67450]
  },
  {
    symbol: "ETH/USD",
    name: "Ethereum",
    category: "crypto",
    price: 3512.40,
    change: -42.60,
    changePercent: -1.20,
    high52: 4090.00,
    low52: 1520.00,
    volume: "$14.1B",
    peRatio: "-",
    marketCap: "422.5B",
    description: "Decentralized, open-source blockchain featuring smart contracts functionality.",
    history1D: [3555, 3540, 3528, 3515, 3512.4]
  },
  {
    symbol: "GLD",
    name: "SPDR Gold Shares",
    category: "commodities",
    price: 223.10,
    change: 1.15,
    changePercent: 0.52,
    high52: 228.45,
    low52: 172.10,
    volume: "8.5M",
    peRatio: "-",
    marketCap: "64.8B",
    description: "Gold trust tracking physical spot gold bullion performance.",
    history1D: [221.9, 222.4, 222.8, 223.10]
  }
];

const MARKET_INDICES = [
  { symbol: "S&P 500", price: "5,588.27", change: "+24.50", percent: "+0.44%", up: true },
  { symbol: "NASDAQ", price: "17,732.60", change: "+112.30", percent: "+0.64%", up: true },
  { symbol: "DOW JONES", price: "40,834.97", change: "-45.10", percent: "-0.11%", up: false },
  { symbol: "NIFTY 50", price: "24,836.10", change: "+84.25", percent: "+0.34%", up: true },
  { symbol: "BITCOIN", price: "$67,450", change: "+$1,820", percent: "+2.77%", up: true },
  { symbol: "CRUDE OIL", price: "$74.20", change: "-0.85", percent: "-1.13%", up: false }
];

// Initialize and retrieve user state from LocalStorage
class MarketStore {
  constructor() {
    this.init();
  }

  init() {
    if (!localStorage.getItem("stackmarket_balance")) {
      localStorage.setItem("stackmarket_balance", "50000.00"); // $50,000 USD default paper money
    }
    if (!localStorage.getItem("stackmarket_portfolio")) {
      const initialHoldings = [
        { symbol: "NVDA", shares: 40, avgPrice: 112.50 },
        { symbol: "AAPL", shares: 35, avgPrice: 195.20 },
        { symbol: "TSLA", shares: 25, avgPrice: 220.00 },
        { symbol: "BTC/USD", shares: 0.25, avgPrice: 62000.00 }
      ];
      localStorage.setItem("stackmarket_portfolio", JSON.stringify(initialHoldings));
    }
    if (!localStorage.getItem("stackmarket_watchlist")) {
      localStorage.setItem("stackmarket_watchlist", JSON.stringify(["NVDA", "AAPL", "BTC/USD", "AMZN"]));
    }
    if (!localStorage.getItem("stackmarket_trades")) {
      const initialTrades = [
        { id: "TX-1049", symbol: "NVDA", type: "BUY", shares: 40, price: 112.50, date: "2026-11-18 10:14" },
        { id: "TX-1050", symbol: "AAPL", type: "BUY", shares: 35, price: 195.20, date: "2026-11-19 14:32" },
        { id: "TX-1051", symbol: "TSLA", type: "BUY", shares: 25, price: 220.00, date: "2026-11-20 11:05" }
      ];
      localStorage.setItem("stackmarket_trades", JSON.stringify(initialTrades));
    }
  }

  getBalance() {
    return parseFloat(localStorage.getItem("stackmarket_balance") || "50000");
  }

  setBalance(amount) {
    localStorage.setItem("stackmarket_balance", amount.toFixed(2));
    this.broadcastUpdate();
  }

  getHoldings() {
    return JSON.parse(localStorage.getItem("stackmarket_portfolio") || "[]");
  }

  saveHoldings(holdings) {
    localStorage.setItem("stackmarket_portfolio", JSON.stringify(holdings));
    this.broadcastUpdate();
  }

  getWatchlist() {
    return JSON.parse(localStorage.getItem("stackmarket_watchlist") || "[]");
  }

  toggleWatchlist(symbol) {
    let list = this.getWatchlist();
    if (list.includes(symbol)) {
      list = list.filter(s => s !== symbol);
    } else {
      list.push(symbol);
    }
    localStorage.setItem("stackmarket_watchlist", JSON.stringify(list));
    this.broadcastUpdate();
    return list.includes(symbol);
  }

  getTrades() {
    return JSON.parse(localStorage.getItem("stackmarket_trades") || "[]");
  }

  executeTrade(symbol, type, shares, price) {
    const totalCost = shares * price;
    let balance = this.getBalance();
    let holdings = this.getHoldings();

    if (type === "BUY") {
      if (balance < totalCost) {
        return { success: false, message: "Insufficient buying power in wallet!" };
      }
      balance -= totalCost;
      const existing = holdings.find(h => h.symbol === symbol);
      if (existing) {
        const totalShares = existing.shares + shares;
        existing.avgPrice = ((existing.shares * existing.avgPrice) + totalCost) / totalShares;
        existing.shares = totalShares;
      } else {
        holdings.push({ symbol, shares, avgPrice: price });
      }
    } else if (type === "SELL") {
      const existing = holdings.find(h => h.symbol === symbol);
      if (!existing || existing.shares < shares) {
        return { success: false, message: `Insufficient ${symbol} shares to sell!` };
      }
      balance += totalCost;
      existing.shares -= shares;
      if (existing.shares <= 0.00001) {
        holdings = holdings.filter(h => h.symbol !== symbol);
      }
    }

    this.setBalance(balance);
    this.saveHoldings(holdings);

    // Save to trade ledger
    const trades = this.getTrades();
    const tradeId = "TX-" + Math.floor(1000 + Math.random() * 9000);
    const dateStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    trades.unshift({ id: tradeId, symbol, type, shares, price, date: dateStr });
    localStorage.setItem("stackmarket_trades", JSON.stringify(trades));

    this.broadcastUpdate();
    return { success: true, message: `Successfully ${type === 'BUY' ? 'purchased' : 'sold'} ${shares} shares of ${symbol} at $${price.toFixed(2)}` };
  }

  broadcastUpdate() {
    window.dispatchEvent(new Event("stackmarket:state_change"));
  }
}

const marketStore = new MarketStore();
