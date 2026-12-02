/* ===================================================
   STACKMARKET PRO - MAIN INTERACTIVE SYSTEM
   Top ticker animation, wallet balance sync, theme toggle,
   toast alert dispatcher, and global search
   =================================================== */

document.addEventListener("DOMContentLoaded", () => {
  initTicker();
  initThemeToggle();
  syncHeaderWallet();
  initSearchAutocomplete();
  initLivePriceFluctuations();
  initScrollSpy();

  // Listen for local storage updates
  window.addEventListener("stackmarket:state_change", () => {
    syncHeaderWallet();
  });
});

// Navigation Scroll Spy for consecutive sections
function initScrollSpy() {
  const sections = document.querySelectorAll(".page-section");
  const navLinks = document.querySelectorAll(".nav-link");

  if (!sections.length || !navLinks.length) return;

  window.addEventListener("scroll", () => {
    let currentId = "";
    const scrollPos = window.scrollY + 160;

    sections.forEach(section => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      if (scrollPos >= top && scrollPos < top + height) {
        currentId = section.getAttribute("id");
      }
    });

    if (currentId) {
      navLinks.forEach(link => {
        link.classList.remove("active");
        if (link.getAttribute("href") === `#${currentId}` || link.getAttribute("href") === `index.html#${currentId}`) {
          link.classList.add("active");
        }
      });
    }
  });
}

// Render scrolling indices in the top ticker bar
function initTicker() {
  const container = document.getElementById("tickerScrollContent");
  if (!container) return;

  // Duplicate list to create seamless infinite loop
  const list = [...MARKET_INDICES, ...MARKET_INDICES];
  container.innerHTML = list.map(item => `
    <div class="ticker-item">
      <span class="ticker-symbol">${item.symbol}</span>
      <span class="ticker-price">${item.price}</span>
      <span class="badge-trend ${item.up ? 'badge-up' : 'badge-down'}">
        ${item.up ? '▲' : '▼'} ${item.percent}
      </span>
    </div>
  `).join("");
}

// Keep wallet amount updated across pages
function syncHeaderWallet() {
  const walletEl = document.getElementById("headerWalletBalance");
  if (walletEl) {
    const bal = marketStore.getBalance();
    walletEl.textContent = `$${bal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
}

// Light / Dark mode toggle
function initThemeToggle() {
  const toggleBtn = document.getElementById("themeToggleBtn");
  const savedTheme = localStorage.getItem("stackmarket_theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);

  if (toggleBtn) {
    toggleBtn.innerHTML = savedTheme === "light" ? "🌙" : "☀️";
    toggleBtn.title = savedTheme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode";

    toggleBtn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      const next = current === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("stackmarket_theme", next);
      toggleBtn.innerHTML = next === "light" ? "🌙" : "☀️";
      showToast(`Switched to ${next} theme`);
    });
  }
}

// Toast notification helper
function showToast(message, type = "info") {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "toast";
  const icon = type === "success" ? "✅" : (type === "error" ? "⚠️" : "⚡");
  toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(40px)";
    toast.style.transition = "all 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// Simulates live financial price fluctuations every 3.5 seconds
function initLivePriceFluctuations() {
  setInterval(() => {
    // Pick a random stock to fluctuate slightly
    const randomIndex = Math.floor(Math.random() * MARKET_STOCKS.length);
    const stock = MARKET_STOCKS[randomIndex];
    const delta = (Math.random() - 0.49) * 0.45;
    stock.price = Math.max(0.01, parseFloat((stock.price + delta).toFixed(2)));
    stock.change = parseFloat((stock.change + delta).toFixed(2));
    stock.changePercent = parseFloat(((stock.change / (stock.price - stock.change)) * 100).toFixed(2));

    // Update any element on the page with data-symbol-price
    const priceEls = document.querySelectorAll(`[data-symbol-price="${stock.symbol}"]`);
    priceEls.forEach(el => {
      el.textContent = `$${stock.price.toFixed(2)}`;
      el.classList.add(delta >= 0 ? "trend-up" : "trend-down");
      setTimeout(() => {
        el.classList.remove("trend-up", "trend-down");
      }, 700);
    });
  }, 3500);
}

// Search autocomplete
function initSearchAutocomplete() {
  const searchInput = document.getElementById("globalSearchInput");
  if (!searchInput) return;

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const q = searchInput.value.trim().toUpperCase();
      const match = MARKET_STOCKS.find(s => s.symbol === q || s.name.toUpperCase().includes(q));
      if (match) {
        window.location.href = `trade.html?symbol=${match.symbol}`;
      } else {
        window.location.href = `markets.html?search=${encodeURIComponent(searchInput.value)}`;
      }
    }
  });
}
