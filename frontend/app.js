/* Nexora POS — Homeopathic Pharmacy & Clinic Edition v2.6 */
(() => {
  "use strict";

  const STATE = {
    token: localStorage.getItem("nexora_token") || "",
    serverUrl: (localStorage.getItem("nexora_server_url") || "").replace(/\/+$/, ""),
    user: null,
    settings: {
      store_name: "My Homeopathic Pharmacy & Clinic",
      tagline: "Authentic Homeopathic Remedies & Clinical Care",
      currency_symbol: "Rs.",
      default_tax_rate: 0,
      near_expiry_days: 60,
      slow_stock_days: 45,
    },
    branches: [],
    activeBranchId: null,
    products: [],
    prescriptions: [],
    customers: [],
    suppliers: [],
    sales: [],
    cart: [],
    invFilter: "all",
    slowFilter: "default",
    lastProductReport: null,
    lastDashboardKpis: null,
  };

  // =====================
  // UTILITIES & API CLIENT
  // =====================
  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  function cur() {
    return STATE.settings.currency_symbol || "Rs.";
  }

  function fmtMoney(n) {
    return `${cur()} ${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function fmtNum(n) {
    const v = Number(n || 0);
    return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/\.?0+$/, "");
  }

  function fmtDate(iso) {
    if (!iso) return "-";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleString(undefined, { year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  }

  function showToast(msg, isError = false) {
    const el = $("toast");
    el.textContent = msg;
    el.style.borderColor = isError ? "var(--danger)" : "var(--primary)";
    el.classList.remove("hidden");
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.add("hidden"), 3200);
  }

  function apiBase() {
    if (STATE.serverUrl) return STATE.serverUrl;
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      return window.location.origin;
    }
    return "http://127.0.0.1:8000";
  }

  async function api(path, options = {}) {
    const headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    if (STATE.token) headers["Authorization"] = `Bearer ${STATE.token}`;
    const res = await fetch(`${apiBase()}${path}`, { ...options, headers });
    if (res.status === 401) {
      forceLogout("Session expired. Please sign in again.");
      throw new Error("Unauthorized");
    }
    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const err = await res.json();
        detail = err.detail || detail;
      } catch (_) {}
      throw new Error(detail);
    }
    const ct = res.headers.get("content-type") || "";
    return ct.includes("application/json") ? res.json() : res;
  }

  function normalizePhoneWA(raw) {
    let digits = String(raw || "").replace(/[^\d+]/g, "");
    if (digits.startsWith("+")) digits = digits.slice(1);
    else if (digits.startsWith("00")) digits = digits.slice(2);
    else if (digits.startsWith("0") && digits.length === 11) digits = "92" + digits.slice(1);
    return digits;
  }

  function openWhatsApp(phone, message) {
    const clean = normalizePhoneWA(phone);
    const url = clean
      ? `https://wa.me/${clean}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  }

  // =====================
  // MODAL HELPERS
  // =====================
  function openModal(html, sizeClass = "") {
    const box = $("modal-box");
    box.className = `modal ${sizeClass}`.trim();
    box.innerHTML = html;
    $("modal-backdrop").classList.remove("hidden");
  }

  function closeModal() {
    $("modal-backdrop").classList.add("hidden");
    $("modal-box").innerHTML = "";
  }

  $("modal-backdrop").addEventListener("click", (e) => {
    if (e.target === $("modal-backdrop")) closeModal();
  });

  function printHTML(html) {
    const area = $("print-area");
    area.innerHTML = html;
    window.print();
  }

  // =====================
  // OFFLINE CODE39 SVG BARCODE GENERATOR
  // =====================
  const CODE39 = {
    "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn",
    "4": "nnnwwnnnw", "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw",
    "8": "wnnwnnwnn", "9": "nnwwnnwnn", "A": "wnnnnwnnw", "B": "nnwnnwnnw",
    "C": "wnwnnwnnn", "D": "nnnnwwnnw", "E": "wnnnwwnnn", "F": "nnwnwwnnn",
    "G": "nnnnnwwnw", "H": "wnnnnwwnn", "I": "nnwnnwwnn", "J": "nnnnwwwnn",
    "K": "wnnnnnnww", "L": "nnwnnnnww", "M": "wnwnnnnwn", "N": "nnnnwnnww",
    "O": "wnnnwnnwn", "P": "nnwnwnnwn", "Q": "nnnnnnwww", "R": "wnnnnnwwn",
    "S": "nnwnnnwwn", "T": "nnnnwnwwn", "U": "wwnnnnnnw", "V": "nwwnnnnnw",
    "W": "wwwnnnnnn", "X": "nwnnwnnnw", "Y": "wwnnwnnnn", "Z": "nwwnwnnnn",
    "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn", "$": "nwnwnwnnn",
    "/": "nwnwnnnwn", "+": "nwnnnwnwn", "%": "nnnwnwnwn", "*": "nwnnwnwnn",
  };

  function generateCode39SVG(text, height = 38) {
    const clean = `*${String(text || "0000").toUpperCase().replace(/[^0-9A-Z\-. $/+%]/g, "")}*`;
    let x = 4;
    const narrow = 1.4;
    const wide = 3.2;
    const rects = [];
    for (const ch of clean) {
      const pattern = CODE39[ch] || CODE39["-"];
      for (let i = 0; i < pattern.length; i++) {
        const w = pattern[i] === "w" ? wide : narrow;
        if (i % 2 === 0) {
          rects.push(`<rect x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${height}" fill="#000"/>`);
        }
        x += w;
      }
      x += narrow;
    }
    const totalW = Math.ceil(x + 4);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${height}" style="width:100%;max-width:170px;height:${height}px;display:block;margin:4px auto;">${rects.join("")}</svg>`;
  }

  // =====================
  // AUTH & INITIALIZATION
  // =====================
  async function loadPublicBranding() {
    try {
      const res = await fetch(`${apiBase()}/api/public/branding`);
      if (res.ok) {
        const data = await res.json();
        $("login-store-subtitle").textContent = data.store_name || "My Homeopathic Pharmacy & Clinic";
      }
    } catch (_) {}
  }

  function applyBranding() {
    const s = STATE.settings;
    $("nav-store-name").textContent = s.store_name || "My Homeopathic Pharmacy & Clinic";
    $("nav-store-tagline").textContent = s.tagline || "Homeopathic Pharmacy & Clinic Edition v2.6";
    $("login-store-subtitle").textContent = s.store_name || "My Homeopathic Pharmacy & Clinic";
    document.title = `Nexora POS — ${s.store_name}`;
  }

  function applyRBAC() {
    const role = STATE.user?.role || "cashier";
    document.querySelectorAll("[data-roles]").forEach((el) => {
      const allowed = el.getAttribute("data-roles").split(",");
      el.classList.toggle("hidden", !allowed.includes(role));
    });
  }

  function forceLogout(reason = "") {
    STATE.token = "";
    STATE.user = null;
    localStorage.removeItem("nexora_token");
    $("app-shell").classList.add("hidden");
    $("login-overlay").classList.remove("hidden");
    if (reason) {
      $("login-error").textContent = reason;
      $("login-error").classList.remove("hidden");
    }
  }

  async function bootApp() {
    try {
      STATE.user = await api("/api/auth/me");
      STATE.settings = await api("/api/settings");
      STATE.branches = await api("/api/branches");
      STATE.activeBranchId = STATE.user.branch_id || (STATE.branches[0]?.id ?? null);

      $("nav-user-name").textContent = STATE.user.full_name;
      $("nav-user-role").textContent = STATE.user.role;
      applyBranding();
      applyRBAC();

      const brSelect = $("active-branch-select");
      brSelect.innerHTML = STATE.branches
        .map((b) => `<option value="${b.id}" ${b.id === STATE.activeBranchId ? "selected" : ""}>${esc(b.name)}</option>`)
        .join("");

      $("login-overlay").classList.add("hidden");
      $("app-shell").classList.remove("hidden");

      await Promise.all([loadProducts(), loadCustomers(), loadPrescriptions(), loadAlerts()]);
      renderCart();
      switchTab("pos");
    } catch (err) {
      forceLogout(err.message !== "Unauthorized" ? err.message : "");
    }
  }

  $("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("login-error").classList.add("hidden");
    const srv = $("server-url-input").value.trim().replace(/\/+$/, "");
    STATE.serverUrl = srv;
    localStorage.setItem("nexora_server_url", srv);

    try {
      const res = await fetch(`${apiBase()}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: $("login-username").value.trim(),
          password: $("login-password").value,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Login failed");
      STATE.token = data.access_token;
      localStorage.setItem("nexora_token", STATE.token);
      await bootApp();
    } catch (err) {
      $("login-error").textContent = err.message || "Unable to connect to server.";
      $("login-error").classList.remove("hidden");
    }
  });

  $("logout-btn").addEventListener("click", async () => {
    try { await api("/api/auth/logout", { method: "POST" }); } catch (_) {}
    forceLogout("");
  });

  $("active-branch-select").addEventListener("change", async (e) => {
    STATE.activeBranchId = Number(e.target.value);
    STATE.cart = [];
    renderCart();
    await Promise.all([loadProducts(), loadAlerts()]);
    showToast("Active branch switched.");
  });

  // =====================
  // NAVIGATION & ALERTS
  // =====================
  function switchTab(tabName) {
    document.querySelectorAll(".nav-tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("hidden", p.id !== `tab-${tabName}`));

    if (tabName === "pos") { renderPosGrid(); $("pos-search").focus(); }
    else if (tabName === "inventory") loadInventoryTable();
    else if (tabName === "prescriptions") loadPrescriptions().then(renderPrescriptionsTable);
    else if (tabName === "purchases") loadPurchasesTab();
    else if (tabName === "branches") loadBranchesTab();
    else if (tabName === "customers") loadCustomers().then(renderCustomersTable);
    else if (tabName === "sales") loadSalesTab();
    else if (tabName === "reports") loadReportsTab();
    else if (tabName === "settings") loadSettingsTab();
  }

  $("main-nav").addEventListener("click", (e) => {
    const btn = e.target.closest(".nav-tab");
    if (btn && !btn.classList.contains("hidden")) switchTab(btn.dataset.tab);
  });

  async function loadAlerts() {
    try {
      const q = STATE.activeBranchId ? `?branch_id=${STATE.activeBranchId}` : "";
      const data = await api(`/api/alerts${q}`);
      $("alerts-total-badge").textContent = data.total_alerts;
      const dd = $("alerts-dropdown");
      let html = `<div style="font-weight:700; margin-bottom:6px;">Live Pharmacy Stock Alerts</div>`;
      html += `<div class="alerts-section-title"><span>Low / Out of Stock</span><span>${data.low_stock_count}</span></div>`;
      html += data.low_stock_preview.length
        ? data.low_stock_preview.map((i) => `<div class="alert-item"><span>${esc(i.name)}</span><span class="badge ${i.out_of_stock ? "badge-danger" : "badge-low"}">${fmtNum(i.qty)} ${esc(i.unit)}</span></div>`).join("")
        : `<div style="font-size:12px;color:var(--text-muted);">All remedies sufficiently stocked.</div>`;

      html += `<div class="alerts-section-title"><span>Expiring / Expired Batches</span><span>${data.expiry_count}</span></div>`;
      html += data.expiry_preview.length
        ? data.expiry_preview.map((i) => `<div class="alert-item"><span>${esc(i.name)} (${esc(i.batch_no)})</span><span class="badge badge-danger">${i.days_to_expiry < 0 ? "EXPIRED" : i.days_to_expiry + "d left"}</span></div>`).join("")
        : `<div style="font-size:12px;color:var(--text-muted);">No expiring batches within window.</div>`;

      html += `<div class="alerts-section-title"><span>Slow-Moving Stock</span><span>${data.slow_moving_count}</span></div>`;
      html += data.slow_moving_preview.length
        ? data.slow_moving_preview.map((i) => `<div class="alert-item"><span>${esc(i.name)}</span><span class="badge badge-slow">${i.days_since_last_sale == null ? "Never sold" : i.days_since_last_sale + "d idle"}</span></div>`).join("")
        : `<div style="font-size:12px;color:var(--text-muted);">No slow-moving stock alerts.</div>`;

      dd.innerHTML = html;
    } catch (_) {}
  }

  $("alerts-toggle-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    $("alerts-dropdown").classList.toggle("hidden");
  });
  document.addEventListener("click", () => $("alerts-dropdown").classList.add("hidden"));

  // =====================
  // TAB 1: POS BILLING
  // =====================
  async function loadProducts() {
    const q = STATE.activeBranchId ? `?branch_id=${STATE.activeBranchId}` : "";
    STATE.products = await api(`/api/products${q}`);
    renderPosGrid();
  }

  function renderPosGrid() {
    const term = ($("pos-search").value || "").trim().toLowerCase();
    const list = STATE.products.filter((p) => {
      if (!term) return true;
      const hay = `${p.sku} ${p.barcode} ${p.name} ${p.latin_or_botanical_name} ${p.alias_names} ${p.potency} ${p.brand_or_manufacturer} ${p.rack_location}`.toLowerCase();
      return hay.includes(term);
    });

    const grid = $("pos-product-grid");
    if (!list.length) {
      grid.innerHTML = `<div style="color:var(--text-muted); padding:20px;">No matching remedies found.</div>`;
      return;
    }
    grid.innerHTML = list
      .map((p) => {
        const stock = Number(p.branch_stock_qty || 0);
        const badges = [];
        if (p.is_out_of_stock) badges.push(`<span class="badge badge-danger">Out</span>`);
        else if (p.is_low_stock) badges.push(`<span class="badge badge-low">Low</span>`);
        if (p.expiry_status === "expired") badges.push(`<span class="badge badge-danger">Expired</span>`);
        else if (p.expiry_status === "near_expiry") badges.push(`<span class="badge badge-low">Exp ${p.days_to_expiry}d</span>`);
        if (p.is_slow_moving) badges.push(`<span class="badge badge-slow">Slow</span>`);

        return `
          <div class="product-tile ${stock <= 0 ? "out-of-stock" : ""}" data-pid="${p.id}">
            <div class="tile-top">
              <span class="badge badge-potency">${esc(p.potency)}</span>
              ${p.rack_location ? `<span class="badge badge-rack">Rack ${esc(p.rack_location)}</span>` : ""}
              ${badges.join("")}
            </div>
            <div class="tile-name">${esc(p.name)}</div>
            <div class="tile-meta">${esc(p.brand_or_manufacturer)} &bull; ${esc(p.pack_size || p.unit)}</div>
            <div class="tile-bottom">
              <span class="tile-price">${fmtMoney(p.sale_price)}<small style="color:var(--text-muted);font-weight:500;">/${esc(p.unit)}</small></span>
              <span style="font-size:11.5px; color:var(--text-muted);">${fmtNum(stock)} ${esc(p.unit)}</span>
            </div>
          </div>`;
      })
      .join("");
  }

  $("pos-search").addEventListener("input", renderPosGrid);
  $("pos-search").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const val = $("pos-search").value.trim().toLowerCase();
      if (!val) return;
      const exact = STATE.products.find((p) => p.barcode.toLowerCase() === val || p.sku.toLowerCase() === val);
      if (exact) {
        handleProductClick(exact);
        $("pos-search").value = "";
        renderPosGrid();
      }
    }
  });

  $("pos-product-grid").addEventListener("click", (e) => {
    const tile = e.target.closest(".product-tile");
    if (!tile) return;
    const prod = STATE.products.find((p) => p.id === Number(tile.dataset.pid));
    if (prod) handleProductClick(prod);
  });

  function handleProductClick(prod) {
    if (Number(prod.branch_stock_qty || 0) <= 0) {
      showToast(`${prod.name} is out of stock in the selected branch.`, true);
      return;
    }
    if (["liquid_dilution", "loose_globules", "dispensing_unit"].includes(prod.item_type)) {
      openDispensingModal(prod);
    } else {
      addToCart(prod, 1, prod.unit, false);
    }
  }

  function openDispensingModal(prod) {
    const avail = Number(prod.branch_stock_qty || 0);
    openModal(`
      <div class="modal-header">
        <h3>Smart Dispensing Calculator — ${esc(prod.name)}</h3>
        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('modal-backdrop').click()">✕</button>
      </div>
      <div style="font-size:12.5px; color:var(--text-muted); margin-bottom:10px;">
        Rate: <strong>${fmtMoney(prod.sale_price)} / ${esc(prod.unit)}</strong> &bull;
        Available Stock: <strong>${fmtNum(avail)} ${esc(prod.unit)}</strong>
      </div>
      <label>1-Click Homeopathic Dispensing Presets</label>
      <div class="preset-grid">
        <button type="button" class="btn btn-ghost btn-sm disp-preset" data-qty="3.7">1 Dram (3.7)</button>
        <button type="button" class="btn btn-ghost btn-sm disp-preset" data-qty="7.4">2 Dram (7.4)</button>
        <button type="button" class="btn btn-ghost btn-sm disp-preset" data-qty="15">4 Dram (15)</button>
        <button type="button" class="btn btn-ghost btn-sm disp-preset" data-qty="10">10 ml</button>
        <button type="button" class="btn btn-ghost btn-sm disp-preset" data-qty="15">15 ml</button>
        <button type="button" class="btn btn-ghost btn-sm disp-preset" data-qty="30">30 ml</button>
        <button type="button" class="btn btn-ghost btn-sm disp-preset" data-qty="50">50 g</button>
        <button type="button" class="btn btn-ghost btn-sm disp-preset" data-qty="100">100 g</button>
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>Dispense Quantity (${esc(prod.unit)})</label>
          <input type="number" id="disp-qty-input" value="10" min="0.1" max="${avail}" step="0.1" />
        </div>
        <div class="form-group">
          <label>Sell by Amount Mode (${esc(cur())})</label>
          <input type="number" id="disp-amt-input" value="${(10 * prod.sale_price).toFixed(2)}" min="0" step="1" />
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" id="disp-cancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="disp-add-btn">Add to Bill</button>
      </div>
    `, "modal-sm");

    const qtyEl = $("disp-qty-input");
    const amtEl = $("disp-amt-input");

    document.querySelectorAll(".disp-preset").forEach((btn) => {
      btn.addEventListener("click", () => {
        const q = Math.min(avail, Number(btn.dataset.qty));
        qtyEl.value = q;
        amtEl.value = (q * prod.sale_price).toFixed(2);
      });
    });

    qtyEl.addEventListener("input", () => {
      const q = Math.max(0, Number(qtyEl.value || 0));
      amtEl.value = (q * prod.sale_price).toFixed(2);
    });

    amtEl.addEventListener("input", () => {
      const amt = Math.max(0, Number(amtEl.value || 0));
      if (prod.sale_price > 0) {
        const q = Math.min(avail, amt / prod.sale_price);
        qtyEl.value = Number(q.toFixed(3));
      }
    });

    $("disp-cancel").addEventListener("click", closeModal);
    $("disp-add-btn").addEventListener("click", () => {
      const q = Number(qtyEl.value || 0);
      if (q <= 0 || q > avail) {
        showToast(`Quantity must be between 0.1 and ${fmtNum(avail)} ${prod.unit}.`, true);
        return;
      }
      addToCart(prod, q, prod.unit, false);
      closeModal();
    });
  }

  function addToCart(prod, qty, unitLabel, isFormula = false) {
    const avail = Number(prod.branch_stock_qty || 0);
    const existing = STATE.cart.find((c) => c.product_id === prod.id);
    if (existing) {
      const next = Math.min(avail, Number((existing.qty + qty).toFixed(4)));
      existing.qty = next;
    } else {
      STATE.cart.push({
        product_id: prod.id,
        name: prod.name,
        potency: prod.potency,
        unit_label: unitLabel || prod.unit,
        unit_price: Number(prod.sale_price),
        tax_rate: Number(prod.tax_rate || 0),
        qty: Math.min(avail, Number(qty.toFixed(4))),
        max_qty: avail,
        is_formula_component: isFormula,
      });
    }
    renderCart();
  }

  function renderCart() {
    const box = $("pos-cart-items");
    if (!STATE.cart.length) {
      box.innerHTML = `<div style="color:var(--text-muted); text-align:center; padding:24px 0;">Cart is empty. Click a remedy or scan barcode.</div>`;
    } else {
      box.innerHTML = STATE.cart
        .map((c, idx) => {
          const line = c.qty * c.unit_price * (1 + c.tax_rate / 100);
          return `
            <div class="cart-row">
              <div>
                <strong>${esc(c.name)}</strong>
                <div style="font-size:11px; color:var(--text-muted);">
                  ${esc(c.potency)} &bull; ${fmtMoney(c.unit_price)}/${esc(c.unit_label)} ${c.is_formula_component ? '<span class="badge badge-potency">Rx</span>' : ""}
                </div>
              </div>
              <input type="number" class="cart-qty-input" data-idx="${idx}" value="${c.qty}" min="0.1" max="${c.max_qty}" step="0.1" />
              <div class="text-right"><strong>${fmtMoney(line)}</strong></div>
              <button type="button" class="btn btn-danger btn-sm cart-rm-btn" data-idx="${idx}" style="padding:3px 6px;">✕</button>
            </div>`;
        })
        .join("");
    }

    box.querySelectorAll(".cart-qty-input").forEach((inp) => {
      inp.addEventListener("change", () => {
        const idx = Number(inp.dataset.idx);
        const item = STATE.cart[idx];
        let v = Number(inp.value || 0);
        if (v <= 0) v = 0.1;
        if (v > item.max_qty) {
          v = item.max_qty;
          showToast(`Capped at available branch stock (${fmtNum(item.max_qty)}).`, true);
        }
        item.qty = Number(v.toFixed(4));
        renderCart();
      });
    });

    box.querySelectorAll(".cart-rm-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        STATE.cart.splice(Number(btn.dataset.idx), 1);
        renderCart();
      });
    });

    recalcTotals();
  }

  function recalcTotals() {
    let subtotal = 0;
    let taxTotal = 0;
    for (const c of STATE.cart) {
      const sub = c.qty * c.unit_price;
      subtotal += sub;
      taxTotal += sub * (c.tax_rate / 100);
    }
    const fee = Math.max(0, Number($("pos-dispensing-fee").value || 0));
    const disc = Math.max(0, Number($("pos-discount").value || 0));
    const grand = Math.max(0, subtotal + taxTotal + fee - disc);

    $("cart-subtotal").textContent = fmtMoney(subtotal);
    $("cart-tax").textContent = fmtMoney(taxTotal);
    $("cart-fee").textContent = fmtMoney(fee);
    $("cart-discount").textContent = fmtMoney(disc);
    $("cart-grand-total").textContent = fmtMoney(grand);

    const paid = Number($("pos-paid-amount").value || 0);
    const diff = paid - grand;
    $("cart-change").textContent = diff >= 0 ? `Change: ${fmtMoney(diff)}` : `Due: ${fmtMoney(Math.abs(diff))}`;
    return { subtotal, taxTotal, fee, disc, grand };
  }

  ["pos-dispensing-fee", "pos-discount", "pos-paid-amount", "pos-payment-method"].forEach((id) => {
    $(id).addEventListener("input", recalcTotals);
  });

  $("pos-clear-cart-btn").addEventListener("click", () => {
    STATE.cart = [];
    $("pos-dispensing-fee").value = 0;
    $("pos-discount").value = 0;
    $("pos-dosage-note").value = "";
    $("pos-paid-amount").value = 0;
    renderCart();
  });

  // Prescription / Compounding Mix Selector Modal
  function openPrescriptionSelectorModal() {
    const rxOptions = STATE.prescriptions
      .map(
        (t) => `
        <div class="card" style="margin-bottom:10px; padding:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <div>
              <strong>${esc(t.name)}</strong> <span class="badge badge-potency">${esc(t.code)}</span>
              <div style="font-size:11.5px; color:var(--text-muted); margin-top:3px;">
                ${t.items.map((i) => `${esc(i.product_name)} (${fmtNum(i.qty_in_product_unit)} ${esc(i.unit)})`).join(" + ")}
              </div>
              <div style="font-size:11.5px; color:var(--primary); margin-top:2px;">
                Suggested Total: ${fmtMoney(t.suggested_retail)} (incl. ${fmtMoney(t.default_dispensing_fee)} fee)
              </div>
            </div>
            <div style="display:flex; gap:6px; align-items:center;">
              <select class="rx-mult-sel" data-tid="${t.id}" style="width:70px;">
                <option value="1">1x</option>
                <option value="2">2x</option>
                <option value="3">3x</option>
              </select>
              <button class="btn btn-primary btn-sm rx-apply-btn" data-tid="${t.id}" type="button">Add to Bill</button>
            </div>
          </div>
        </div>`
      )
      .join("");

    openModal(`
      <div class="modal-header">
        <h3>Add Prescription / Compounding Mix</h3>
        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('modal-backdrop').click()">✕</button>
      </div>
      ${rxOptions || '<div style="color:var(--text-muted); padding:12px;">No saved clinical formulas yet.</div>'}
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modal-backdrop').click()">Close</button>
      </div>
    `);

    document.querySelectorAll(".rx-apply-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tid = Number(btn.dataset.tid);
        const mult = Number(document.querySelector(`.rx-mult-sel[data-tid="${tid}"]`)?.value || 1);
        applyPrescriptionToCart(tid, mult);
        closeModal();
      });
    });
  }

  function applyPrescriptionToCart(templateId, multiplier = 1) {
    const tpl = STATE.prescriptions.find((t) => t.id === templateId);
    if (!tpl) return;
    let added = 0;
    for (const it of tpl.items) {
      const prod = STATE.products.find((p) => p.id === it.product_id);
      if (prod && Number(prod.branch_stock_qty || 0) > 0) {
        addToCart(prod, it.qty_in_product_unit * multiplier, prod.unit, true);
        added++;
      }
    }
    const curFee = Number($("pos-dispensing-fee").value || 0);
    $("pos-dispensing-fee").value = (curFee + Number(tpl.default_dispensing_fee || 0) * multiplier).toFixed(2);
    if (tpl.dosage_instructions) {
      $("pos-dosage-note").value = tpl.dosage_instructions;
    }
    recalcTotals();
    showToast(`Loaded "${tpl.name}" (${multiplier}x) — ${added} remedies added.`);
  }

  $("pos-open-rx-btn").addEventListener("click", openPrescriptionSelectorModal);

  // Checkout
  async function completeCheckout() {
    if (!STATE.cart.length) {
      showToast("Add at least one remedy to complete checkout.", true);
      return;
    }
    const { grand } = recalcTotals();
    const method = $("pos-payment-method").value;
    let paid = Number($("pos-paid-amount").value || 0);
    if (paid === 0 && method !== "Credit Account") paid = grand;

    const payload = {
      branch_id: STATE.activeBranchId,
      customer_id: Number($("pos-customer-select").value) || null,
      dispensing_consultation_fee: Number($("pos-dispensing-fee").value || 0),
      discount: Number($("pos-discount").value || 0),
      payment_method: method,
      paid_amount: paid,
      dosage_note: $("pos-dosage-note").value.trim(),
      items: STATE.cart.map((c) => ({
        product_id: c.product_id,
        qty: c.qty,
        unit_label: c.unit_label,
        unit_price: c.unit_price,
        tax_rate: c.tax_rate,
        is_formula_component: c.is_formula_component,
      })),
    };

    try {
      const sale = await api("/api/sales", { method: "POST", body: JSON.stringify(payload) });
      STATE.cart = [];
      $("pos-dispensing-fee").value = 0;
      $("pos-discount").value = 0;
      $("pos-dosage-note").value = "";
      $("pos-paid-amount").value = 0;
      renderCart();
      await Promise.all([loadProducts(), loadCustomers(), loadAlerts()]);
      openReceiptModal(sale);
      showToast(`Invoice ${sale.invoice_no} completed!`);
    } catch (err) {
      showToast(err.message, true);
    }
  }

  $("pos-checkout-btn").addEventListener("click", completeCheckout);

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if ($("app-shell").classList.contains("hidden")) return;
    if (e.key === "F2") { e.preventDefault(); switchTab("pos"); $("pos-search").focus(); }
    else if (e.key === "F4") { e.preventDefault(); $("pos-clear-cart-btn").click(); }
    else if (e.key === "F6") { e.preventDefault(); openPrescriptionSelectorModal(); }
    else if (e.key === "F8") { e.preventDefault(); completeCheckout(); }
  });

  // 80mm Thermal Receipt Modal + WhatsApp Share
  function buildReceiptHTML(sale) {
    const s = STATE.settings;
    const rows = sale.items
      .map(
        (i) => `
        <tr>
          <td>${esc(i.product_name)} ${i.potency ? `(${esc(i.potency)})` : ""}</td>
          <td class="text-right">${fmtNum(i.qty)} ${esc(i.unit_label)}</td>
          <td class="text-right">${Number(i.line_total).toFixed(2)}</td>
        </tr>`
      )
      .join("");

    return `
      <div class="receipt-box">
        <h3>${esc(s.store_name)}</h3>
        <div class="rc-sub">
          ${esc(s.address)}<br/>
          Tel: ${esc(s.phone)} ${s.license_no ? `| Lic: ${esc(s.license_no)}` : ""}
        </div>
        <div class="rc-hr"></div>
        <div>
          <strong>Inv:</strong> ${esc(sale.invoice_no)}<br/>
          <strong>Date:</strong> ${esc(fmtDate(sale.created_at))}<br/>
          <strong>Patient:</strong> ${esc(sale.customer_name)}<br/>
          <strong>Cashier:</strong> ${esc(sale.cashier_name)} | <strong>Pay:</strong> ${esc(sale.payment_method)}
        </div>
        <div class="rc-hr"></div>
        <table>
          <thead><tr><th>Remedy</th><th class="text-right">Qty</th><th class="text-right">Amt</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="rc-hr"></div>
        <div style="display:flex;justify-content:space-between;"><span>Subtotal:</span><span>${fmtMoney(sale.subtotal)}</span></div>
        ${sale.dispensing_consultation_fee > 0 ? `<div style="display:flex;justify-content:space-between;"><span>Dispensing / Consult Fee:</span><span>${fmtMoney(sale.dispensing_consultation_fee)}</span></div>` : ""}
        ${sale.tax_total > 0 ? `<div style="display:flex;justify-content:space-between;"><span>Tax:</span><span>${fmtMoney(sale.tax_total)}</span></div>` : ""}
        ${sale.discount > 0 ? `<div style="display:flex;justify-content:space-between;"><span>Discount:</span><span>-${fmtMoney(sale.discount)}</span></div>` : ""}
        <div style="display:flex;justify-content:space-between;font-weight:800;font-size:13.5px;margin-top:4px;"><span>GRAND TOTAL:</span><span>${fmtMoney(sale.grand_total)}</span></div>
        <div style="display:flex;justify-content:space-between;"><span>Paid:</span><span>${fmtMoney(sale.paid_amount)}</span></div>
        <div style="display:flex;justify-content:space-between;"><span>Change:</span><span>${fmtMoney(sale.change_amount)}</span></div>
        ${sale.dosage_note ? `<div class="rc-hr"></div><div><strong>Dosage Instructions:</strong><br/>${esc(sale.dosage_note)}</div>` : ""}
        <div class="rc-hr"></div>
        <div class="rc-sub">${esc(s.receipt_footer || "")}</div>
        <div class="rc-sub" style="font-size:9.5px;margin-top:4px;">Powered by Nexora POS</div>
      </div>`;
  }

  function openReceiptModal(sale) {
    const receiptHtml = buildReceiptHTML(sale);
    openModal(`
      <div class="modal-header">
        <h3>Invoice Receipt — ${esc(sale.invoice_no)}</h3>
        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('modal-backdrop').click()">✕</button>
      </div>
      ${receiptHtml}
      <div class="modal-footer">
        <button type="button" class="btn btn-wa" id="rc-wa-btn">Share via WhatsApp</button>
        <button type="button" class="btn btn-primary" id="rc-print-btn">Print 80mm Receipt</button>
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modal-backdrop').click()">Close</button>
      </div>
    `, "modal-sm");

    $("rc-print-btn").addEventListener("click", () => printHTML(receiptHtml));
    $("rc-wa-btn").addEventListener("click", () => {
      const s = STATE.settings;
      const lines = [
        `*${s.store_name}*`,
        `Invoice: ${sale.invoice_no}`,
        `Date: ${fmtDate(sale.created_at)}`,
        `Patient: ${sale.customer_name}`,
        `------------------------`,
        ...sale.items.map((i) => `• ${i.product_name} (${i.potency}) x ${fmtNum(i.qty)} ${i.unit_label} = ${fmtMoney(i.line_total)}`),
        `------------------------`,
        sale.dispensing_consultation_fee > 0 ? `Dispensing/Consult Fee: ${fmtMoney(sale.dispensing_consultation_fee)}` : null,
        sale.discount > 0 ? `Discount: -${fmtMoney(sale.discount)}` : null,
        `*Grand Total: ${fmtMoney(sale.grand_total)}*`,
        `Payment: ${sale.payment_method} (Paid: ${fmtMoney(sale.paid_amount)})`,
        sale.dosage_note ? `\n*Dosage Instructions:* ${sale.dosage_note}` : null,
        `\n${s.receipt_footer || ""}`,
      ].filter(Boolean);
      openWhatsApp(sale.customer_phone || "", lines.join("\n"));
    });
  }

  // =====================
  // TAB 2: INVENTORY & BARCODE STICKERS
  // =====================
  async function loadInventoryTable() {
    const search = encodeURIComponent($("inv-search").value.trim());
    const q = `?branch_id=${STATE.activeBranchId || ""}&filter_type=${STATE.invFilter}&search=${search}`;
    const items = await api(`/api/products${q}`);
    const tbody = $("inv-table-body");
    if (!items.length) {
      tbody.innerHTML = `<tr><td colspan="11" style="text-align:center;color:var(--text-muted);padding:18px;">No products match the current filter.</td></tr>`;
      return;
    }
    tbody.innerHTML = items
      .map((p) => {
        const statuses = [];
        if (p.is_out_of_stock) statuses.push(`<span class="badge badge-danger">Out</span>`);
        else if (p.is_low_stock) statuses.push(`<span class="badge badge-low">Low</span>`);
        if (p.expiry_status === "expired") statuses.push(`<span class="badge badge-danger">Expired</span>`);
        else if (p.expiry_status === "near_expiry") statuses.push(`<span class="badge badge-low">Exp ${p.days_to_expiry}d</span>`);
        if (p.is_slow_moving) statuses.push(`<span class="badge badge-slow">Slow</span>`);
        if (!statuses.length) statuses.push(`<span class="badge badge-ok">OK</span>`);

        return `
          <tr>
            <td><strong>${esc(p.sku)}</strong><div style="font-size:11px;color:var(--text-muted);">${esc(p.barcode)}</div></td>
            <td><strong>${esc(p.name)}</strong><div style="font-size:11px;color:var(--text-muted);">${esc(p.latin_or_botanical_name)}</div></td>
            <td><span class="badge badge-potency">${esc(p.potency)}</span></td>
            <td><span class="badge badge-rack">${esc(p.rack_location || "-")}</span></td>
            <td>${esc(p.brand_or_manufacturer)}<div style="font-size:11px;color:var(--text-muted);">Batch: ${esc(p.batch_no || "-")}</div></td>
            <td>${esc(p.expiry_date || "-")}</td>
            <td class="text-right">${p.cost_price != null ? fmtMoney(p.cost_price) : "-"}</td>
            <td class="text-right"><strong>${fmtMoney(p.sale_price)}</strong></td>
            <td class="text-right"><strong>${fmtNum(p.branch_stock_qty)}</strong> / ${fmtNum(p.stock_qty)} ${esc(p.unit)}</td>
            <td>${statuses.join(" ")}</td>
            <td style="white-space:nowrap;">
              <button class="btn btn-ghost btn-sm inv-barcode-btn" data-id="${p.id}" type="button">Vial Label</button>
              <button class="btn btn-accent btn-sm inv-edit-btn" data-id="${p.id}" type="button">Edit</button>
              <button class="btn btn-danger btn-sm inv-del-btn" data-id="${p.id}" type="button">Archive</button>
            </td>
          </tr>`;
      })
      .join("");

    tbody.querySelectorAll(".inv-barcode-btn").forEach((b) =>
      b.addEventListener("click", () => {
        const p = items.find((x) => x.id === Number(b.dataset.id));
        if (p) openBarcodeStickerModal(p);
      })
    );
    tbody.querySelectorAll(".inv-edit-btn").forEach((b) =>
      b.addEventListener("click", () => {
        const p = items.find((x) => x.id === Number(b.dataset.id));
        if (p) openProductFormModal(p);
      })
    );
    tbody.querySelectorAll(".inv-del-btn").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm("Archive this remedy from active inventory?")) return;
        try {
          await api(`/api/products/${b.dataset.id}`, { method: "DELETE" });
          showToast("Remedy archived.");
          await Promise.all([loadProducts(), loadInventoryTable(), loadAlerts()]);
        } catch (err) {
          showToast(err.message, true);
        }
      })
    );
  }

  $("inv-search").addEventListener("input", loadInventoryTable);
  $("inv-filter-pills").addEventListener("click", (e) => {
    const pill = e.target.closest(".pill");
    if (!pill) return;
    document.querySelectorAll("#inv-filter-pills .pill").forEach((x) => x.classList.remove("active"));
    pill.classList.add("active");
    STATE.invFilter = pill.dataset.filter;
    loadInventoryTable();
  });

  function openProductFormModal(prod = null) {
    const isEdit = Boolean(prod);
    openModal(`
      <div class="modal-header">
        <h3>${isEdit ? "Edit Homeopathic Remedy" : "Add New Homeopathic Remedy"}</h3>
        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('modal-backdrop').click()">✕</button>
      </div>
      <form id="prod-form">
        <div class="form-grid-3">
          <div class="form-group"><label>SKU *</label><input id="pf-sku" required value="${esc(prod?.sku || "")}" /></div>
          <div class="form-group"><label>Barcode *</label><input id="pf-barcode" required value="${esc(prod?.barcode || "")}" /></div>
          <div class="form-group"><label>Potency *</label><input id="pf-potency" required value="${esc(prod?.potency || "30C")}" placeholder="Q, 6X, 30C, 200C, 1M, Combo" /></div>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label>Remedy Name *</label><input id="pf-name" required value="${esc(prod?.name || "")}" /></div>
          <div class="form-group"><label>Latin / Botanical Name</label><input id="pf-latin" value="${esc(prod?.latin_or_botanical_name || "")}" /></div>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label>Aliases / Search Keywords</label><input id="pf-alias" value="${esc(prod?.alias_names || "")}" /></div>
          <div class="form-group">
            <label>Category</label>
            <select id="pf-category">
              ${[
                "Mother Tinctures (Q)",
                "Dilutions & Potencies",
                "Biochemic Tissue Salts",
                "Patent & Combination Drops",
                "Globules & Pills",
                "Ointments & Creams",
                "Syrups & Tonics",
                "Vials & Packaging",
              ]
                .map((c) => `<option ${prod?.category === c ? "selected" : ""}>${c}</option>`)
                .join("")}
            </select>
          </div>
        </div>
        <div class="form-grid-3">
          <div class="form-group">
            <label>Item Type</label>
            <select id="pf-type">
              ${["sealed_bottle", "liquid_dilution", "loose_globules", "dispensing_unit"]
                .map((t) => `<option value="${t}" ${prod?.item_type === t ? "selected" : ""}>${t}</option>`)
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Unit</label>
            <select id="pf-unit">
              ${["bottle", "ml", "dram", "g", "tube", "pack", "piece"]
                .map((u) => `<option value="${u}" ${prod?.unit === u ? "selected" : ""}>${u}</option>`)
                .join("")}
            </select>
          </div>
          <div class="form-group"><label>Pack Size</label><input id="pf-pack" value="${esc(prod?.pack_size || "30ml")}" /></div>
        </div>
        <div class="form-grid-3">
          <div class="form-group"><label>Rack / Shelf Location</label><input id="pf-rack" value="${esc(prod?.rack_location || "")}" placeholder="e.g. D-01" /></div>
          <div class="form-group"><label>Brand / Manufacturer</label><input id="pf-brand" value="${esc(prod?.brand_or_manufacturer || "")}" /></div>
          <div class="form-group"><label>Batch No</label><input id="pf-batch" value="${esc(prod?.batch_no || "")}" /></div>
        </div>
        <div class="form-grid-3">
          <div class="form-group"><label>Expiry Date</label><input type="date" id="pf-expiry" value="${esc(prod?.expiry_date || "")}" /></div>
          <div class="form-group"><label>Cost Price</label><input type="number" step="0.01" id="pf-cost" value="${prod?.cost_price ?? 0}" /></div>
          <div class="form-group"><label>Sale Price</label><input type="number" step="0.01" id="pf-sale" value="${prod?.sale_price ?? 0}" /></div>
        </div>
        <div class="form-grid-4 form-grid-3">
          <div class="form-group"><label>Tax Rate (%)</label><input type="number" step="0.1" id="pf-tax" value="${prod?.tax_rate ?? STATE.settings.default_tax_rate ?? 0}" /></div>
          <div class="form-group"><label>Active Branch Stock Qty</label><input type="number" step="0.1" id="pf-stock" value="${prod?.branch_stock_qty ?? 0}" /></div>
          <div class="form-group"><label>Low-Stock Alert Qty</label><input type="number" step="0.1" id="pf-low" value="${prod?.low_stock_alert ?? STATE.settings.low_stock_default ?? 10}" /></div>
        </div>
        <div class="form-group">
          <label>Custom Slow-Stock Alert Days Override (Optional — leave blank to use store default)</label>
          <input type="number" min="1" id="pf-slow" value="${prod?.slow_stock_days_override ?? ""}" />
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" onclick="document.getElementById('modal-backdrop').click()">Cancel</button>
          <button type="submit" class="btn btn-primary">${isEdit ? "Save Changes" : "Create Remedy"}</button>
        </div>
      </form>
    `, "modal-lg");

    $("prod-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const slowVal = $("pf-slow").value.trim();
      const payload = {
        sku: $("pf-sku").value.trim(),
        barcode: $("pf-barcode").value.trim(),
        name: $("pf-name").value.trim(),
        latin_or_botanical_name: $("pf-latin").value.trim(),
        alias_names: $("pf-alias").value.trim(),
        potency: $("pf-potency").value.trim(),
        category: $("pf-category").value,
        item_type: $("pf-type").value,
        unit: $("pf-unit").value,
        pack_size: $("pf-pack").value.trim(),
        rack_location: $("pf-rack").value.trim(),
        brand_or_manufacturer: $("pf-brand").value.trim(),
        batch_no: $("pf-batch").value.trim(),
        expiry_date: $("pf-expiry").value || null,
        cost_price: Number($("pf-cost").value || 0),
        sale_price: Number($("pf-sale").value || 0),
        tax_rate: Number($("pf-tax").value || 0),
        stock_qty: Number($("pf-stock").value || 0),
        branch_id: STATE.activeBranchId,
        low_stock_alert: Number($("pf-low").value || 0),
        slow_stock_days_override: slowVal ? Number(slowVal) : null,
      };
      try {
        if (isEdit) {
          await api(`/api/products/${prod.id}`, { method: "PUT", body: JSON.stringify(payload) });
          showToast("Remedy updated!");
        } else {
          await api("/api/products", { method: "POST", body: JSON.stringify(payload) });
          showToast("Remedy added!");
        }
        closeModal();
        await Promise.all([loadProducts(), loadInventoryTable(), loadAlerts()]);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  $("inv-add-btn").addEventListener("click", () => openProductFormModal(null));

  // Offline Code39 SVG Barcode & Vial Sticker Modal
  function openBarcodeStickerModal(p) {
    const svg = generateCode39SVG(p.barcode || p.sku);
    const makeSticker = () => `
      <div class="vial-sticker">
        <div class="st-store">${esc(STATE.settings.store_name)}</div>
        <div class="st-name">${esc(p.name)} (${esc(p.potency)})</div>
        <div class="st-meta">${esc(p.pack_size || p.unit)} | Rack: ${esc(p.rack_location || "-")} | Exp: ${esc(p.expiry_date || "-")}</div>
        ${svg}
        <div class="st-meta">${esc(p.barcode)} | Batch: ${esc(p.batch_no || "-")}</div>
        <div class="st-price">${fmtMoney(p.sale_price)}</div>
      </div>`;

    openModal(`
      <div class="modal-header">
        <h3>Offline Code39 Barcode &amp; Vial Sticker Generator</h3>
        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('modal-backdrop').click()">✕</button>
      </div>
      <div style="display:flex; gap:10px; align-items:flex-end; margin-bottom:12px;">
        <div style="width:140px;">
          <label>Number of Copies (1–60)</label>
          <input type="number" id="sticker-copies" value="4" min="1" max="60" />
        </div>
        <button type="button" class="btn btn-primary" id="sticker-print-btn">Print Stickers</button>
      </div>
      <div id="sticker-preview-grid" class="sticker-grid"></div>
    `, "modal-lg");

    const renderStickers = () => {
      const n = Math.min(60, Math.max(1, Number($("sticker-copies").value || 1)));
      $("sticker-preview-grid").innerHTML = Array.from({ length: n }, makeSticker).join("");
    };
    $("sticker-copies").addEventListener("input", renderStickers);
    renderStickers();
    $("sticker-print-btn").addEventListener("click", () => {
      printHTML(`<div class="sticker-grid">${$("sticker-preview-grid").innerHTML}</div>`);
    });
  }

  // =====================
  // TAB 3: PRESCRIPTION TEMPLATES
  // =====================
  async function loadPrescriptions() {
    STATE.prescriptions = await api("/api/prescriptions");
  }

  function renderPrescriptionsTable() {
    const tbody = $("rx-table-body");
    if (!STATE.prescriptions.length) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:18px;">No clinical formulas created yet.</td></tr>`;
      return;
    }
    tbody.innerHTML = STATE.prescriptions
      .map(
        (t) => `
        <tr>
          <td><strong>${esc(t.code)}</strong></td>
          <td><strong>${esc(t.name)}</strong><div style="font-size:11px;color:var(--text-muted);">${esc(t.category)}</div></td>
          <td>${t.items.map((i) => `<span class="badge badge-potency">${esc(i.product_name)} (${fmtNum(i.qty_in_product_unit)} ${esc(i.unit)})</span>`).join(" ")}</td>
          <td class="text-right">${t.ingredient_cost != null ? fmtMoney(t.ingredient_cost) : "-"}</td>
          <td class="text-right">${fmtMoney(t.default_dispensing_fee)}</td>
          <td class="text-right"><strong>${fmtMoney(t.suggested_retail)}</strong></td>
          <td class="text-right">${t.margin_pct != null ? `${t.margin_pct}%` : "-"}</td>
          <td style="white-space:nowrap;">
            <button class="btn btn-primary btn-sm rx-load-pos" data-id="${t.id}" type="button">Load POS</button>
            <button class="btn btn-ghost btn-sm rx-dosage-lbl" data-id="${t.id}" type="button">Dosage Label</button>
            <button class="btn btn-danger btn-sm rx-del-btn" data-id="${t.id}" type="button">Delete</button>
          </td>
        </tr>`
      )
      .join("");

    tbody.querySelectorAll(".rx-load-pos").forEach((b) =>
      b.addEventListener("click", () => {
        switchTab("pos");
        applyPrescriptionToCart(Number(b.dataset.id), 1);
      })
    );
    tbody.querySelectorAll(".rx-dosage-lbl").forEach((b) =>
      b.addEventListener("click", () => {
        const t = STATE.prescriptions.find((x) => x.id === Number(b.dataset.id));
        if (!t) return;
        const html = `
          <div class="vial-sticker" style="width:280px;margin:0 auto;padding:12px;text-align:left;">
            <div class="st-store" style="text-align:center;">${esc(STATE.settings.store_name)}</div>
            <div class="st-name" style="text-align:center;margin:4px 0;">${esc(t.name)} (${esc(t.code)})</div>
            <hr style="margin:6px 0;"/>
            <div style="font-size:11px;"><strong>Composition:</strong><br/>${t.items.map((i) => `• ${esc(i.product_name)} (${esc(i.potency)}) — ${esc(i.display_dose_label)}`).join("<br/>")}</div>
            <hr style="margin:6px 0;"/>
            <div style="font-size:11px;"><strong>Dosage Instructions:</strong><br/>${esc(t.dosage_instructions)}</div>
          </div>`;
        openModal(`
          <div class="modal-header"><h3>Clinical Dosage Sticker</h3><button class="btn btn-ghost btn-sm" onclick="document.getElementById('modal-backdrop').click()">✕</button></div>
          ${html}
          <div class="modal-footer"><button class="btn btn-primary" id="print-dosage-btn">Print Label</button></div>
        `, "modal-sm");
        $("print-dosage-btn").addEventListener("click", () => printHTML(html));
      })
    );
    tbody.querySelectorAll(".rx-del-btn").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm("Delete this prescription formula?")) return;
        try {
          await api(`/api/prescriptions/${b.dataset.id}`, { method: "DELETE" });
          showToast("Formula deleted.");
          await loadPrescriptions();
          renderPrescriptionsTable();
        } catch (err) {
          showToast(err.message, true);
        }
      })
    );
  }

  $("rx-add-btn").addEventListener("click", () => {
    const prodOpts = STATE.products.map((p) => `<option value="${p.id}">${esc(p.name)} (${esc(p.potency)}) - ${esc(p.unit)}</option>`).join("");
    openModal(`
      <div class="modal-header"><h3>New Clinical Prescription Formula</h3><button class="btn btn-ghost btn-sm" onclick="document.getElementById('modal-backdrop').click()">✕</button></div>
      <form id="rx-form">
        <div class="form-grid-3">
          <div class="form-group"><label>Formula Code *</label><input id="rxf-code" required placeholder="RX-003" /></div>
          <div class="form-group"><label>Formula Name *</label><input id="rxf-name" required placeholder="Sinus & Allergy Relief Mix" /></div>
          <div class="form-group">
            <label>Category</label>
            <select id="rxf-cat">
              <option>Acute_Remedy</option><option>Chronic_Kit</option><option>Mother_Tincture_Mix</option><option>Biochemic_Combo</option><option>Custom</option>
            </select>
          </div>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label>Default Dispensing / Consultation Fee</label><input type="number" step="0.01" id="rxf-fee" value="100" /></div>
          <div class="form-group"><label>Dosage Instructions</label><input id="rxf-dose" placeholder="10 drops in water 3x daily" /></div>
        </div>
        <label>Formula Remedies</label>
        <div id="rxf-items-wrap"></div>
        <button type="button" class="btn btn-ghost btn-sm" id="rxf-add-row" style="margin:6px 0 12px;">+ Add Remedy Row</button>
        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" onclick="document.getElementById('modal-backdrop').click()">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Formula</button>
        </div>
      </form>
    `, "modal-lg");

    const addRow = () => {
      const div = document.createElement("div");
      div.className = "form-grid-3";
      div.style.marginBottom = "6px";
      div.innerHTML = `
        <select class="rxf-prod">${prodOpts}</select>
        <input type="number" class="rxf-qty" step="0.1" min="0.1" value="1" placeholder="Qty" />
        <input type="text" class="rxf-label" placeholder="Dose label (e.g., 15ml TDS)" />`;
      $("rxf-items-wrap").appendChild(div);
    };
    $("rxf-add-row").addEventListener("click", addRow);
    addRow();

    $("rx-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const rows = [...$("rxf-items-wrap").children].map((row) => ({
        product_id: Number(row.querySelector(".rxf-prod").value),
        qty_in_product_unit: Number(row.querySelector(".rxf-qty").value || 1),
        display_dose_label: row.querySelector(".rxf-label").value.trim(),
      }));
      try {
        await api("/api/prescriptions", {
          method: "POST",
          body: JSON.stringify({
            code: $("rxf-code").value.trim(),
            name: $("rxf-name").value.trim(),
            category: $("rxf-cat").value,
            default_dispensing_fee: Number($("rxf-fee").value || 0),
            dosage_instructions: $("rxf-dose").value.trim(),
            items: rows,
          }),
        });
        closeModal();
        showToast("Prescription formula saved!");
        await loadPrescriptions();
        renderPrescriptionsTable();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  // =====================
  // TAB 4: PURCHASES & SUPPLIERS
  // =====================
  async function loadPurchasesTab() {
    const [suppliers, purchases] = await Promise.all([api("/api/suppliers"), api("/api/purchases")]);
    STATE.suppliers = suppliers;
    $("sup-table-body").innerHTML = suppliers
      .map(
        (s) => `
        <tr>
          <td><strong>${esc(s.name)}</strong></td>
          <td>${esc(s.company)}</td>
          <td>${esc(s.phone)}</td>
          <td>${esc(s.specialty)}</td>
          <td class="text-right"><strong style="color:var(--gold);">${fmtMoney(s.payable_balance)}</strong></td>
          <td><button class="btn btn-primary btn-sm sup-pay-btn" data-id="${s.id}" data-name="${esc(s.name)}" type="button">Record Payment</button></td>
        </tr>`
      )
      .join("");

    $("sup-table-body").querySelectorAll(".sup-pay-btn").forEach((b) =>
      b.addEventListener("click", async () => {
        const amt = prompt(`Enter payment amount for ${b.dataset.name}:`);
        if (!amt || Number(amt) <= 0) return;
        try {
          await api(`/api/suppliers/${b.dataset.id}/payment`, { method: "POST", body: JSON.stringify({ amount: Number(amt), note: "Ledger payment" }) });
          showToast("Supplier payment recorded.");
          loadPurchasesTab();
        } catch (err) {
          showToast(err.message, true);
        }
      })
    );

    $("po-table-body").innerHTML = purchases.length
      ? purchases
          .map(
            (po) => `
            <tr>
              <td><strong>${esc(po.po_no)}</strong></td>
              <td>${esc(fmtDate(po.created_at))}</td>
              <td>${esc(po.supplier_name)}</td>
              <td>${esc(po.branch_name)}</td>
              <td class="text-right">${fmtMoney(po.total_amount)}</td>
              <td class="text-right">${fmtMoney(po.paid_amount)}</td>
              <td class="text-right" style="color:var(--gold);">${fmtMoney(po.due_amount)}</td>
              <td>${esc(po.created_by)}</td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:16px;">No purchase orders yet.</td></tr>`;
  }

  $("sup-add-btn").addEventListener("click", () => {
    openModal(`
      <div class="modal-header"><h3>Add Homeopathic Supplier</h3><button class="btn btn-ghost btn-sm" onclick="document.getElementById('modal-backdrop').click()">✕</button></div>
      <form id="sup-form">
        <div class="form-group"><label>Supplier Name *</label><input id="sf-name" required /></div>
        <div class="form-group"><label>Company</label><input id="sf-company" /></div>
        <div class="form-group"><label>Phone</label><input id="sf-phone" /></div>
        <div class="form-group"><label>Specialty</label><input id="sf-spec" placeholder="e.g., German Dilutions, Biochemic Salts" /></div>
        <div class="modal-footer"><button type="submit" class="btn btn-primary">Save Supplier</button></div>
      </form>
    `, "modal-sm");
    $("sup-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/api/suppliers", {
          method: "POST",
          body: JSON.stringify({ name: $("sf-name").value, company: $("sf-company").value, phone: $("sf-phone").value, specialty: $("sf-spec").value }),
        });
        closeModal();
        showToast("Supplier added.");
        loadPurchasesTab();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  $("po-new-btn").addEventListener("click", () => {
    const supOpts = STATE.suppliers.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
    const brOpts = STATE.branches.map((b) => `<option value="${b.id}" ${b.id === STATE.activeBranchId ? "selected" : ""}>${esc(b.name)}</option>`).join("");
    const prodOpts = STATE.products.map((p) => `<option value="${p.id}">${esc(p.name)} (${esc(p.potency)})</option>`).join("");

    openModal(`
      <div class="modal-header"><h3>New Purchase Order (Stock-In)</h3><button class="btn btn-ghost btn-sm" onclick="document.getElementById('modal-backdrop').click()">✕</button></div>
      <form id="po-form">
        <div class="form-grid-3">
          <div class="form-group"><label>Supplier</label><select id="pof-sup">${supOpts}</select></div>
          <div class="form-group"><label>Receiving Branch</label><select id="pof-branch">${brOpts}</select></div>
          <div class="form-group"><label>Amount Paid Now</label><input type="number" step="0.01" id="pof-paid" value="0" /></div>
        </div>
        <label>Stock-In Items</label>
        <div id="pof-rows"></div>
        <button type="button" class="btn btn-ghost btn-sm" id="pof-add-row" style="margin:6px 0 10px;">+ Add Item</button>
        <div class="form-group"><label>Note</label><input id="pof-note" placeholder="Invoice / delivery reference" /></div>
        <div class="modal-footer"><button type="submit" class="btn btn-primary">Post Stock-In</button></div>
      </form>
    `, "modal-lg");

    const addPoRow = () => {
      const div = document.createElement("div");
      div.style.cssText = "display:grid;grid-template-columns:2fr 0.8fr 0.9fr 1fr 1.1fr;gap:6px;margin-bottom:6px;";
      div.innerHTML = `
        <select class="po-prod">${prodOpts}</select>
        <input type="number" class="po-qty" step="0.1" min="0.1" value="10" placeholder="Qty" />
        <input type="number" class="po-cost" step="0.01" min="0" value="100" placeholder="Unit Cost" />
        <input type="text" class="po-batch" placeholder="Batch No" />
        <input type="date" class="po-exp" />`;
      $("pof-rows").appendChild(div);
    };
    $("pof-add-row").addEventListener("click", addPoRow);
    addPoRow();

    $("po-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const items = [...$("pof-rows").children].map((r) => ({
        product_id: Number(r.querySelector(".po-prod").value),
        qty: Number(r.querySelector(".po-qty").value || 1),
        unit_cost: Number(r.querySelector(".po-cost").value || 0),
        batch_no: r.querySelector(".po-batch").value.trim(),
        expiry_date: r.querySelector(".po-exp").value || null,
      }));
      try {
        await api("/api/purchases", {
          method: "POST",
          body: JSON.stringify({
            supplier_id: Number($("pof-sup").value),
            branch_id: Number($("pof-branch").value),
            paid_amount: Number($("pof-paid").value || 0),
            note: $("pof-note").value.trim(),
            items,
          }),
        });
        closeModal();
        showToast("Purchase order posted and stock updated!");
        await Promise.all([loadPurchasesTab(), loadProducts(), loadAlerts()]);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  // =====================
  // TAB 5: BRANCHES & STOCK TRANSFERS
  // =====================
  async function loadBranchesTab() {
    const [matrix, transfers] = await Promise.all([api("/api/branches/stock"), api("/api/transfers")]);
    $("branch-matrix-head").innerHTML = `<tr><th>SKU</th><th>Remedy</th><th>Potency</th><th>Unit</th>${matrix.branches.map((b) => `<th class="text-right">${esc(b.name)}</th>`).join("")}<th class="text-right">Total</th></tr>`;
    $("branch-matrix-body").innerHTML = matrix.items
      .map(
        (it) => `
        <tr>
          <td>${esc(it.sku)}</td>
          <td><strong>${esc(it.name)}</strong></td>
          <td><span class="badge badge-potency">${esc(it.potency)}</span></td>
          <td>${esc(it.unit)}</td>
          ${matrix.branches.map((b) => `<td class="text-right">${fmtNum(it.branch_stocks[String(b.id)] || 0)}</td>`).join("")}
          <td class="text-right"><strong>${fmtNum(it.total_stock)}</strong></td>
        </tr>`
      )
      .join("");

    $("transfer-table-body").innerHTML = transfers.length
      ? transfers
          .map(
            (t) => `
            <tr>
              <td><strong>${esc(t.transfer_no)}</strong></td>
              <td>${esc(fmtDate(t.created_at))}</td>
              <td>${esc(t.product_name)}</td>
              <td>${esc(t.from_branch_name)}</td>
              <td>${esc(t.to_branch_name)}</td>
              <td class="text-right"><strong>${fmtNum(t.qty)} ${esc(t.unit)}</strong></td>
              <td>${esc(t.transferred_by)}</td>
              <td>${esc(t.note)}</td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:16px;">No transfers recorded yet.</td></tr>`;
  }

  $("branch-add-btn").addEventListener("click", () => {
    openModal(`
      <div class="modal-header"><h3>Add New Branch / Warehouse</h3><button class="btn btn-ghost btn-sm" onclick="document.getElementById('modal-backdrop').click()">✕</button></div>
      <form id="br-form">
        <div class="form-group"><label>Branch Name *</label><input id="bf-name" required /></div>
        <div class="form-group"><label>Address</label><input id="bf-addr" /></div>
        <div class="form-group"><label>Phone</label><input id="bf-phone" /></div>
        <div class="form-group"><label>Tax / Reg Number</label><input id="bf-tax" /></div>
        <div class="modal-footer"><button type="submit" class="btn btn-primary">Create Branch</button></div>
      </form>
    `, "modal-sm");
    $("br-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/api/branches", {
          method: "POST",
          body: JSON.stringify({ name: $("bf-name").value, address: $("bf-addr").value, phone: $("bf-phone").value, tax_number: $("bf-tax").value }),
        });
        closeModal();
        STATE.branches = await api("/api/branches");
        $("active-branch-select").innerHTML = STATE.branches
          .map((b) => `<option value="${b.id}" ${b.id === STATE.activeBranchId ? "selected" : ""}>${esc(b.name)}</option>`)
          .join("");
        showToast("Branch created!");
        loadBranchesTab();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  $("transfer-new-btn").addEventListener("click", () => {
    const brOpts = STATE.branches.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join("");
    const prodOpts = STATE.products.map((p) => `<option value="${p.id}">${esc(p.name)} (${esc(p.potency)}) [${esc(p.unit)}]</option>`).join("");
    openModal(`
      <div class="modal-header"><h3>Transfer Stock Between Branches</h3><button class="btn btn-ghost btn-sm" onclick="document.getElementById('modal-backdrop').click()">✕</button></div>
      <form id="trf-form">
        <div class="form-grid-2">
          <div class="form-group"><label>From Branch</label><select id="tf-from">${brOpts}</select></div>
          <div class="form-group"><label>To Branch</label><select id="tf-to">${brOpts}</select></div>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label>Remedy / Product</label><select id="tf-prod">${prodOpts}</select></div>
          <div class="form-group"><label>Quantity</label><input type="number" step="0.1" min="0.1" id="tf-qty" value="5" required /></div>
        </div>
        <div class="form-group"><label>Note</label><input id="tf-note" placeholder="Restocking counter from warehouse" /></div>
        <div class="modal-footer"><button type="submit" class="btn btn-primary">Execute Transfer</button></div>
      </form>
    `, "modal-sm");
    if (STATE.branches.length > 1) $("tf-to").selectedIndex = 1;

    $("trf-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/api/transfers", {
          method: "POST",
          body: JSON.stringify({
            from_branch_id: Number($("tf-from").value),
            to_branch_id: Number($("tf-to").value),
            product_id: Number($("tf-prod").value),
            qty: Number($("tf-qty").value),
            note: $("tf-note").value.trim(),
          }),
        });
        closeModal();
        showToast("Stock transferred!");
        await Promise.all([loadBranchesTab(), loadProducts(), loadAlerts()]);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  // =====================
  // TAB 6: PATIENTS, CLINICS & CREDIT LEDGER
  // =====================
  async function loadCustomers() {
    const s = encodeURIComponent($("cust-search")?.value?.trim() || "");
    STATE.customers = await api(`/api/customers?search=${s}`);
    $("pos-customer-select").innerHTML = STATE.customers
      .map((c) => `<option value="${c.id}">${esc(c.name)} ${c.credit_balance > 0 ? `(Bal: ${fmtMoney(c.credit_balance)})` : ""}</option>`)
      .join("");
  }

  function renderCustomersTable() {
    const canManage = ["admin", "manager"].includes(STATE.user?.role);
    $("cust-table-body").innerHTML = STATE.customers
      .map(
        (c) => `
        <tr>
          <td><strong>${esc(c.name)}</strong></td>
          <td><span class="badge badge-potency">${esc(c.customer_type)}</span></td>
          <td>${esc(c.phone || "-")}</td>
          <td>${esc(c.address || "-")}</td>
          <td class="text-right">${fmtMoney(c.credit_limit)}</td>
          <td class="text-right"><strong style="color:${c.credit_balance > 0 ? "var(--gold)" : "var(--primary)"};">${fmtMoney(c.credit_balance)}</strong></td>
          <td style="white-space:nowrap;">
            ${canManage && c.credit_balance > 0 ? `<button class="btn btn-primary btn-sm cust-pay-btn" data-id="${c.id}" data-name="${esc(c.name)}" type="button">Receive Payment</button>` : ""}
            ${c.credit_balance > 0 ? `<button class="btn btn-wa btn-sm cust-wa-btn" data-id="${c.id}" type="button">WA Reminder</button>` : ""}
          </td>
        </tr>`
      )
      .join("");

    $("cust-table-body").querySelectorAll(".cust-pay-btn").forEach((b) =>
      b.addEventListener("click", async () => {
        const amt = prompt(`Enter payment received from ${b.dataset.name}:`);
        if (!amt || Number(amt) <= 0) return;
        try {
          await api(`/api/customers/${b.dataset.id}/payment`, { method: "POST", body: JSON.stringify({ amount: Number(amt), note: "Credit recovery" }) });
          showToast("Customer payment recorded.");
          await loadCustomers();
          renderCustomersTable();
        } catch (err) {
          showToast(err.message, true);
        }
      })
    );

    $("cust-table-body").querySelectorAll(".cust-wa-btn").forEach((b) =>
      b.addEventListener("click", () => {
        const c = STATE.customers.find((x) => x.id === Number(b.dataset.id));
        if (!c) return;
        const msg = `Dear ${c.name},\n\nThis is a gentle reminder from *${STATE.settings.store_name}* regarding your outstanding credit balance of *${fmtMoney(c.credit_balance)}*.\n\nPlease settle at your convenience. Thank you!`;
        openWhatsApp(c.phone, msg);
      })
    );
  }

  $("cust-search").addEventListener("input", () => loadCustomers().then(renderCustomersTable));

  function openAddCustomerModal() {
    openModal(`
      <div class="modal-header"><h3>Add Patient / Clinic Customer</h3><button class="btn btn-ghost btn-sm" onclick="document.getElementById('modal-backdrop').click()">✕</button></div>
      <form id="cust-form">
        <div class="form-group"><label>Full Name / Clinic Name *</label><input id="cf-name" required /></div>
        <div class="form-grid-2">
          <div class="form-group"><label>Phone (WhatsApp)</label><input id="cf-phone" placeholder="+92 300 ..." /></div>
          <div class="form-group">
            <label>Customer Type</label>
            <select id="cf-type"><option value="Regular_Patient">Regular Patient</option><option value="Clinic_Wholesale">Clinic / Wholesale</option><option value="Walk-in">Walk-in</option></select>
          </div>
        </div>
        <div class="form-grid-2">
          <div class="form-group"><label>Address</label><input id="cf-addr" /></div>
          <div class="form-group"><label>Credit Limit</label><input type="number" id="cf-limit" value="10000" min="0" /></div>
        </div>
        <div class="modal-footer"><button type="submit" class="btn btn-primary">Save Customer</button></div>
      </form>
    `, "modal-sm");
    $("cust-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/api/customers", {
          method: "POST",
          body: JSON.stringify({
            name: $("cf-name").value.trim(),
            phone: $("cf-phone").value.trim(),
            customer_type: $("cf-type").value,
            address: $("cf-addr").value.trim(),
            credit_limit: Number($("cf-limit").value || 0),
          }),
        });
        closeModal();
        showToast("Customer added.");
        await loadCustomers();
        renderCustomersTable();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }
  $("cust-add-btn").addEventListener("click", openAddCustomerModal);
  $("pos-quick-add-customer-btn").addEventListener("click", openAddCustomerModal);

  // =====================
  // TAB 7: SALES HISTORY & RETURNS
  // =====================
  async function loadSalesTab() {
    STATE.sales = await api("/api/sales");
    const canReturn = ["admin", "manager"].includes(STATE.user?.role);
    $("sales-table-body").innerHTML = STATE.sales.length
      ? STATE.sales
          .map(
            (s) => `
            <tr>
              <td><strong>${esc(s.invoice_no)}</strong></td>
              <td>${esc(fmtDate(s.created_at))}</td>
              <td>${esc(s.branch_name)}</td>
              <td>${esc(s.cashier_name)}</td>
              <td>${esc(s.customer_name)}</td>
              <td>${esc(s.payment_method)}</td>
              <td class="text-right">${fmtMoney(s.dispensing_consultation_fee)}</td>
              <td class="text-right"><strong>${fmtMoney(s.grand_total)}</strong></td>
              <td><span class="badge ${s.status === "returned" ? "badge-danger" : "badge-ok"}">${esc(s.status)}</span></td>
              <td style="white-space:nowrap;">
                <button class="btn btn-ghost btn-sm sale-print-btn" data-id="${s.id}" type="button">Print / WA</button>
                ${canReturn && s.status !== "returned" ? `<button class="btn btn-danger btn-sm sale-ret-btn" data-id="${s.id}" type="button">Return</button>` : ""}
              </td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="10" style="text-align:center;color:var(--text-muted);padding:18px;">No sales invoices yet.</td></tr>`;

    $("sales-table-body").querySelectorAll(".sale-print-btn").forEach((b) =>
      b.addEventListener("click", () => {
        const s = STATE.sales.find((x) => x.id === Number(b.dataset.id));
        if (s) openReceiptModal(s);
      })
    );
    $("sales-table-body").querySelectorAll(".sale-ret-btn").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm("Return this invoice and restore stock quantities?")) return;
        try {
          await api(`/api/sales/${b.dataset.id}/return`, { method: "POST" });
          showToast("Invoice returned and stock restored.");
          await Promise.all([loadSalesTab(), loadProducts(), loadCustomers(), loadAlerts()]);
        } catch (err) {
          showToast(err.message, true);
        }
      })
    );
  }
  $("sales-refresh-btn").addEventListener("click", loadSalesTab);

  // =====================
  // TAB 8: REPORTS, SLOW-MOVING, EXPIRY, EXPENSES & AUDIT
  // =====================
  async function loadReportsTab() {
    $("owner-wa-number").value = localStorage.getItem("nexora_owner_wa") || "";
    const [kpis, expiry, expenses, audits] = await Promise.all([
      api("/api/reports/dashboard"),
      api("/api/reports/expiry"),
      api("/api/expenses"),
      api("/api/audit-logs"),
    ]);
    STATE.lastDashboardKpis = kpis;

    $("report-kpis").innerHTML = [
      { label: "Total Revenue", val: fmtMoney(kpis.total_revenue), cls: "kpi-green" },
      { label: "Net Profit", val: fmtMoney(kpis.net_profit), cls: kpis.net_profit >= 0 ? "kpi-cyan" : "kpi-red" },
      { label: "Customer Receivable", val: fmtMoney(kpis.customer_receivable), cls: "kpi-gold" },
      { label: "Supplier Payable", val: fmtMoney(kpis.supplier_payable), cls: "kpi-gold" },
      { label: "Low / Out Stock", val: kpis.low_stock_items, cls: "kpi-red" },
      { label: "Slow-Moving Stock", val: kpis.slow_moving_items, cls: "kpi-gold" },
      { label: "Expiring / Expired", val: kpis.expiring_or_expired_items, cls: "kpi-red" },
    ]
      .map((k) => `<div class="kpi-card"><div class="kpi-label">${k.label}</div><div class="kpi-value ${k.cls}">${k.val}</div></div>`)
      .join("");

    $("rep-expiry-body").innerHTML = expiry.length
      ? expiry
          .map(
            (r) => `
            <tr>
              <td>${esc(r.sku)}</td>
              <td><strong>${esc(r.name)}</strong></td>
              <td><span class="badge badge-potency">${esc(r.potency)}</span></td>
              <td>${esc(r.batch_no)}</td>
              <td>${esc(r.rack_location)}</td>
              <td class="text-right">${fmtNum(r.stock_qty)} ${esc(r.unit)}</td>
              <td>${esc(r.expiry_date)}</td>
              <td class="text-right">${r.days_left}</td>
              <td><span class="badge ${r.days_left < 0 ? "badge-danger" : "badge-low"}">${esc(r.urgency)}</span></td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="9" style="text-align:center;color:var(--text-muted);padding:14px;">No expiring or expired batches.</td></tr>`;

    $("exp-table-body").innerHTML = expenses
      .map(
        (e) => `
        <tr>
          <td>${esc(fmtDate(e.created_at))}</td>
          <td>${esc(e.category)}</td>
          <td>${esc(e.note)}</td>
          <td class="text-right"><strong>${fmtMoney(e.amount)}</strong></td>
          <td><button class="btn btn-danger btn-sm exp-del" data-id="${e.id}" type="button">✕</button></td>
        </tr>`
      )
      .join("");

    $("exp-table-body").querySelectorAll(".exp-del").forEach((b) =>
      b.addEventListener("click", async () => {
        await api(`/api/expenses/${b.dataset.id}`, { method: "DELETE" });
        loadReportsTab();
      })
    );

    $("audit-table-body").innerHTML = audits
      .map(
        (a) => `
        <tr>
          <td style="white-space:nowrap;">${esc(fmtDate(a.created_at))}</td>
          <td><strong>${esc(a.actor)}</strong></td>
          <td><span class="badge badge-potency">${esc(a.action)}</span></td>
          <td>${esc(a.details)}</td>
        </tr>`
      )
      .join("");

    await Promise.all([runProductSalesReport(), runSlowMovingReport()]);
  }

  async function runProductSalesReport() {
    const params = new URLSearchParams({
      search: $("rep-prod-search").value.trim(),
      category: $("rep-prod-category").value,
      period: $("rep-prod-period").value,
    });
    if ($("rep-prod-period").value === "custom") {
      if ($("rep-start-date").value) params.set("start_date", $("rep-start-date").value);
      if ($("rep-end-date").value) params.set("end_date", $("rep-end-date").value);
    }
    const data = await api(`/api/reports/product-sales?${params.toString()}`);
    STATE.lastProductReport = data;
    $("rep-prod-totals").innerHTML = `
      <span>Qty Sold: <strong>${fmtNum(data.totals.qty_sold)}</strong></span>
      <span>Total Sales: <strong style="color:var(--primary);">${fmtMoney(data.totals.total_sales)}</strong></span>
      <span>Total Cost: <strong>${fmtMoney(data.totals.total_cost)}</strong></span>
      <span>Net Profit: <strong style="color:var(--accent);">${fmtMoney(data.totals.net_profit)}</strong></span>`;

    $("rep-prod-body").innerHTML = data.rows.length
      ? data.rows
          .map(
            (r) => `
            <tr>
              <td><strong>${esc(r.product_name)}</strong></td>
              <td><span class="badge badge-potency">${esc(r.potency)}</span></td>
              <td>${esc(r.category)}</td>
              <td class="text-right">${fmtNum(r.qty_sold)} ${esc(r.unit)}</td>
              <td class="text-right">${fmtMoney(r.total_sales)}</td>
              <td class="text-right">${fmtMoney(r.total_cost)}</td>
              <td class="text-right"><strong style="color:var(--primary);">${fmtMoney(r.net_profit)}</strong></td>
              <td class="text-right">${r.margin_pct}%</td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:14px;">No completed sales match these filters.</td></tr>`;
  }

  $("rep-prod-period").addEventListener("change", () => {
    const isCustom = $("rep-prod-period").value === "custom";
    $("rep-start-date").classList.toggle("hidden", !isCustom);
    $("rep-end-date").classList.toggle("hidden", !isCustom);
  });
  $("rep-prod-run-btn").addEventListener("click", runProductSalesReport);

  async function runSlowMovingReport() {
    let q = "";
    if (STATE.slowFilter === "never") q = "?never_sold_only=true";
    else if (STATE.slowFilter !== "default") q = `?min_days=${STATE.slowFilter}`;
    const data = await api(`/api/reports/slow-moving${q}`);
    $("slow-summary-line").textContent = `${data.total_items} slow-moving remedies found | Total Tied-Up Inventory Value: ${fmtMoney(data.total_tied_up_value)}`;
    $("rep-slow-body").innerHTML = data.rows.length
      ? data.rows
          .map(
            (r) => `
            <tr>
              <td>${esc(r.sku)}</td>
              <td><strong>${esc(r.name)}</strong></td>
              <td><span class="badge badge-potency">${esc(r.potency)}</span></td>
              <td>${esc(r.rack_location)}</td>
              <td class="text-right">${fmtNum(r.stock_qty)} ${esc(r.unit)}</td>
              <td class="text-right"><span class="badge badge-slow">${r.days_since_last_sale == null ? "Never Sold" : r.days_since_last_sale + " days"}</span></td>
              <td class="text-right"><strong style="color:var(--gold);">${fmtMoney(r.tied_up_value)}</strong></td>
              <td>${esc(r.expiry_date || "-")}</td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:14px;">No slow-moving stock in this window.</td></tr>`;
  }

  $("slow-filter-pills").addEventListener("click", (e) => {
    const p = e.target.closest(".pill");
    if (!p) return;
    document.querySelectorAll("#slow-filter-pills .pill").forEach((x) => x.classList.remove("active"));
    p.classList.add("active");
    STATE.slowFilter = p.dataset.slow;
    runSlowMovingReport();
  });

  $("expense-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await api("/api/expenses", {
        method: "POST",
        body: JSON.stringify({
          category: $("exp-category").value,
          amount: Number($("exp-amount").value),
          note: $("exp-note").value.trim(),
        }),
      });
      $("exp-amount").value = "";
      $("exp-note").value = "";
      showToast("Expense recorded.");
      loadReportsTab();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  $("owner-wa-number").addEventListener("change", () => {
    localStorage.setItem("nexora_owner_wa", $("owner-wa-number").value.trim());
  });

  $("wa-daily-summary-btn").addEventListener("click", () => {
    const k = STATE.lastDashboardKpis;
    if (!k) return;
    const phone = $("owner-wa-number").value.trim();
    localStorage.setItem("nexora_owner_wa", phone);
    const msg = [
      `*${STATE.settings.store_name}* — Daily Summary (Nexora POS)`,
      `Today Invoices: ${k.today_invoices}`,
      `Today Revenue: ${fmtMoney(k.today_revenue)}`,
      `Today Gross Profit: ${fmtMoney(k.today_profit)}`,
      `------------------------`,
      `Total Net Profit: ${fmtMoney(k.net_profit)}`,
      `Customer Receivable: ${fmtMoney(k.customer_receivable)}`,
      `Supplier Payable: ${fmtMoney(k.supplier_payable)}`,
      `Alerts -> Low Stock: ${k.low_stock_items} | Slow: ${k.slow_moving_items} | Expiry: ${k.expiring_or_expired_items}`,
    ].join("\n");
    openWhatsApp(phone, msg);
  });

  $("wa-product-report-btn").addEventListener("click", () => {
    const r = STATE.lastProductReport;
    if (!r) return;
    const phone = $("owner-wa-number").value.trim();
    const msg = [
      `*${STATE.settings.store_name}* — Product Profit Report`,
      `Qty Sold: ${fmtNum(r.totals.qty_sold)} | Sales: ${fmtMoney(r.totals.total_sales)} | Profit: ${fmtMoney(r.totals.net_profit)}`,
      `------------------------`,
      ...r.rows.slice(0, 12).map((x) => `• ${x.product_name} (${x.potency}): ${fmtNum(x.qty_sold)} sold | Profit ${fmtMoney(x.net_profit)} (${x.margin_pct}%)`),
    ].join("\n");
    openWhatsApp(phone, msg);
  });

  $("export-excel-btn").addEventListener("click", async () => {
    try {
      const res = await fetch(`${apiBase()}/api/export/excel`, {
        headers: { Authorization: `Bearer ${STATE.token}` },
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `NexoraPOS_Report_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("7-sheet Excel report downloaded!");
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // =====================
  // TAB 9: STORE PROFILE & STAFF (ADMIN ONLY)
  // =====================
  async function loadSettingsTab() {
    const [settings, users] = await Promise.all([api("/api/settings"), api("/api/users")]);
    STATE.settings = settings;
    $("set-store-name").value = settings.store_name;
    $("set-tagline").value = settings.tagline;
    $("set-license-no").value = settings.license_no;
    $("set-address").value = settings.address;
    $("set-phone").value = settings.phone;
    $("set-email").value = settings.email;
    $("set-currency").value = settings.currency_symbol;
    $("set-tax").value = settings.default_tax_rate;
    $("set-low-stock").value = settings.low_stock_default;
    $("set-expiry-days").value = settings.near_expiry_days;
    $("set-slow-days").value = settings.slow_stock_days;
    $("set-footer").value = settings.receipt_footer;

    $("staff-table-body").innerHTML = users
      .map(
        (u) => `
        <tr>
          <td><strong>${esc(u.username)}</strong></td>
          <td>${esc(u.full_name)}</td>
          <td><span class="badge badge-potency">${esc(u.role)}</span></td>
          <td>${esc(u.branch_name)}</td>
          <td><span class="badge ${u.is_active ? "badge-ok" : "badge-danger"}">${u.is_active ? "Active" : "Disabled"}</span></td>
          <td>
            ${u.id === STATE.user.id ? '<span style="font-size:11px;color:var(--text-muted);">Current Admin</span>' : `<button class="btn btn-ghost btn-sm staff-toggle-btn" data-id="${u.id}" type="button">${u.is_active ? "Disable" : "Enable"}</button>`}
          </td>
        </tr>`
      )
      .join("");

    $("staff-table-body").querySelectorAll(".staff-toggle-btn").forEach((b) =>
      b.addEventListener("click", async () => {
        try {
          await api(`/api/users/${b.dataset.id}/toggle`, { method: "PATCH" });
          showToast("Staff status updated.");
          loadSettingsTab();
        } catch (err) {
          showToast(err.message, true);
        }
      })
    );
  }

  $("settings-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      STATE.settings = await api("/api/settings", {
        method: "PUT",
        body: JSON.stringify({
          store_name: $("set-store-name").value.trim(),
          tagline: $("set-tagline").value.trim(),
          license_no: $("set-license-no").value.trim(),
          address: $("set-address").value.trim(),
          phone: $("set-phone").value.trim(),
          email: $("set-email").value.trim(),
          currency_symbol: $("set-currency").value.trim(),
          default_tax_rate: Number($("set-tax").value || 0),
          low_stock_default: Number($("set-low-stock").value || 10),
          near_expiry_days: Number($("set-expiry-days").value || 60),
          slow_stock_days: Number($("set-slow-days").value || 45),
          receipt_footer: $("set-footer").value.trim(),
        }),
      });
      applyBranding();
      await loadAlerts();
      showToast("Store profile & alert thresholds updated live!");
    } catch (err) {
      showToast(err.message, true);
    }
  });

  $("staff-add-btn").addEventListener("click", () => {
    const brOpts = STATE.branches.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join("");
    openModal(`
      <div class="modal-header"><h3>Create Staff Account</h3><button class="btn btn-ghost btn-sm" onclick="document.getElementById('modal-backdrop').click()">✕</button></div>
      <form id="staff-form">
        <div class="form-group"><label>Username *</label><input id="stf-user" required /></div>
        <div class="form-group"><label>Full Name *</label><input id="stf-name" required /></div>
        <div class="form-group"><label>Password *</label><input type="password" id="stf-pass" required minlength="4" /></div>
        <div class="form-grid-2">
          <div class="form-group"><label>Role</label><select id="stf-role"><option value="cashier">Cashier</option><option value="manager">Manager</option><option value="admin">Admin</option></select></div>
          <div class="form-group"><label>Branch</label><select id="stf-branch">${brOpts}</select></div>
        </div>
        <div class="modal-footer"><button type="submit" class="btn btn-primary">Create Account</button></div>
      </form>
    `, "modal-sm");
    $("staff-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/api/users", {
          method: "POST",
          body: JSON.stringify({
            username: $("stf-user").value.trim(),
            full_name: $("stf-name").value.trim(),
            password: $("stf-pass").value,
            role: $("stf-role").value,
            branch_id: Number($("stf-branch").value),
          }),
        });
        closeModal();
        showToast("Staff account created.");
        loadSettingsTab();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  // =====================
  // STARTUP
  // =====================
  $("server-url-input").value = STATE.serverUrl;
  loadPublicBranding();
  if (STATE.token) {
    bootApp();
  }
})();
