(() => {
  const APP = window.NEXORA_APP;
  if (!APP) return;
  const { $ } = APP;

  // =====================
  // SMART PER-RECORD CONFLICT-SAFE CLOUD MERGE ENGINE (v3.0)
  // Prevents concurrent sales/edits on multiple mobiles or PCs from overwriting each other.
  // =====================
  function recordTimestamp(rec) {
    if (!rec || typeof rec !== "object") return "";
    return rec._updated_at || rec.deleted_at || rec.returned_at || rec.last_sold_at || rec.created_at || "";
  }

  function mergeArrayByKey(localArr, remoteArr, keyFn, preferLatestFn) {
    const map = new Map();
    const order = [];
    const insert = (item, source) => {
      if (!item || typeof item !== "object") return;
      const key = keyFn(item);
      if (!key) return;
      if (!map.has(key)) {
        map.set(key, { item, source });
        order.push(key);
      } else {
        const existing = map.get(key);
        const winner = preferLatestFn ? preferLatestFn(existing.item, item) : pickNewerRecord(existing.item, item);
        map.set(key, { item: winner, source: winner === item ? source : existing.source });
      }
    };
    (Array.isArray(remoteArr) ? remoteArr : []).forEach((it) => insert(it, "remote"));
    (Array.isArray(localArr) ? localArr : []).forEach((it) => insert(it, "local"));
    return order.map((k) => map.get(k).item);
  }

  function pickNewerRecord(a, b) {
    const ta = recordTimestamp(a);
    const tb = recordTimestamp(b);
    if (ta && tb) return tb >= ta ? b : a;
    if (tb && !ta) return b;
    return a;
  }

  function mergeSaleRecord(a, b) {
    // Preserve full return > partial return (higher refunded total) > completed
    if (a.status === "returned" && b.status !== "returned") return a;
    if (b.status === "returned" && a.status !== "returned") return b;
    const ra = Number(a.refunded_total || 0);
    const rb = Number(b.refunded_total || 0);
    if (ra !== rb) return rb > ra ? b : a;
    return pickNewerRecord(a, b);
  }

  function mergeStringUnion(a, b) {
    const set = new Set();
    const out = [];
    [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])].forEach((v) => {
      const s = String(v || "").trim();
      if (s && !set.has(s)) {
        set.add(s);
        out.push(s);
      }
    });
    return out;
  }

  function mergeCloudDB(localDB, remoteDB) {
    if (!remoteDB || !Array.isArray(remoteDB.products)) return localDB;
    if (!localDB || !Array.isArray(localDB.products)) return remoteDB;

    const localTs = localDB._local_updated_at || "";
    const remoteTs = remoteDB._cloud_synced_at || remoteDB._local_updated_at || "";
    const primary = remoteTs > localTs ? remoteDB : localDB;
    const secondary = primary === remoteDB ? localDB : remoteDB;

    const mergedSales = mergeArrayByKey(
      localDB.sales,
      remoteDB.sales,
      (s) => s.invoice_no || String(s.id || ""),
      mergeSaleRecord
    ).sort((x, y) => String(y.created_at || "").localeCompare(String(x.created_at || "")));

    const mergedExpenses = mergeArrayByKey(
      localDB.expenses,
      remoteDB.expenses,
      (e) => String(e.id || "") + "::" + String(e.created_at || ""),
      pickNewerRecord
    ).sort((x, y) => String(y.created_at || "").localeCompare(String(x.created_at || "")));

    const mergedAudit = mergeArrayByKey(
      localDB.auditLogs,
      remoteDB.auditLogs,
      (a) => String(a.created_at || "") + "::" + String(a.action || "") + "::" + String(a.details || ""),
      pickNewerRecord
    )
      .sort((x, y) => String(y.created_at || "").localeCompare(String(x.created_at || "")))
      .slice(0, 500);

    const productMergeKey = (p) => {
      if (!p || typeof p !== "object") return "";
      const b = String(p.brand || "").trim().toLowerCase();
      const n = String(p.name || "").trim().toLowerCase();
      const pt = String(p.potency || "").trim().toLowerCase();
      const pk = String(p.pack_size || "").trim().toLowerCase();
      if (b || n) return `${b}|${n}|${pt}|${pk}`;
      return String(p.sku || p.id || "");
    };
    const permDeletedSkus = mergeStringUnion(localDB._permanently_deleted_skus, remoteDB._permanently_deleted_skus);
    const permDelSet = new Set(permDeletedSkus);
    const mergedProducts = mergeArrayByKey(
      localDB.products,
      remoteDB.products,
      productMergeKey,
      (a, b) => {
        // Keep archive/delete flags if either side archived with a newer timestamp
        const winner = pickNewerRecord(a, b);
        const other = winner === a ? b : a;
        return {
          ...other,
          ...winner,
          stocks: { ...(other.stocks || {}), ...(winner.stocks || {}) },
        };
      }
    ).filter((p) => !(p && !p.is_active && (permDelSet.has(productMergeKey(p)) || (p.sku && permDelSet.has(p.sku)))));

    const mergedCustomers = mergeArrayByKey(localDB.customers, remoteDB.customers, (c) => String(c.id || "") || (c.phone || c.name), pickNewerRecord);
    const mergedSuppliers = mergeArrayByKey(localDB.suppliers, remoteDB.suppliers, (s) => String(s.id || "") || s.name, pickNewerRecord);
    const mergedPurchases = mergeArrayByKey(localDB.purchases, remoteDB.purchases, (p) => String(p.id || "") + "::" + String(p.created_at || ""), pickNewerRecord);
    const mergedTransfers = mergeArrayByKey(localDB.transfers, remoteDB.transfers, (t) => String(t.id || "") + "::" + String(t.created_at || ""), pickNewerRecord);
    const mergedPrescriptions = mergeArrayByKey(localDB.prescriptions, remoteDB.prescriptions, (r) => r.code || String(r.id || ""), pickNewerRecord);
    const mergedBranches = mergeArrayByKey(localDB.branches, remoteDB.branches, (b) => String(b.id || "") || b.name, pickNewerRecord);
    const mergedUsers = mergeArrayByKey(localDB.users, remoteDB.users, (u) => u.username || String(u.id || ""), pickNewerRecord);

    const mergedMaster = {
      companies: mergeStringUnion(primary.master?.companies, secondary.master?.companies),
      categories: mergeStringUnion(primary.master?.categories, secondary.master?.categories),
      potencies: mergeStringUnion(primary.master?.potencies, secondary.master?.potencies),
      packings: mergeStringUnion(primary.master?.packings, secondary.master?.packings),
    };

    const merged = {
      ...secondary,
      ...primary,
      settings: { ...(secondary.settings || {}), ...(primary.settings || {}) },
      master: mergedMaster,
      branches: mergedBranches,
      users: mergedUsers,
      products: mergedProducts,
      customers: mergedCustomers,
      suppliers: mergedSuppliers,
      prescriptions: mergedPrescriptions,
      purchases: mergedPurchases,
      transfers: mergedTransfers,
      sales: mergedSales,
      expenses: mergedExpenses,
      auditLogs: mergedAudit,
      _permanently_deleted_skus: permDeletedSkus,
      _local_updated_at: remoteTs > localTs ? remoteTs : (localTs || new Date().toISOString()),
    };
    APP.migrateUserPasswords(merged);
    return merged;
  }

  APP.mergeCloudDB = mergeCloudDB;

  // =====================
  // MOBILE BOTTOM NAV + FLOATING CART BAR WIRING
  // =====================
  function setMobileCartOpen(open) {
    if ($("pos-cart-card")) $("pos-cart-card").classList.toggle("mobile-open", open);
    document.body.classList.toggle("mobile-cart-open", open);
  }

  window._onNexoraTabSwitched = function (name) {
    document.querySelectorAll(".mob-nav-btn[data-mob-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.mobTab === name);
    });
    const fab = $("mobile-cart-fab");
    if (fab) fab.classList.toggle("hidden-fab", name !== "pos");
    setMobileCartOpen(false);
    if (name === "settings" && typeof refreshHistoryDateList === "function") {
      refreshHistoryDateList();
    }
  };

  window._onNexoraTotalsRecalc = function (res) {
    const countEl = $("mobile-fab-count");
    const totalEl = $("mobile-fab-total");
    if (countEl) {
      const itemCount = APP.STATE.cart.length;
      countEl.textContent = `${itemCount} ${itemCount === 1 ? "item" : "items"}`;
    }
    if (totalEl) totalEl.textContent = APP.fmtMoney(res.grand);
  };

  document.querySelectorAll(".mob-nav-btn[data-mob-tab]").forEach((b) => {
    b.addEventListener("click", () => APP.switchTab(b.dataset.mobTab));
  });
  if ($("mob-nav-more-btn")) {
    $("mob-nav-more-btn").addEventListener("click", () => $("mobile-more-backdrop").classList.remove("hidden"));
  }
  if ($("mobile-more-close")) {
    $("mobile-more-close").addEventListener("click", () => $("mobile-more-backdrop").classList.add("hidden"));
  }
  if ($("mobile-more-backdrop")) {
    $("mobile-more-backdrop").addEventListener("click", (e) => {
      if (e.target === $("mobile-more-backdrop")) $("mobile-more-backdrop").classList.add("hidden");
    });
  }
  document.querySelectorAll(".mobile-more-item[data-more-tab]").forEach((b) => {
    b.addEventListener("click", () => {
      $("mobile-more-backdrop").classList.add("hidden");
      APP.switchTab(b.dataset.moreTab);
    });
  });
  if ($("mobile-cart-fab")) {
    $("mobile-cart-fab").addEventListener("click", () => setMobileCartOpen(true));
  }
  if ($("mobile-cart-close-btn")) {
    $("mobile-cart-close-btn").addEventListener("click", () => setMobileCartOpen(false));
  }

  // =====================
  // TOPBAR CLOUD STATUS INDICATOR
  // =====================
  function setTopbarCloudState(state, text) {
    const pill = $("topbar-cloud-pill");
    const txt = $("topbar-cloud-text");
    if (!pill || !txt) return;
    pill.className = "cloud-pill " + (state || "local");
    txt.textContent = text;
  }

  if ($("topbar-cloud-pill")) {
    $("topbar-cloud-pill").addEventListener("click", () => {
      if (APP.STATE.user?.role === "admin") APP.switchTab("settings");
    });
  }

  // =====================
  // LOCAL / PC SERVER AUTOMATIC 2-WAY SYNC
  // =====================
  const SYNC_CFG_KEY = "nexora_pos_sync_cfg_v26";
  const _isHttpOrigin = window.location.protocol.startsWith("http") && window.location.hostname !== "";
  let SYNC_CFG = { url: _isHttpOrigin ? window.location.origin : "", autoSync: _isHttpOrigin, lastSynced: "" };
  try {
    const rawSync = localStorage.getItem(SYNC_CFG_KEY);
    if (rawSync) SYNC_CFG = { ...SYNC_CFG, ...JSON.parse(rawSync) };
    if (!SYNC_CFG.url && _isHttpOrigin) SYNC_CFG.url = window.location.origin;
    if (_isHttpOrigin && SYNC_CFG.autoSync === undefined) SYNC_CFG.autoSync = true;
  } catch (_) {}

  function saveSyncCfg() {
    try { localStorage.setItem(SYNC_CFG_KEY, JSON.stringify(SYNC_CFG)); } catch (_) {}
  }

  function updateSyncStatusUI(msg) {
    const el = $("cloud-sync-status");
    if (el) el.textContent = msg;
  }

  let _serverDirty = false;
  async function pushSnapshotToServer(silent = false, keepalive = false) {
    const base = (SYNC_CFG.url || "").trim().replace(/\/+$/, "");
    if (!base) {
      if (!silent) APP.showToast("Enter your PC / Cloud Server URL first.", true);
      return;
    }
    try {
      const db = APP.getDB();
      APP.migrateUserPasswords(db);
      const payload = { ...db, _local_updated_at: db._local_updated_at || new Date().toISOString() };
      const res = await fetch(`${base}/api/sync/snapshot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: Boolean(keepalive),
      });
      if (!res.ok) throw new Error("Server returned " + res.status);
      const data = await res.json();
      _serverDirty = false;
      SYNC_CFG.lastSynced = data.synced_at || new Date().toISOString();
      saveSyncCfg();
      updateSyncStatusUI(`Auto-saved to server at ${new Date(SYNC_CFG.lastSynced).toLocaleTimeString()}`);
      if (!isFbConnected()) setTopbarCloudState("local", "Auto-Save Active");
      if (!silent) APP.showToast("Backup synced to server successfully!");
    } catch (err) {
      if (!silent) APP.showToast("Sync failed: check Server URL & Wi-Fi.", true);
    }
  }

  async function pullSnapshotFromServer(silent = false) {
    const base = (SYNC_CFG.url || "").trim().replace(/\/+$/, "");
    if (!base) {
      if (!silent) APP.showToast("Enter your PC / Cloud Server URL to restore.", true);
      return false;
    }
    try {
      const res = await fetch(`${base}/api/sync/snapshot`, { cache: "no-store" });
      if (!res.ok) {
        if (!silent) throw new Error("No backup found on server (" + res.status + ")");
        return false;
      }
      const data = await res.json();
      if (!data || !Array.isArray(data.products)) {
        if (!silent) throw new Error("Invalid backup payload");
        return false;
      }
      const merged = silent ? mergeCloudDB(APP.getDB(), data) : data;
      APP.setDB(merged);
      SYNC_CFG.lastSynced = data._server_synced_at || new Date().toISOString();
      saveSyncCfg();
      APP.applyBranding();
      APP.refreshBranchDropdown();
      APP.refreshAlerts();
      APP.rerenderActiveTab();
      updateSyncStatusUI(`Auto-synced with server at ${new Date().toLocaleTimeString()}`);
      if (!silent) APP.showToast("All stock, master setup & receipt history restored!");
      return true;
    } catch (err) {
      if (!silent) APP.showToast("Restore failed: " + err.message, true);
      return false;
    }
  }

  if ($("cloud-sync-url")) {
    $("cloud-sync-url").value = SYNC_CFG.url || "";
    $("cloud-autosync-toggle").checked = Boolean(SYNC_CFG.autoSync);
    if (SYNC_CFG.lastSynced) updateSyncStatusUI(`Auto-saved: ${new Date(SYNC_CFG.lastSynced).toLocaleString()}`);
    $("cloud-sync-url").addEventListener("change", () => {
      SYNC_CFG.url = $("cloud-sync-url").value.trim();
      saveSyncCfg();
    });
    $("cloud-autosync-toggle").addEventListener("change", () => {
      SYNC_CFG.autoSync = $("cloud-autosync-toggle").checked;
      saveSyncCfg();
      APP.showToast(SYNC_CFG.autoSync ? "Auto-Sync enabled." : "Auto-Sync paused.");
    });
    $("cloud-push-btn").addEventListener("click", () => {
      SYNC_CFG.url = $("cloud-sync-url").value.trim();
      saveSyncCfg();
      pushSnapshotToServer(false);
    });
    $("cloud-pull-btn").addEventListener("click", () => {
      SYNC_CFG.url = $("cloud-sync-url").value.trim();
      saveSyncCfg();
      pullSnapshotFromServer(false);
    });
  }

  let _pullingSync = false;
  async function pollServerForUpdates() {
    if (!SYNC_CFG.autoSync || !SYNC_CFG.url || _pullingSync || _serverDirty) return;
    const base = SYNC_CFG.url.trim().replace(/\/+$/, "");
    if (!base) return;
    _pullingSync = true;
    try {
      const res = await fetch(`${base}/api/sync/snapshot`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data._server_synced_at && data._server_synced_at !== SYNC_CFG.lastSynced && Array.isArray(data.products)) {
        const merged = mergeCloudDB(APP.getDB(), data);
        APP.setDB(merged);
        SYNC_CFG.lastSynced = data._server_synced_at;
        saveSyncCfg();
        APP.applyBranding();
        APP.refreshBranchDropdown();
        APP.refreshAlerts();
        APP.rerenderActiveTab();
        updateSyncStatusUI(`Live merged (Auto): ${new Date(SYNC_CFG.lastSynced).toLocaleTimeString()}`);
      }
    } catch (_) {}
    finally { _pullingSync = false; }
  }
  setInterval(() => { if (!document.hidden) pollServerForUpdates(); }, 15000);

  // =====================
  // SAME GMAIL AUTOMATIC 2-WAY CLOUD SYNC WITH PER-RECORD MERGE (GOOGLE FIREBASE REST API)
  // =====================
  const FB_CFG_KEY = "nexora_pos_fb_sync_v26";
  const DEFAULT_FB_API_KEY = "AIzaSyBbUoMNytILrWrBPtIB7TS9nFNNjpy25Ns";
  const DEFAULT_FB_DB_URL = "https://nexora-homeo-default-rtdb.asia-southeast1.firebasedatabase.app";
  let FB_CFG = { apiKey: DEFAULT_FB_API_KEY, dbUrl: DEFAULT_FB_DB_URL, email: "", idToken: "", refreshToken: "", localId: "", lastSynced: "" };
  try {
    const rawFb = localStorage.getItem(FB_CFG_KEY);
    if (rawFb) {
      const parsedFb = JSON.parse(rawFb);
      FB_CFG = {
        ...FB_CFG,
        ...parsedFb,
        apiKey: parsedFb.apiKey || DEFAULT_FB_API_KEY,
        dbUrl: parsedFb.dbUrl || DEFAULT_FB_DB_URL,
      };
    }
  } catch (_) {}

  function isFbConnected() {
    return Boolean((FB_CFG.idToken || FB_CFG.refreshToken) && FB_CFG.localId && FB_CFG.dbUrl);
  }

  function saveFbCfg() {
    try { localStorage.setItem(FB_CFG_KEY, JSON.stringify(FB_CFG)); } catch (_) {}
  }

  function updateFbUI(msg) {
    const connected = isFbConnected();
    if ($("fb-status-badge")) {
      $("fb-status-badge").textContent = connected ? `Auto-Sync ON: ${FB_CFG.email}` : "Not Connected";
      $("fb-status-badge").className = connected ? "badge badge-ok" : "badge badge-potency";
    }
    if ($("fb-push-btn")) $("fb-push-btn").classList.toggle("hidden", !connected);
    if ($("fb-pull-btn")) $("fb-pull-btn").classList.toggle("hidden", !connected);
    if ($("fb-logout-btn")) $("fb-logout-btn").classList.toggle("hidden", !connected);
    if ($("fb-manual-tools")) $("fb-manual-tools").classList.toggle("hidden", !connected);
    if (msg && $("fb-sync-msg")) $("fb-sync-msg").textContent = msg;
    if (connected) {
      setTopbarCloudState(navigator.onLine === false ? "offline" : "", navigator.onLine === false ? "Offline (Saved Locally)" : "Cloud Auto-Sync ON");
    } else {
      setTopbarCloudState("local", "Auto-Save Active");
    }
  }

  async function fbRefreshTokenIfNeeded() {
    if (!FB_CFG.refreshToken || !FB_CFG.apiKey) return false;
    try {
      const res = await fetch(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(FB_CFG.apiKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(FB_CFG.refreshToken)}`,
      });
      if (!res.ok) return false;
      const d = await res.json();
      if (d.id_token) {
        FB_CFG.idToken = d.id_token;
        FB_CFG.refreshToken = d.refresh_token || FB_CFG.refreshToken;
        saveFbCfg();
        return true;
      }
    } catch (_) {}
    return false;
  }

  async function fbFetchRemoteRaw() {
    const doGet = () => fetch(`${FB_CFG.dbUrl}/shops/${encodeURIComponent(FB_CFG.localId)}.json?auth=${encodeURIComponent(FB_CFG.idToken)}`, { cache: "no-store" });
    let res = await doGet();
    if (res.status === 401 && await fbRefreshTokenIfNeeded()) res = await doGet();
    if (!res.ok) return null;
    return await res.json();
  }

  async function fbAuth(mode) {
    const email = ($("fb-email")?.value || "").trim();
    const password = ($("fb-password")?.value || "").trim();
    const apiKey = ($("fb-api-key")?.value || DEFAULT_FB_API_KEY).trim();
    const dbUrl = ($("fb-db-url")?.value || DEFAULT_FB_DB_URL).trim().replace(/\/+$/, "");
    if (!email || !password || !apiKey || !dbUrl) {
      APP.showToast("Enter Gmail, Password, Firebase API Key & Database URL first.", true);
      return;
    }
    const endpoint = mode === "signup" ? "accounts:signUp" : "accounts:signInWithPassword";
    try {
      const res = await fetch(`https://identitytoolkit.googleapis.com/v1/${endpoint}?key=${encodeURIComponent(apiKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      });
      const data = await res.json();
      if (!res.ok || !data.idToken) {
        const errMsg = data?.error?.message || "Authentication failed";
        APP.showToast("Gmail Sync error: " + errMsg, true);
        updateFbUI("Auth failed: " + errMsg);
        return;
      }
      FB_CFG = { apiKey, dbUrl, email: data.email, idToken: data.idToken, refreshToken: data.refreshToken, localId: data.localId, lastSynced: "" };
      saveFbCfg();
      updateFbUI(`Connected as ${data.email}. Auto-merging with Cloud...`);
      APP.showToast(`Auto Cloud Sync active for ${data.email}!`);
      if (mode === "signup") {
        await fbPushSnapshot(false);
      } else {
        const pulled = await fbPullSnapshot(false, true);
        if (!pulled) await fbPushSnapshot(true);
      }
    } catch (err) {
      APP.showToast("Network error connecting to Gmail Cloud.", true);
    }
  }

  let _fbDirty = false;
  let _fbPushing = false;
  async function fbPushSnapshot(silent = false, keepalive = false) {
    if (!isFbConnected()) return false;
    if (!FB_CFG.idToken && !(await fbRefreshTokenIfNeeded())) return false;
    _fbPushing = true;
    setTopbarCloudState("syncing", "Saving to Cloud...");
    try {
      // Pre-push conflict check: if another mobile synced newer records, merge them first so no sale is ever lost!
      if (!keepalive) {
        try {
          const remote = await fbFetchRemoteRaw();
          if (remote && Array.isArray(remote.products) && remote._cloud_synced_at && remote._cloud_synced_at !== FB_CFG.lastSynced) {
            const merged = mergeCloudDB(APP.getDB(), remote);
            APP.setDB(merged);
            APP.refreshAlerts();
            APP.rerenderActiveTab();
          }
        } catch (_) {}
      }

      const db = APP.getDB();
      APP.migrateUserPasswords(db);
      const ts = new Date().toISOString();
      db._local_updated_at = ts;
      const payload = { ...db, _local_updated_at: ts, _cloud_synced_at: ts, _synced_by: FB_CFG.email };
      const doPut = () => fetch(`${FB_CFG.dbUrl}/shops/${encodeURIComponent(FB_CFG.localId)}.json?auth=${encodeURIComponent(FB_CFG.idToken)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: Boolean(keepalive),
      });
      let res = await doPut();
      if (res.status === 401 && await fbRefreshTokenIfNeeded()) res = await doPut();
      if (!res.ok) throw new Error("HTTP " + res.status);
      _fbDirty = false;
      FB_CFG.lastSynced = payload._cloud_synced_at;
      saveFbCfg();
      if (!keepalive && typeof maybeSaveDailyCloudHistory === "function") {
        maybeSaveDailyCloudHistory(payload);
      }
      updateFbUI(`Auto-saved to Cloud at ${new Date(FB_CFG.lastSynced).toLocaleTimeString()} (${FB_CFG.email})`);
      setTopbarCloudState("", "Cloud Synced");
      if (!silent) APP.showToast("All data saved to Gmail Cloud!");
      return true;
    } catch (err) {
      setTopbarCloudState("offline", "Cloud Retry Pending");
      if (!silent) APP.showToast("Gmail Cloud save failed: " + err.message, true);
      return false;
    } finally {
      _fbPushing = false;
    }
  }

  let _fbPulling = false;
  async function fbPullSnapshot(silent = true, isInitial = false) {
    if (!isFbConnected() || _fbPulling || _fbPushing) return false;
    if (!isInitial && _fbDirty) return false;
    if (!FB_CFG.idToken && !(await fbRefreshTokenIfNeeded())) return false;
    _fbPulling = true;
    try {
      const data = await fbFetchRemoteRaw();
      if (data && Array.isArray(data.products)) {
        const remoteTs = data._cloud_synced_at || data._local_updated_at || "";
        const localTs = APP.getDB()._local_updated_at || "";
        if (!silent || (remoteTs && remoteTs !== FB_CFG.lastSynced)) {
          const merged = silent ? mergeCloudDB(APP.getDB(), data) : mergeCloudDB(APP.getDB(), data);
          APP.setDB(merged);
          FB_CFG.lastSynced = remoteTs || new Date().toISOString();
          saveFbCfg();
          APP.applyBranding();
          APP.refreshBranchDropdown();
          APP.refreshAlerts();
          APP.rerenderActiveTab();
          updateFbUI(`Auto-merged from Cloud at ${new Date(FB_CFG.lastSynced).toLocaleTimeString()} (${FB_CFG.email})`);
          setTopbarCloudState("", "Cloud Synced");
          if (!silent) APP.showToast("Latest records merged from Gmail Cloud!");
          // If local had records newer than remote on startup, push merged state back so other devices get them too
          if (isInitial && localTs && remoteTs && localTs > remoteTs) {
            await fbPushSnapshot(true);
          }
        } else {
          setTopbarCloudState("", "Cloud Synced");
        }
        return true;
      }
      if (isInitial) {
        await fbPushSnapshot(true);
      }
      return false;
    } catch (_) {
      if (navigator.onLine === false) setTopbarCloudState("offline", "Offline (Saved Locally)");
      return false;
    } finally {
      _fbPulling = false;
    }
  }

  if ($("fb-email")) {
    $("fb-email").value = FB_CFG.email || "";
    $("fb-api-key").value = FB_CFG.apiKey || "";
    $("fb-db-url").value = FB_CFG.dbUrl || "";
    updateFbUI(FB_CFG.lastSynced ? `Auto-Sync ON (${FB_CFG.email}) — last synced ${new Date(FB_CFG.lastSynced).toLocaleString()}` : "");
    $("fb-login-btn").addEventListener("click", () => fbAuth("login"));
    $("fb-signup-btn").addEventListener("click", () => fbAuth("signup"));
    $("fb-push-btn").addEventListener("click", () => fbPushSnapshot(false));
    $("fb-pull-btn").addEventListener("click", () => fbPullSnapshot(false, true));
    $("fb-logout-btn").addEventListener("click", () => {
      FB_CFG = { apiKey: FB_CFG.apiKey, dbUrl: FB_CFG.dbUrl, email: "", idToken: "", refreshToken: "", localId: "", lastSynced: "" };
      saveFbCfg();
      $("fb-email").value = "";
      $("fb-password").value = "";
      updateFbUI("Disconnected from Gmail Cloud.");
      APP.showToast("Gmail Cloud disconnected.");
    });
  }

  // Hook into core persistDB for automatic zero-click cloud + server saving
  let _syncTimer = null;
  let _fbPushTimer = null;
  window._onNexoraDBPersisted = function () {
    if (SYNC_CFG.autoSync && SYNC_CFG.url) {
      _serverDirty = true;
      clearTimeout(_syncTimer);
      _syncTimer = setTimeout(() => pushSnapshotToServer(true), 600);
    }
    if (isFbConnected()) {
      _fbDirty = true;
      setTopbarCloudState("syncing", "Saving to Cloud...");
      clearTimeout(_fbPushTimer);
      _fbPushTimer = setTimeout(() => fbPushSnapshot(true), 2500);
    }
  };

  function flushPendingCloudSync() {
    if (_fbDirty && isFbConnected()) {
      clearTimeout(_fbPushTimer);
      fbPushSnapshot(true, true);
    }
    if (_serverDirty && SYNC_CFG.autoSync && SYNC_CFG.url) {
      clearTimeout(_syncTimer);
      pushSnapshotToServer(true, true);
    }
  }

  window.addEventListener("beforeunload", flushPendingCloudSync);
  window.addEventListener("pagehide", flushPendingCloudSync);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      flushPendingCloudSync();
    } else {
      if (_fbDirty && isFbConnected()) fbPushSnapshot(true);
      else if (isFbConnected()) fbPullSnapshot(true);
      if (SYNC_CFG.autoSync && SYNC_CFG.url) pollServerForUpdates();
    }
  });
  window.addEventListener("online", () => {
    if (_fbDirty && isFbConnected()) fbPushSnapshot(true);
    else if (isFbConnected()) fbPullSnapshot(true);
    if (_serverDirty && SYNC_CFG.autoSync && SYNC_CFG.url) pushSnapshotToServer(true);
  });
  window.addEventListener("offline", () => {
    if (isFbConnected()) setTopbarCloudState("offline", "Offline (Saved Locally)");
  });
  window.addEventListener("focus", () => {
    if (isFbConnected() && !_fbDirty) fbPullSnapshot(true);
  });

  // Automatic background 2-way sync loop (every 12s) + immediate startup merge
  setInterval(() => {
    if (document.hidden) return;
    if (_fbDirty && isFbConnected()) fbPushSnapshot(true);
    else if (isFbConnected()) fbPullSnapshot(true);
  }, 12000);

  (async function initAutoCloudSync() {
    if (isFbConnected()) {
      await fbPullSnapshot(true, true);
    } else if (SYNC_CFG.autoSync && SYNC_CFG.url) {
      const restored = await pullSnapshotFromServer(true);
      if (!restored) await pushSnapshotToServer(true);
    }
  })();

  // =====================
  // DATE-WISE 30-DAY AUTOMATIC BACKUP & POINT-IN-TIME RESTORE (CLOUD + PC SERVER)
  // =====================
  const HISTORY_LAST_SAVED_KEY = "nexora_pos_last_daily_hist_v30";
  let _historyCacheMap = {};

  function getLocalDateKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  async function fbSaveHistoryKey(dateKey, payload) {
    if (!isFbConnected()) return false;
    if (!FB_CFG.idToken && !(await fbRefreshTokenIfNeeded())) return false;
    const doPut = () => fetch(
      `${FB_CFG.dbUrl}/shop_history/${encodeURIComponent(FB_CFG.localId)}/${encodeURIComponent(dateKey)}.json?auth=${encodeURIComponent(FB_CFG.idToken)}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, _history_date: dateKey, _history_saved_at: new Date().toISOString() }),
      }
    );
    try {
      let res = await doPut();
      if (res.status === 401 && await fbRefreshTokenIfNeeded()) res = await doPut();
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  async function fbPruneOldHistory(maxDays = 30) {
    if (!isFbConnected()) return;
    try {
      const url = `${FB_CFG.dbUrl}/shop_history/${encodeURIComponent(FB_CFG.localId)}.json?shallow=true&auth=${encodeURIComponent(FB_CFG.idToken)}`;
      let res = await fetch(url, { cache: "no-store" });
      if (res.status === 401 && await fbRefreshTokenIfNeeded()) {
        res = await fetch(`${FB_CFG.dbUrl}/shop_history/${encodeURIComponent(FB_CFG.localId)}.json?shallow=true&auth=${encodeURIComponent(FB_CFG.idToken)}`, { cache: "no-store" });
      }
      if (!res.ok) return;
      const keysObj = await res.json();
      if (!keysObj || typeof keysObj !== "object") return;
      const allKeys = Object.keys(keysObj).sort().reverse();
      const daily = allKeys.filter((k) => !k.includes("_"));
      const safety = allKeys.filter((k) => k.includes("_"));
      const toDelete = [...daily.slice(maxDays), ...safety.slice(5)];
      for (const oldKey of toDelete) {
        await fetch(
          `${FB_CFG.dbUrl}/shop_history/${encodeURIComponent(FB_CFG.localId)}/${encodeURIComponent(oldKey)}.json?auth=${encodeURIComponent(FB_CFG.idToken)}`,
          { method: "DELETE" }
        ).catch(() => {});
      }
    } catch (_) {}
  }

  async function maybeSaveDailyCloudHistory(payload, force = false) {
    if (!isFbConnected()) return false;
    const todayKey = getLocalDateKey();
    const nowMs = Date.now();
    try {
      const meta = JSON.parse(localStorage.getItem(HISTORY_LAST_SAVED_KEY) || "{}");
      if (!force && meta.date === todayKey && nowMs - (meta.ts || 0) < 15 * 60 * 1000) {
        return false;
      }
    } catch (_) {}
    const ok = await fbSaveHistoryKey(todayKey, payload);
    if (ok) {
      try { localStorage.setItem(HISTORY_LAST_SAVED_KEY, JSON.stringify({ date: todayKey, ts: nowMs })); } catch (_) {}
      fbPruneOldHistory(30);
    }
    return ok;
  }

  async function saveCheckpointNow(customKey = null, silent = false) {
    const key = customKey || getLocalDateKey();
    const db = APP.getDB();
    APP.migrateUserPasswords(db);
    const payload = { ...db, _local_updated_at: db._local_updated_at || new Date().toISOString() };
    let savedPlaces = [];

    if (isFbConnected()) {
      const ok = await fbSaveHistoryKey(key, payload);
      if (ok) savedPlaces.push("Cloud");
    }
    const base = (SYNC_CFG.url || "").trim().replace(/\/+$/, "");
    if (base) {
      try {
        const res = await fetch(`${base}/api/sync/history/${encodeURIComponent(key)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) savedPlaces.push("PC");
      } catch (_) {}
    }

    if (!silent) {
      if (savedPlaces.length) {
        APP.showToast(`Date backup (${key}) saved to ${savedPlaces.join(" + ")}!`);
        refreshHistoryDateList();
      } else {
        APP.showToast("Sign in to Gmail Cloud or connect PC Server to save dated backups.", true);
      }
    }
    return savedPlaces.length > 0;
  }

  async function refreshHistoryDateList() {
    const sel = $("history-date-select");
    const statusEl = $("history-status-msg");
    if (!sel) return;

    const map = {};
    // 1. Fetch available dates from Firebase Cloud (shallow = super fast, keys only)
    if (isFbConnected()) {
      try {
        if (!FB_CFG.idToken) await fbRefreshTokenIfNeeded();
        let res = await fetch(`${FB_CFG.dbUrl}/shop_history/${encodeURIComponent(FB_CFG.localId)}.json?shallow=true&auth=${encodeURIComponent(FB_CFG.idToken)}`, { cache: "no-store" });
        if (res.status === 401 && await fbRefreshTokenIfNeeded()) {
          res = await fetch(`${FB_CFG.dbUrl}/shop_history/${encodeURIComponent(FB_CFG.localId)}.json?shallow=true&auth=${encodeURIComponent(FB_CFG.idToken)}`, { cache: "no-store" });
        }
        if (res.ok) {
          const keysObj = await res.json();
          if (keysObj && typeof keysObj === "object") {
            Object.keys(keysObj).forEach((k) => {
              if (!map[k]) map[k] = { date: k, cloud: false, pc: false };
              map[k].cloud = true;
            });
          }
        }
      } catch (_) {}
    }

    // 2. Fetch available dates from local PC Server
    const base = (SYNC_CFG.url || "").trim().replace(/\/+$/, "");
    if (base) {
      try {
        const res = await fetch(`${base}/api/sync/history`, { cache: "no-store" });
        if (res.ok) {
          const d = await res.json();
          (d.dates || []).forEach((item) => {
            const k = item.date;
            if (!map[k]) map[k] = { date: k, cloud: false, pc: false };
            map[k].pc = true;
            map[k].products = item.products;
            map[k].sales = item.sales;
          });
        }
      } catch (_) {}
    }

    _historyCacheMap = map;
    const keys = Object.keys(map).sort().reverse();
    const todayKey = getLocalDateKey();

    if (!keys.length) {
      sel.innerHTML = `<option value="">No dated backups yet — click Save Today's Checkpoint</option>`;
      if (statusEl) statusEl.textContent = "Aaj ka pehla daily backup abhi save hone wala hai (ya 'Save Today's Checkpoint' dabayein).";
      return;
    }

    sel.innerHTML = keys.map((k) => {
      const info = map[k];
      const where = [info.cloud ? "Cloud" : "", info.pc ? "PC" : ""].filter(Boolean).join(" + ");
      const tag = k === todayKey ? " (Today)" : (k.includes("_before-restore") ? " (Safety Backup)" : "");
      const extra = info.sales != null ? ` — ${info.products} items, ${info.sales} receipts` : "";
      return `<option value="${k}">${k}${tag} [${where}]${extra}</option>`;
    }).join("");

    if (statusEl) {
      statusEl.textContent = `${keys.length} saved date backup(s) available (up to 30 days kept automatically).`;
    }
  }

  async function fetchHistoryPayload(dateKey) {
    const info = _historyCacheMap[dateKey] || {};
    // Try Cloud first if available
    if (isFbConnected() && (info.cloud || !info.pc)) {
      try {
        if (!FB_CFG.idToken) await fbRefreshTokenIfNeeded();
        let res = await fetch(
          `${FB_CFG.dbUrl}/shop_history/${encodeURIComponent(FB_CFG.localId)}/${encodeURIComponent(dateKey)}.json?auth=${encodeURIComponent(FB_CFG.idToken)}`,
          { cache: "no-store" }
        );
        if (res.status === 401 && await fbRefreshTokenIfNeeded()) {
          res = await fetch(
            `${FB_CFG.dbUrl}/shop_history/${encodeURIComponent(FB_CFG.localId)}/${encodeURIComponent(dateKey)}.json?auth=${encodeURIComponent(FB_CFG.idToken)}`,
            { cache: "no-store" }
          );
        }
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.products)) return { data, source: "Cloud" };
        }
      } catch (_) {}
    }

    // Fallback to PC Server
    const base = (SYNC_CFG.url || "").trim().replace(/\/+$/, "");
    if (base) {
      try {
        const res = await fetch(`${base}/api/sync/history/${encodeURIComponent(dateKey)}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.products)) return { data, source: "PC Server" };
        }
      } catch (_) {}
    }
    return null;
  }

  async function restoreFromSelectedDate() {
    const sel = $("history-date-select");
    const dateKey = sel?.value;
    if (!dateKey) {
      APP.showToast("Select a saved backup date first.", true);
      return;
    }
    const statusEl = $("history-status-msg");
    if (statusEl) statusEl.textContent = `Loading backup for ${dateKey}...`;

    const fetched = await fetchHistoryPayload(dateKey);
    if (!fetched || !fetched.data) {
      APP.showToast(`Could not load backup for ${dateKey}.`, true);
      if (statusEl) statusEl.textContent = `Backup for ${dateKey} could not be loaded.`;
      return;
    }

    const snap = fetched.data;
    const prodCount = (snap.products || []).length;
    const saleCount = (snap.sales || []).length;
    const ok = window.confirm(
      `Restore 100% data from ${dateKey} (${fetched.source})?

` +
      `• Medicines/Products: ${prodCount}
` +
      `• Receipts/Sales: ${saleCount}

` +
      `A safety backup of your current data will be saved automatically before restoring.`
    );
    if (!ok) {
      if (statusEl) statusEl.textContent = "Restore cancelled.";
      return;
    }

    // Save automatic safety checkpoint before overwriting so restore is 100% reversible
    await saveCheckpointNow(`${getLocalDateKey()}_before-restore`, true);

    snap._local_updated_at = new Date().toISOString();
    APP.setDB(snap);
    APP.applyBranding();
    APP.refreshBranchDropdown();
    APP.refreshAlerts();
    APP.rerenderActiveTab();

    // Sync restored state to Cloud & PC so all connected devices reflect the restored date cleanly
    if (isFbConnected()) {
      const ts = new Date().toISOString();
      const payload = { ...snap, _local_updated_at: ts, _cloud_synced_at: ts, _synced_by: FB_CFG.email };
      try {
        let res = await fetch(`${FB_CFG.dbUrl}/shops/${encodeURIComponent(FB_CFG.localId)}.json?auth=${encodeURIComponent(FB_CFG.idToken)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.status === 401 && await fbRefreshTokenIfNeeded()) {
          res = await fetch(`${FB_CFG.dbUrl}/shops/${encodeURIComponent(FB_CFG.localId)}.json?auth=${encodeURIComponent(FB_CFG.idToken)}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
        }
        if (res.ok) {
          FB_CFG.lastSynced = ts;
          saveFbCfg();
        }
      } catch (_) {}
    }
    if (SYNC_CFG.autoSync && SYNC_CFG.url) {
      pushSnapshotToServer(true);
    }

    if (statusEl) statusEl.textContent = `Restored 100% data from ${dateKey} (${fetched.source}) — ${prodCount} products, ${saleCount} receipts.`;
    APP.showToast(`Data restored to ${dateKey} successfully!`);
    refreshHistoryDateList();
  }

  async function permanentDeleteSelectedDate() {
    const sel = $("history-date-select");
    const dateKey = sel?.value;
    if (!dateKey) {
      APP.showToast("Select a saved backup date first.", true);
      return;
    }
    const ok = window.confirm(
      `PERMISSION REQUIRED — PERMANENT DELETE\n\nAre you sure you want to PERMANENTLY delete the backup for "${dateKey}" from Cloud & PC?\n\nThis date backup cannot be recovered once deleted.`
    );
    if (!ok) return;

    const deletedFrom = [];
    if (isFbConnected()) {
      try {
        if (!FB_CFG.idToken) await fbRefreshTokenIfNeeded();
        let res = await fetch(
          `${FB_CFG.dbUrl}/shop_history/${encodeURIComponent(FB_CFG.localId)}/${encodeURIComponent(dateKey)}.json?auth=${encodeURIComponent(FB_CFG.idToken)}`,
          { method: "DELETE" }
        );
        if (res.status === 401 && await fbRefreshTokenIfNeeded()) {
          res = await fetch(
            `${FB_CFG.dbUrl}/shop_history/${encodeURIComponent(FB_CFG.localId)}/${encodeURIComponent(dateKey)}.json?auth=${encodeURIComponent(FB_CFG.idToken)}`,
            { method: "DELETE" }
          );
        }
        if (res.ok) deletedFrom.push("Cloud");
      } catch (_) {}
    }

    const base = (SYNC_CFG.url || "").trim().replace(/\/+$/, "");
    if (base) {
      try {
        const res = await fetch(`${base}/api/sync/history/${encodeURIComponent(dateKey)}`, { method: "DELETE" });
        if (res.ok) deletedFrom.push("PC");
      } catch (_) {}
    }

    if (deletedFrom.length) {
      APP.showToast(`Permanently deleted backup (${dateKey}) from ${deletedFrom.join(" + ")}!`);
      refreshHistoryDateList();
    } else {
      APP.showToast(`Could not delete backup for ${dateKey}.`, true);
    }
  }

  if ($("history-restore-btn")) {
    $("history-restore-btn").addEventListener("click", restoreFromSelectedDate);
  }
  if ($("history-perm-del-btn")) {
    $("history-perm-del-btn").addEventListener("click", permanentDeleteSelectedDate);
  }
  if ($("history-save-now-btn")) {
    $("history-save-now-btn").addEventListener("click", () => saveCheckpointNow(null, false));
  }
  if ($("history-refresh-btn")) {
    $("history-refresh-btn").addEventListener("click", refreshHistoryDateList);
  }

  // Load available dates silently on startup
  setTimeout(() => refreshHistoryDateList(), 2000);

  APP.recalcTotals();
})();
