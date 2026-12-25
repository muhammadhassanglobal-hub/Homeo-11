(() => {

      "use strict";

      const $ = (id) => document.getElementById(id);
      const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
      const STORAGE_KEY = "nexora_pos_homeo_v26_db";

      const todayIso = (offsetDays = 0) => {
        const d = new Date();
        d.setDate(d.getDate() + offsetDays);
        return d.toISOString().slice(0, 10);
      };
      const daysAgoIso = (days) => {
        const d = new Date();
        d.setDate(d.getDate() - days);
        return d.toISOString();
      };

      function buildDefaultDB() {
        return {
          settings: {
            store_name: "My Homeopathic Pharmacy & Clinic",
            tagline: "Authentic Homeopathic Remedies & Clinical Care",
            address: "Main Boulevard, Medical Plaza",
            phone: "+92 300 0000000",
            email: "info@myhomeoclinic.com",
            license_no: "HMP-LIC-2026-001",
            currency_symbol: "Rs.",
            default_tax_rate: 0,
            receipt_footer: "Thank you for visiting! Keep remedies away from strong odors & direct sunlight.",
            low_stock_default: 10,
            near_expiry_days: 60,
            slow_stock_days: 45,
          },
          master: {
            companies: [
              { id: 1, name: "Dr. Willmar Schwabe", country: "Germany" },
              { id: 2, name: "Dr. Reckeweg", country: "Germany" },
              { id: 3, name: "Masood Homeopathic", country: "Pakistan" },
              { id: 4, name: "Kamal Laboratories", country: "Pakistan" },
              { id: 5, name: "BM Homeopathic", country: "Pakistan" },
              { id: 6, name: "Kent Pharma", country: "Pakistan" },
            ],
            categories: [
              "Dilution",
              "Mother Tincture",
              "Biochemic",
              "Patent",
              "Ointment",
              "Syrup / Tonic",
              "Globules",
              "Vials & Packaging",
            ],
            potencies: ["Q", "6", "30C", "200C", "1M", "10M", "CM", "3X", "6X", "12X", "Combo", "N/A"],
            packings: ["10ml", "20ml", "22ml", "30ml", "40ml", "100ml", "120ml", "450ml", "20g", "25g", "Bulk (per g)"],
          },
          branches: [
            { id: 1, name: "Main Homeopathic Pharmacy & Clinic", address: "Main Boulevard, Medical Plaza", phone: "+92 300 0000000" },
            { id: 2, name: "Central Medicine Warehouse", address: "Block C, Wholesale Pharma Market", phone: "+92 300 1112233" },
          ],
          users: [
            { id: 1, username: "admin", full_name: "Clinic Administrator", password: "admin123", role: "admin", branch_id: 1, is_active: true },
            { id: 2, username: "manager", full_name: "Pharmacy Manager", password: "mgr123", role: "manager", branch_id: 1, is_active: true },
            { id: 3, username: "cashier", full_name: "Counter Cashier", password: "cash123", role: "cashier", branch_id: 1, is_active: true },
          ],
          products: [
            { id: 1, sku: "SCH-ARN-200C-30ML", barcode: "890100100001", name: "Arnica Montana", potency: "200C", category: "Dilution", item_type: "sealed_bottle", unit: "bottle", pack_size: "30ml", rack_location: "A-01", brand: "Dr. Willmar Schwabe", batch_no: "SCH-2601", expiry_date: todayIso(540), cost_price: 340, sale_price: 480, discount_pct: 5, tax_rate: 0, low_stock_alert: 8, last_sold_at: daysAgoIso(2), is_active: true, stocks: { 1: 13, 2: 30 } },
            { id: 2, sku: "SCH-ARN-200C-20ML", barcode: "890100100009", name: "Arnica Montana", potency: "200C", category: "Dilution", item_type: "sealed_bottle", unit: "bottle", pack_size: "20ml", rack_location: "A-01", brand: "Dr. Willmar Schwabe", batch_no: "SCH-2602", expiry_date: todayIso(500), cost_price: 240, sale_price: 340, discount_pct: 0, tax_rate: 0, low_stock_alert: 8, last_sold_at: daysAgoIso(3), is_active: true, stocks: { 1: 10, 2: 20 } },
            { id: 3, sku: "MAS-ARN-200C-30ML", barcode: "890100100010", name: "Arnica Montana", potency: "200C", category: "Dilution", item_type: "sealed_bottle", unit: "bottle", pack_size: "30ml", rack_location: "B-02", brand: "Masood Homeopathic", batch_no: "MSD-2604", expiry_date: todayIso(620), cost_price: 110, sale_price: 160, discount_pct: 10, tax_rate: 0, low_stock_alert: 10, last_sold_at: daysAgoIso(1), is_active: true, stocks: { 1: 29, 2: 40 } },
            { id: 4, sku: "SCH-BER-Q-30ML", barcode: "890100100002", name: "Berberis Vulgaris", potency: "Q", category: "Mother Tincture", item_type: "liquid_dilution", unit: "ml", pack_size: "30ml", rack_location: "Q-02", brand: "Dr. Willmar Schwabe", batch_no: "SCH-Q412", expiry_date: todayIso(420), cost_price: 12, sale_price: 20, discount_pct: 0, tax_rate: 0, low_stock_alert: 120, last_sold_at: daysAgoIso(4), is_active: true, stocks: { 1: 450, 2: 600 } },
            { id: 5, sku: "REC-R89-COMBO-30ML", barcode: "890100100003", name: "R-89 (Hair Care Drops)", potency: "Combo", category: "Patent", item_type: "sealed_bottle", unit: "bottle", pack_size: "30ml", rack_location: "P-01", brand: "Dr. Reckeweg", batch_no: "REC-8904", expiry_date: todayIso(45), cost_price: 780, sale_price: 1050, discount_pct: 5, tax_rate: 0, low_stock_alert: 8, last_sold_at: daysAgoIso(5), is_active: true, stocks: { 1: 6, 2: 12 } },
            { id: 6, sku: "MAS-KAL-6X-25G", barcode: "890100100004", name: "Kali Phosphoricum", potency: "6X", category: "Biochemic", item_type: "sealed_bottle", unit: "bottle", pack_size: "25g", rack_location: "B-03", brand: "Masood Homeopathic", batch_no: "MSD-6X19", expiry_date: todayIso(610), cost_price: 150, sale_price: 240, discount_pct: 10, tax_rate: 0, low_stock_alert: 10, last_sold_at: daysAgoIso(1), is_active: true, stocks: { 1: 30, 2: 50 } },
            { id: 7, sku: "KEN-NUX-30C-30ML", barcode: "890100100005", name: "Nux Vomica", potency: "30C", category: "Dilution", item_type: "sealed_bottle", unit: "bottle", pack_size: "30ml", rack_location: "D-04", brand: "Kent Pharma", batch_no: "KNT-3022", expiry_date: todayIso(480), cost_price: 140, sale_price: 220, discount_pct: 5, tax_rate: 0, low_stock_alert: 10, last_sold_at: daysAgoIso(3), is_active: true, stocks: { 1: 28, 2: 40 } },
            { id: 8, sku: "SCH-CAL-Q-25G", barcode: "890100100006", name: "Calendula Officinalis", potency: "Q", category: "Ointment", item_type: "sealed_bottle", unit: "tube", pack_size: "25g", rack_location: "O-02", brand: "Dr. Willmar Schwabe", batch_no: "SCH-O211", expiry_date: todayIso(365), cost_price: 195, sale_price: 290, discount_pct: 0, tax_rate: 0, low_stock_alert: 8, last_sold_at: daysAgoIso(62), is_active: true, stocks: { 1: 18, 2: 25 } },
            { id: 9, sku: "MAS-ALF-COMBO-120ML", barcode: "890100100007", name: "Alfalfa Tonic", potency: "Combo", category: "Syrup / Tonic", item_type: "sealed_bottle", unit: "bottle", pack_size: "120ml", rack_location: "S-01", brand: "Masood Homeopathic", batch_no: "MSD-ALF7", expiry_date: todayIso(300), cost_price: 280, sale_price: 420, discount_pct: 8, tax_rate: 0, low_stock_alert: 6, last_sold_at: null, is_active: true, stocks: { 1: 15, 2: 20 } },
            { id: 10, sku: "BUL-GLB-NA-BULK", barcode: "890100100008", name: "Blank Cane Sugar Globules No. 30", potency: "N/A", category: "Globules", item_type: "loose_globules", unit: "g", pack_size: "Bulk (per g)", rack_location: "G-01", brand: "Masood Homeopathic", batch_no: "BLK-G301", expiry_date: todayIso(730), cost_price: 1.5, sale_price: 3.5, discount_pct: 0, tax_rate: 0, low_stock_alert: 250, last_sold_at: daysAgoIso(1), is_active: true, stocks: { 1: 1500, 2: 3000 } },
          ],
          prescriptions: [
            {
              id: 1, code: "RX-FLU-01", name: "Acute Cold & Flu Relief Kit", category: "Acute_Remedy", default_dispensing_fee: 150,
              dosage_instructions: "Take 5 globules or 10 drops in lukewarm water every 4 hours.",
              items: [{ product_id: 1, qty: 1, dose_label: "1 Bottle (30ml)" }, { product_id: 6, qty: 1, dose_label: "4 Tablets TDS" }],
            },
            {
              id: 2, code: "RX-GAS-02", name: "Gastric & Acidity Support Combo", category: "Mother_Tincture_Mix", default_dispensing_fee: 100,
              dosage_instructions: "15 drops in half cup water after meals; Nux Vomica 30C at bedtime.",
              items: [{ product_id: 7, qty: 1, dose_label: "1 Bottle (30ml) HS" }, { product_id: 4, qty: 15, dose_label: "15ml Dilution" }],
            },
          ],
          customers: [
            { id: 1, name: "Walk-in Patient", phone: "", address: "Counter Sale", customer_type: "Walk-in", credit_limit: 0, credit_balance: 0 },
            { id: 2, name: "Muhammad Tariq (Regular Patient)", phone: "+92 301 5554433", address: "Model Town, Block B", customer_type: "Regular_Patient", credit_limit: 15000, credit_balance: 1850 },
            { id: 3, name: "Homeopathic Clinic / Wholesale", phone: "+92 321 7778899", address: "Gulberg Medical Center", customer_type: "Clinic_Wholesale", credit_limit: 100000, credit_balance: 12500 },
          ],
          suppliers: [
            { id: 1, name: "Schwabe & Reckeweg Authorized Distributor", company: "German Homeo Imports Pvt Ltd", phone: "+92 300 8889900", specialty: "German Dilutions & R-Series", payable_balance: 24000 },
            { id: 2, name: "Masood & Kent Homeopathic Wholesale", company: "National Homeo Distributors", phone: "+92 333 4445566", specialty: "Biochemic Salts, Syrups & Globules", payable_balance: 9500 },
          ],
          purchases: [],
          transfers: [],
          sales: [
            {
              id: 1, invoice_no: "INV-20261216-0915", branch_id: 1, cashier_name: "Clinic Administrator",
              customer_id: 2, customer_name: "Muhammad Tariq (Regular Patient)", customer_phone: "+92 301 5554433",
              subtotal: 1530, item_discount_total: 76.5, dispensing_consultation_fee: 150, discount: 0, tax_total: 0,
              grand_total: 1603.5, total_cost: 1120, payment_method: "Cash", paid_amount: 1700, change_amount: 96.5,
              status: "completed", dosage_note: "Take 10 drops in lukewarm water 3x daily.", created_at: new Date().toISOString(),
              items: [
                { product_id: 1, product_name: "Arnica Montana", potency: "200C", brand: "Dr. Willmar Schwabe", qty: 1, unit_label: "bottle", unit_price: 480, discount_pct: 5, cost_price: 340, line_total: 456 },
                { product_id: 5, product_name: "R-89 (Hair Care Drops)", potency: "Combo", brand: "Dr. Reckeweg", qty: 1, unit_label: "bottle", unit_price: 1050, discount_pct: 5, cost_price: 780, line_total: 997.5 },
              ],
            },
          ],
          expenses: [
            { id: 1, category: "Vials_Droppers_Packaging", amount: 1200, note: "2-dram amber glass vials & droppers", created_at: new Date().toISOString() },
          ],
          auditLogs: [
            { id: 1, actor: "admin", action: "SYSTEM_INIT", details: "Nexora POS Homeopathic Edition v2.6 initialized.", created_at: new Date().toISOString() },
          ],
        };
      }


      // =====================
      // SECURITY: SHA-256 STAFF PASSWORD HASHING (Works on HTTP LAN, EXE, & Android APK)
      // =====================
      function sha256Hex(ascii) {
        function rightRotate(v, amount) { return (v >>> amount) | (v << (32 - amount)); }
        const maxWord = Math.pow(2, 32);
        let result = "";
        const words = [];
        const asciiBitLength = ascii.length * 8;
        let hash = sha256Hex._h = sha256Hex._h || [];
        let k = sha256Hex._k = sha256Hex._k || [];
        let primeCounter = k.length;
        const isComposite = {};
        for (let candidate = 2; primeCounter < 64; candidate++) {
          if (!isComposite[candidate]) {
            for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
            hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
            k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
          }
        }
        const h = hash.slice(0, 8);
        const bytes = new TextEncoder().encode(ascii);
        let bitLen = bytes.length * 8;
        const msg = new Uint8Array(((bytes.length + 9 + 63) & ~63));
        msg.set(bytes);
        msg[bytes.length] = 0x80;
        const dv = new DataView(msg.buffer);
        dv.setUint32(msg.length - 4, bitLen >>> 0, false);
        dv.setUint32(msg.length - 8, Math.floor(bitLen / 0x100000000), false);
        for (let i = 0; i < msg.length; i += 64) {
          const w = new Array(64);
          for (let j = 0; j < 16; j++) w[j] = dv.getUint32(i + j * 4, false);
          for (let j = 16; j < 64; j++) {
            const s0 = rightRotate(w[j - 15], 7) ^ rightRotate(w[j - 15], 18) ^ (w[j - 15] >>> 3);
            const s1 = rightRotate(w[j - 2], 17) ^ rightRotate(w[j - 2], 19) ^ (w[j - 2] >>> 10);
            w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
          }
          let [a, b, c, d, e, f, g, hh] = h;
          for (let j = 0; j < 64; j++) {
            const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
            const ch = (e & f) ^ (~e & g);
            const temp1 = (hh + S1 + ch + k[j] + w[j]) | 0;
            const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (S0 + maj) | 0;
            hh = g; g = f; f = e; e = (d + temp1) | 0;
            d = c; c = b; b = a; a = (temp1 + temp2) | 0;
          }
          h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
          h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
        }
        for (let i = 0; i < 8; i++) result += (h[i] >>> 0).toString(16).padStart(8, "0");
        return result;
      }

      function hashStaffPassword(rawPassword) {
        return "sha256:" + sha256Hex("nexora_pos_v3::" + String(rawPassword || ""));
      }

      function verifyStaffPassword(user, inputPassword) {
        if (!user) return false;
        const candidateHash = hashStaffPassword(inputPassword);
        if (user.password_hash) return user.password_hash === candidateHash;
        if (typeof user.password === "string" && user.password === inputPassword) {
          user.password_hash = candidateHash;
          delete user.password;
          return true;
        }
        return false;
      }

      function migrateUserPasswords(dbObj) {
        if (!dbObj || !Array.isArray(dbObj.users)) return false;
        let changed = false;
        dbObj.users.forEach((u) => {
          if (u && typeof u.password === "string" && u.password.length > 0) {
            if (!u.password_hash) u.password_hash = hashStaffPassword(u.password);
            delete u.password;
            changed = true;
          }
        });
        return changed;
      }

      let DB = buildDefaultDB();
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.settings && parsed.master && Array.isArray(parsed.products)) {
            DB = parsed;
          }
        }
      } catch (_) {}
      if (migrateUserPasswords(DB)) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(DB)); } catch (_) {} }

      let _persistTimer = null;
      let _persistDirty = false;
      function _rawPersistDB() {
        try {
          _persistDirty = false;
          migrateUserPasswords(DB);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(DB));
        } catch (_) {}
      }
      window._flushLocalPersist = function () {
        if (_persistDirty) {
          clearTimeout(_persistTimer);
          _rawPersistDB();
        }
      };
      function persistDB(immediate = false) {
        DB._local_updated_at = new Date().toISOString();
        _persistDirty = true;
        clearTimeout(_persistTimer);
        if (immediate || (DB.products && DB.products.length < 1000)) {
          _rawPersistDB();
        } else {
          _persistTimer = setTimeout(_rawPersistDB, 250);
        }
        if (typeof window._onNexoraDBPersisted === "function") {
          window._onNexoraDBPersisted();
        }
      }

      const STATE = {
        user: DB.users[0],
        activeBranchId: DB.branches[0]?.id || 1,
        cart: [],
        invFilter: "all",
        slowFilter: "default",
      };

      const cur = () => DB.settings.currency_symbol || "Rs.";
      const fmtMoney = (n) => `${cur()} ${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      const fmtNum = (n) => {
        const v = Number(n || 0);
        return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/\.?0+$/, "");
      };
      const fmtDate = (iso) => {
        if (!iso) return "-";
        const d = new Date(iso);
        return isNaN(d.getTime()) ? iso : d.toLocaleString(undefined, { year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" });
      };

      function showToast(msg, isError = false) {
        const el = $("toast");
        el.textContent = msg;
        el.style.borderColor = isError ? "var(--danger)" : "var(--primary)";
        el.classList.remove("hidden");
        clearTimeout(el._t);
        el._t = setTimeout(() => el.classList.add("hidden"), 3200);
      }

      function addAudit(action, details) {
        DB.auditLogs.unshift({ id: DB.auditLogs.length + 1, actor: STATE.user?.username || "system", action, details, created_at: new Date().toISOString() });
        persistDB();
      }

      function totalStock(p) { return Object.values(p.stocks || {}).reduce((a, b) => a + Number(b || 0), 0); }
      function branchStock(p, bid = STATE.activeBranchId) { return Number((p.stocks || {})[bid] || 0); }

      let _todayMsCacheKey = "";
      let _todayMsCacheVal = 0;
      function _getTodayMs() {
        const key = todayIso(0);
        if (key !== _todayMsCacheKey) {
          _todayMsCacheKey = key;
          _todayMsCacheVal = Date.parse(key);
        }
        return _todayMsCacheVal;
      }
      const _expMsCache = new Map();
      function _parseDateMsCached(s) {
        if (!s) return NaN;
        let v = _expMsCache.get(s);
        if (v === undefined) {
          v = Date.parse(s);
          if (_expMsCache.size > 4000) _expMsCache.clear();
          _expMsCache.set(s, v);
        }
        return v;
      }
      function _debounce(fn, wait = 180) {
        let t = null;
        return (...args) => {
          clearTimeout(t);
          t = setTimeout(() => fn(...args), wait);
        };
      }

      function productFlags(p, qty = null) {
        const q = qty !== null ? qty : totalStock(p);
        const low = p.low_stock_alert ?? DB.settings.low_stock_default;
        const isOut = q <= 0, isLow = !isOut && q <= low;
        let expiryStatus = "ok", daysToExp = null;
        if (p.expiry_date) {
          const expMs = _parseDateMsCached(p.expiry_date);
          if (!isNaN(expMs)) {
            daysToExp = Math.round((expMs - _getTodayMs()) / 86400000);
            if (daysToExp < 0) expiryStatus = "expired";
            else if (daysToExp <= DB.settings.near_expiry_days) expiryStatus = "near_expiry";
          }
        }
        const slowWin = DB.settings.slow_stock_days || 45;
        let daysSinceSale = null, isSlow = false;
        if (q > 0) {
          if (!p.last_sold_at) isSlow = true;
          else {
            daysSinceSale = Math.floor((Date.now() - _parseDateMsCached(p.last_sold_at)) / 86400000);
            if (daysSinceSale >= slowWin) isSlow = true;
          }
        }
        return { isOut, isLow, expiryStatus, daysToExp, isSlow, daysSinceSale, slowWin };
      }

      function openModal(html, sizeClass = "") {
        const box = $("modal-box");
        box.className = `modal ${sizeClass}`.trim();
        box.innerHTML = html;
        $("modal-backdrop").classList.remove("hidden");
        box.querySelectorAll("[data-close-modal]").forEach((b) => b.addEventListener("click", closeModal));
      }

      function closeModal() {
        $("modal-backdrop").classList.add("hidden");
        $("modal-box").innerHTML = "";
      }

      $("modal-backdrop").addEventListener("click", (e) => { if (e.target === $("modal-backdrop")) closeModal(); });
      function printHTML(html) { $("print-area").innerHTML = html; window.print(); }

      function normalizePhoneWA(raw) {
        let d = String(raw || "").replace(/[^\d+]/g, "");
        if (d.startsWith("+")) d = d.slice(1);
        else if (d.startsWith("00")) d = d.slice(2);
        else if (d.startsWith("0") && d.length === 11) d = "92" + d.slice(1);
        return d;
      }

      function openWhatsApp(phone, msg) {
        const clean = normalizePhoneWA(phone);
        window.open(clean ? `https://wa.me/${clean}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
      }

      function productIdentityKey(p) {
        if (!p || typeof p !== "object") return "";
        const b = String(p.brand || "").trim().toLowerCase();
        const n = String(p.name || "").trim().toLowerCase();
        const pt = String(p.potency || "").trim().toLowerCase();
        const pk = String(p.pack_size || "").trim().toLowerCase();
        if (b || n) return `${b}|${n}|${pt}|${pk}`;
        return String(p.sku || p.id || "");
      }

      function generateSku(company, med, potency, pack) {
        const clean = (s, n) => String(s || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, n) || "GEN";
        const raw = `${String(company || "").trim().toLowerCase()}|${String(med || "").trim().toLowerCase()}|${String(potency || "").trim().toLowerCase()}|${String(pack || "").trim().toLowerCase()}`;
        let h = 2166136261;
        for (let i = 0; i < raw.length; i++) {
          h ^= raw.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        const tag = (h >>> 0).toString(36).toUpperCase().padStart(4, "0").slice(-4);
        return `${clean(String(company || "").replace(/^Dr\.\s*/i, ""), 3)}-${clean(med, 5)}-${clean(potency, 5)}-${clean(pack, 5)}-${tag}`;
      }

      const CODE39 = {
        "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn", "4": "nnnwwnnnw",
        "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw", "8": "wnnwnnwnn", "9": "nnwwnnwnn",
        "A": "wnnnnwnnw", "B": "nnwnnwnnw", "C": "wnwnnwnnn", "D": "nnnnwwnnw", "E": "wnnnwwnnn",
        "F": "nnwnwwnnn", "G": "nnnnnwwnw", "H": "wnnnnwwnn", "I": "nnwnnwwnn", "J": "nnnnwwwnn",
        "K": "wnnnnnnww", "L": "nnwnnnnww", "M": "wnwnnnnwn", "N": "nnnnwnnww", "O": "wnnnwnnwn",
        "P": "nnwnwnnwn", "Q": "nnnnnnwww", "R": "wnnnnnwwn", "S": "nnwnnnwwn", "T": "nnnnwnwwn",
        "U": "wwnnnnnnw", "V": "nwwnnnnnw", "W": "wwwnnnnnn", "X": "nwnnwnnnw", "Y": "wwnnwnnnn",
        "Z": "nwwnwnnnn", "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn", "*": "nwnnwnwnn",
      };

      function generateCode39SVG(text, height = 38) {
        const clean = `*${String(text || "0000").toUpperCase().replace(/[^0-9A-Z\-. ]/g, "")}*`;
        let x = 4;
        const rects = [];
        for (const ch of clean) {
          const pat = CODE39[ch] || CODE39["-"];
          for (let i = 0; i < pat.length; i++) {
            const w = pat[i] === "w" ? 3.2 : 1.4;
            if (i % 2 === 0) rects.push(`<rect x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${height}" fill="#000"/>`);
            x += w;
          }
          x += 1.4;
        }
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(x + 4)} ${height}" style="width:100%;max-width:170px;height:${height}px;display:block;margin:4px auto;">${rects.join("")}</svg>`;
      }

      // =====================
      // BRANDING, RBAC & AUTH
      // =====================
      function applyBranding() {
        $("nav-store-name").textContent = DB.settings.store_name;
        $("nav-store-tagline").textContent = DB.settings.tagline;
        $("login-store-subtitle").textContent = DB.settings.store_name;
        document.title = `Nexora Hemopathic — ${DB.settings.store_name}`;
      }

      function applyRBAC() {
        const role = STATE.user.role;
        $("nav-user-name").textContent = STATE.user.full_name;
        $("nav-user-role").textContent = role;
        document.querySelectorAll("[data-roles]").forEach((el) => {
          el.classList.toggle("hidden", !el.getAttribute("data-roles").split(",").includes(role));
        });
      }

      function refreshBranchDropdown() {
        $("active-branch-select").innerHTML = DB.branches
          .map((b) => `<option value="${b.id}" ${b.id === STATE.activeBranchId ? "selected" : ""}>${esc(b.name)}</option>`)
          .join("");
      }

      function refreshAlerts() {
        const active = DB.products.filter((p) => p.is_active);
        const low = [], slow = [], exp = [];
        for (const p of active) {
          const qty = branchStock(p), f = productFlags(p, qty);
          if (f.isOut || f.isLow) low.push({ name: `${p.name} (${p.potency})`, qty, unit: p.unit, out: f.isOut });
          if (f.isSlow) slow.push({ name: `${p.name} (${p.potency})`, days: f.daysSinceSale });
          if (f.expiryStatus !== "ok") exp.push({ name: p.name, batch: p.batch_no, days: f.daysToExp });
        }
        const CAP = 80;
        const capNote = (len) => len > CAP ? `<div style="font-size:11.5px;color:var(--text-muted);padding:4px 0;">+ ${fmtNum(len - CAP)} more items (see Inventory tab)</div>` : "";
        $("alerts-total-badge").textContent = low.length + slow.length + exp.length;
        $("alerts-dropdown").innerHTML = `
          <div style="font-weight:700;margin-bottom:6px;">Live Pharmacy Stock Alerts</div>
          <div class="alerts-section-title"><span>Low / Out of Stock</span><span>${low.length}</span></div>
          ${low.length ? low.slice(0, CAP).map((i) => `<div class="alert-item"><span>${esc(i.name)}</span><span class="badge ${i.out ? "badge-danger" : "badge-low"}">${fmtNum(i.qty)} ${esc(i.unit)}</span></div>`).join("") + capNote(low.length) : '<div style="font-size:12px;color:var(--text-muted);">All stocked.</div>'}
          <div class="alerts-section-title"><span>Expiring / Expired</span><span>${exp.length}</span></div>
          ${exp.length ? exp.slice(0, CAP).map((i) => `<div class="alert-item"><span>${esc(i.name)} (${esc(i.batch)})</span><span class="badge badge-danger">${i.days < 0 ? "EXPIRED" : i.days + "d left"}</span></div>`).join("") + capNote(exp.length) : '<div style="font-size:12px;color:var(--text-muted);">None expiring.</div>'}
          <div class="alerts-section-title"><span>Slow-Moving Stock</span><span>${slow.length}</span></div>
          ${slow.length ? slow.slice(0, CAP).map((i) => `<div class="alert-item"><span>${esc(i.name)}</span><span class="badge badge-slow">${i.days == null ? "Never sold" : i.days + "d idle"}</span></div>`).join("") + capNote(slow.length) : '<div style="font-size:12px;color:var(--text-muted);">None idle.</div>'}
        `;
      }

      $("alerts-toggle-btn").addEventListener("click", (e) => { e.stopPropagation(); $("alerts-dropdown").classList.toggle("hidden"); });
      document.addEventListener("click", () => $("alerts-dropdown").classList.add("hidden"));
      $("logout-btn").addEventListener("click", () => { $("login-error").classList.add("hidden"); $("login-overlay").classList.remove("hidden"); });
      $("ql-admin").addEventListener("click", () => { $("login-username").value = "admin"; $("login-password").value = "admin123"; });
      $("ql-manager").addEventListener("click", () => { $("login-username").value = "manager"; $("login-password").value = "mgr123"; });
      $("ql-cashier").addEventListener("click", () => { $("login-username").value = "cashier"; $("login-password").value = "cash123"; });

      $("login-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const found = DB.users.find((x) => x.username === $("login-username").value.trim() && verifyStaffPassword(x, $("login-password").value));
        if (!found || !found.is_active) {
          $("login-error").textContent = !found ? "Invalid username or password." : "This account is disabled.";
          $("login-error").classList.remove("hidden");
          return;
        }
        STATE.user = found;
        addAudit("LOGIN", `Signed in as ${found.username} (${found.role}).`);
        applyRBAC();
        $("login-overlay").classList.add("hidden");
        switchTab("pos");
        showToast(`Signed in as ${found.full_name} (${found.role})`);
      });

      $("active-branch-select").addEventListener("change", (e) => {
        STATE.activeBranchId = Number(e.target.value);
        STATE.cart = [];
        renderPosGrid();
        renderCart();
        refreshAlerts();
        showToast("Branch switched.");
      });

      function switchTab(name) {
        document.querySelectorAll(".nav-tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("hidden", p.id !== `tab-${name}`));
        if (name === "pos") { populatePosFilters(); renderPosGrid(); renderCustomerDropdown(); renderCart(); }
        else if (name === "inventory") renderInventoryTable();
        else if (name === "master") renderMasterSetup();
        else if (name === "prescriptions") renderPrescriptionsTable();
        else if (name === "purchases") renderPurchasesTab();
        else if (name === "branches") renderBranchesTab();
        else if (name === "customers") renderCustomersTable();
        else if (name === "sales") renderSalesTab();
        else if (name === "reports") renderReportsTab();
        else if (name === "settings") renderSettingsTab();
      }

      $("main-nav").addEventListener("click", (e) => {
        const b = e.target.closest(".nav-tab");
        if (b && !b.classList.contains("hidden")) switchTab(b.dataset.tab);
      });

      // =====================
      // TAB 1: POS BILLING (WITH 4 DROPDOWNS + ATTACHED DISCOUNT)
      // =====================
      function populatePosFilters() {
        const fill = (id, label, values) => {
          const el = $(id), curVal = el.value || "all";
          el.innerHTML = `<option value="all">${label}</option>` + [...new Set(values.filter(Boolean))].map((v) => `<option value="${esc(v)}" ${v === curVal ? "selected" : ""}>${esc(v)}</option>`).join("");
        };
        const active = DB.products.filter((p) => p.is_active);
        fill("pos-filter-company", "All Companies", [...DB.master.companies.map((c) => c.name), ...active.map((p) => p.brand)]);
        fill("pos-filter-category", "All Categories", [...(DB.master.categories || []), ...active.map((p) => p.category)]);
        fill("pos-filter-potency", "All Potencies", [...DB.master.potencies, ...active.map((p) => p.potency)]);
        fill("pos-filter-packing", "All Packings", [...DB.master.packings, ...active.map((p) => p.pack_size)]);
      }

      function renderCustomerDropdown() {
        const dl = $("pos-client-suggestions");
        if (dl) {
          dl.innerHTML = DB.customers.map((c) => `<option value="${esc(c.name)}"></option>`).join("");
        }
      }

      if ($("pos-client-name")) {
        $("pos-client-name").addEventListener("change", () => {
          const val = $("pos-client-name").value.trim().toLowerCase();
          const chosen = DB.customers.find((c) => c.name.toLowerCase() === val);
          if (chosen && chosen.phone && !$("pos-client-phone").value.trim()) {
            $("pos-client-phone").value = chosen.phone;
          }
        });
      }

      function renderPosGrid() {
        const term = ($("pos-search").value || "").trim().toLowerCase();
        const fComp = $("pos-filter-company").value;
        const fCat = $("pos-filter-category").value;
        const fPot = $("pos-filter-potency").value;
        const fPack = $("pos-filter-packing").value;

        const list = DB.products.filter((p) => {
          if (!p.is_active) return false;
          if (fComp !== "all" && p.brand !== fComp) return false;
          if (fCat !== "all" && p.category !== fCat) return false;
          if (fPot !== "all" && p.potency !== fPot) return false;
          if (fPack !== "all" && p.pack_size !== fPack) return false;
          if (term && !`${p.sku} ${p.barcode} ${p.name} ${p.potency} ${p.brand} ${p.category} ${p.rack_location}`.toLowerCase().includes(term)) return false;
          return true;
        });

        const grid = $("pos-product-grid");
        if (!list.length) {
          grid.innerHTML = `<div style="color:var(--text-muted);padding:20px;">No remedies match these filters.</div>`;
          return;
        }
        if (!STATE.posLimit) STATE.posLimit = 50;
        const shownPos = list.slice(0, STATE.posLimit);
        const remainingPos = list.length - shownPos.length;
        grid.innerHTML = shownPos.map((p) => {
          const qty = branchStock(p), f = productFlags(p, qty);
          const disc = Number(p.discount_pct || 0);
          const netPrice = p.sale_price * (1 - disc / 100);
          return `
            <div class="product-tile ${qty <= 0 ? "out-of-stock" : ""}" data-pid="${p.id}">
              <div class="tile-top">
                <span class="tile-company" title="${esc(p.brand)}">${esc(p.brand)}</span>
                <span class="badge ${f.isOut ? "badge-danger" : (f.isLow ? "badge-low" : "badge-ok")}">Stock: ${fmtNum(qty)}</span>
              </div>
              <div class="tile-name">${esc(p.name)}</div>
              <div class="tile-meta">${esc(p.category)} &bull; Rack ${esc(p.rack_location || "-")}</div>
              <div class="tile-pills">
                <span class="badge badge-potency">Potency: ${esc(p.potency)}</span>
                <span class="badge badge-pack">${esc(p.pack_size || p.unit)}</span>
                ${disc > 0 ? `<span class="badge badge-disc">-${disc}% Off</span>` : ""}
              </div>
              <div class="tile-bottom">
                <span class="tile-sku">${esc(p.sku)}</span>
                <span class="tile-price">
                  ${disc > 0 ? `<small style="text-decoration:line-through;color:var(--text-muted);font-weight:500;margin-right:4px;">${fmtNum(p.sale_price)}</small>` : ""}
                  ${fmtMoney(netPrice)}
                </span>
              </div>
            </div>`;
        }).join("") + (remainingPos > 0 ? `<div style="grid-column:1 / -1;text-align:center;padding:10px 0;"><button type="button" id="pos-load-more-btn" class="btn btn-ghost">Load More (${remainingPos} remaining)</button></div>` : "");
        const lmPos = $("pos-load-more-btn");
        if (lmPos) lmPos.addEventListener("click", () => { STATE.posLimit += 50; renderPosGrid(); });
      }

      const _debouncedPosRender = _debounce(() => { STATE.posLimit = 50; renderPosGrid(); }, 180);
      $("pos-search").addEventListener("input", _debouncedPosRender);
      ["pos-filter-company", "pos-filter-category", "pos-filter-potency", "pos-filter-packing"].forEach((id) => $(id).addEventListener("change", () => { STATE.posLimit = 50; renderPosGrid(); }));
      $("pos-search").addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          const val = $("pos-search").value.trim().toLowerCase();
          const exact = DB.products.find((p) => p.is_active && (p.barcode.toLowerCase() === val || p.sku.toLowerCase() === val));
          if (exact) { handleProductClick(exact); $("pos-search").value = ""; renderPosGrid(); }
        }
      });

      $("pos-product-grid").addEventListener("click", (e) => {
        const tile = e.target.closest(".product-tile");
        if (!tile) return;
        const p = DB.products.find((x) => x.id === Number(tile.dataset.pid));
        if (p) handleProductClick(p);
      });

      function handleProductClick(p) {
        if (branchStock(p) <= 0) { showToast(`${p.name} (${p.potency}) is out of stock!`, true); return; }
        if (["liquid_dilution", "loose_globules", "dispensing_unit"].includes(p.item_type)) openDispensingModal(p);
        else addToCart(p, 1, p.unit, false);
      }

      function openDispensingModal(p) {
        const avail = branchStock(p);
        openModal(`
          <div class="modal-header"><h3>Smart Dispensing — ${esc(p.name)} (${esc(p.potency)})</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div>
          <div style="font-size:12.5px;color:var(--text-muted);margin-bottom:10px;">Rate: <strong>${fmtMoney(p.sale_price)}/${esc(p.unit)}</strong> &bull; Attached Discount: <strong>${p.discount_pct || 0}%</strong> &bull; Available: <strong>${fmtNum(avail)} ${esc(p.unit)}</strong></div>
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
            <div class="form-group"><label>Dispense Qty (${esc(p.unit)})</label><input type="number" id="disp-qty" value="10" min="0.1" max="${avail}" step="0.1" /></div>
            <div class="form-group"><label>Sell by Amount (${esc(cur())})</label><input type="number" id="disp-amt" value="${(10 * p.sale_price).toFixed(2)}" min="0" step="1" /></div>
          </div>
          <div class="modal-footer"><button type="button" class="btn btn-ghost" data-close-modal>Cancel</button><button type="button" class="btn btn-primary" id="disp-confirm">Add to Bill</button></div>
        `, "modal-sm");
        const qEl = $("disp-qty"), aEl = $("disp-amt");
        document.querySelectorAll(".disp-preset").forEach((b) => b.addEventListener("click", () => {
          const q = Math.min(avail, Number(b.dataset.qty)); qEl.value = q; aEl.value = (q * p.sale_price).toFixed(2);
        }));
        qEl.addEventListener("input", () => { aEl.value = (Math.max(0, Number(qEl.value || 0)) * p.sale_price).toFixed(2); });
        aEl.addEventListener("input", () => { if (p.sale_price > 0) qEl.value = Number(Math.min(avail, Math.max(0, Number(aEl.value || 0)) / p.sale_price).toFixed(3)); });
        $("disp-confirm").addEventListener("click", () => {
          const q = Number(qEl.value || 0);
          if (q <= 0 || q > avail) { showToast(`Enter qty between 0.1 and ${fmtNum(avail)}`, true); return; }
          addToCart(p, q, p.unit, false);
          closeModal();
        });
      }

      function addToCart(p, qty, unitLabel, isFormula) {
        const avail = branchStock(p);
        const existing = STATE.cart.find((c) => c.product_id === p.id);
        if (existing) existing.qty = Math.min(avail, Number((existing.qty + qty).toFixed(4)));
        else {
          STATE.cart.push({
            product_id: p.id, name: p.name, potency: p.potency, brand: p.brand, pack_size: p.pack_size,
            unit_label: unitLabel || p.unit, unit_price: p.sale_price, discount_pct: Number(p.discount_pct || 0),
            cost_price: p.cost_price, tax_rate: p.tax_rate || 0, qty: Math.min(avail, Number(qty.toFixed(4))),
            max_qty: avail, is_formula: isFormula,
          });
        }
        renderCart();
      }

      function renderCart() {
        const box = $("pos-cart-items");
        if (!STATE.cart.length) {
          box.innerHTML = `<div style="color:var(--text-muted);text-align:center;padding:22px 0;">Cart is empty. Click any remedy on the left.</div>`;
        } else {
          box.innerHTML = STATE.cart.map((c, idx) => {
            const gross = c.qty * c.unit_price;
            const discAmt = gross * ((c.discount_pct || 0) / 100);
            const net = (gross - discAmt) * (1 + (c.tax_rate || 0) / 100);
            return `
              <div class="cart-row">
                <div><strong>${esc(c.name)}</strong><div style="font-size:10.5px;color:var(--text-muted);">${esc(c.potency)} &bull; ${esc(c.pack_size)} &bull; ${fmtMoney(c.unit_price)}</div></div>
                <input type="number" class="cart-qty" data-idx="${idx}" value="${c.qty}" min="0.1" max="${c.max_qty}" step="0.1" />
                <input type="number" class="cart-disc" data-idx="${idx}" value="${c.discount_pct}" min="0" max="100" step="0.5" title="Attached Discount %" />
                <div class="text-right"><strong class="cart-row-net">${fmtMoney(net)}</strong></div>
                <button type="button" class="btn btn-danger btn-sm cart-rm" data-idx="${idx}" style="padding:3px 5px;">✕</button>
              </div>`;
          }).join("");
        }
        box.querySelectorAll(".cart-qty").forEach((inp) => inp.addEventListener("change", () => {
          const item = STATE.cart[Number(inp.dataset.idx)];
          let v = Number(inp.value || 0.1);
          if (v <= 0) v = 0.1;
          if (v > item.max_qty) { v = item.max_qty; showToast(`Capped at branch stock (${fmtNum(item.max_qty)}).`, true); }
          item.qty = Number(v.toFixed(4));
          renderCart();
        }));
        box.querySelectorAll(".cart-disc").forEach((inp) => inp.addEventListener("input", () => {
          const idx = Number(inp.dataset.idx);
          const item = STATE.cart[idx];
          if (!item) return;
          item.discount_pct = Math.min(100, Math.max(0, Number(inp.value || 0)));
          const gross = item.qty * item.unit_price;
          const net = (gross - gross * (item.discount_pct / 100)) * (1 + (item.tax_rate || 0) / 100);
          const row = inp.closest(".cart-row");
          const netEl = row ? row.querySelector(".cart-row-net") : null;
          if (netEl) netEl.textContent = fmtMoney(net);
          recalcTotals();
        }));
        box.querySelectorAll(".cart-rm").forEach((b) => b.addEventListener("click", () => { STATE.cart.splice(Number(b.dataset.idx), 1); renderCart(); }));
        recalcTotals();
      }

      function recalcTotals() {
        let grossSub = 0, itemDiscTotal = 0, tax = 0;
        for (const c of STATE.cart) {
          const gross = c.qty * c.unit_price;
          const dAmt = gross * ((c.discount_pct || 0) / 100);
          const afterDisc = gross - dAmt;
          grossSub += gross;
          itemDiscTotal += dAmt;
          tax += afterDisc * ((c.tax_rate || 0) / 100);
        }
        const fee = Math.max(0, Number($("pos-dispensing-fee").value || 0));
        const extraDisc = Math.max(0, Number($("pos-discount").value || 0));
        const grand = Math.max(0, grossSub - itemDiscTotal + tax + fee - extraDisc);

        $("cart-subtotal").textContent = fmtMoney(grossSub);
        $("cart-item-disc").textContent = `-${fmtMoney(itemDiscTotal)}`;
        $("cart-tax").textContent = fmtMoney(tax);
        $("cart-fee").textContent = fmtMoney(fee);
        $("cart-discount").textContent = fmtMoney(extraDisc);
        $("cart-grand-total").textContent = fmtMoney(grand);

        const paid = Number($("pos-paid-amount").value || 0);
        const diff = paid - grand;
        $("cart-change").textContent = diff >= 0 ? `Change: ${fmtMoney(diff)}` : `Due: ${fmtMoney(Math.abs(diff))}`;
        return { grossSub, itemDiscTotal, tax, fee, extraDisc, grand };
      }

      ["pos-dispensing-fee", "pos-discount", "pos-paid-amount", "pos-payment-method"].forEach((id) => $(id).addEventListener("input", recalcTotals));
      if ($("pos-full-paid-btn")) {
        $("pos-full-paid-btn").addEventListener("click", () => {
          const { grand } = recalcTotals();
          $("pos-paid-amount").value = grand.toFixed(2);
          recalcTotals();
        });
      }
      $("pos-clear-cart-btn").addEventListener("click", () => {
        STATE.cart = []; $("pos-dispensing-fee").value = 0; $("pos-discount").value = 0; $("pos-dosage-note").value = ""; $("pos-paid-amount").value = 0; if ($("pos-client-name")) $("pos-client-name").value = ""; $("pos-client-phone").value = ""; renderCart();
      });

      function openRxSelectorModal() {
        const html = DB.prescriptions.map((t) => `
          <div class="card" style="margin-bottom:10px;padding:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <div><strong>${esc(t.name)}</strong> <span class="badge badge-potency">${esc(t.code)}</span>
                <div style="font-size:11.5px;color:var(--text-muted);margin-top:3px;">${t.items.map((it) => { const p = DB.products.find((x) => x.id === it.product_id); return p ? `${esc(p.name)} (${esc(p.potency)})` : ""; }).join(" + ")}</div>
              </div>
              <button type="button" class="btn btn-primary btn-sm rx-apply" data-tid="${t.id}">Add to Bill</button>
            </div>
          </div>`).join("");
        openModal(`<div class="modal-header"><h3>Add Prescription / Compounding Mix</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div>${html}<div class="modal-footer"><button type="button" class="btn btn-ghost" data-close-modal>Close</button></div>`);
        document.querySelectorAll(".rx-apply").forEach((b) => b.addEventListener("click", () => { applyPrescriptionToCart(Number(b.dataset.tid), 1); closeModal(); }));
      }

      function applyPrescriptionToCart(tid, mult = 1) {
        const t = DB.prescriptions.find((x) => x.id === tid);
        if (!t) return;
        for (const it of t.items) {
          const p = DB.products.find((x) => x.id === it.product_id);
          if (p && branchStock(p) > 0) addToCart(p, it.qty * mult, p.unit, true);
        }
        $("pos-dispensing-fee").value = (Number($("pos-dispensing-fee").value || 0) + t.default_dispensing_fee * mult).toFixed(2);
        if (t.dosage_instructions) $("pos-dosage-note").value = t.dosage_instructions;
        recalcTotals();
        showToast(`Loaded "${t.name}" into cart.`);
      }
      $("pos-open-rx-btn").addEventListener("click", openRxSelectorModal);

      function completeCheckout() {
        if (!STATE.cart.length) { showToast("Add at least one medicine first.", true); return; }
        const { grossSub, itemDiscTotal, tax, fee, extraDisc, grand } = recalcTotals();
        const method = $("pos-payment-method").value;
        let paid = Math.max(0, Number($("pos-paid-amount").value || 0));
        const change = Math.max(0, paid - grand);
        const unpaid = Math.max(0, Number((grand - paid).toFixed(2)));
        const typedName = ($("pos-client-name")?.value || "").trim() || "Walk-in Patient";
        let cust = DB.customers.find((c) => c.name.toLowerCase() === typedName.toLowerCase());
        const clientPhone = $("pos-client-phone").value.trim() || (cust ? cust.phone : "") || "";
        if (!cust && unpaid > 0) {
          cust = { id: DB.customers.length + 1, name: typedName, phone: clientPhone, address: "", customer_type: "Regular_Patient", credit_limit: 50000, credit_balance: 0 };
          DB.customers.push(cust);
        }
        const custId = cust ? cust.id : 1;
        const finalClientName = typedName;

        let totalCost = 0;
        const items = STATE.cart.map((c) => {
          const p = DB.products.find((x) => x.id === c.product_id);
          if (p) {
            p.stocks[STATE.activeBranchId] = Math.max(0, Number(((p.stocks[STATE.activeBranchId] || 0) - c.qty).toFixed(4)));
            p.last_sold_at = new Date().toISOString();
          }
          totalCost += c.cost_price * c.qty;
          const gross = c.qty * c.unit_price;
          const net = gross * (1 - (c.discount_pct || 0) / 100);
          return {
            product_id: c.product_id, product_name: c.name, potency: c.potency, brand: c.brand,
            qty: c.qty, unit_label: c.unit_label, unit_price: c.unit_price, discount_pct: c.discount_pct || 0,
            cost_price: c.cost_price, line_total: Number(net.toFixed(2)),
          };
        });

        if (unpaid > 0 && cust && cust.id) cust.credit_balance = Number((cust.credit_balance + unpaid).toFixed(2));

        const sale = {
          id: DB.sales.length + 1,
          invoice_no: `INV-${new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14)}`,
          branch_id: STATE.activeBranchId,
          cashier_name: STATE.user.full_name,
          customer_id: custId,
          customer_name: finalClientName,
          customer_phone: clientPhone,
          subtotal: Number(grossSub.toFixed(2)),
          item_discount_total: Number(itemDiscTotal.toFixed(2)),
          dispensing_consultation_fee: Number(fee.toFixed(2)),
          discount: Number(extraDisc.toFixed(2)),
          tax_total: Number(tax.toFixed(2)),
          grand_total: Number(grand.toFixed(2)),
          total_cost: Number(totalCost.toFixed(2)),
          payment_method: method,
          paid_amount: Number(paid.toFixed(2)),
          due_amount: Number(unpaid.toFixed(2)),
          change_amount: Number(change.toFixed(2)),
          status: "completed",
          dosage_note: $("pos-dosage-note").value.trim(),
          created_at: new Date().toISOString(),
          items,
        };
        DB.sales.unshift(sale);
        addAudit("SALE_CHECKOUT", `${sale.invoice_no}: ${fmtMoney(sale.grand_total)} (${finalClientName})`);
        persistDB();

        STATE.cart = [];
        $("pos-dispensing-fee").value = 0; $("pos-discount").value = 0; $("pos-dosage-note").value = ""; $("pos-paid-amount").value = 0; if ($("pos-client-name")) $("pos-client-name").value = ""; $("pos-client-phone").value = "";
        renderPosGrid(); renderCustomerDropdown(); renderCart(); refreshAlerts();
        if (typeof setMobileCartOpen === 'function') setMobileCartOpen(false);
        openReceiptModal(sale);
        showToast(`Invoice ${sale.invoice_no} saved & stock deducted!`);
      }
      $("pos-checkout-btn").addEventListener("click", completeCheckout);

      document.addEventListener("keydown", (e) => {
        if (!$("login-overlay").classList.contains("hidden")) return;
        if (e.key === "F2") { e.preventDefault(); switchTab("pos"); $("pos-search").focus(); }
        else if (e.key === "F4") { e.preventDefault(); $("pos-clear-cart-btn").click(); }
        else if (e.key === "F6") { e.preventDefault(); openRxSelectorModal(); }
        else if (e.key === "F8") { e.preventDefault(); completeCheckout(); }
      });

      function openReceiptModal(sale) {
        const s = DB.settings;
        const cName = sale.customer_name || DB.customers.find((c) => c.id === sale.customer_id)?.name || "Walk-in Patient";
        const cPhone = sale.customer_phone || DB.customers.find((c) => c.id === sale.customer_id)?.phone || "";
        const receiptHtml = `
          <div class="receipt-box">
            <h3>${esc(s.store_name)}</h3>
            <div class="rc-sub">${esc(s.address)}<br/>Shop Tel: ${esc(s.phone)} | Lic: ${esc(s.license_no)}</div>
            <div class="rc-hr"></div>
            <div>
              <strong>Receipt #:</strong> ${esc(sale.invoice_no)}<br/>
              <strong>Client:</strong> ${esc(cName)}<br/>
              <strong>Phone:</strong> ${esc(cPhone || "N/A")}<br/>
              <strong>Date &amp; Time:</strong> ${esc(fmtDate(sale.created_at))}<br/>
              <strong>Cashier:</strong> ${esc(sale.cashier_name)} | <strong>Pay:</strong> ${esc(sale.payment_method)}
            </div>
            <div class="rc-hr"></div>
            <table>
              <thead><tr><th>Medicine</th><th class="text-right">Qty</th><th class="text-right">Disc</th><th class="text-right">Net</th></tr></thead>
              <tbody>${sale.items.map((i) => {
                const rq = Number(i.returned_qty || 0);
                const retTag = rq > 0 ? `<div style="font-size:9.5px;color:#b91c1c;">Returned: ${fmtNum(rq)}</div>` : "";
                return `<tr><td>${esc(i.product_name)} (${esc(i.potency)})${retTag}</td><td class="text-right">${fmtNum(i.qty)}</td><td class="text-right">${i.discount_pct || 0}%</td><td class="text-right">${Number(i.line_total).toFixed(2)}</td></tr>`;
              }).join("")}</tbody>
            </table>
            <div class="rc-hr"></div>
            <div style="display:flex;justify-content:space-between;"><span>Gross Subtotal:</span><span>${fmtMoney(sale.subtotal)}</span></div>
            ${sale.item_discount_total > 0 ? `<div style="display:flex;justify-content:space-between;"><span>Medicine Discounts:</span><span>-${fmtMoney(sale.item_discount_total)}</span></div>` : ""}
            ${sale.dispensing_consultation_fee > 0 ? `<div style="display:flex;justify-content:space-between;"><span>Dispensing Fee:</span><span>${fmtMoney(sale.dispensing_consultation_fee)}</span></div>` : ""}
            ${sale.discount > 0 ? `<div style="display:flex;justify-content:space-between;"><span>Extra Discount:</span><span>-${fmtMoney(sale.discount)}</span></div>` : ""}
            ${(sale.refunded_total || 0) > 0 ? `<div style="display:flex;justify-content:space-between;color:#b91c1c;font-weight:700;"><span>Returned / Refunded:</span><span>-${fmtMoney(sale.refunded_total)}</span></div>` : ""}
            <div style="display:flex;justify-content:space-between;font-weight:800;font-size:13.5px;margin-top:4px;"><span>${(sale.refunded_total || 0) > 0 ? "NET TOTAL:" : "GRAND TOTAL:"}</span><span>${fmtMoney(sale.grand_total)}</span></div>
            <div style="display:flex;justify-content:space-between;"><span>Paid:</span><span>${fmtMoney(sale.paid_amount)}</span></div>
            ${((sale.due_amount ?? Math.max(0, sale.grand_total - sale.paid_amount)) > 0.005)
              ? `<div style="display:flex;justify-content:space-between;font-weight:800;color:#b91c1c;margin-top:2px;"><span>Balance Due (Credit):</span><span>${fmtMoney(sale.due_amount ?? Math.max(0, sale.grand_total - sale.paid_amount))}</span></div>`
              : `<div style="display:flex;justify-content:space-between;"><span>Change:</span><span>${fmtMoney(sale.change_amount)}</span></div>`}
            ${sale.dosage_note ? `<div class="rc-hr"></div><div><strong>Dosage:</strong> ${esc(sale.dosage_note)}</div>` : ""}
            <div class="rc-hr"></div>
            <div class="rc-sub">${esc(s.receipt_footer)}</div>
            <div class="rc-sub" style="font-size:9.5px;margin-top:4px;">Date: ${esc(fmtDate(sale.created_at))} &bull; Nexora Hemopathic</div>
          </div>`;

        openModal(`
          <div class="modal-header"><h3>80mm Receipt — ${esc(sale.invoice_no)}</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div>
          ${receiptHtml}
          <div class="modal-footer">
            <button type="button" class="btn btn-wa" id="rc-wa">Send Receipt Image (WA)</button>
            <button type="button" class="btn btn-primary" id="rc-print">Print Receipt</button>
            <button type="button" class="btn btn-ghost" data-close-modal>Close</button>
          </div>
        `, "modal-sm");

        function renderReceiptToDataURL() {
          const W = 760, PAD = 44;
          const wrapText = (ctx, text, maxW) => {
            const words = String(text || "").split(/\s+/);
            const lines = [];
            let cur = "";
            for (const w of words) {
              const test = cur ? cur + " " + w : w;
              if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
              else cur = test;
            }
            if (cur) lines.push(cur);
            return lines.length ? lines : [""];
          };

          // Measure dynamic height first
          const tmp = document.createElement("canvas");
          const mctx = tmp.getContext("2d");
          mctx.font = "22px 'Courier New', Courier, monospace";
          const addrLines = wrapText(mctx, s.address || "", W - PAD * 2);
          const contactLines = wrapText(mctx, `Shop Tel: ${s.phone || ""} | Lic: ${s.license_no || ""}`, W - PAD * 2);
          const itemRows = sale.items.map((i) => ({
            nameLines: wrapText(mctx, `${i.product_name} (${i.potency})`, 360),
            qty: fmtNum(i.qty),
            disc: `${i.discount_pct || 0}%`,
            net: Number(i.line_total).toFixed(2),
          }));
          const dosageLines = sale.dosage_note ? wrapText(mctx, `Dosage: ${sale.dosage_note}`, W - PAD * 2) : [];
          const footerLines = wrapText(mctx, s.receipt_footer || "", W - PAD * 2);

          let estH = 120 + (addrLines.length + contactLines.length) * 28 + 200;
          for (const r of itemRows) estH += Math.max(1, r.nameLines.length) * 28 + 12;
          estH += 230;
          if (sale.item_discount_total > 0) estH += 32;
          if (sale.dispensing_consultation_fee > 0) estH += 32;
          if (sale.discount > 0) estH += 32;
          if (dosageLines.length) estH += dosageLines.length * 28 + 34;
          estH += footerLines.length * 26 + 90;

          const canvas = document.createElement("canvas");
          canvas.width = W;
          canvas.height = Math.max(620, estH);
          const ctx = canvas.getContext("2d");

          // Crisp white receipt paper background
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          const drawDashed = (y) => {
            ctx.save();
            ctx.strokeStyle = "#475569";
            ctx.lineWidth = 2;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.moveTo(PAD, y);
            ctx.lineTo(W - PAD, y);
            ctx.stroke();
            ctx.restore();
          };

          let y = 58;
          ctx.fillStyle = "#0f172a";
          ctx.textAlign = "center";
          ctx.font = "bold 34px 'Courier New', Courier, monospace";
          ctx.fillText(s.store_name || "Nexora Hemopathic", W / 2, y);
          y += 34;

          ctx.fillStyle = "#334155";
          ctx.font = "21px 'Courier New', Courier, monospace";
          for (const ln of addrLines) { ctx.fillText(ln, W / 2, y); y += 28; }
          for (const ln of contactLines) { ctx.fillText(ln, W / 2, y); y += 28; }

          y += 8; drawDashed(y); y += 34;

          // Metadata block
          ctx.textAlign = "left";
          const drawMeta = (label, val) => {
            ctx.fillStyle = "#0f172a";
            ctx.font = "bold 22px 'Courier New', Courier, monospace";
            ctx.fillText(label, PAD, y);
            const lw = ctx.measureText(label).width;
            ctx.font = "22px 'Courier New', Courier, monospace";
            ctx.fillText(val, PAD + lw + 6, y);
            y += 32;
          };
          drawMeta("Receipt #:", sale.invoice_no);
          drawMeta("Client:", cName);
          drawMeta("Phone:", cPhone || "N/A");
          drawMeta("Date & Time:", fmtDate(sale.created_at));
          drawMeta("Cashier:", `${sale.cashier_name} | Pay: ${sale.payment_method}`);

          y += 4; drawDashed(y); y += 34;

          // Table header
          ctx.fillStyle = "#0f172a";
          ctx.font = "bold 22px 'Courier New', Courier, monospace";
          ctx.textAlign = "left"; ctx.fillText("MEDICINE", PAD, y);
          ctx.textAlign = "right";
          ctx.fillText("QTY", W - PAD - 205, y);
          ctx.fillText("DISC", W - PAD - 115, y);
          ctx.fillText("NET", W - PAD, y);
          y += 32;

          // Items
          ctx.font = "21px 'Courier New', Courier, monospace";
          ctx.fillStyle = "#1e293b";
          for (const r of itemRows) {
            r.nameLines.forEach((ln, idx) => {
              ctx.textAlign = "left";
              ctx.fillText(ln, PAD, y);
              if (idx === 0) {
                ctx.textAlign = "right";
                ctx.fillText(r.qty, W - PAD - 205, y);
                ctx.fillText(r.disc, W - PAD - 115, y);
                ctx.fillText(r.net, W - PAD, y);
              }
              y += 28;
            });
            y += 8;
          }

          y += 4; drawDashed(y); y += 34;

          // Totals
          const drawTotal = (label, val, bold = false, size = 23) => {
            ctx.fillStyle = "#0f172a";
            ctx.font = `${bold ? "bold " : ""}${size}px 'Courier New', Courier, monospace`;
            ctx.textAlign = "left"; ctx.fillText(label, PAD, y);
            ctx.textAlign = "right"; ctx.fillText(val, W - PAD, y);
            y += bold ? 38 : 32;
          };
          drawTotal("Gross Subtotal:", fmtMoney(sale.subtotal));
          if (sale.item_discount_total > 0) drawTotal("Item Discounts:", `-${fmtMoney(sale.item_discount_total)}`);
          if (sale.dispensing_consultation_fee > 0) drawTotal("Dispensing Fee:", fmtMoney(sale.dispensing_consultation_fee));
          if (sale.discount > 0) drawTotal("Extra Discount:", `-${fmtMoney(sale.discount)}`);
          y += 4;
          drawTotal("GRAND TOTAL:", fmtMoney(sale.grand_total), true, 28);
          drawTotal("Paid:", fmtMoney(sale.paid_amount));
          const dueVal = sale.due_amount ?? Math.max(0, Number((sale.grand_total - sale.paid_amount).toFixed(2)));
          if (dueVal > 0.005) {
            ctx.fillStyle = "#b91c1c";
            ctx.font = "bold 24px 'Courier New', Courier, monospace";
            ctx.textAlign = "left"; ctx.fillText("Balance Due (Credit):", PAD, y);
            ctx.textAlign = "right"; ctx.fillText(fmtMoney(dueVal), W - PAD, y);
            y += 34;
            ctx.fillStyle = "#0f172a";
          } else {
            drawTotal("Change:", fmtMoney(sale.change_amount));
          }

          if (dosageLines.length) {
            y += 4; drawDashed(y); y += 32;
            ctx.textAlign = "left";
            ctx.font = "21px 'Courier New', Courier, monospace";
            for (const ln of dosageLines) { ctx.fillText(ln, PAD, y); y += 28; }
          }

          y += 8; drawDashed(y); y += 34;
          ctx.textAlign = "center";
          ctx.fillStyle = "#334155";
          ctx.font = "20px 'Courier New', Courier, monospace";
          for (const ln of footerLines) { ctx.fillText(ln, W / 2, y); y += 26; }
          y += 10;
          ctx.font = "18px 'Courier New', Courier, monospace";
          ctx.fillStyle = "#64748b";
          ctx.fillText(`Date: ${fmtDate(sale.created_at)} • Nexora Hemopathic`, W / 2, y);

          return canvas.toDataURL("image/png");
        }

        async function shareReceiptImage() {
          const dataUrl = renderReceiptToDataURL();
          const fileName = `Receipt_${sale.invoice_no}.png`;
          const base64Data = dataUrl.split(",")[1];

          // 1. Native Android APK Share via Capacitor Filesystem + Share plugins (direct photo to WhatsApp!)
          try {
            const CapPlugins = window.Capacitor && window.Capacitor.Plugins;
            if (CapPlugins && CapPlugins.Filesystem && CapPlugins.Share) {
              const written = await CapPlugins.Filesystem.writeFile({
                path: fileName,
                data: base64Data,
                directory: "CACHE",
              });
              await CapPlugins.Share.share({
                title: `Receipt ${sale.invoice_no}`,
                files: [written.uri],
                dialogTitle: "Send Receipt Image on WhatsApp",
              });
              return;
            }
          } catch (err) {
            console.warn("Capacitor native share fallback:", err);
          }

          // 2. Modern Mobile Browser Web Share API Level 2 (shares PNG image directly to WhatsApp)
          try {
            const res = await fetch(dataUrl);
            const blob = await res.blob();
            const file = new File([blob], fileName, { type: "image/png" });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
              await navigator.share({ files: [file], title: `Receipt ${sale.invoice_no}` });
              return;
            }
          } catch (_) {}

          // 3. Desktop / PC Fallback: download exact Receipt PNG image
          const a = document.createElement("a");
          a.href = dataUrl;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          a.remove();
          showToast("Receipt image saved! Attach & send in WhatsApp.");
        }

        $("rc-print").addEventListener("click", () => printHTML(receiptHtml));
        $("rc-wa").addEventListener("click", shareReceiptImage);
      }

      // =====================
      // TAB 2: INVENTORY, VARIANT MODAL (WITH AUTO SKU & DISCOUNT) & EXCEL/CSV IMPORT
      // =====================
      function renderInventoryTable() {
        const term = ($("inv-search").value || "").trim().toLowerCase();
        const items = DB.products.filter((p) => {
          if (!p.is_active) return false;
          if (term && !`${p.sku} ${p.barcode} ${p.name} ${p.potency} ${p.brand} ${p.category} ${p.batch_no} ${p.rack_location}`.toLowerCase().includes(term)) return false;
          const f = productFlags(p, branchStock(p));
          if (STATE.invFilter === "low_stock") return f.isLow;
          if (STATE.invFilter === "out_of_stock") return f.isOut;
          if (STATE.invFilter === "slow_moving") return f.isSlow;
          if (STATE.invFilter === "near_expiry") return f.expiryStatus === "near_expiry";
          if (STATE.invFilter === "expired") return f.expiryStatus === "expired";
          return true;
        });

        const tbody = $("inv-table-body");
        if (!items.length) {
          tbody.innerHTML = `<tr><td colspan="12" style="text-align:center;color:var(--text-muted);padding:18px;">No stock variants match this filter.</td></tr>`;
          return;
        }
        if (!STATE.invLimit) STATE.invLimit = 50;
        const shownItems = items.slice(0, STATE.invLimit);
        const remainingInv = items.length - shownItems.length;
        tbody.innerHTML = shownItems.map((p) => {
          const bq = branchStock(p), tq = totalStock(p), f = productFlags(p, bq);
          const badges = [];
          if (f.isOut) badges.push(`<span class="badge badge-danger">Out</span>`);
          else if (f.isLow) badges.push(`<span class="badge badge-low">Low</span>`);
          if (f.expiryStatus === "expired") badges.push(`<span class="badge badge-danger">Expired</span>`);
          else if (f.expiryStatus === "near_expiry") badges.push(`<span class="badge badge-low">Exp ${f.daysToExp}d</span>`);
          if (!badges.length) badges.push(`<span class="badge badge-ok">OK</span>`);
          return `
            <tr>
              <td style="text-align:center;"><input type="checkbox" class="inv-row-chk" data-id="${p.id}" style="width:16px;height:16px;min-height:16px;cursor:pointer;" /></td>
              <td><strong style="color:#60a5fa;font-family:monospace;">${esc(p.sku)}</strong><div style="font-size:10.5px;color:var(--text-muted);">${esc(p.barcode)}</div></td>
              <td>${esc(p.brand)}</td>
              <td><strong>${esc(p.name)}</strong><div style="font-size:11px;color:var(--text-muted);">${esc(p.category)}</div></td>
              <td><span class="badge badge-potency">${esc(p.potency)}</span> <span class="badge badge-pack">${esc(p.pack_size)}</span></td>
              <td><span class="badge badge-rack">${esc(p.rack_location || "-")}</span></td>
              <td>${esc(p.batch_no || "-")}<div style="font-size:11px;color:var(--text-muted);">Exp: ${esc(p.expiry_date || "-")}</div></td>
              <td class="text-right"><strong>${fmtMoney(p.sale_price)}</strong></td>
              <td class="text-right"><span class="badge ${p.discount_pct > 0 ? "badge-disc" : "badge-pack"}">${p.discount_pct || 0}%</span></td>
              <td class="text-right"><strong>${fmtNum(bq)}</strong> / ${fmtNum(tq)} ${esc(p.unit)}</td>
              <td>${badges.join(" ")}</td>
              <td style="white-space:nowrap;">
                <button class="btn btn-ghost btn-sm inv-vial" data-id="${p.id}" type="button">Barcode</button>
                <button class="btn btn-accent btn-sm inv-edit" data-id="${p.id}" type="button">Edit</button>
              </td>
            </tr>`;
        }).join("") + (remainingInv > 0 ? `<tr><td colspan="12" style="text-align:center;padding:10px;"><button type="button" id="inv-load-more-btn" class="btn btn-ghost btn-sm">Load More (${remainingInv} remaining)</button></td></tr>` : "");

        const lmInv = $("inv-load-more-btn");
        if (lmInv) lmInv.addEventListener("click", () => { STATE.invLimit += 50; renderInventoryTable(); });

        tbody.querySelectorAll(".inv-vial").forEach((b) => b.addEventListener("click", () => openBarcodeModal(DB.products.find((x) => x.id === Number(b.dataset.id)))));
        tbody.querySelectorAll(".inv-edit").forEach((b) => b.addEventListener("click", () => openVariantModal(DB.products.find((x) => x.id === Number(b.dataset.id)))));


        // Bulk selection checkbox handling
        const selAll = $("inv-select-all");
        const delSelBtn = $("inv-delete-selected-btn");
        const updateBulkBtn = () => {
          const checked = tbody.querySelectorAll(".inv-row-chk:checked");
          const total = tbody.querySelectorAll(".inv-row-chk").length;
          if (selAll) selAll.checked = total > 0 && checked.length === total;
          if (delSelBtn) {
            delSelBtn.textContent = `Delete Selected (${checked.length})`;
            delSelBtn.classList.toggle("hidden", checked.length === 0);
          }
        };
        if (selAll) {
          selAll.checked = false;
          selAll.onchange = () => {
            tbody.querySelectorAll(".inv-row-chk").forEach((chk) => { chk.checked = selAll.checked; });
            updateBulkBtn();
          };
        }
        tbody.querySelectorAll(".inv-row-chk").forEach((chk) => chk.addEventListener("change", updateBulkBtn));
        updateBulkBtn();

        const restoreBtn = $("inv-restore-deleted-btn");
        if (restoreBtn) {
          const archivedCount = DB.products.filter((p) => !p.is_active).length;
          restoreBtn.textContent = "Restore";
          restoreBtn.classList.remove("hidden");
        }
      }

      if ($("inv-delete-selected-btn")) {
        $("inv-delete-selected-btn").addEventListener("click", () => {
          const ids = Array.from(document.querySelectorAll("#inv-table-body .inv-row-chk:checked")).map((c) => Number(c.dataset.id));
          if (!ids.length) return;
          const previewNames = DB.products.filter((p) => ids.includes(p.id)).slice(0, 5).map((p) => `${p.name} (${p.potency})`).join(", ");
          openModal(`
            <div class="modal-header"><h3>Permission Required — Delete Marked Stock</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div>
            <p style="font-size:13.5px;color:var(--text-muted);margin:10px 0 10px;">You marked <strong>${ids.length}</strong> medicine(s) for deletion${previewNames ? `: <strong>${esc(previewNames)}</strong>${ids.length > 5 ? "..." : ""}` : ""}.</p>
            <p style="font-size:12.5px;color:var(--text-muted);margin-bottom:12px;">Deleted items move to <strong>Restore</strong> (and can be restored by date or permanently erased later). Receipt history &amp; settings stay safe.</p>
            <label style="display:flex;align-items:center;gap:8px;padding:9px 10px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.4);border-radius:8px;color:#fca5a5;cursor:pointer;margin-bottom:12px;">
              <input type="checkbox" id="perm-del-sel-chk" style="width:16px;height:16px;min-height:16px;" />
              <span>Yes, I give permission to delete these <strong>${ids.length}</strong> marked item(s)</span>
            </label>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" data-close-modal>Cancel</button>
              <button type="button" class="btn btn-danger" id="confirm-del-sel-btn" disabled>Confirm Delete (${ids.length})</button>
            </div>
          `, "modal-sm");
          $("perm-del-sel-chk").addEventListener("change", (e) => { $("confirm-del-sel-btn").disabled = !e.target.checked; });
          $("confirm-del-sel-btn").addEventListener("click", () => {
            if (!$("perm-del-sel-chk").checked) return;
            let count = 0;
            const _delTs = new Date().toISOString();
            DB.products.forEach((p) => { if (ids.includes(p.id) && p.is_active) { p.is_active = false; p.deleted_at = _delTs; p._updated_at = _delTs; count++; } });
            addAudit("BULK_DELETE_STOCK", `Removed ${count} marked stock variants`);
            persistDB();
            closeModal();
            populatePosFilters();
            renderInventoryTable();
            renderPosGrid();
            refreshAlerts();
            showToast(`Deleted ${count} marked medicine(s)! (Recoverable in Restore)`);
          });
        });
      }

      if ($("inv-clear-all-btn")) {
        $("inv-clear-all-btn").addEventListener("click", () => {
          const activeCount = DB.products.filter((p) => p.is_active).length;
          if (!activeCount) { showToast("Inventory is already empty.", true); return; }
          openModal(`
            <div class="modal-header"><h3>Permission Required — Clear All Stock</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div>
            <p style="font-size:13.5px;color:var(--text-muted);margin:10px 0 12px;">Are you sure you want to clear all <strong>${activeCount}</strong> medicines from active stock? Your <strong>Shop Profile, Master Setup, Customers &amp; Receipt History</strong> will stay completely safe.</p>
            <label style="display:flex;align-items:center;gap:8px;padding:9px 10px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.4);border-radius:8px;color:#fca5a5;cursor:pointer;margin-bottom:12px;">
              <input type="checkbox" id="perm-clear-all-chk" style="width:16px;height:16px;min-height:16px;" />
              <span>Yes, I give permission to clear all <strong>${activeCount}</strong> stock items</span>
            </label>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" data-close-modal>Cancel</button>
              <button type="button" class="btn btn-danger" id="confirm-clear-all-btn" disabled>Confirm Clear All</button>
            </div>
          `, "modal-sm");
          $("perm-clear-all-chk").addEventListener("change", (e) => { $("confirm-clear-all-btn").disabled = !e.target.checked; });
          $("confirm-clear-all-btn").addEventListener("click", () => {
            if (!$("perm-clear-all-chk").checked) return;
            const _clrTs = new Date().toISOString();
            DB.products.forEach((p) => { if (p.is_active) { p.is_active = false; p.deleted_at = _clrTs; p._updated_at = _clrTs; } });
            addAudit("CLEAR_ALL_STOCK", `Cleared all ${activeCount} stock variants`);
            persistDB();
            closeModal();
            populatePosFilters();
            renderInventoryTable();
            renderPosGrid();
            refreshAlerts();
            showToast(`Cleared all ${activeCount} medicines from stock!`);
          });
        });
      }

      if ($("inv-restore-deleted-btn")) {
        $("inv-restore-deleted-btn").addEventListener("click", () => {
          const archived = DB.products.filter((p) => !p.is_active);

          const undatedCount = archived.filter((p) => !p.deleted_at).length;
          const uniqueDates = [...new Set(archived.map((p) => p.deleted_at ? String(p.deleted_at).slice(0, 10) : "").filter(Boolean))].sort().reverse();
          const defaultDate = uniqueDates[0] || todayIso(0);

          openModal(`
            <div class="modal-header"><h3>Restore Deleted Stock</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div>
            <p style="font-size:13px;color:var(--text-muted);margin:8px 0 12px;">Pick a <strong>Date / Month / Year</strong> below to restore medicines deleted on that date, or restore all deleted stock at once.</p>
            <div class="form-group">
              <label for="restore-date-input">Select Delete Date (Day / Month / Year)</label>
              <input type="date" id="restore-date-input" value="${esc(defaultDate)}" />
              <div id="restore-date-preview" style="font-size:12px;color:#6ee7b7;margin-top:6px;"></div>
            </div>
            ${uniqueDates.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">${uniqueDates.slice(0, 6).map((d) => `<button type="button" class="btn btn-ghost btn-sm restore-quick-date" data-date="${esc(d)}">${esc(d)}</button>`).join("")}</div>` : ""}
            ${undatedCount > 0 ? `<div style="font-size:12px;color:#fbbf24;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.35);padding:8px 10px;border-radius:8px;margin-bottom:12px;">Note: <strong>${undatedCount}</strong> item(s) were deleted before date-tracking was added. Use <strong>Restore ALL</strong> below to bring them back.</div>` : ""}
            <div style="margin-top:10px;padding:10px;background:rgba(239,68,68,0.10);border:1px solid rgba(239,68,68,0.35);border-radius:8px;">
              <div style="font-size:12px;font-weight:700;color:#fca5a5;margin-bottom:6px;">Permanent Delete (Cannot Be Undone)</div>
              <label style="display:flex;align-items:center;gap:8px;font-size:12px;color:var(--text-muted);cursor:pointer;margin-bottom:8px;">
                <input type="checkbox" id="restore-perm-del-chk" style="width:15px;height:15px;min-height:15px;" />
                <span>I give permission to permanently erase deleted items (no recovery after this)</span>
              </label>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-danger btn-sm" id="perm-del-date-btn" disabled>Permanent Delete Date (0)</button>
                <button type="button" class="btn btn-danger btn-sm" id="perm-del-all-btn" disabled>Permanent Delete ALL (${archived.length})</button>
              </div>
            </div>
            <div class="modal-footer" style="flex-wrap:wrap;gap:8px;">
              <button type="button" class="btn btn-ghost" data-close-modal>Cancel</button>
              <button type="button" class="btn btn-accent" id="confirm-restore-date-btn">Restore Selected Date</button>
              <button type="button" class="btn btn-primary" id="confirm-restore-deleted-btn" ${archived.length === 0 ? "disabled" : ""}>Restore ALL (${archived.length})</button>
            </div>
          `, "modal-sm");

          const updatePreview = () => {
            const dVal = $("restore-date-input").value;
            const matches = archived.filter((p) => p.deleted_at && String(p.deleted_at).slice(0, 10) === dVal);
            const permOk = Boolean($("restore-perm-del-chk")?.checked);
            $("restore-date-preview").textContent = dVal
              ? `${matches.length} deleted medicine(s) found on ${dVal}.`
              : "Choose a valid date.";
            $("confirm-restore-date-btn").textContent = `Restore Date (${matches.length})`;
            $("confirm-restore-date-btn").disabled = matches.length === 0;
            if ($("perm-del-date-btn")) {
              $("perm-del-date-btn").textContent = `Permanent Delete Date (${matches.length})`;
              $("perm-del-date-btn").disabled = !permOk || matches.length === 0;
            }
            if ($("perm-del-all-btn")) {
              $("perm-del-all-btn").disabled = !permOk || archived.length === 0;
            }
          };
          if ($("restore-perm-del-chk")) {
            $("restore-perm-del-chk").addEventListener("change", updatePreview);
          }
          $("restore-date-input").addEventListener("input", updatePreview);
          $("restore-date-input").addEventListener("change", updatePreview);
          document.querySelectorAll(".restore-quick-date").forEach((b) => {
            b.addEventListener("click", () => {
              $("restore-date-input").value = b.dataset.date;
              updatePreview();
            });
          });
          updatePreview();

          const finishRestore = (count, label) => {
            addAudit("RESTORE_DELETED_STOCK", label);
            persistDB();
            closeModal();
            populatePosFilters();
            renderInventoryTable();
            renderPosGrid();
            refreshAlerts();
            showToast(`Restored ${count} medicine(s) back into stock!`);
          };

          $("confirm-restore-date-btn").addEventListener("click", () => {
            const dVal = $("restore-date-input").value;
            let count = 0;
            DB.products.forEach((p) => {
              if (!p.is_active && p.deleted_at && String(p.deleted_at).slice(0, 10) === dVal) {
                p.is_active = true;
                delete p.deleted_at;
                count++;
              }
            });
            if (!count) { showToast("No deleted items found for that date.", true); return; }
            finishRestore(count, `Restored ${count} stock variants deleted on ${dVal}`);
          });

          $("confirm-restore-deleted-btn").addEventListener("click", () => {
            let count = 0;
            DB.products.forEach((p) => {
              if (!p.is_active) {
                p.is_active = true;
                delete p.deleted_at;
                count++;
              }
            });
            finishRestore(count, `Restored all ${count} archived stock variants`);
          });

          const recordPermanentSkus = (removedList) => {
            DB._permanently_deleted_skus = Array.isArray(DB._permanently_deleted_skus) ? DB._permanently_deleted_skus : [];
            removedList.forEach((p) => {
              const k = productIdentityKey(p);
              if (k && !DB._permanently_deleted_skus.includes(k)) DB._permanently_deleted_skus.push(k);
            });
          };

          if ($("perm-del-date-btn")) {
            $("perm-del-date-btn").addEventListener("click", () => {
              if (!$("restore-perm-del-chk")?.checked) return;
              const dVal = $("restore-date-input").value;
              const toRemove = DB.products.filter((p) => !p.is_active && p.deleted_at && String(p.deleted_at).slice(0, 10) === dVal);
              if (!toRemove.length) return;
              if (!window.confirm(`PERMANENT DELETE ${toRemove.length} medicine(s) deleted on ${dVal}?\n\nThis will erase them permanently from this device and Cloud.`)) return;
              recordPermanentSkus(toRemove);
              DB.products = DB.products.filter((p) => !(!p.is_active && p.deleted_at && String(p.deleted_at).slice(0, 10) === dVal));
              addAudit("PERMANENT_DELETE_STOCK", `Permanently erased ${toRemove.length} archived items from ${dVal}`);
              persistDB();
              closeModal();
              renderInventoryTable();
              showToast(`Permanently deleted ${toRemove.length} item(s) from ${dVal}!`);
            });
          }

          if ($("perm-del-all-btn")) {
            $("perm-del-all-btn").addEventListener("click", () => {
              if (!$("restore-perm-del-chk")?.checked) return;
              const toRemove = DB.products.filter((p) => !p.is_active);
              if (!toRemove.length) return;
              if (!window.confirm(`PERMANENT DELETE ALL ${toRemove.length} archived medicine(s)?\n\nThis cannot be undone.`)) return;
              recordPermanentSkus(toRemove);
              DB.products = DB.products.filter((p) => p.is_active);
              addAudit("PERMANENT_DELETE_STOCK", `Permanently erased all ${toRemove.length} archived items`);
              persistDB();
              closeModal();
              renderInventoryTable();
              showToast(`Permanently deleted all ${toRemove.length} archived item(s)!`);
            });
          }
        });
      }

      const _debouncedInvRender = _debounce(() => { STATE.invLimit = 50; renderInventoryTable(); }, 180);
      $("inv-search").addEventListener("input", _debouncedInvRender);
      $("inv-filter-pills").addEventListener("click", (e) => {
        const pill = e.target.closest(".pill");
        if (!pill) return;
        document.querySelectorAll("#inv-filter-pills .pill").forEach((x) => x.classList.remove("active"));
        pill.classList.add("active");
        STATE.invFilter = pill.dataset.filter;
        renderInventoryTable();
      });

      function openVariantModal(p = null) {
        const isEdit = Boolean(p);
        const compOpts = DB.master.companies.map((c) => `<option value="${esc(c.name)}" ${p?.brand === c.name ? "selected" : ""}>${esc(c.name)}${c.country ? " (" + esc(c.country) + ")" : ""}</option>`).join("");
        const allCats = [...new Set([...(DB.master.categories || []), ...(p?.category ? [p.category] : [])])];
        const catOpts = allCats.map((ct) => `<option value="${esc(ct)}" ${p?.category === ct ? "selected" : ""}>${esc(ct)}</option>`).join("");
        const potOpts = DB.master.potencies.map((pt) => `<option value="${esc(pt)}" ${p?.potency === pt ? "selected" : ""}>${esc(pt)}</option>`).join("");
        const packOpts = DB.master.packings.map((pk) => `<option value="${esc(pk)}" ${p?.pack_size === pk ? "selected" : ""}>${esc(pk)}</option>`).join("");
        const medSuggestions = [...new Set(DB.products.map((x) => x.name).filter(Boolean))].map((n) => `<option value="${esc(n)}"></option>`).join("");

        openModal(`
          <div class="modal-header">
            <h3>${isEdit ? "Edit Stock Variant" : "Add New Stock Variant"}</h3>
            <button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button>
          </div>
          <form id="var-form">
            <div class="sku-banner">
              <div class="sku-banner-label">Auto-Generated Unique SKU</div>
              <div id="vf-sku-preview" class="sku-banner-code">${esc(p?.sku || "")}</div>
            </div>

            <div class="form-grid-2">
              <div class="form-group"><label>1. Company *</label><select id="vf-comp">${compOpts}</select></div>
              <div class="form-group">
                <label>2. Medicine Name *</label>
                <input type="text" id="vf-med" list="vf-med-suggestions" required value="${esc(p?.name || "")}" placeholder="e.g. Arnica Montana, Nux Vomica, R-89" autocomplete="off" />
                <datalist id="vf-med-suggestions">${medSuggestions}</datalist>
              </div>
            </div>

            <div class="form-grid-3">
              <div class="form-group"><label>3. Category *</label><select id="vf-cat">${catOpts}</select></div>
              <div class="form-group"><label>4. Potency *</label><select id="vf-pot">${potOpts}</select></div>
              <div class="form-group"><label>5. Packing / Size *</label><select id="vf-pack">${packOpts}</select></div>
            </div>

            <div class="form-grid-2">
              <div class="form-group"><label>Sale Price (${esc(cur())}) *</label><input type="number" step="0.01" id="vf-sale" required value="${p?.sale_price ?? ""}" placeholder="e.g. 450" /></div>
              <div class="form-group"><label>Cost Price (${esc(cur())})</label><input type="number" step="0.01" id="vf-cost" value="${p?.cost_price ?? 0}" placeholder="e.g. 300" /></div>
            </div>

            <div class="form-grid-3">
              <div class="form-group"><label>Stock Qty *</label><input type="number" step="0.1" id="vf-stock" required value="${p ? branchStock(p) : ""}" placeholder="e.g. 20" /></div>
              <div class="form-group"><label>Rack Location</label><input type="text" id="vf-rack" value="${esc(p?.rack_location || "")}" placeholder="e.g. A-04" /></div>
              <div class="form-group"><label>Item Type / Unit</label>
                <select id="vf-type">
                  <option value="sealed_bottle|bottle" ${p?.item_type === "sealed_bottle" ? "selected" : ""}>Sealed Bottle (bottle)</option>
                  <option value="liquid_dilution|ml" ${p?.item_type === "liquid_dilution" ? "selected" : ""}>Liquid Dispensing (ml)</option>
                  <option value="loose_globules|g" ${p?.item_type === "loose_globules" ? "selected" : ""}>Loose Globules (g)</option>
                </select>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group"><label>Batch No. *</label><input type="text" id="vf-batch" required value="${esc(p?.batch_no || "")}" placeholder="e.g. B-2604" /></div>
              <div class="form-group"><label>Expiry Date *</label><input type="date" id="vf-exp" required value="${esc(p?.expiry_date || todayIso(730))}" /></div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" data-close-modal>Cancel</button>
              <button type="submit" class="btn btn-primary">Save Variant</button>
            </div>
          </form>
        `);

        const updateSkuPreview = () => {
          const sku = generateSku($("vf-comp").value, $("vf-med").value, $("vf-pot").value, $("vf-pack").value);
          $("vf-sku-preview").textContent = sku;
        };
        ["vf-comp", "vf-pot", "vf-pack"].forEach((id) => $(id).addEventListener("change", updateSkuPreview));
        $("vf-med").addEventListener("input", updateSkuPreview);
        $("vf-med").addEventListener("change", updateSkuPreview);
        if (!isEdit) updateSkuPreview();

        $("var-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const medName = $("vf-med").value.trim();
          if (!medName) { showToast("Please enter a medicine name.", true); return; }
          const cat = $("vf-cat").value || "Dilution";
          const [itemType, unit] = $("vf-type").value.split("|");
          const sku = $("vf-sku-preview").textContent.trim();
          const data = {
            sku,
            barcode: p?.barcode || String(890100100000 + DB.products.length + 11),
            brand: $("vf-comp").value,
            name: medName,
            category: cat,
            potency: $("vf-pot").value,
            pack_size: $("vf-pack").value,
            sale_price: Number($("vf-sale").value || 0),
            discount_pct: 0,
            cost_price: Number($("vf-cost").value || 0),
            rack_location: $("vf-rack").value.trim(),
            batch_no: $("vf-batch").value.trim(),
            expiry_date: $("vf-exp").value,
            item_type: itemType,
            unit,
          };
          const _dupKey = (x) => `${String(x.brand || "").trim().toLowerCase()}|${String(x.name || "").trim().toLowerCase()}|${String(x.potency || "").trim().toLowerCase()}|${String(x.pack_size || "").trim().toLowerCase()}`;
          const myKey = _dupKey(data);
          const dupMatch = DB.products.find((x) => x.is_active && (!isEdit || x.id !== p.id) && _dupKey(x) === myKey);
          if (dupMatch) {
            showToast(`Already exists: ${dupMatch.brand} — ${dupMatch.name} (${dupMatch.potency}, ${dupMatch.pack_size})! Edit it instead.`, true);
            return;
          }
          if (isEdit) {
            Object.assign(p, data);
            p.stocks[STATE.activeBranchId] = Number($("vf-stock").value || 0);
            addAudit("EDIT_VARIANT", `Updated ${sku} (Disc ${data.discount_pct}%)`);
          } else {
            const newStocks = {};
            DB.branches.forEach((b) => { newStocks[b.id] = b.id === STATE.activeBranchId ? Number($("vf-stock").value || 0) : 0; });
            DB.products.push({ id: DB.products.length + 1, tax_rate: 0, low_stock_alert: DB.settings.low_stock_default, last_sold_at: null, is_active: true, stocks: newStocks, ...data });
            addAudit("ADD_VARIANT", `Added ${sku} with ${data.discount_pct}% attached discount`);
          }
          persistDB();
          closeModal();
          populatePosFilters();
          renderInventoryTable();
          renderPosGrid();
          refreshAlerts();
          showToast(isEdit ? "Stock variant updated!" : "New stock variant saved!");
        });
      }

      $("inv-add-btn").addEventListener("click", () => openVariantModal(null));

      // Excel / CSV Template Download & Bulk Import
      $("inv-template-btn").addEventListener("click", () => {
        const csv = [
          "Company,Medicine,Category,Potency,Packing,CostPrice,SalePrice,DiscountPct,StockQty,Rack,BatchNo,ExpiryDate",
          "Dr. Willmar Schwabe,Thuja Occidentalis,Dilution,200C,30ml,310,450,5,25,A-03,SCH-2701,2029-12-31",
          "Masood Homeopathic,HR-1,Patent,Combo,20ml,180,260,10,40,P-04,MSD-991,2028-08-15",
        ].join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "NexoraPOS_Stock_Import_Template.csv";
        a.click();
        URL.revokeObjectURL(url);
        showToast("Sample Excel/CSV stock template downloaded!");
      });

      $("inv-import-btn").addEventListener("click", () => $("inv-import-file").click());
      $("inv-import-file").addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        const parseCsvLine = (line) => {
          const out = [];
          let cur = "", inQ = false;
          for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
              if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
              else inQ = !inQ;
            } else if (ch === "," && !inQ) {
              out.push(cur.trim()); cur = "";
            } else {
              cur += ch;
            }
          }
          out.push(cur.trim());
          return out;
        };
        const normCsvDate = (raw) => {
          const s = String(raw || "").trim();
          if (!s) return todayIso(365);
          if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
          const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
          if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
          return s;
        };
        reader.onload = () => {
          const lines = String(reader.result || "").replace(/^\uFEFF/, "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
          if (lines.length < 2) { showToast("CSV file is empty or missing data rows.", true); return; }
          const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
          const findCol = (aliases, fallback) => {
            for (const a of aliases) {
              const idx = headers.indexOf(a);
              if (idx !== -1) return idx;
            }
            return fallback;
          };
          const hasNamedHeader = headers.includes("company") || headers.includes("medicinename") || headers.includes("medicine") || headers.includes("saleprice");
          const cBrand = hasNamedHeader ? findCol(["company", "brand"], 0) : 0;
          const cName = hasNamedHeader ? findCol(["medicinename", "medicine", "name", "productname"], 1) : 1;
          const cCat = hasNamedHeader ? findCol(["category", "type"], 2) : 2;
          const cPot = hasNamedHeader ? findCol(["potency"], 3) : 3;
          const cPack = hasNamedHeader ? findCol(["packingsize", "packing", "packsize", "size"], 4) : 4;
          const cCost = hasNamedHeader ? findCol(["costprice", "cost", "purchaseprice"], -1) : 5;
          const cSale = hasNamedHeader ? findCol(["saleprice", "price", "mrp"], -1) : 6;
          const cDisc = hasNamedHeader ? findCol(["discountpct", "discount"], -1) : 7;
          const cQty = hasNamedHeader ? findCol(["stockqty", "stock", "qty", "quantity"], -1) : 8;
          const cRack = hasNamedHeader ? findCol(["racklocation", "rack", "shelf"], -1) : 9;
          const cItemType = hasNamedHeader ? findCol(["itemtypeunit", "itemtype", "unit"], -1) : -1;
          const cBatch = hasNamedHeader ? findCol(["batchno", "batch"], -1) : 10;
          const cExp = hasNamedHeader ? findCol(["expirydate", "expiry", "expdate"], -1) : 11;

          let added = 0, skipped = 0;
          let maxId = DB.products.reduce((m, x) => Math.max(m, Number(x.id || 0)), 0);
          const existingKeys = new Set(
            DB.products
              .filter((x) => x.is_active)
              .map((x) => productIdentityKey(x))
          );
          for (let i = 1; i < lines.length; i++) {
            const cols = parseCsvLine(lines[i]);
            if (cols.length < 5) continue;
            const get = (idx) => (idx >= 0 && idx < cols.length ? cols[idx] : "");
            const brand = get(cBrand) || "General";
            const name = get(cName) || "Remedy";
            const category = get(cCat) || "Dilution";
            const potency = get(cPot) || "30C";
            const pack = get(cPack) || "30ml";
            const cost = parseFloat(get(cCost)) || 0;
            const sale = parseFloat(get(cSale)) || 0;
            const disc = parseFloat(get(cDisc)) || 0;
            const qty = parseFloat(get(cQty)) || 0;
            const rack = get(cRack) || "";
            const batch = get(cBatch) || "IMP-01";
            const exp = normCsvDate(get(cExp));
            const rawUnit = get(cItemType).toLowerCase();
            let itemType = "sealed_bottle", unit = "bottle";
            if (rawUnit.includes("drop")) { itemType = "loose_liquid"; unit = "ml"; }
            else if (rawUnit.includes("pack") || rawUnit.includes("box")) { itemType = "sealed_pack"; unit = "pack"; }
            else if (rawUnit.includes("gram") || rawUnit.includes("pill") || rawUnit.includes("glob")) { itemType = "loose_pills"; unit = "g"; }

            const impKey = productIdentityKey({ brand, name, potency, pack_size: pack });
            if (existingKeys.has(impKey)) { skipped++; continue; }
            existingKeys.add(impKey);
            const sku = generateSku(brand, name, potency, pack);
            const stocks = {};
            DB.branches.forEach((b) => { stocks[b.id] = b.id === STATE.activeBranchId ? qty : 0; });
            maxId += 1;
            DB.products.push({
              id: maxId, sku, barcode: String(890100200000 + maxId),
              brand, name, category, potency, pack_size: pack,
              cost_price: cost, sale_price: sale, discount_pct: disc,
              rack_location: rack, batch_no: batch, expiry_date: exp,
              item_type: itemType, unit, tax_rate: 0, low_stock_alert: 10, last_sold_at: null, is_active: true, stocks,
            });
            added++;
          }
          addAudit("IMPORT_STOCK", `Imported ${added} stock variants from ${file.name}`);
          persistDB();
          populatePosFilters();
          renderInventoryTable();
          renderPosGrid();
          refreshAlerts();
          showToast(`Imported ${added} new medicines${skipped ? ` (${skipped} duplicates skipped)` : ""}!`);
          $("inv-import-file").value = "";
        };
        reader.readAsText(file);
      });

      function openBarcodeModal(p) {
        if (!p) return;
        const svg = generateCode39SVG(p.barcode || p.sku);
        const mk = () => `<div class="vial-sticker"><div class="st-store">${esc(DB.settings.store_name)}</div><div class="st-name">${esc(p.name)} (${esc(p.potency)})</div><div class="st-meta">${esc(p.pack_size)} | Rack: ${esc(p.rack_location || "-")} | Exp: ${esc(p.expiry_date || "-")}</div>${svg}<div class="st-meta">${esc(p.sku)}</div><div class="st-price">${fmtMoney(p.sale_price)} ${p.discount_pct ? `(-${p.discount_pct}%)` : ""}</div></div>`;
        openModal(`
          <div class="modal-header"><h3>Offline Code39 Barcode &amp; Vial Sticker</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div>
          <div style="display:flex;gap:10px;align-items:flex-end;margin-bottom:12px;"><div style="width:140px;"><label>Copies (1–60)</label><input type="number" id="st-copies" value="4" min="1" max="60" /></div><button type="button" class="btn btn-primary" id="st-print">Print Stickers</button></div>
          <div id="st-grid" class="sticker-grid"></div>
        `, "modal-lg");
        const render = () => { $("st-grid").innerHTML = Array.from({ length: Math.min(60, Math.max(1, Number($("st-copies").value || 1))) }, mk).join(""); };
        $("st-copies").addEventListener("input", render);
        render();
        $("st-print").addEventListener("click", () => printHTML(`<div class="sticker-grid">${$("st-grid").innerHTML}</div>`));
      }

      // =====================
      // TAB 3: MASTER SETUP
      // =====================
      function renderMasterSetup() {
        $("ms-company-list").innerHTML = DB.master.companies.map((c, idx) => `
          <div class="master-row">
            <div><strong>${esc(c.name)}</strong> <span style="font-size:12px;color:var(--text-muted);margin-left:6px;">${esc(c.country || "")}</span></div>
            <button type="button" class="btn btn-danger btn-sm ms-del-comp" data-idx="${idx}" style="padding:3px 7px;">✕</button>
          </div>`).join("");
        $("ms-company-list").querySelectorAll(".ms-del-comp").forEach((b) => b.addEventListener("click", () => { DB.master.companies.splice(Number(b.dataset.idx), 1); persistDB(); renderMasterSetup(); }));

        $("ms-category-list").innerHTML = (DB.master.categories || []).map((ct, idx) => `
          <span class="setup-chip">${esc(ct)} <button type="button" class="chip-x ms-del-cat" data-idx="${idx}">×</button></span>`).join("");
        $("ms-category-list").querySelectorAll(".ms-del-cat").forEach((b) => b.addEventListener("click", () => { DB.master.categories.splice(Number(b.dataset.idx), 1); persistDB(); renderMasterSetup(); populatePosFilters(); }));

        $("ms-potency-list").innerHTML = DB.master.potencies.map((pt, idx) => `
          <span class="setup-chip">${esc(pt)} <button type="button" class="chip-x ms-del-pot" data-idx="${idx}">×</button></span>`).join("");
        $("ms-potency-list").querySelectorAll(".ms-del-pot").forEach((b) => b.addEventListener("click", () => { DB.master.potencies.splice(Number(b.dataset.idx), 1); persistDB(); renderMasterSetup(); }));

        $("ms-packing-list").innerHTML = DB.master.packings.map((pk, idx) => `
          <span class="setup-chip pack-chip">${esc(pk)} <button type="button" class="chip-x ms-del-pack" data-idx="${idx}">×</button></span>`).join("");
        $("ms-packing-list").querySelectorAll(".ms-del-pack").forEach((b) => b.addEventListener("click", () => { DB.master.packings.splice(Number(b.dataset.idx), 1); persistDB(); renderMasterSetup(); }));
      }

      $("ms-company-form").addEventListener("submit", (e) => {
        e.preventDefault();
        DB.master.companies.unshift({ id: Date.now(), name: $("ms-comp-name").value.trim(), country: $("ms-comp-country").value.trim() });
        $("ms-comp-name").value = ""; $("ms-comp-country").value = "";
        persistDB(); renderMasterSetup(); populatePosFilters(); showToast("Company added!");
      });
      $("ms-category-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const v = $("ms-cat-name").value.trim();
        if (v && !DB.master.categories.includes(v)) DB.master.categories.push(v);
        $("ms-cat-name").value = "";
        persistDB(); renderMasterSetup(); populatePosFilters(); showToast("Category added!");
      });
      $("ms-potency-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const v = $("ms-pot-name").value.trim();
        if (v && !DB.master.potencies.includes(v)) DB.master.potencies.push(v);
        $("ms-pot-name").value = "";
        persistDB(); renderMasterSetup(); populatePosFilters(); showToast("Potency added!");
      });
      $("ms-packing-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const v = $("ms-pack-name").value.trim();
        if (v && !DB.master.packings.includes(v)) DB.master.packings.push(v);
        $("ms-pack-name").value = "";
        persistDB(); renderMasterSetup(); populatePosFilters(); showToast("Packing size added!");
      });

      // =====================
      // TAB 4: PRESCRIPTIONS
      // =====================
      function renderPrescriptionsTable() {
        $("rx-table-body").innerHTML = DB.prescriptions.map((t) => {
          let cost = 0, retail = 0;
          const pills = t.items.map((it) => {
            const p = DB.products.find((x) => x.id === it.product_id);
            if (p) { cost += p.cost_price * it.qty; retail += p.sale_price * it.qty; }
            return p ? `<span class="badge badge-potency">${esc(p.name)} (${esc(p.potency)})</span>` : "";
          }).join(" ");
          const suggested = retail + t.default_dispensing_fee;
          const margin = suggested > 0 ? (((suggested - cost) / suggested) * 100).toFixed(1) : "0.0";
          return `<tr><td><strong>${esc(t.code)}</strong></td><td><strong>${esc(t.name)}</strong></td><td>${pills}</td><td class="text-right">${fmtMoney(cost)}</td><td class="text-right">${fmtMoney(t.default_dispensing_fee)}</td><td class="text-right"><strong>${fmtMoney(suggested)}</strong></td><td class="text-right">${margin}%</td><td><button class="btn btn-primary btn-sm rx-pos" data-id="${t.id}" type="button">Load POS</button></td></tr>`;
        }).join("");
        $("rx-table-body").querySelectorAll(".rx-pos").forEach((b) => b.addEventListener("click", () => { switchTab("pos"); applyPrescriptionToCart(Number(b.dataset.id), 1); }));
      }
      $("rx-add-btn").addEventListener("click", () => {
        const opts = DB.products.filter((p) => p.is_active).map((p) => `<option value="${p.id}">${esc(p.name)} (${esc(p.potency)})</option>`).join("");
        openModal(`<div class="modal-header"><h3>New Clinical Formula</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div><form id="rxf-form"><div class="form-grid-2"><div class="form-group"><label>Code *</label><input id="rxf-code" required placeholder="RX-003" /></div><div class="form-group"><label>Name *</label><input id="rxf-name" required placeholder="Allergy Kit" /></div></div><div class="form-grid-2"><div class="form-group"><label>Medicine</label><select id="rxf-p1">${opts}</select></div><div class="form-group"><label>Dispensing Fee</label><input type="number" id="rxf-fee" value="100" /></div></div><div class="form-group"><label>Dosage</label><input id="rxf-dose" placeholder="10 drops 3x daily" /></div><div class="modal-footer"><button type="submit" class="btn btn-primary">Save</button></div></form>`, "modal-sm");
        $("rxf-form").addEventListener("submit", (e) => {
          e.preventDefault();
          DB.prescriptions.push({ id: DB.prescriptions.length + 1, code: $("rxf-code").value.trim(), name: $("rxf-name").value.trim(), category: "Custom", default_dispensing_fee: Number($("rxf-fee").value || 0), dosage_instructions: $("rxf-dose").value.trim(), items: [{ product_id: Number($("rxf-p1").value), qty: 1, dose_label: "As directed" }] });
          persistDB(); closeModal(); renderPrescriptionsTable(); showToast("Formula saved!");
        });
      });

      // =====================
      // TAB 5: PURCHASES & SUPPLIERS
      // =====================
      function renderPurchasesTab() {
        $("sup-table-body").innerHTML = DB.suppliers.map((s) => `<tr><td><strong>${esc(s.name)}</strong></td><td>${esc(s.company)}</td><td>${esc(s.phone)}</td><td>${esc(s.specialty)}</td><td class="text-right"><strong style="color:var(--gold);">${fmtMoney(s.payable_balance)}</strong></td><td><button class="btn btn-primary btn-sm sup-pay" data-id="${s.id}" type="button">Record Payment</button></td></tr>`).join("");
        $("sup-table-body").querySelectorAll(".sup-pay").forEach((b) => b.addEventListener("click", () => {
          const sup = DB.suppliers.find((x) => x.id === Number(b.dataset.id));
          openModal(`<div class="modal-header"><h3>Pay ${esc(sup.name)}</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div><form id="sp-form"><div class="form-group"><label>Amount</label><input type="number" id="sp-amt" min="1" required value="${sup.payable_balance}" /></div><div class="modal-footer"><button type="submit" class="btn btn-primary">Confirm</button></div></form>`, "modal-sm");
          $("sp-form").addEventListener("submit", (e) => { e.preventDefault(); sup.payable_balance = Math.max(0, sup.payable_balance - Number($("sp-amt").value || 0)); persistDB(); closeModal(); renderPurchasesTab(); showToast("Payment recorded."); });
        }));
        $("po-table-body").innerHTML = DB.purchases.length ? DB.purchases.map((po) => `<tr><td><strong>${esc(po.po_no)}</strong></td><td>${esc(fmtDate(po.created_at))}</td><td>${esc(po.supplier_name)}</td><td>${esc(po.branch_name)}</td><td class="text-right">${fmtMoney(po.total)}</td><td class="text-right">${fmtMoney(po.paid)}</td><td class="text-right">${fmtMoney(po.due)}</td><td>${esc(po.by)}</td></tr>`).join("") : `<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:16px;">No purchase orders yet.</td></tr>`;
      }
      $("sup-add-btn").addEventListener("click", () => {
        openModal(`<div class="modal-header"><h3>Add Supplier</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div><form id="as-form"><div class="form-group"><label>Name *</label><input id="as-name" required /></div><div class="form-group"><label>Company</label><input id="as-comp" /></div><div class="form-group"><label>Phone</label><input id="as-phone" /></div><div class="modal-footer"><button type="submit" class="btn btn-primary">Save</button></div></form>`, "modal-sm");
        $("as-form").addEventListener("submit", (e) => { e.preventDefault(); DB.suppliers.push({ id: DB.suppliers.length + 1, name: $("as-name").value.trim(), company: $("as-comp").value.trim(), phone: $("as-phone").value.trim(), specialty: "", payable_balance: 0 }); persistDB(); closeModal(); renderPurchasesTab(); showToast("Supplier added."); });
      });
      $("po-new-btn").addEventListener("click", () => {
        const supOpts = DB.suppliers.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
        const brOpts = DB.branches.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join("");
        const prodOpts = DB.products.filter((p) => p.is_active).map((p) => `<option value="${p.id}">${esc(p.name)} (${esc(p.potency)} - ${esc(p.pack_size)})</option>`).join("");
        openModal(`<div class="modal-header"><h3>New Purchase Order (Stock-In)</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div><form id="po-form"><div class="form-grid-2"><div class="form-group"><label>Supplier</label><select id="po-sup">${supOpts}</select></div><div class="form-group"><label>Branch</label><select id="po-br">${brOpts}</select></div></div><div class="form-grid-3"><div class="form-group"><label>Medicine</label><select id="po-prod">${prodOpts}</select></div><div class="form-group"><label>Qty</label><input type="number" id="po-qty" value="20" required /></div><div class="form-group"><label>Unit Cost</label><input type="number" id="po-cost" value="150" required /></div></div><div class="modal-footer"><button type="submit" class="btn btn-primary">Post Stock-In</button></div></form>`, "modal-sm");
        $("po-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const sup = DB.suppliers.find((x) => x.id === Number($("po-sup").value)), br = DB.branches.find((x) => x.id === Number($("po-br").value)), prod = DB.products.find((x) => x.id === Number($("po-prod").value));
          const qty = Number($("po-qty").value || 0), cost = Number($("po-cost").value || 0), total = qty * cost;
          prod.stocks[br.id] = (prod.stocks[br.id] || 0) + qty; prod.cost_price = cost; sup.payable_balance += total;
          DB.purchases.unshift({ po_no: `PO-${Date.now().toString().slice(-6)}`, supplier_name: sup.name, branch_name: br.name, total, paid: 0, due: total, by: STATE.user.full_name, created_at: new Date().toISOString() });
          persistDB(); closeModal(); renderPurchasesTab(); renderPosGrid(); refreshAlerts(); showToast("Stock-in posted!");
        });
      });

      // =====================
      // TAB 6: BRANCHES & TRANSFERS
      // =====================
      function renderBranchesTab() {
        const activeProds = DB.products.filter((p) => p.is_active);
        if (!STATE.branchLimit) STATE.branchLimit = 50;
        const shownBr = activeProds.slice(0, STATE.branchLimit);
        const remBr = activeProds.length - shownBr.length;
        $("branch-matrix-head").innerHTML = `<tr><th>SKU</th><th>Medicine</th><th>Potency</th>${DB.branches.map((b) => `<th class="text-right">${esc(b.name)}</th>`).join("")}<th class="text-right">Total</th></tr>`;
        $("branch-matrix-body").innerHTML = shownBr.map((p) => `<tr><td>${esc(p.sku)}</td><td><strong>${esc(p.name)}</strong></td><td><span class="badge badge-potency">${esc(p.potency)}</span></td>${DB.branches.map((b) => `<td class="text-right">${fmtNum(p.stocks[b.id] || 0)}</td>`).join("")}<td class="text-right"><strong>${fmtNum(totalStock(p))}</strong></td></tr>`).join("") + (remBr > 0 ? `<tr><td colspan="${DB.branches.length + 4}" style="text-align:center;padding:10px;"><button type="button" id="branch-load-more-btn" class="btn btn-ghost btn-sm">Load More (${fmtNum(remBr)} remaining)</button></td></tr>` : "");
        const lmBr = $("branch-load-more-btn");
        if (lmBr) lmBr.addEventListener("click", () => { STATE.branchLimit += 50; renderBranchesTab(); });
        $("transfer-table-body").innerHTML = DB.transfers.length ? DB.transfers.map((t) => `<tr><td><strong>${esc(t.transfer_no)}</strong></td><td>${esc(fmtDate(t.created_at))}</td><td>${esc(t.product_name)}</td><td>${esc(t.from_name)}</td><td>${esc(t.to_name)}</td><td class="text-right">${fmtNum(t.qty)}</td><td>${esc(t.by)}</td><td>${esc(t.note)}</td></tr>`).join("") : `<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:16px;">No transfers yet.</td></tr>`;
      }
      $("branch-add-btn").addEventListener("click", () => {
        openModal(`<div class="modal-header"><h3>Add Branch</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div><form id="nb-form"><div class="form-group"><label>Branch Name *</label><input id="nb-name" required /></div><div class="modal-footer"><button type="submit" class="btn btn-primary">Create</button></div></form>`, "modal-sm");
        $("nb-form").addEventListener("submit", (e) => { e.preventDefault(); const id = DB.branches.length + 1; DB.branches.push({ id, name: $("nb-name").value.trim(), address: "", phone: "" }); DB.products.forEach((p) => { p.stocks[id] = 0; }); persistDB(); refreshBranchDropdown(); closeModal(); renderBranchesTab(); showToast("Branch added!"); });
      });
      $("transfer-new-btn").addEventListener("click", () => {
        const brOpts = DB.branches.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join("");
        const prodOpts = DB.products.filter((p) => p.is_active).slice(0, 300).map((p) => `<option value="${p.id}">${esc(p.name)} (${esc(p.potency)})</option>`).join("");
        openModal(`<div class="modal-header"><h3>Transfer Stock</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div><form id="trf-form"><div class="form-grid-2"><div class="form-group"><label>From</label><select id="tf-from">${brOpts}</select></div><div class="form-group"><label>To</label><select id="tf-to">${brOpts}</select></div></div><div class="form-grid-2"><div class="form-group"><label>Medicine</label><select id="tf-prod">${prodOpts}</select></div><div class="form-group"><label>Qty</label><input type="number" id="tf-qty" value="5" required /></div></div><div class="modal-footer"><button type="submit" class="btn btn-primary">Transfer</button></div></form>`, "modal-sm");
        if (DB.branches.length > 1) $("tf-to").selectedIndex = 1;
        $("trf-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const fId = Number($("tf-from").value), tId = Number($("tf-to").value), prod = DB.products.find((x) => x.id === Number($("tf-prod").value)), qty = Number($("tf-qty").value || 0);
          if (fId === tId || (prod.stocks[fId] || 0) < qty) { showToast("Invalid branch or insufficient stock.", true); return; }
          prod.stocks[fId] -= qty; prod.stocks[tId] = (prod.stocks[tId] || 0) + qty;
          DB.transfers.unshift({ transfer_no: `TRF-${Date.now().toString().slice(-6)}`, product_name: prod.name, from_name: DB.branches.find((b) => b.id === fId).name, to_name: DB.branches.find((b) => b.id === tId).name, qty, by: STATE.user.full_name, note: "", created_at: new Date().toISOString() });
          persistDB(); closeModal(); renderBranchesTab(); renderPosGrid(); showToast("Stock transferred!");
        });
      });

      // =====================
      // TAB 7: PATIENTS & CREDIT
      // =====================
      function renderCustomersTable() {
        const term = ($("cust-search").value || "").trim().toLowerCase();
        const canManage = ["admin", "manager"].includes(STATE.user.role);
        $("cust-table-body").innerHTML = DB.customers.filter((c) => !term || `${c.name} ${c.phone}`.toLowerCase().includes(term)).map((c) => `
          <tr>
            <td><strong>${esc(c.name)}</strong></td><td><span class="badge badge-potency">${esc(c.customer_type)}</span></td><td>${esc(c.phone || "-")}</td><td>${esc(c.address || "-")}</td>
            <td class="text-right">${fmtMoney(c.credit_limit)}</td><td class="text-right"><strong style="color:${c.credit_balance > 0 ? "var(--gold)" : "var(--primary)"};">${fmtMoney(c.credit_balance)}</strong></td>
            <td style="white-space:nowrap;">${canManage && c.credit_balance > 0 ? `<button class="btn btn-primary btn-sm cp-btn" data-id="${c.id}" type="button">Receive</button>` : ""} ${c.credit_balance > 0 ? `<button class="btn btn-wa btn-sm cwa-btn" data-id="${c.id}" type="button">WA</button>` : ""}</td>
          </tr>`).join("");
        $("cust-table-body").querySelectorAll(".cp-btn").forEach((b) => b.addEventListener("click", () => {
          const c = DB.customers.find((x) => x.id === Number(b.dataset.id));
          openModal(`<div class="modal-header"><h3>Receive from ${esc(c.name)}</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div><form id="cp-form"><div class="form-group"><label>Amount</label><input type="number" id="cp-amt" min="1" required value="${c.credit_balance}" /></div><div class="modal-footer"><button type="submit" class="btn btn-primary">Confirm</button></div></form>`, "modal-sm");
          $("cp-form").addEventListener("submit", (e) => { e.preventDefault(); c.credit_balance = Math.max(0, c.credit_balance - Number($("cp-amt").value || 0)); persistDB(); closeModal(); renderCustomersTable(); renderCustomerDropdown(); showToast("Payment received."); });
        }));
        $("cust-table-body").querySelectorAll(".cwa-btn").forEach((b) => b.addEventListener("click", () => {
          const c = DB.customers.find((x) => x.id === Number(b.dataset.id));
          openWhatsApp(c.phone, `Dear ${c.name}, reminder from *${DB.settings.store_name}* for balance *${fmtMoney(c.credit_balance)}*.`);
        }));
      }
      $("cust-search").addEventListener("input", renderCustomersTable);
      function openAddCustomerModal() {
        openModal(`<div class="modal-header"><h3>Add Patient / Client</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div><form id="nc-form"><div class="form-group"><label>Name *</label><input id="nc-name" required /></div><div class="form-grid-2"><div class="form-group"><label>Phone (WhatsApp)</label><input id="nc-phone" placeholder="+92 300 ..." /></div><div class="form-group"><label>Type</label><select id="nc-type"><option value="Regular_Patient">Regular Patient</option><option value="Clinic_Wholesale">Clinic / Wholesale</option><option value="Walk-in">Walk-in</option></select></div></div><div class="modal-footer"><button type="submit" class="btn btn-primary">Save</button></div></form>`, "modal-sm");
        $("nc-form").addEventListener("submit", (e) => { e.preventDefault(); DB.customers.push({ id: DB.customers.length + 1, name: $("nc-name").value.trim(), phone: $("nc-phone").value.trim(), customer_type: $("nc-type").value, address: "", credit_limit: 10000, credit_balance: 0 }); persistDB(); closeModal(); renderCustomersTable(); renderCustomerDropdown(); showToast("Client added!"); });
      }
      $("cust-add-btn").addEventListener("click", openAddCustomerModal);
      if ($("pos-quick-add-customer-btn")) $("pos-quick-add-customer-btn").addEventListener("click", openAddCustomerModal);

      // =====================
      // TAB 8: RECEIPT HISTORY & RETURNS
      // =====================
      function computeItemUnitRefund(sale, item) {
        const lineNet = Number(item.line_total || 0);
        const qty = Number(item.qty || 1);
        const itemsNetSum = (sale.items || []).reduce((acc, x) => acc + Number(x.line_total || 0), 0);
        const extraDisc = Number(sale.discount || 0);
        const shareOfExtraDisc = itemsNetSum > 0 ? (lineNet / itemsNetSum) * extraDisc : 0;
        const effectiveLine = Math.max(0, lineNet - shareOfExtraDisc);
        return qty > 0 ? effectiveLine / qty : 0;
      }

      function openPartialReturnModal(sale) {
        if (!sale || sale.status === "returned") return;
        const rowsHtml = (sale.items || []).map((it, idx) => {
          const sold = Number(it.qty || 0);
          const alreadyRet = Number(it.returned_qty || 0);
          const remaining = Math.max(0, +(sold - alreadyRet).toFixed(4));
          const unitRef = computeItemUnitRefund(sale, it);
          return `
            <tr>
              <td>
                <strong>${esc(it.product_name)}</strong>
                <div style="font-size:11px;color:var(--text-muted);">${esc(it.potency || "")} ${it.pack_size ? "• " + esc(it.pack_size) : ""}</div>
              </td>
              <td class="text-right">${fmtNum(sold)}</td>
              <td class="text-right" style="color:${alreadyRet > 0 ? "var(--gold)" : "var(--text-muted)"};">${fmtNum(alreadyRet)}</td>
              <td class="text-right"><strong>${fmtNum(remaining)}</strong></td>
              <td class="text-right">${fmtMoney(unitRef)}</td>
              <td style="width:125px;">
                ${remaining > 0 ? `
                  <div style="display:flex;gap:4px;align-items:center;">
                    <input type="number" class="ret-qty-inp" data-idx="${idx}" data-max="${remaining}" data-unit="${unitRef}" min="0" max="${remaining}" step="any" value="0" style="width:68px;text-align:center;padding:4px 6px;" />
                    <button type="button" class="btn btn-ghost btn-sm ret-max-one" data-idx="${idx}" data-max="${remaining}" title="Return full remaining qty" style="padding:4px 6px;font-size:11px;">All</button>
                  </div>
                ` : `<span class="badge badge-danger">Returned</span>`}
              </td>
            </tr>`;
        }).join("");

        openModal(`
          <div class="modal-header">
            <div>
              <h3>Partial / Item-Wise Return — ${esc(sale.invoice_no)}</h3>
              <div style="font-size:12px;color:var(--text-muted);">Select exact pack, bottle, or drop quantity to return. Only returned items will be restocked &amp; refunded.</div>
            </div>
            <button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;padding:8px 10px;background:var(--bg-elevated);border:1px solid var(--border);border-radius:8px;font-size:12.5px;">
            <span>Current Net Total: <strong style="color:var(--primary);">${fmtMoney(sale.grand_total)}</strong>${(sale.refunded_total || 0) > 0 ? ` (Already Refunded: <strong style="color:var(--gold);">${fmtMoney(sale.refunded_total)}</strong>)` : ""}</span>
            <button type="button" id="ret-select-all-btn" class="btn btn-danger btn-sm">Select All Remaining (Full Return)</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th class="text-right">Sold</th>
                  <th class="text-right">Returned</th>
                  <th class="text-right">Left</th>
                  <th class="text-right">Unit Refund</th>
                  <th>Return Qty</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
          <div class="form-group" style="margin-top:12px;">
            <label for="ret-reason-inp">Return Reason (Optional)</label>
            <input type="text" id="ret-reason-inp" placeholder="e.g. 1 bottle returned, potency changed, sealed pack returned" />
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding:10px 12px;background:rgba(239,68,68,0.10);border:1px solid rgba(239,68,68,0.35);border-radius:8px;margin-top:10px;">
            <div>
              <div style="font-size:11.5px;color:var(--text-muted);">Refund to Customer</div>
              <div id="ret-live-refund" style="font-size:18px;font-weight:800;color:#fca5a5;">${fmtMoney(0)}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11.5px;color:var(--text-muted);">Updated Receipt Net Total</div>
              <div id="ret-live-remaining" style="font-size:16px;font-weight:700;color:var(--primary);">${fmtMoney(sale.grand_total)}</div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" data-close-modal>Cancel</button>
            <button type="button" id="ret-confirm-btn" class="btn btn-danger">Confirm Return &amp; Restock</button>
          </div>
        `, "modal-lg");

        const recalcRefundPreview = () => {
          let totalRef = 0;
          document.querySelectorAll(".ret-qty-inp").forEach((inp) => {
            const max = Number(inp.dataset.max || 0);
            let q = Number(inp.value || 0);
            if (isNaN(q) || q < 0) q = 0;
            if (q > max) { q = max; inp.value = String(max); }
            totalRef += q * Number(inp.dataset.unit || 0);
          });
          totalRef = Math.min(Number(sale.grand_total || 0), +totalRef.toFixed(2));
          $("ret-live-refund").textContent = fmtMoney(totalRef);
          $("ret-live-remaining").textContent = fmtMoney(Math.max(0, +(Number(sale.grand_total || 0) - totalRef).toFixed(2)));
        };

        document.querySelectorAll(".ret-qty-inp").forEach((inp) => inp.addEventListener("input", recalcRefundPreview));
        document.querySelectorAll(".ret-max-one").forEach((btn) => btn.addEventListener("click", () => {
          const inp = document.querySelector(`.ret-qty-inp[data-idx="${btn.dataset.idx}"]`);
          if (inp) { inp.value = btn.dataset.max; recalcRefundPreview(); }
        }));
        $("ret-select-all-btn").addEventListener("click", () => {
          document.querySelectorAll(".ret-qty-inp").forEach((inp) => { inp.value = inp.dataset.max; });
          recalcRefundPreview();
        });

        $("ret-confirm-btn").addEventListener("click", () => {
          const returnedEntries = [];
          let refundTotal = 0;
          let returnedCost = 0;

          document.querySelectorAll(".ret-qty-inp").forEach((inp) => {
            const idx = Number(inp.dataset.idx);
            const max = Number(inp.dataset.max || 0);
            let q = Number(inp.value || 0);
            if (isNaN(q) || q <= 0) return;
            if (q > max) q = max;
            const it = sale.items[idx];
            if (!it) return;
            const unitRef = computeItemUnitRefund(sale, it);
            const lineRef = +(q * unitRef).toFixed(2);
            const lineCost = +(q * Number(it.cost_price || 0)).toFixed(2);

            it.returned_qty = +(Number(it.returned_qty || 0) + q).toFixed(4);
            const prod = DB.products.find((x) => x.id === it.product_id);
            if (prod) {
              prod.stocks[sale.branch_id] = +(Number(prod.stocks[sale.branch_id] || 0) + q).toFixed(4);
              prod._updated_at = new Date().toISOString();
            }
            refundTotal += lineRef;
            returnedCost += lineCost;
            returnedEntries.push({ product_id: it.product_id, product_name: it.product_name, qty: q, refund: lineRef });
          });

          if (!returnedEntries.length) {
            showToast("Enter return quantity for at least one item.", true);
            return;
          }

          refundTotal = Math.min(Number(sale.grand_total || 0), +refundTotal.toFixed(2));
          const allReturned = sale.items.every((it) => Number(it.qty || 0) - Number(it.returned_qty || 0) <= 0.0001);
          if (allReturned) refundTotal = +Number(sale.grand_total || 0).toFixed(2);

          sale.refunded_total = +(Number(sale.refunded_total || 0) + refundTotal).toFixed(2);
          sale.grand_total = Math.max(0, +(Number(sale.grand_total || 0) - refundTotal).toFixed(2));
          sale.total_cost = Math.max(0, +(Number(sale.total_cost || 0) - returnedCost).toFixed(2));
          if (sale.due_amount != null && sale.due_amount > 0) {
            const creditReduce = Math.min(Number(sale.due_amount), refundTotal);
            sale.due_amount = Math.max(0, +(Number(sale.due_amount) - creditReduce).toFixed(2));
            if (sale.customer_id) {
              const cust = DB.customers.find((c) => c.id === sale.customer_id);
              if (cust) cust.credit_balance = Math.max(0, +(Number(cust.credit_balance || 0) - creditReduce).toFixed(2));
            }
          }
          sale.status = allReturned ? "returned" : "partial_return";
          sale.returned_at = new Date().toISOString();
          sale._updated_at = sale.returned_at;
          sale.returns = Array.isArray(sale.returns) ? sale.returns : [];
          const reason = ($("ret-reason-inp")?.value || "").trim();
          sale.returns.push({
            at: sale.returned_at,
            by: STATE.user?.username || "admin",
            reason,
            refund: refundTotal,
            items: returnedEntries,
          });

          const summaryDesc = returnedEntries.map((r) => `${r.product_name} x${fmtNum(r.qty)}`).join(", ");
          addAudit(allReturned ? "SALE_RETURN" : "PARTIAL_RETURN", `${sale.invoice_no}: ${summaryDesc} | Refund ${fmtMoney(refundTotal)}${reason ? " (" + reason + ")" : ""}`);
          persistDB();
          closeModal();
          renderSalesTab();
          renderPosGrid();
          refreshAlerts();
          showToast(allReturned ? `Full receipt returned! Refund: ${fmtMoney(refundTotal)}` : `Partial return saved! Refund: ${fmtMoney(refundTotal)} & stock restored.`);
        });
      }

      function renderSalesTab() {
        const canRet = ["admin", "manager"].includes(STATE.user.role);
        $("sales-table-body").innerHTML = DB.sales.map((s) => {
          const br = DB.branches.find((b) => b.id === s.branch_id)?.name || "-";
          const cName = s.customer_name || DB.customers.find((c) => c.id === s.customer_id)?.name || "Walk-in";
          const cPhone = s.customer_phone || "";
          const badgeClass = s.status === "returned" ? "badge-danger" : (s.status === "partial_return" ? "badge-low" : "badge-ok");
          const statusLabel = s.status === "partial_return" ? "partial return" : s.status;
          const refSub = (s.refunded_total || 0) > 0 ? `<div style="font-size:10.5px;color:#fca5a5;">Refunded: ${fmtMoney(s.refunded_total)}</div>` : "";
          return `
            <tr>
              <td><strong>${esc(s.invoice_no)}</strong></td><td>${esc(fmtDate(s.created_at))}</td><td>${esc(br)}</td>
              <td><strong>${esc(cName)}</strong><div style="font-size:11px;color:var(--text-muted);">${esc(cPhone)}</div></td>
              <td>${esc(s.payment_method)}</td>
              <td class="text-right" style="color:var(--gold);">${fmtMoney((s.item_discount_total || 0) + (s.discount || 0))}</td>
              <td class="text-right"><strong>${fmtMoney(s.grand_total)}</strong>${refSub}</td>
              <td><span class="badge ${badgeClass}">${esc(statusLabel)}</span></td>
              <td style="white-space:nowrap;">
                <button class="btn btn-wa btn-sm s-pr" data-id="${s.id}" type="button">Receipt / WA</button>
                ${canRet && s.status !== "returned" ? `<button class="btn btn-danger btn-sm s-ret" data-id="${s.id}" type="button">Return Item</button>` : ""}
              </td>
            </tr>`;
        }).join("");
        $("sales-table-body").querySelectorAll(".s-pr").forEach((b) => b.addEventListener("click", () => openReceiptModal(DB.sales.find((x) => x.id === Number(b.dataset.id)))));
        $("sales-table-body").querySelectorAll(".s-ret").forEach((b) => b.addEventListener("click", () => {
          const sale = DB.sales.find((x) => x.id === Number(b.dataset.id));
          openPartialReturnModal(sale);
        }));
      }

      // =====================
      // TAB 9: REPORTS
      // =====================
      function renderReportsTab() {
        const completed = DB.sales.filter((s) => s.status === "completed" || s.status === "partial_return");
        const rev = completed.reduce((a, s) => a + s.grand_total, 0);
        const cost = completed.reduce((a, s) => a + s.total_cost, 0);
        const expTotal = DB.expenses.reduce((a, e) => a + e.amount, 0);
        const net = rev - cost - expTotal;
        const recv = DB.customers.reduce((a, c) => a + c.credit_balance, 0);
        const pay = DB.suppliers.reduce((a, s) => a + s.payable_balance, 0);
        let lowC = 0, slowC = 0, expC = 0;
        DB.products.filter((p) => p.is_active).forEach((p) => { const f = productFlags(p); if (f.isOut || f.isLow) lowC++; if (f.isSlow) slowC++; if (f.expiryStatus !== "ok") expC++; });

        $("report-kpis").innerHTML = [
          { l: "Total Revenue", v: fmtMoney(rev), c: "kpi-green" },
          { l: "Net Profit", v: fmtMoney(net), c: net >= 0 ? "kpi-cyan" : "kpi-red" },
          { l: "Customer Receivable", v: fmtMoney(recv), c: "kpi-gold" },
          { l: "Supplier Payable", v: fmtMoney(pay), c: "kpi-gold" },
          { l: "Low / Out Stock", v: lowC, c: "kpi-red" },
          { l: "Slow-Moving", v: slowC, c: "kpi-gold" },
          { l: "Expiring / Expired", v: expC, c: "kpi-red" },
        ].map((k) => `<div class="kpi-card"><div class="kpi-label">${k.l}</div><div class="kpi-value ${k.c}">${k.v}</div></div>`).join("");

        renderProductSalesReport();
        renderSlowMovingTable();

        const expRows = DB.products.filter((p) => p.is_active && p.expiry_date).map((p) => ({ p, f: productFlags(p) })).filter((x) => x.f.expiryStatus !== "ok");
        const expShown = expRows.slice(0, 50);
        const expRem = expRows.length - expShown.length;
        $("rep-expiry-body").innerHTML = expShown.length ? expShown.map(({ p, f }) => `<tr><td>${esc(p.sku)}</td><td><strong>${esc(p.name)}</strong></td><td><span class="badge badge-potency">${esc(p.potency)}</span></td><td>${esc(p.batch_no)}</td><td>${esc(p.rack_location)}</td><td class="text-right">${fmtNum(totalStock(p))}</td><td>${esc(p.expiry_date)}</td><td class="text-right">${f.daysToExp}</td><td><span class="badge ${f.daysToExp < 0 ? "badge-danger" : "badge-low"}">${f.daysToExp < 0 ? "Expired" : "Near Expiry"}</span></td></tr>`).join("") + (expRem > 0 ? `<tr><td colspan="9" style="text-align:center;color:var(--text-muted);padding:10px;">Showing first 50 of ${fmtNum(expRows.length)} items</td></tr>` : "") : `<tr><td colspan="9" style="text-align:center;color:var(--text-muted);padding:14px;">No expiring batches.</td></tr>`;

        $("exp-table-body").innerHTML = DB.expenses.map((e, i) => `<tr><td>${esc(fmtDate(e.created_at))}</td><td>${esc(e.category)}</td><td>${esc(e.note)}</td><td class="text-right">${fmtMoney(e.amount)}</td><td><button class="btn btn-danger btn-sm exp-rm" data-idx="${i}" type="button">✕</button></td></tr>`).join("");
        $("exp-table-body").querySelectorAll(".exp-rm").forEach((b) => b.addEventListener("click", () => { DB.expenses.splice(Number(b.dataset.idx), 1); persistDB(); renderReportsTab(); }));
        $("audit-table-body").innerHTML = DB.auditLogs.map((a) => `<tr><td style="white-space:nowrap;">${esc(fmtDate(a.created_at))}</td><td><strong>${esc(a.actor)}</strong></td><td><span class="badge badge-potency">${esc(a.action)}</span></td><td>${esc(a.details)}</td></tr>`).join("");
      }

      function renderProductSalesReport() {
        const term = ($("rep-prod-search").value || "").trim().toLowerCase();
        const agg = {};
        DB.sales.filter((s) => s.status === "completed" || s.status === "partial_return").forEach((s) => s.items.forEach((it) => {
          const netQty = Math.max(0, Number(it.qty || 0) - Number(it.returned_qty || 0));
          if (netQty <= 0) return;
          if (term && !`${it.product_name} ${it.potency}`.toLowerCase().includes(term)) return;
          if (!agg[it.product_id]) agg[it.product_id] = { name: it.product_name, potency: it.potency, brand: it.brand || "-", qty: 0, sales: 0, cost: 0 };
          const ratio = Number(it.qty || 0) > 0 ? netQty / Number(it.qty) : 0;
          agg[it.product_id].qty += netQty;
          agg[it.product_id].sales += Number(it.line_total || 0) * ratio;
          agg[it.product_id].cost += Number(it.cost_price || 0) * netQty;
        }));
        const rows = Object.values(agg);
        const ts = rows.reduce((a, r) => a + r.sales, 0), tc = rows.reduce((a, r) => a + r.cost, 0);
        $("rep-prod-totals").innerHTML = `<span>Net Sales: <strong style="color:var(--primary);">${fmtMoney(ts)}</strong></span><span>Cost: <strong>${fmtMoney(tc)}</strong></span><span>Profit: <strong style="color:var(--accent);">${fmtMoney(ts - tc)}</strong></span>`;
        $("rep-prod-body").innerHTML = rows.length ? rows.map((r) => { const p = r.sales - r.cost; return `<tr><td><strong>${esc(r.name)}</strong></td><td><span class="badge badge-potency">${esc(r.potency)}</span></td><td>${esc(r.brand)}</td><td class="text-right">${fmtNum(r.qty)}</td><td class="text-right">${fmtMoney(r.sales)}</td><td class="text-right">${fmtMoney(r.cost)}</td><td class="text-right"><strong style="color:var(--primary);">${fmtMoney(p)}</strong></td><td class="text-right">${r.sales > 0 ? ((p / r.sales) * 100).toFixed(1) : "0.0"}%</td></tr>`; }).join("") : `<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:14px;">No sales yet.</td></tr>`;
      }
      $("rep-prod-run-btn").addEventListener("click", renderProductSalesReport);

      function renderSlowMovingTable() {
        const rows = []; let tied = 0;
        DB.products.filter((p) => p.is_active && totalStock(p) > 0).forEach((p) => {
          const f = productFlags(p);
          if (STATE.slowFilter === "never") { if (p.last_sold_at) return; }
          else { const th = STATE.slowFilter === "default" ? f.slowWin : Number(STATE.slowFilter); if (p.last_sold_at && f.daysSinceSale < th) return; }
          const v = totalStock(p) * p.cost_price; tied += v; rows.push({ p, days: f.daysSinceSale, val: v });
        });
        const slowShown = rows.slice(0, 50);
        const slowRem = rows.length - slowShown.length;
        $("slow-summary-line").textContent = `${fmtNum(rows.length)} slow-moving items | Tied-Up Value: ${fmtMoney(tied)}`;
        $("rep-slow-body").innerHTML = slowShown.length ? slowShown.map(({ p, days, val }) => `<tr><td>${esc(p.sku)}</td><td><strong>${esc(p.name)}</strong></td><td><span class="badge badge-potency">${esc(p.potency)}</span></td><td>${esc(p.rack_location)}</td><td class="text-right">${fmtNum(totalStock(p))}</td><td class="text-right"><span class="badge badge-slow">${days == null ? "Never Sold" : days + "d"}</span></td><td class="text-right">${fmtMoney(val)}</td><td>${esc(p.expiry_date || "-")}</td></tr>`).join("") + (slowRem > 0 ? `<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:10px;">Showing first 50 of ${fmtNum(rows.length)} slow-moving items</td></tr>` : "") : `<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:14px;">None.</td></tr>`;
      }
      $("slow-filter-pills").addEventListener("click", (e) => {
        const p = e.target.closest(".pill"); if (!p) return;
        document.querySelectorAll("#slow-filter-pills .pill").forEach((x) => x.classList.remove("active"));
        p.classList.add("active"); STATE.slowFilter = p.dataset.slow; renderSlowMovingTable();
      });
      $("expense-form").addEventListener("submit", (e) => { e.preventDefault(); DB.expenses.unshift({ id: Date.now(), category: $("exp-category").value, amount: Number($("exp-amount").value), note: $("exp-note").value.trim(), created_at: new Date().toISOString() }); $("exp-amount").value = ""; $("exp-note").value = ""; persistDB(); renderReportsTab(); showToast("Expense saved."); });
      $("wa-daily-summary-btn").addEventListener("click", () => { const rev = DB.sales.filter((s) => s.status === "completed" || s.status === "partial_return").reduce((a, s) => a + s.grand_total, 0); openWhatsApp($("owner-wa-number").value.trim(), `*${DB.settings.store_name}* — Daily Summary\nRevenue: ${fmtMoney(rev)}\nReceipts: ${DB.sales.length}`); });
      $("wa-product-report-btn").addEventListener("click", () => openWhatsApp($("owner-wa-number").value.trim(), `*${DB.settings.store_name}* — Product Profit Report from Nexora POS.`));
      $("export-csv-btn").addEventListener("click", () => {
        const lines = ["SKU,Company,Medicine,Category,Potency,Packing,Rack,Stock,Cost,SalePrice,DiscountPct"];
        DB.products.filter((p) => p.is_active).forEach((p) => lines.push(`"${p.sku}","${p.brand}","${p.name}","${p.category}","${p.potency}","${p.pack_size}","${p.rack_location}",${totalStock(p)},${p.cost_price},${p.sale_price},${p.discount_pct || 0}`));
        const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `NexoraPOS_Stock_${todayIso(0)}.csv`; a.click(); URL.revokeObjectURL(url); showToast("CSV report downloaded!");
      });

      // =====================
      // TAB 10: STORE, CLOUD BACKUP & STAFF
      // =====================
      function renderSettingsTab() {
        const s = DB.settings;
        $("set-store-name").value = s.store_name; $("set-tagline").value = s.tagline; $("set-license-no").value = s.license_no;
        $("set-address").value = s.address; $("set-phone").value = s.phone; $("set-email").value = s.email;
        $("set-currency").value = s.currency_symbol; $("set-tax").value = s.default_tax_rate; $("set-low-stock").value = s.low_stock_default;
        $("set-expiry-days").value = s.near_expiry_days; $("set-slow-days").value = s.slow_stock_days; $("set-footer").value = s.receipt_footer;

        $("staff-table-body").innerHTML = DB.users.map((u) => `
          <tr>
            <td><strong>${esc(u.username)}</strong></td><td>${esc(u.full_name)}</td><td><span class="badge badge-potency">${esc(u.role)}</span></td>
            <td>${esc(DB.branches.find((b) => b.id === u.branch_id)?.name || "-")}</td>
            <td><span class="badge ${u.is_active ? "badge-ok" : "badge-danger"}">${u.is_active ? "Active" : "Disabled"}</span></td>
            <td>${u.id === STATE.user.id ? '<span style="font-size:11px;color:var(--text-muted);">Current Admin</span>' : `<button class="btn btn-ghost btn-sm stf-tog" data-id="${u.id}" type="button">${u.is_active ? "Disable" : "Enable"}</button>`}</td>
          </tr>`).join("");
        $("staff-table-body").querySelectorAll(".stf-tog").forEach((b) => b.addEventListener("click", () => { const u = DB.users.find((x) => x.id === Number(b.dataset.id)); if (u) { u.is_active = !u.is_active; persistDB(); renderSettingsTab(); } }));
      }

      $("settings-form").addEventListener("submit", (e) => {
        e.preventDefault();
        Object.assign(DB.settings, {
          store_name: $("set-store-name").value.trim(), tagline: $("set-tagline").value.trim(), license_no: $("set-license-no").value.trim(),
          address: $("set-address").value.trim(), phone: $("set-phone").value.trim(), email: $("set-email").value.trim(),
          currency_symbol: $("set-currency").value.trim() || "Rs.", default_tax_rate: Number($("set-tax").value || 0),
          low_stock_default: Number($("set-low-stock").value || 10), near_expiry_days: Number($("set-expiry-days").value || 60),
          slow_stock_days: Number($("set-slow-days").value || 45), receipt_footer: $("set-footer").value.trim(),
        });
        persistDB(); applyBranding(); refreshAlerts(); showToast("Store profile updated live!");
      });

      $("backup-download-btn").addEventListener("click", () => {
        const blob = new Blob([JSON.stringify(DB, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `NexoraPOS_Full_Backup_${todayIso(0)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        addAudit("FULL_BACKUP", "Downloaded full JSON backup for device recovery.");
        showToast("Full backup downloaded! Keep it safe for new mobile recovery.");
      });

      $("backup-restore-btn").addEventListener("click", () => $("backup-restore-file").click());
      $("backup-restore-file").addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || ""));
            if (!parsed.settings || !Array.isArray(parsed.products)) throw new Error("Invalid backup file.");
            DB = parsed;
            persistDB();
            applyBranding();
            refreshBranchDropdown();
            populatePosFilters();
            renderPosGrid();
            refreshAlerts();
            renderSettingsTab();
            showToast("All stock, receipts & settings restored successfully!");
          } catch (err) {
            showToast("Backup restore failed: invalid JSON file.", true);
          }
          $("backup-restore-file").value = "";
        };
        reader.readAsText(file);
      });

      if ($("reset-demo-btn")) $("reset-demo-btn").addEventListener("click", () => {
        DB = buildDefaultDB();
        persistDB();
        STATE.cart = [];
        applyBranding();
        refreshBranchDropdown();
        populatePosFilters();
        renderPosGrid();
        renderCart();
        refreshAlerts();
        renderSettingsTab();
        showToast("Demo data reset to defaults.");
      });

      $("staff-add-btn").addEventListener("click", () => {
        const brOpts = DB.branches.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join("");
        openModal(`<div class="modal-header"><h3>Add Staff</h3><button class="btn btn-ghost btn-sm" data-close-modal type="button">✕</button></div><form id="stf-form"><div class="form-group"><label>Username *</label><input id="stf-u" required /></div><div class="form-group"><label>Full Name *</label><input id="stf-n" required /></div><div class="form-group"><label>Password *</label><input type="password" id="stf-p" required minlength="4" /></div><div class="form-grid-2"><div class="form-group"><label>Role</label><select id="stf-r"><option value="cashier">Cashier</option><option value="manager">Manager</option><option value="admin">Admin</option></select></div><div class="form-group"><label>Branch</label><select id="stf-b">${brOpts}</select></div></div><div class="modal-footer"><button type="submit" class="btn btn-primary">Create</button></div></form>`, "modal-sm");
        $("stf-form").addEventListener("submit", (e) => { e.preventDefault(); DB.users.push({ id: DB.users.length + 1, username: $("stf-u").value.trim(), full_name: $("stf-n").value.trim(), password_hash: hashStaffPassword($("stf-p").value), role: $("stf-r").value, branch_id: Number($("stf-b").value), is_active: true, _updated_at: new Date().toISOString() }); persistDB(); closeModal(); renderSettingsTab(); showToast("Staff added!"); });
      });

      // BOOTSTRAP
      applyBranding();
      applyRBAC();
      refreshBranchDropdown();
      populatePosFilters();
      refreshAlerts();
      renderCustomerDropdown();
      renderPosGrid();
      renderCart();
    

      let _activeTabName = "pos";
      const _coreSwitchTab = switchTab;
      switchTab = function (name) {
        _activeTabName = name;
        _coreSwitchTab(name);
        if (typeof window._onNexoraTabSwitched === "function") {
          window._onNexoraTabSwitched(name);
        }
      };

      const _coreRecalcTotals = recalcTotals;
      recalcTotals = function () {
        const res = _coreRecalcTotals();
        if (typeof window._onNexoraTotalsRecalc === "function") {
          window._onNexoraTotalsRecalc(res);
        }
        return res;
      };

      window.NEXORA_APP = {
        $,
        STORAGE_KEY,
        STATE,
        getDB: () => DB,
        setDB: (newDB) => {
          DB = newDB;
          migrateUserPasswords(DB);
          _rawPersistDB();
        },
        rawPersistDB: _rawPersistDB,
        persistDB: () => persistDB(),
        getActiveTab: () => _activeTabName,
        switchTab: (name) => switchTab(name),
        recalcTotals: () => recalcTotals(),
        fmtMoney,
        showToast,
        applyBranding,
        refreshBranchDropdown,
        refreshAlerts,
        migrateUserPasswords,
        hashStaffPassword,
        verifyStaffPassword,
        rerenderActiveTab: () => {
          try {
            if (_activeTabName === "pos") { populatePosFilters(); renderPosGrid(); }
            else if (_activeTabName === "inventory") renderInventoryTable();
            else if (_activeTabName === "master") renderMasterSetup();
            else if (_activeTabName === "prescriptions") renderPrescriptionsTable();
            else if (_activeTabName === "purchases") renderPurchasesTab();
            else if (_activeTabName === "branches") renderBranchesTab();
            else if (_activeTabName === "customers") { renderCustomersTable(); renderCustomerDropdown(); }
            else if (_activeTabName === "sales") renderSalesTab();
            else if (_activeTabName === "reports") renderReportsTab();
            else if (_activeTabName === "settings") renderSettingsTab();
          } catch (_) {}
        },
      };

})();

window.addEventListener("beforeunload", () => { if (typeof window._flushLocalPersist === "function") window._flushLocalPersist(); });
window.addEventListener("pagehide", () => { if (typeof window._flushLocalPersist === "function") window._flushLocalPersist(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && typeof window._flushLocalPersist === "function") window._flushLocalPersist(); });
