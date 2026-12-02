/* ===================================================
   STACKMARKET PRO - TRADING TERMINAL ENGINE
   Order book ladder, buy/sell calculation, order execution
   =================================================== */

let currentTradeStock = null;
let currentTradeMode = "BUY"; // "BUY" or "SELL"

function initTradingTerminal() {
  const params = new URLSearchParams(window.location.search);
  const symbolParam = params.get("symbol") || "NVDA";
  currentTradeStock = MARKET_STOCKS.find(s => s.symbol === symbolParam) || MARKET_STOCKS[0];

  renderTerminalStockDetails(currentTradeStock);
  renderOrderBook(currentTradeStock.price);
  renderRecentTrades(currentTradeStock.symbol);
  setupOrderForm();
}

function renderTerminalStockDetails(stock) {
  const nameEl = document.getElementById("terminalStockName");
  const symbolEl = document.getElementById("terminalStockSymbol");
  const priceEl = document.getElementById("terminalStockPrice");
  const changeEl = document.getElementById("terminalStockChange");
  const highEl = document.getElementById("terminalStockHigh");
  const lowEl = document.getElementById("terminalStockLow");
  const volEl = document.getElementById("terminalStockVol");

  if (nameEl) nameEl.textContent = stock.name;
  if (symbolEl) symbolEl.textContent = stock.symbol;
  if (priceEl) priceEl.textContent = `$${stock.price.toFixed(2)}`;
  if (highEl) highEl.textContent = `$${stock.high52}`;
  if (lowEl) lowEl.textContent = `$${stock.low52}`;
  if (volEl) volEl.textContent = stock.volume;

  if (changeEl) {
    const isUp = stock.change >= 0;
    changeEl.className = `badge-trend ${isUp ? 'badge-up' : 'badge-down'}`;
    changeEl.innerHTML = `${isUp ? '▲ +' : '▼ '}${stock.change.toFixed(2)} (${stock.changePercent}%)`;
  }

  // Render chart
  if (typeof renderMainStockChart === "function") {
    renderMainStockChart("terminalChartCanvas", stock, "1D");
  }
}

// Generate realistic dynamic Order Book ladder
function renderOrderBook(basePrice) {
  const asksContainer = document.getElementById("orderBookAsks");
  const bidsContainer = document.getElementById("orderBookBids");
  if (!asksContainer || !bidsContainer) return;

  let asksHTML = "";
  for (let i = 5; i >= 1; i--) {
    const price = (basePrice + i * (basePrice * 0.0008)).toFixed(2);
    const amount = (Math.random() * 80 + 10).toFixed(0);
    const total = (price * amount).toFixed(0);
    const widthPercent = Math.min(100, Math.floor(amount * 1.1));
    asksHTML += `
      <div class="order-book-row">
        <div class="order-book-depth depth-ask" style="width: ${widthPercent}%"></div>
        <span class="trend-down font-mono">$${price}</span>
        <span class="font-mono">${amount}</span>
        <span class="font-mono text-muted">$${total}</span>
      </div>
    `;
  }
  asksContainer.innerHTML = asksHTML;

  let bidsHTML = "";
  for (let i = 1; i <= 5; i++) {
    const price = (basePrice - i * (basePrice * 0.0008)).toFixed(2);
    const amount = (Math.random() * 80 + 10).toFixed(0);
    const total = (price * amount).toFixed(0);
    const widthPercent = Math.min(100, Math.floor(amount * 1.1));
    bidsHTML += `
      <div class="order-book-row">
        <div class="order-book-depth depth-bid" style="width: ${widthPercent}%"></div>
        <span class="trend-up font-mono">$${price}</span>
        <span class="font-mono">${amount}</span>
        <span class="font-mono text-muted">$${total}</span>
      </div>
    `;
  }
  bidsContainer.innerHTML = bidsHTML;
}

// Populate Recent Orders / Trades
function renderRecentTrades(symbol) {
  const container = document.getElementById("recentTradesList");
  if (!container) return;

  const trades = marketStore.getTrades().filter(t => !symbol || t.symbol === symbol).slice(0, 8);
  if (trades.length === 0) {
    container.innerHTML = `<div style="padding: 16px; text-align: center; color: var(--text-muted); font-size: 13px;">No recent trades for ${symbol}. Place an order below!</div>`;
    return;
  }

  container.innerHTML = trades.map(t => `
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; border-bottom: 1px solid var(--border-color); font-size: 13px;">
      <div>
        <span class="badge-trend ${t.type === 'BUY' ? 'badge-up' : 'badge-down'}" style="margin-right: 6px;">${t.type}</span>
        <strong style="color: var(--text-primary);">${t.symbol}</strong>
      </div>
      <div style="text-align: right;">
        <div style="font-family: monospace; font-weight: 600;">${t.shares} @ $${t.price.toFixed(2)}</div>
        <div style="font-size: 11px; color: var(--text-muted);">${t.date}</div>
      </div>
    </div>
  `).join("");
}

// Setup order execution form
function setupOrderForm() {
  const buyTab = document.getElementById("tradeTabBuy");
  const sellTab = document.getElementById("tradeTabSell");
  const sharesInput = document.getElementById("orderSharesInput");
  const estTotalEl = document.getElementById("orderEstTotal");
  const execBtn = document.getElementById("executeOrderBtn");
  const availCashEl = document.getElementById("orderAvailCash");
  const heldSharesEl = document.getElementById("orderHeldShares");

  function updateFormState() {
    if (!currentTradeStock) return;
    const shares = parseFloat(sharesInput ? sharesInput.value : 1) || 0;
    const estTotal = shares * currentTradeStock.price;
    if (estTotalEl) estTotalEl.textContent = `$${estTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    const balance = marketStore.getBalance();
    if (availCashEl) availCashEl.textContent = `$${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    const holdings = marketStore.getHoldings();
    const stockHoldings = holdings.find(h => h.symbol === currentTradeStock.symbol);
    if (heldSharesEl) heldSharesEl.textContent = `${stockHoldings ? stockHoldings.shares : 0} shares`;

    if (execBtn) {
      execBtn.textContent = `${currentTradeMode} ${currentTradeStock.symbol}`;
      execBtn.className = `btn-execute-order ${currentTradeMode.toLowerCase()}`;
    }
  }

  if (buyTab && sellTab) {
    buyTab.addEventListener("click", () => {
      currentTradeMode = "BUY";
      buyTab.classList.add("active");
      sellTab.classList.remove("active");
      updateFormState();
    });

    sellTab.addEventListener("click", () => {
      currentTradeMode = "SELL";
      sellTab.classList.add("active");
      buyTab.classList.remove("active");
      updateFormState();
    });
  }

  if (sharesInput) {
    sharesInput.addEventListener("input", updateFormState);
  }

  if (execBtn) {
    execBtn.addEventListener("click", () => {
      const shares = parseFloat(sharesInput.value);
      if (!shares || shares <= 0) {
        showToast("Please enter a valid share quantity", "error");
        return;
      }

      const res = marketStore.executeTrade(
        currentTradeStock.symbol,
        currentTradeMode,
        shares,
        currentTradeStock.price
      );

      if (res.success) {
        showToast(res.message, "success");
        renderRecentTrades(currentTradeStock.symbol);
        updateFormState();
      } else {
        showToast(res.message, "error");
      }
    });
  }

  updateFormState();
}
