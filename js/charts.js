/* ===================================================
   STACKMARKET PRO - CHARTS ENGINE
   Interactive Area charts, multi-timeframe view,
   and portfolio asset allocation donut chart
   =================================================== */

const activeCharts = {};
let portfolioDonutChart = null;

// Generate realistic price points for different timeframes
function generateTimeframeData(basePrice, count, volatility) {
  const points = [];
  const labels = [];
  let current = basePrice * (1 - volatility * 0.5);

  const now = new Date();
  for (let i = count; i >= 0; i--) {
    const time = new Date(now.getTime() - i * 15 * 60 * 1000);
    labels.push(time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    
    // Random walk
    const change = (Math.random() - 0.48) * (basePrice * volatility);
    current = Math.max(1, current + change);
    points.push(parseFloat(current.toFixed(2)));
  }

  // Ensure last point matches current price
  points[points.length - 1] = basePrice;
  return { labels, points };
}

// Render main stock chart using Chart.js
function renderMainStockChart(canvasId, stock, timeframe = "1D") {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (activeCharts[canvasId]) {
    activeCharts[canvasId].destroy();
  }

  let count = 24;
  let volatility = 0.015;

  if (timeframe === "1W") { count = 35; volatility = 0.04; }
  else if (timeframe === "1M") { count = 45; volatility = 0.08; }
  else if (timeframe === "1Y") { count = 60; volatility = 0.22; }
  else if (timeframe === "ALL") { count = 75; volatility = 0.45; }

  const data = generateTimeframeData(stock.price, count, volatility);
  const isPositive = stock.change >= 0;
  const primaryColor = isPositive ? "#00d09c" : "#ff4d4f";

  // Gradient fill
  const gradient = ctx.createLinearGradient(0, 0, 0, 360);
  gradient.addColorStop(0, isPositive ? "rgba(0, 208, 156, 0.35)" : "rgba(255, 77, 79, 0.35)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0.0)");

  activeCharts[canvasId] = new Chart(ctx, {
    type: "line",
    data: {
      labels: data.labels,
      datasets: [{
        label: `${stock.symbol} Price ($)`,
        data: data.points,
        borderColor: primaryColor,
        borderWidth: 2.5,
        pointRadius: 0,
        pointHoverRadius: 6,
        pointHoverBackgroundColor: primaryColor,
        pointHoverBorderColor: "#fff",
        pointHoverBorderWidth: 2,
        tension: 0.25,
        fill: true,
        backgroundColor: gradient
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#162032",
          titleColor: "#94a3b8",
          bodyColor: "#f8fafc",
          borderColor: "#243247",
          borderWidth: 1,
          padding: 12,
          displayColors: false,
          callbacks: {
            label: function(context) {
              return `$${context.parsed.y.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { color: "rgba(255, 255, 255, 0.04)" },
          ticks: { color: "#64748b", maxTicksLimit: 8 }
        },
        y: {
          grid: { color: "rgba(255, 255, 255, 0.04)" },
          ticks: {
            color: "#64748b",
            callback: value => "$" + value.toLocaleString()
          }
        }
      }
    }
  });
}

// Render Asset Allocation Donut Chart on Portfolio Page
function renderPortfolioDonut(canvasId, holdings) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (portfolioDonutChart) {
    portfolioDonutChart.destroy();
  }

  const labels = [];
  const values = [];
  const colors = ["#0ea5e9", "#00d09c", "#8b5cf6", "#f59e0b", "#ec4899", "#14b8a6"];

  holdings.forEach(h => {
    const stock = MARKET_STOCKS.find(s => s.symbol === h.symbol) || { price: h.avgPrice };
    labels.push(h.symbol);
    values.push((h.shares * stock.price).toFixed(2));
  });

  // If no holdings, provide empty indicator
  if (holdings.length === 0) {
    labels.push("Cash Only");
    values.push(marketStore.getBalance());
  }

  portfolioDonutChart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: labels,
      datasets: [{
        data: values,
        backgroundColor: colors.slice(0, labels.length),
        borderWidth: 2,
        borderColor: "#162032",
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "72%",
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: "#94a3b8",
            boxWidth: 12,
            padding: 16
          }
        },
        tooltip: {
          backgroundColor: "#162032",
          titleColor: "#94a3b8",
          bodyColor: "#f8fafc",
          callbacks: {
            label: function(ctx) {
              return ` ${ctx.label}: $${parseFloat(ctx.parsed).toLocaleString()}`;
            }
          }
        }
      }
    }
  });
}
