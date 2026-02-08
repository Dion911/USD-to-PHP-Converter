(() => {
  const $ = (id) => document.getElementById(id);

  const usdEl = $("usd");
  const phpEl = $("php");
  const rateEl = $("rate");

  const phpOut = $("phpOut");
  const usdOut = $("usdOut");

  const saveRateBtn = $("saveRate");
  const savedRateEl = $("savedRate");
  const updatedAtEl = $("updatedAt");

  const installBtn = $("installBtn");

  const swapBtn = $("swap");
  const clearBtn = $("clear");
  const copyBtn = $("copy");

  // --- Helpers
  const cleanNumber = (raw) => {
    if (raw == null) return NaN;
    const s = String(raw).trim().replace(/,/g, "");
    if (!s) return NaN;
    const n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  };

  const fmt = (n, max=2) => {
    if (!Number.isFinite(n)) return "—";
    return n.toLocaleString(undefined, { maximumFractionDigits: max });
  };

  const nowStamp = () => new Date().toLocaleString();

  const STORAGE_KEY = "usdphp_rate_v1";
  const STORAGE_UPDATED = "usdphp_rate_updated_v1";

  function loadRate() {
    const saved = localStorage.getItem(STORAGE_KEY);
    const updated = localStorage.getItem(STORAGE_UPDATED);
    if (saved) {
      rateEl.value = saved;
      savedRateEl.textContent = saved + " PHP / USD";
    } else {
      savedRateEl.textContent = "—";
    }
    updatedAtEl.textContent = updated || "—";
  }

  function saveRate() {
    const r = cleanNumber(rateEl.value);
    if (!Number.isFinite(r) || r <= 0) {
      toast("Enter a valid rate (PHP per 1 USD).");
      return;
    }
    localStorage.setItem(STORAGE_KEY, String(r));
    localStorage.setItem(STORAGE_UPDATED, nowStamp());
    loadRate();
    computeAll();
    toast("Rate saved.");
  }

  function computeAll() {
    const r = cleanNumber(rateEl.value);
    const usd = cleanNumber(usdEl.value);
    const php = cleanNumber(phpEl.value);

    // USD -> PHP
    if (Number.isFinite(r) && r > 0 && Number.isFinite(usd)) {
      phpOut.textContent = fmt(usd * r, 2);
    } else {
      phpOut.textContent = "—";
    }

    // PHP -> USD
    if (Number.isFinite(r) && r > 0 && Number.isFinite(php)) {
      usdOut.textContent = fmt(php / r, 2);
    } else {
      usdOut.textContent = "—";
    }
  }

  function clearAll() {
    usdEl.value = "";
    phpEl.value = "";
    phpOut.textContent = "—";
    usdOut.textContent = "—";
  }

  async function copyResult() {
    const text = phpOut.textContent && phpOut.textContent !== "—"
      ? `PHP ${phpOut.textContent}`
      : (usdOut.textContent && usdOut.textContent !== "—"
          ? `USD ${usdOut.textContent}`
          : "");
    if (!text) {
      toast("Nothing to copy yet.");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied.");
    } catch {
      // Fallback
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      toast("Copied.");
    }
  }

  // --- Tiny toast
  let toastTimer = null;
  function toast(msg) {
    let t = document.querySelector(".toast");
    if (!t) {
      t = document.createElement("div");
      t.className = "toast";
      t.setAttribute("role", "status");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 1400);
  }

  // --- Direction swap (swap inputs only, keeps rate)
  function swap() {
    const a = usdEl.value;
    usdEl.value = phpEl.value;
    phpEl.value = a;
    computeAll();
    toast("Swapped.");
  }

  // --- Events
  ["input", "change"].forEach(ev => {
    usdEl.addEventListener(ev, computeAll);
    phpEl.addEventListener(ev, computeAll);
    rateEl.addEventListener(ev, computeAll);
  });
  saveRateBtn.addEventListener("click", saveRate);
  clearBtn.addEventListener("click", clearAll);
  copyBtn.addEventListener("click", copyResult);
  swapBtn.addEventListener("click", swap);

  // --- PWA: SW register
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {/* ignore */});
    });
  }

  // --- PWA: install button
  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.hidden = false;
  });

  installBtn.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.hidden = true;
  });

  // --- Init
  loadRate();
  computeAll();
})();
