/* =========================================================================
   ui.js : kerangka aplikasi, tema dan bahasa, komponen bersama (toast, modal, drawer, grafik)
   ========================================================================= */
"use strict";

const NAV = [
  { id: "ringkasan", icon: "layout-dashboard", label: () => L("Ringkasan", "Overview"), title: () => L("Ringkasan operasional", "Operations overview"), sub: () => L(`Fase ${it("pilot")} · 6 kandang mitra aktif`, "Pilot phase · 6 partner houses live") },
  { id: "peta", icon: "map", label: () => L("Peta unit", "Unit map"), sub: () => L("Lokasi kandang mitra, gudang biomassa, dan rute pengiriman", "Partner houses, biomass warehouse and delivery routes") },
  { id: "notifikasi", icon: "bell", label: () => L("Notifikasi", "Alerts"), title: () => L("Pusat notifikasi", "Alert center"), sub: () => L("Peringatan otomatis dan tiket teknisi", "Automatic alerts and technician tickets") },
  { id: "logistik", icon: "truck", label: () => L("Logistik biomassa", "Biomass logistics"), sub: () => L(`Stok gudang, prakiraan ${it("hopper")}, dan jadwal kirim`, "Warehouse stock, hopper forecast and delivery schedule") },
  { id: "laporan", icon: "chart-column", label: () => L("Laporan dan dampak", "Reports and impact"), sub: () => L("Kinerja layanan, energi, dan estimasi dampak lingkungan", "Service performance, energy and estimated environmental impact") },
  { id: "mitra", icon: "handshake", label: () => L("Mitra dan tagihan", "Partners and billing"), sub: () => L(`Model ${it("Heat-as-a-Service")}, dibayar per siklus ${it("brooding")}`, "Heat-as-a-Service, paid per brooding cycle") },
  { id: "whatsapp", icon: "message-circle", label: () => L("WhatsApp peternak", "Farmer WhatsApp"), sub: () => L("Simulasi bot notifikasi di HP peternak dan anak kandang", "Simulated alert bot on the farmer's phone") },
  { id: "pengaturan", icon: "settings", label: () => L("Pengaturan", "Settings"), sub: () => L("Ambang batas, rentang suhu, dan saluran notifikasi", "Thresholds, temperature ranges and alert channels") },
];
const navTitle = (n) => (n.title ? n.title() : n.label());
const courierName = (c) => (typeof c === "number" ? COURIERS[c]() : c);

/** Pindah halaman. Jika hash sama dengan yang aktif, browser tidak memicu hashchange, jadi rute dipanggil langsung. */
function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }

/* ---------------------------------------------------------- TEMA DAN BAHASA */
function applyTheme() {
  const dark = UI.theme === "dark";
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.lang = LANG;
  if (window.Chart) { Chart.defaults.color = CT().tick; Chart.defaults.font.family = "Inter, system-ui, sans-serif"; Chart.defaults.font.size = 12.5; }
}
/** Warna grafik mengikuti tema aktif. */
function CT() {
  const d = UI.theme === "dark";
  return {
    tick: d ? "#A3AFC2" : "#5B677A", grid: d ? "#24314B" : "#EEF2F6", axis: d ? "#34445F" : "#CBD5E1",
    tip: d ? "#26344F" : "#0F172A", cross: d ? "rgba(238,242,247,.3)" : "rgba(15,23,42,.25)",
    temp: d ? "#FB923C" : "#EA580C", pointRing: d ? "#111A2E" : "#FFFFFF", line: d ? "#5EE38F" : "#0F5132",
    area: d ? "rgba(94,227,143,.12)" : "rgba(15,81,50,.08)", safe: d ? "#7C8BA3" : "#94A3B8",
    ideal: d ? "rgba(34,197,94,.16)" : "rgba(22,163,74,.10)", bar: d ? "#22C55E" : "#16A34A",
    ups: d ? "rgba(245,158,11,.16)" : "rgba(245,158,11,.14)", upsTxt: d ? "#FCD34D" : "#92400E",
    cut: d ? "rgba(248,113,113,.16)" : "rgba(220,38,38,.10)", cutTxt: d ? "#FCA5A5" : "#991B1B",
    off: d ? "rgba(148,163,184,.14)" : "rgba(100,116,139,.12)", offTxt: d ? "#CBD5E1" : "#334155",
  };
}
function setLang(l) { if (l === LANG) return; LANG = UI.lang = l; saveUI(); rerender(); }
function setTheme(t) { if (t === UI.theme) return; UI.theme = t; saveUI(); rerender(); }
/** Gambar ulang seluruh tampilan, lalu buka lagi drawer yang sedang terbuka. */
function rerender() {
  const d = drawer ? { id: drawer.id, tab: drawer.tab } : null;
  closeModal(); closeDrawer();
  if (current && current.unmount) current.unmount();
  current = null;
  applyTheme(); renderShell(); bindShell(); route();
  if (d) openUnit(d.id, d.tab);
}
const prefControls = (cls = "") => `
  <div class="seg ${cls}" role="group" aria-label="${L("Bahasa", "Language")}">
    <button data-action="lang" data-v="id" aria-pressed="${LANG === "id"}">ID</button><button data-action="lang" data-v="en" aria-pressed="${LANG === "en"}">EN</button>
  </div>
  <button class="icon-btn" data-action="theme" aria-label="${UI.theme === "dark" ? L("Mode terang", "Light mode") : L("Mode malam", "Dark mode")}" title="${UI.theme === "dark" ? L("Mode terang", "Light mode") : L("Mode malam", "Dark mode")}">${ic(UI.theme === "dark" ? "sun" : "moon", "w-5 h-5")}</button>`;

/* ---------------------------------------------------------- LAYOUT */
function renderShell() {
  $("#app").innerHTML = `
  <div class="flex h-dvh overflow-hidden">
    <aside id="sidebar" class="fixed inset-y-0 left-0 z-40 w-[256px] -translate-x-full lg:translate-x-0 lg:static bg-surface border-r border-line flex flex-col drawer-panel">
      <div class="h-16 flex items-center gap-2.5 px-5 border-b border-line flex-none">
        ${logoMark(30)}
        <div class="leading-tight">
          <div class="text-[20px] font-extrabold tracking-tight text-brand">Kalora</div>
          <div class="text-[12px] font-semibold text-faint"><i>Heat-as-a-Service</i></div>
        </div>
      </div>
      <nav class="flex-1 overflow-y-auto p-3 space-y-1" aria-label="${L("Menu utama", "Main menu")}">
        ${NAV.map((n) => `
          <a href="#/${n.id}" class="nav-item" data-nav="${n.id}">
            ${ic(n.icon, "w-5 h-5")}<span class="flex-1">${n.label()}</span>
            <span data-badge="${n.id}" class="hidden"></span>
          </a>`).join("")}
      </nav>
      <div class="p-4 border-t border-line flex-none">
        <button class="btn btn-outline btn-sm w-full mt-3" data-action="guide">${ic("compass", "w-4 h-4")}${L("Panduan demo", "Demo guide")}</button>
      </div>
    </aside>
    <div id="backdrop" class="fixed inset-0 z-30 bg-slate-950/50 hidden lg:hidden"></div>

    <div class="flex-1 min-w-0 flex flex-col">
      <header id="topbar" class="h-16 flex-none bg-surface border-b border-line flex items-center gap-2 sm:gap-3 px-3 sm:px-5">
        <button class="icon-btn lg:hidden" data-action="menu" aria-label="${L("Buka menu", "Open menu")}">${ic("menu", "w-5 h-5")}</button>
        <div class="min-w-0 flex-1">
          <h1 id="page-title" class="text-[17px] sm:text-[18px] font-bold text-ink truncate"></h1>
          <p id="page-sub" class="hidden sm:block text-[13px] text-faint truncate"></p>
        </div>
        <div class="relative hidden md:block w-[230px] xl:w-[270px]">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-faint">${ic("search", "w-4 h-4")}</span>
          <input id="search" class="field pl-9 pr-14" placeholder="${L("Cari unit, mitra, kota", "Search unit, partner, city")}" autocomplete="off">
          <kbd class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px] font-semibold text-faint border border-line rounded px-1.5">Ctrl K</kbd>
          <div id="search-results" class="hidden absolute z-50 mt-1.5 w-full card shadow-lg overflow-hidden"></div>
        </div>
        <div class="hidden sm:flex items-center gap-1.5 rounded-lg bg-muted pl-1 pr-3 py-1">
          <button class="icon-btn w-8 h-8 hover:bg-surface" data-action="toggle-run" aria-label="${L("Jeda atau lanjutkan simulasi", "Pause or resume simulation")}" id="run-btn"></button>
          <div class="leading-tight">
            <div class="text-[14px] font-bold tnum text-ink" id="sim-clock"></div>
            <div class="text-[12px] font-semibold text-faint" id="sim-speed"></div>
          </div>
        </div>
        <div class="hidden sm:flex items-center gap-1">${prefControls()}</div>
        <button class="btn btn-heat px-2.5 sm:px-3.5" data-action="scenario">${ic("flask-conical", "w-4 h-4")}<span class="hidden xl:inline">${L("Skenario demo", "Demo scenarios")}</span></button>
        <div class="relative">
          <button class="icon-btn relative" data-action="bell" aria-label="${L("Notifikasi", "Alerts")}">${ic("bell", "w-5 h-5")}<span id="bell-badge" class="hidden absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[12px] font-bold place-items-center ring-2 ring-surface"></span></button>
          <div id="bell-pop" class="hidden absolute right-0 z-50 mt-2 w-[380px] max-w-[calc(100vw-24px)] card shadow-xl overflow-hidden"></div>
        </div>
        <div class="relative">
          <button class="w-9 h-9 rounded-full bg-night text-white text-[13px] font-bold" data-action="user" aria-label="${L("Menu pengguna", "User menu")}">TO</button>
          <div id="user-pop" class="hidden absolute right-0 z-50 mt-2 w-[260px] card shadow-xl p-1.5">
            <div class="px-3 py-2 border-b border-line mb-1">
              <div class="text-[14px] font-semibold">${L("Tim operasional", "Operations team")}</div><div class="text-[13px] text-faint">ops@kalora (${L("akun demo", "demo account")})</div>
            </div>
            <div class="sm:hidden flex items-center justify-between gap-2 px-3 py-2 border-b border-line mb-1">${prefControls()}</div>
            <button class="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[14px] hover:bg-muted" data-action="guide">${ic("compass")}${L("Panduan demo", "Demo guide")}</button>
            <button class="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[14px] hover:bg-muted" data-action="fullscreen">${ic("maximize")}${L("Layar penuh untuk presentasi", "Full screen for presenting")}</button>
            <a href="#/pengaturan" class="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[14px] hover:bg-muted">${ic("settings")}${L("Pengaturan", "Settings")}</a>
            <button class="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[14px] t-red hover:bg-muted" data-action="reset">${ic("rotate-ccw")}${L("Reset data demo", "Reset demo data")}</button>
          </div>
        </div>
      </header>
      <div id="demo-banner" class="flex-none flex items-center gap-2 soft-amber t-amber border-b border-line px-4 py-2 text-[13px]">
        ${ic("info", "w-4 h-4")}<span data-info-html="${esc(L("Ilustrasi konsep antarmuka dengan data simulasi, bukan data lapangan. Tekan <b>Skenario demo</b> untuk memicu kejadian.", "Interface concept with simulated data, not field data. Press <b>Demo scenarios</b> to trigger an event."))}">${L("Data simulasi", "Simulated data")}</span>
      </div>
      <main id="page" class="flex-1 overflow-y-auto"></main>
    </div>
  </div>
  <div id="drawer-root"></div><div id="modal-root"></div>
  <div id="toast-root" class="fixed bottom-4 right-4 z-[80] flex flex-col gap-2 items-end w-[min(400px,calc(100vw-32px))]"></div>`;
}

function updateChrome() {
  if (!$("#sim-clock")) return;
  $("#sim-clock").textContent = `${hhmm(S.now)} WIB`;
  $("#sim-speed").textContent = S.running ? `${L("Simulasi", "Simulation")} ${S.settings.speed}×` : L("Dijeda", "Paused");
  $("#run-btn").innerHTML = S.running ? ic("pause", "w-4 h-4") : ic("play", "w-4 h-4");
  const unread = S.alerts.filter((a) => !a.read).length;
  const bb = $("#bell-badge");
  bb.textContent = unread > 9 ? "9+" : unread; bb.classList.toggle("hidden", !unread); bb.classList.toggle("grid", !!unread);
  setBadge("notifikasi", unread, "bg-red-600 text-white");
  const waU = Object.values(S.waUnread).reduce((a, b) => a + b, 0);
  setBadge("whatsapp", waU, "bg-[#25D366] text-white");
  const needLog = S.units.filter((u) => u.hopper < S.settings.hopperWarn && !S.deliveries.some((d) => d.unit === u.id && d.status !== "selesai")).length;
  setBadge("logistik", needLog, "bg-orange-500 text-white");
  if (!$("#bell-pop").classList.contains("hidden")) renderBellPop();
}
function setBadge(id, n, cls) {
  const el = $(`[data-badge="${id}"]`); if (!el) return;
  el.className = `${n ? "grid" : "hidden"} min-w-[22px] h-[22px] px-1.5 rounded-full text-[12px] font-bold place-items-center ${cls}`;
  el.textContent = n > 9 ? "9+" : n;
}

/* ---------------------------------------------------------- TOAST */
function toast(text, { tone = "dark", icon = "check", action, actionLabel, ms = 4500 } = {}) {
  const tones = { dark: "bg-slate-900 text-white dark:bg-slate-700", red: "bg-red-600 text-white", wa: "bg-[#075E54] text-white", amber: "bg-amber-400 text-slate-950" };
  const el = document.createElement("div");
  el.className = `w-full flex items-start gap-2.5 rounded-xl px-4 py-3 shadow-lg text-[14px] ${tones[tone] || tones.dark}`;
  el.innerHTML = `${ic(icon, "w-4 h-4 mt-0.5")}<div class="flex-1 leading-snug">${text}</div>
    ${action ? `<button class="font-bold underline underline-offset-2 whitespace-nowrap" data-t="go">${actionLabel || L("Lihat", "View")}</button>` : ""}
    <button class="opacity-70 hover:opacity-100" data-t="x" aria-label="${L("Tutup", "Close")}">${ic("x", "w-4 h-4")}</button>`;
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-t]"); if (!b) return;
    if (b.dataset.t === "go" && action) action();
    el.remove();
  });
  const root = $("#toast-root");
  root.appendChild(el);
  while (root.children.length > 3) root.firstElementChild.remove();
  setTimeout(() => el.remove(), ms);
}

/* ---------------------------------------------------------- MODAL */
function openModal({ title, body, footer = "", width = "max-w-lg", onMount }) {
  const root = $("#modal-root");
  root.innerHTML = `
    <div class="fixed inset-0 z-[60] bg-slate-950/55 grid place-items-center p-3 sm:p-6" data-modal-bg>
      <div class="w-full ${width} max-h-[92dvh] flex flex-col card shadow-2xl" role="dialog" aria-modal="true" aria-label="${esc(strip(title))}">
        <div class="flex items-center justify-between gap-3 px-5 py-4 border-b border-line flex-none">
          <h2 class="text-[18px] font-bold">${title}</h2>
          <button class="icon-btn -mr-2" data-close aria-label="${L("Tutup", "Close")}">${ic("x", "w-5 h-5")}</button>
        </div>
        <div class="px-5 py-4 overflow-y-auto">${body}</div>
        ${footer ? `<div class="flex flex-wrap justify-end gap-2 px-5 py-3.5 border-t border-line flex-none">${footer}</div>` : ""}
      </div>
    </div>`;
  const bg = root.firstElementChild;
  bg.addEventListener("click", (e) => { if (e.target === bg || e.target.closest("[data-close]")) closeModal(); });
  if (onMount) onMount(bg);
  return bg;
}
function closeModal() { const r = $("#modal-root"); if (r) r.innerHTML = ""; }
function confirmModal({ title, text, okLabel = L("Ya, lanjutkan", "Yes, continue"), tone = "danger", onOk }) {
  openModal({
    title, body: `<p class="text-[15px] text-body leading-relaxed">${text}</p>`,
    footer: `<button class="btn btn-outline" data-close>${L("Batal", "Cancel")}</button><button class="btn btn-${tone}" data-ok>${okLabel}</button>`,
    onMount: (el) => $("[data-ok]", el).addEventListener("click", () => { closeModal(); onOk(); }),
  });
}

/* ---------------------------------------------------------- GRAFIK SUHU */
const chartBands = {
  id: "kaloraBands",
  beforeDatasetsDraw(chart) {
    const o = chart.options.plugins.kaloraBands; if (!o) return;
    const { ctx, chartArea: a, scales: { x } } = chart; const c = CT();
    ctx.save();
    const draw = (list, fill, label, txt) => list.forEach((p) => {
      const x1 = Math.max(a.left, x.getPixelForValue(p.from)), x2 = Math.min(a.right, x.getPixelForValue(p.to ?? S.now));
      if (x2 <= x1) return;
      ctx.fillStyle = fill; ctx.fillRect(x1, a.top, x2 - x1, a.bottom - a.top);
      if (x2 - x1 > 60) { ctx.fillStyle = txt; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText(label, x1 + 6, a.top + 6); }
    });
    draw(o.outages || [], c.ups, L("PLN padam · UPS", "Grid outage · UPS"), c.upsTxt);
    draw(o.cutoffs || [], c.cut, "Auto-cutoff CO", c.cutTxt);
    draw(o.offline || [], c.off, "Offline", c.offTxt);
    ctx.restore();
  },
  afterDatasetsDraw(chart) {
    const act = chart.tooltip && chart.tooltip.getActiveElements();
    if (!act || !act.length) return;
    const { ctx, chartArea: a } = chart; const hx = act[0].element.x;
    ctx.save(); ctx.strokeStyle = CT().cross; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(hx, a.top); ctx.lineTo(hx, a.bottom); ctx.stroke(); ctx.restore();
  },
};

function tempSeries(u, range) {
  const pts = u.history.filter((p) => p.t >= S.now - range);
  const live = { t: S.now, temp: u.temp, co: u.co, offline: !u.online };
  // Saat offline tidak ada telemetri, titiknya dikosongkan agar garis terputus.
  if (!pts.length || pts[pts.length - 1].t < S.now) pts.push(live);
  return pts;
}
function makeTempChart(canvas, u, range, { metric = "temp" } = {}) {
  const c = CT();
  const ch = new Chart(canvas, {
    type: "line",
    data: { datasets: [] },
    options: {
      animation: false, responsive: true, maintainAspectRatio: false, parsing: false, normalized: true,
      interaction: { mode: "nearest", axis: "x", intersect: false },
      layout: { padding: { top: 4, right: 8 } },
      plugins: {
        legend: { display: false },
        kaloraBands: {},
        tooltip: {
          backgroundColor: c.tip, padding: 10, displayColors: false, titleFont: { weight: "600", size: 13 }, bodyFont: { size: 13 },
          filter: (x) => x.datasetIndex === 0,
          callbacks: {
            title: (x) => `${dayWord(x[0].parsed.x)}, ${hhmm(x[0].parsed.x)} WIB`,
            label: (x) => (metric === "co" ? `${L("Gas CO", "CO")}: ${dec(x.parsed.y)} ppm` : `${L("Suhu ruang DOC", "Brooding temp")}: ${dec(x.parsed.y)} °C`),
          },
        },
      },
      scales: {
        x: { type: "linear", afterBuildTicks: (ax) => { const st = ax.options.ticks.stepSize || 60; ax.ticks = []; for (let v = Math.ceil(ax.min / st) * st; v <= ax.max; v += st) ax.ticks.push({ value: v }); }, ticks: { maxRotation: 0, autoSkipPadding: 14, color: c.tick, callback: (v) => hhmm(v) }, grid: { display: false }, border: { color: c.axis } },
        y: { ticks: { color: c.tick, callback: (v) => (metric === "co" ? `${v} ppm` : `${v} °C`) }, grid: { color: c.grid }, border: { display: false } },
      },
    },
    plugins: [chartBands],
  });
  ch._k = { unit: u.id, range, metric };
  updateTempChart(ch);
  return ch;
}
function updateTempChart(ch) {
  const { unit, range, metric } = ch._k; const u = unitById(unit); const c = CT();
  const pts = tempSeries(u, range);
  const x0 = S.now - range;
  if (metric === "co") {
    ch.data.datasets = [
      { data: pts.map((p) => ({ x: p.t, y: p.offline ? null : p.co })), borderColor: c.line, backgroundColor: c.area, fill: "origin", borderWidth: 2, pointRadius: 0, tension: 0.3 },
      { data: [{ x: x0, y: S.settings.coCutoff }, { x: S.now, y: S.settings.coCutoff }], borderColor: "#DC2626", borderDash: [6, 5], borderWidth: 1.5, pointRadius: 0 },
      { data: [{ x: x0, y: S.settings.coWarn }, { x: S.now, y: S.settings.coWarn }], borderColor: "#F59E0B", borderDash: [6, 5], borderWidth: 1.5, pointRadius: 0 },
    ];
    ch.options.scales.y.min = 0; ch.options.scales.y.max = Math.max(6, Math.ceil(Math.max(...pts.filter((p) => !p.offline).map((p) => p.co), 0) + 0.5));
  } else {
    const bandPts = (key) => {
      const out = []; let last = null;
      for (let t = x0; t <= S.now; t += 30) { const v = bandFor(ageAt(u, t))[key]; if (last !== null && v !== last) out.push({ x: t - 0.01, y: last }); out.push({ x: t, y: v }); last = v; }
      out.push({ x: S.now, y: bandFor(ageAt(u, S.now))[key] });
      return out;
    };
    ch.data.datasets = [
      { data: pts.map((p) => ({ x: p.t, y: p.offline ? null : p.temp })), borderColor: c.temp, borderWidth: 2.25, pointRadius: (k) => (k.dataIndex === pts.length - 1 ? 4 : 0), pointBackgroundColor: c.temp, pointBorderColor: c.pointRing, pointBorderWidth: 2, tension: 0.3, cubicInterpolationMode: "monotone", order: 0 },
      { data: bandPts("safeMax"), borderColor: c.safe, borderDash: [6, 5], borderWidth: 1.5, pointRadius: 0, stepped: true, order: 3 },
      { data: bandPts("safeMin"), borderColor: c.safe, borderDash: [6, 5], borderWidth: 1.5, pointRadius: 0, stepped: true, order: 3 },
      { data: bandPts("idealMax"), borderColor: "transparent", pointRadius: 0, stepped: true, order: 4 },
      { data: bandPts("idealMin"), borderColor: "transparent", backgroundColor: c.ideal, fill: "-1", pointRadius: 0, stepped: true, order: 4 },
    ];
    const vals = pts.filter((p) => !p.offline).map((p) => p.temp);
    const bNow = bandNow(u), bOld = bandFor(ageAt(u, x0));
    ch.options.scales.y.min = Math.floor(Math.min(...vals, bNow.safeMin, bOld.safeMin) - 1);
    ch.options.scales.y.max = Math.ceil(Math.max(...vals, bNow.safeMax, bOld.safeMax) + 1);
    ch.options.scales.y.ticks.stepSize = 1;
  }
  ch.options.scales.x.min = x0; ch.options.scales.x.max = S.now;
  ch.options.scales.x.ticks.stepSize = range > 600 ? 120 : range > 180 ? 60 : 30;
  const offline = [];
  let cur = null;
  for (const p of u.history) { if (p.offline && !cur) cur = { from: p.t, to: p.t }; else if (p.offline && cur) cur.to = p.t; else if (!p.offline && cur) { offline.push(cur); cur = null; } }
  if (cur) offline.push(cur);
  if (!u.online) offline.push({ from: u.lastSeen, to: S.now });
  ch.options.plugins.kaloraBands = { outages: u.outages, cutoffs: u.cutoffs, offline };
  ch.update("none");
}

/* ---------------------------------------------------------- KOMPONEN KECIL */
const statusChip = (u) => { const s = unitStatus(u); return `<span class="chip ${s.tone}">${ic(s.icon, "w-3.5 h-3.5")}${s.label}</span>`; };
const sevChip = (sev) => `<span class="chip ${SEV[sev].tone}">${ic(SEV[sev].icon, "w-3.5 h-3.5")}${SEV[sev].label()}</span>`;
const dash = `<span class="text-faint">–</span>`;
function hopperBar(u, w = "w-16") {
  const low = u.hopper < S.settings.hopperWarn, crit = u.hopper < S.settings.hopperCrit;
  return `<div class="flex items-center gap-2">
    <div class="${w} h-2 rounded-full bg-muted overflow-hidden flex-none"><div class="h-full rounded-full ${crit ? "bg-red-600" : low ? "bg-orange-500" : "bg-emerald-500"}" style="width:${Math.max(2, u.hopper)}%"></div></div>
    <span class="tnum font-semibold ${low ? "t-orange" : "text-ink"}">${Math.round(u.hopper)}%</span>
    <span class="tnum text-[13px] ${low ? "t-orange font-semibold" : "text-faint"}">${low ? (crit ? L("segera isi", "refill now") : L("kirim isi ulang", "send refill")) : `±${dec(hoursLeft(u), 0)} ${L("jam", "h")}`}</span>
  </div>`;
}
const powerCell = (u) => (u.power === "ups"
  ? `<span class="flex items-center gap-1.5">${ic("sun", "w-4 h-4 t-amber")}${L("UPS surya", "Solar UPS")} <span class="tnum text-faint">${Math.round(u.battery)}%</span></span>`
  : `<span class="flex items-center gap-1.5">${ic("plug-zap", "w-4 h-4 text-faint")}${L("PLN normal", "Grid normal")}</span>`);
function emptyState(icon, text) { return `<div class="py-10 text-center text-[14px] text-faint">${ic(icon, "w-7 h-7 mx-auto mb-2 opacity-60")}${text}</div>`; }
/** Deretan angka dalam satu bingkai dengan garis pemisah tipis, pengganti banyak kotak kecil. */
function statGrid(items, cols = "grid-cols-2 xl:grid-cols-4") {
  return `<div class="stat-grid grid ${cols} gap-px bg-line border border-line rounded-2xl overflow-hidden">${items.map((s) => `
    <${s.href ? `a href="${s.href}"` : "div"} class="bg-surface p-4 sm:px-5 ${s.href ? "hover:bg-muted transition-colors" : ""}">
      <div class="ttl flex items-center gap-2 text-[14px] font-semibold text-soft">${s.icon ? ic(s.icon, `w-[18px] h-[18px] ${s.iconTone || "text-faint"}`) : ""}${s.label}</div>
      <div class="mt-1.5 text-[26px] leading-tight font-bold tracking-tight tnum ${s.tone || ""}">${s.value}</div>
      ${s.sub ? `<div class="mt-1 text-[13.5px] text-faint">${s.sub}</div>` : ""}
    </${s.href ? "a" : "div"}>`).join("")}</div>`;
}
const unitTxt = (v) => `<span class="text-[15px] font-semibold text-faint">${v}</span>`;

/* ---------------------------------------------------------- DRAWER UNIT */
let drawer = null;
function openUnit(id, tab = "ringkas") {
  const u = unitById(id); if (!u) return;
  closeDrawer();
  const root = $("#drawer-root");
  root.innerHTML = `
    <div class="fixed inset-0 z-[55] bg-slate-950/50" data-drawer-bg></div>
    <aside class="fixed inset-y-0 right-0 z-[56] w-full max-w-[600px] bg-surface shadow-2xl flex flex-col" role="dialog" aria-label="${L("Detail unit", "Unit details")} ${u.id}">
      <div class="px-5 pt-4 pb-3 border-b border-line flex-none">
        <div class="flex items-start gap-3">
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 flex-wrap"><h2 class="text-[20px] font-bold">${u.id}</h2><span data-d="status"></span></div>
            <div class="text-[14.5px] text-body">${u.mitra} · ${u.kota}</div>
            <div class="text-[13.5px] text-faint mt-0.5">${L("Peternak", "Farmer")} ${u.peternak} · ${L("anak kandang", "farmhand")} ${u.anak} · ${num(u.pop)} ${L("ekor", "birds")} · ${L("mulai", "started")} ${startLabel(u)}</div>
          </div>
          <button class="icon-btn -mr-2" data-drawer-close aria-label="${L("Tutup", "Close")}">${ic("x", "w-5 h-5")}</button>
        </div>
        <div class="seg mt-3 max-w-full overflow-x-auto" data-d="tabs">
          <button data-tab="ringkas">${L("Ringkas", "Summary")}</button><button data-tab="kontrol">${L("Kontrol jarak jauh", "Remote control")}</button><button data-tab="perangkat">${L("Perangkat", "Device")}</button><button data-tab="riwayat">${L("Riwayat", "History")}</button>
        </div>
      </div>
      <div class="flex-1 overflow-y-auto px-5 py-4" data-d="body"></div>
      <div class="flex-none border-t border-line px-5 py-3 flex flex-wrap gap-2">
        <button class="btn btn-outline btn-sm" data-act="wa">${ic("message-circle", "w-4 h-4")}WhatsApp</button>
        <button class="btn btn-outline btn-sm" data-act="kirim">${ic("truck", "w-4 h-4")}${L("Jadwalkan isi ulang", "Schedule refill")}</button>
        <button class="btn btn-outline btn-sm" data-act="teknisi">${ic("wrench", "w-4 h-4")}${L("Tugaskan teknisi", "Assign technician")}</button>
        <button class="btn btn-outline btn-sm" data-act="peta">${ic("map-pin", "w-4 h-4")}${L("Lihat di peta", "Show on map")}</button>
      </div>
    </aside>`;
  drawer = { id, tab, charts: [], root };
  placeToasts();
  $("[data-drawer-bg]", root).addEventListener("click", closeDrawer);
  $("[data-drawer-close]", root).addEventListener("click", closeDrawer);
  $("[data-d=tabs]", root).addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) { drawer.tab = b.dataset.tab; renderDrawerBody(); } });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const a = b.dataset.act;
    if (a === "wa") { closeDrawer(); go(`#/whatsapp/${u.id}`); }
    if (a === "kirim") { closeDrawer(); go("#/logistik"); setTimeout(() => openDeliveryModal(u.id), 50); }
    if (a === "teknisi") openTicketModal(u.id);
    if (a === "peta") { closeDrawer(); go(`#/peta/${u.id}`); }
  });
  renderDrawerBody();
}
function closeDrawer() {
  if (drawer) drawer.charts.forEach((c) => c.destroy());
  drawer = null;
  const r = $("#drawer-root"); if (r) r.innerHTML = "";
  placeToasts();
}
/* Toast tidak boleh menutupi drawer: di samping drawer pada layar lebar, di atas footer drawer pada layar sempit. */
function placeToasts() {
  const t = $("#toast-root"); if (!t) return;
  const wide = innerWidth >= 1040;
  t.style.right = drawer && wide ? "616px" : "";
  t.style.bottom = drawer && !wide ? "96px" : "";
}
function drawerMetrics(u) {
  const b = bandNow(u);
  const off = !u.online;
  const v = (x) => (off ? dash : x);
  return `
    ${off ? `<p class="mb-3 text-[14px] text-soft flex items-center gap-2">${ic("wifi-off", "w-4 h-4")}${L(`Perangkat ${it("offline")}, data terakhir ${hhmm(u.lastSeen)} WIB`, `Device offline, last data at ${hhmm(u.lastSeen)} WIB`)}</p>` : ""}
    ${statGrid([
      { label: L("Suhu ruang DOC", "Brooding temp"), value: v(`${dec(u.temp)} ${unitTxt("°C")}`), sub: `${L("Ideal", "Ideal")} ${b.idealMin}–${b.idealMax} °C` },
      { label: L("Gas CO", "CO level"), value: v(`${dec(u.co)} ${unitTxt("ppm")}`), sub: `${it("Cutoff")} ≥ ${S.settings.coCutoff} ppm`, tone: u.co >= S.settings.coWarn ? "t-orange" : "" },
      { label: L("Umur DOC", "Chick age"), value: `${L("Hari", "Day")} ${ageAt(u, S.now)}`, sub: `${num(u.pop)} ${L("ekor", "birds")}` },
      { label: L("Sumber daya", "Power source"), value: u.power === "ups" ? "UPS" : "PLN", sub: `${L("Baterai", "Battery")} ${Math.round(u.battery)}%${u.power === "ups" ? ` · ±${dec(batteryHours(u), 1)} ${L("jam", "h")}` : ""}`, tone: u.power === "ups" ? "t-yellow" : "" },
      { label: it("Hopper"), value: `${Math.round(u.hopper)}%`, sub: `${dec((u.hopper / 100) * u.cap, 0)} / ${u.cap} kg · ±${dec(hoursLeft(u), 0)} ${L("jam", "h")}`, tone: u.hopper < S.settings.hopperWarn ? "t-orange" : "" },
      { label: L("Pemanas", "Heater"), value: u.burner === "on" ? L("Menyala", "On") : u.burner === "cutoff" ? "Cutoff" : L("Mati", "Off"), sub: `${it("Blower")} ${Math.round(u.blower)}% · ${u.mode === "otomatis" ? L("otomatis", "automatic") : "manual"}`, tone: u.burner === "on" ? "t-green" : "t-red" },
    ], "grid-cols-2 sm:grid-cols-3")}`;
}
const legendDot = (cls, text) => `<span class="flex items-center gap-1.5"><span class="${cls}"></span>${text}</span>`;
function renderDrawerBody() {
  if (!drawer) return;
  const u = unitById(drawer.id); const root = drawer.root; const body = $("[data-d=body]", root);
  drawer.charts.forEach((c) => c.destroy()); drawer.charts = [];
  drawer.sig = `${u.burner}|${u.mode}|${u.online}|${u.timeline.length}|${u.waEnabled}`;
  $$("[data-tab]", root).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tab === drawer.tab)));
  $("[data-d=status]", root).innerHTML = statusChip(u);
  body.onclick = body.oninput = body.onchange = null;
  if (drawer.tab === "ringkas") {
    body.innerHTML = `<div data-d="metrics">${drawerMetrics(u)}</div>
      <div class="mt-5 flex flex-wrap items-center justify-between gap-2"><h3 class="h-sec">${L("Suhu ruang DOC, 6 jam terakhir", "Brooding temperature, last 6 hours")}</h3><span class="text-[13px] text-faint flex items-center gap-3">${legendDot("w-4 h-[3px] bg-heat-600 rounded", L("Aktual", "Actual"))}${legendDot("w-4 h-2.5 bg-emerald-500/20 rounded-sm", L("Rentang ideal", "Ideal range"))}</span></div>
      <div class="relative h-[210px] mt-2"><canvas data-c="t"></canvas></div>
      <div class="mt-5 flex flex-wrap items-center justify-between gap-2"><h3 class="h-sec">${L("Gas CO, 6 jam terakhir", "CO level, last 6 hours")}</h3><span class="text-[13px] text-faint flex items-center gap-3">${legendDot("w-4 border-t-2 border-dashed border-amber-500", `${L("Waspada", "Caution")} ${S.settings.coWarn}`)}${legendDot("w-4 border-t-2 border-dashed border-red-600", `Cutoff ${S.settings.coCutoff}`)}</span></div>
      <div class="relative h-[160px] mt-2"><canvas data-c="co"></canvas></div>`;
    drawer.charts.push(makeTempChart($("[data-c=t]", body), u, 360));
    drawer.charts.push(makeTempChart($("[data-c=co]", body), u, 360, { metric: "co" }));
  } else if (drawer.tab === "kontrol") {
    const b = bandNow(u);
    const row = (title, sub, right, extra = "") => `<div class="py-4 first:pt-1"><div class="flex flex-wrap items-center justify-between gap-3"><div class="min-w-0"><div class="ttl text-[15px] font-semibold">${title}</div><div class="text-[13.5px] text-faint">${sub}</div></div>${right}</div>${extra}</div>`;
    body.innerHTML = `
      <p class="text-[13.5px] text-faint flex gap-2">${ic("radio-tower", "w-4 h-4 mt-0.5 flex-none")}<span>${L("Perintah dikirim ke ESP32 lewat topik MQTT", "Commands go to the ESP32 over the MQTT topic")} <code class="font-mono text-[13px] text-body">kalora/${u.id.toLowerCase()}/cmd</code> (${L("simulasi", "simulated")}).</span></p>
      <div class="mt-3 divide-y divide-line">
        ${row(L("Mode kendali", "Control mode"), L("Otomatis mengikuti rentang ideal sesuai umur DOC.", "Automatic follows the ideal range for the chicks' age."),
          `<div class="seg" data-k="mode"><button data-v="otomatis" aria-pressed="${u.mode === "otomatis"}">${L("Otomatis", "Automatic")}</button><button data-v="manual" aria-pressed="${u.mode === "manual"}">Manual</button></div>`,
          `<div class="mt-4 ${u.mode === "otomatis" ? "opacity-50 pointer-events-none" : ""}">
            <label class="label" for="sp">${L(`Target suhu (${it("setpoint")})`, "Target temperature (setpoint)")}: <span class="tnum text-ink" data-k="spv">${dec(u.setpoint)} °C</span></label>
            <input id="sp" type="range" min="${b.safeMin}" max="${b.safeMax}" step="0.1" value="${u.setpoint}" class="w-full accent-[#EA580C]" data-k="sp">
            <div class="flex justify-between text-[13px] text-faint tnum"><span>${b.safeMin} °C</span><span>${L("ideal", "ideal")} ${b.idealMin}–${b.idealMax} °C</span><span>${b.safeMax} °C</span></div>
            <button class="btn btn-primary btn-sm mt-3" data-k="send">${ic("send", "w-4 h-4")}${L("Kirim ke perangkat", "Send to device")}</button>
          </div>`)}
        ${row(L("Pemanas biomassa", "Biomass heater"), `Status: ${strip(burnerText(u)).replace(/_/g, "")}`, u.burner === "on" ? `<button class="btn btn-danger btn-sm" data-k="stop">${ic("power-off", "w-4 h-4")}${L("Matikan darurat", "Emergency stop")}</button>` : `<button class="btn btn-primary btn-sm" data-k="start">${ic("power", "w-4 h-4")}${L("Nyalakan ulang", "Restart")}</button>`)}
        ${row(L("Uji notifikasi WhatsApp", "Test WhatsApp alert"), L(`Kirim laporan status saat ini ke ${u.anak} (${u.wa}).`, `Send the current status report to ${u.anak} (${u.wa}).`), `<button class="btn btn-outline btn-sm" data-k="watest">${ic("send", "w-4 h-4")}${L("Kirim laporan", "Send report")}</button>`)}
        ${row(L("Notifikasi WA untuk unit ini", "WhatsApp alerts for this unit"), L("Matikan sementara saat perawatan.", "Turn off during maintenance."), `<label class="inline-flex items-center gap-2 text-[14px] font-semibold"><input type="checkbox" data-k="waen" ${u.waEnabled ? "checked" : ""} class="w-[18px] h-[18px] accent-[#16A34A]">${L("Aktif", "On")}</label>`)}
      </div>`;
    body.onclick = (e) => {
      const m = e.target.closest("[data-k=mode] [data-v]");
      if (m) { u.mode = m.dataset.v; if (u.mode === "otomatis") u.setpoint = setpointFor(u); logT(u, () => L(`Mode kendali diubah ke ${u.mode}`, `Control mode set to ${u.mode === "otomatis" ? "automatic" : "manual"}`)); toast(L(`Mode kendali ${u.id}: <b>${u.mode}</b>`, `${u.id} control mode: <b>${u.mode === "otomatis" ? "automatic" : "manual"}</b>`), { icon: "radio-tower" }); renderDrawerBody(); return; }
      if (e.target.closest("[data-k=send]")) { u.setpoint = +$("[data-k=sp]", body).value; logT(u, () => L(`${it("Setpoint")} suhu diubah ke ${dec(u.setpoint)} °C`, `Temperature setpoint changed to ${dec(u.setpoint)} °C`)); toast(L(`Perintah terkirim ke ${u.id}: ${it("setpoint")} <b>${dec(u.setpoint)} °C</b>, ACK diterima`, `Command sent to ${u.id}: setpoint <b>${dec(u.setpoint)} °C</b>, ACK received`), { icon: "radio-tower" }); }
      if (e.target.closest("[data-k=stop]")) confirmModal({ title: L(`Matikan pemanas ${u.id}?`, `Switch off the heater at ${u.id}?`), text: L(`Pemanas biomassa di <b>${u.mitra}</b> akan dimatikan dan suhu ruang DOC turun perlahan. Pakai hanya saat darurat atau perawatan.`, `The biomass heater at <b>${u.mitra}</b> will switch off and the brooding temperature will slowly drop. Use only in an emergency or for maintenance.`), okLabel: L("Matikan pemanas", "Switch off"), onOk: () => { emergencyStop(u, true); toast(L(`Pemanas ${u.id} dimatikan`, `Heater at ${u.id} switched off`), { tone: "red", icon: "power-off" }); renderDrawerBody(); } });
      if (e.target.closest("[data-k=start]")) { emergencyStop(u, false); toast(L(`Pemanas ${u.id} dinyalakan kembali`, `Heater at ${u.id} restarted`), { icon: "power" }); renderDrawerBody(); }
      if (e.target.closest("[data-k=watest]")) { sendBot(u.id, () => WA.status(u), S.now, "laporan_status"); toast(L(`Laporan status terkirim ke WhatsApp ${u.anak}`, `Status report sent to ${u.anak} on WhatsApp`), { tone: "wa", icon: "message-circle", action: () => { closeDrawer(); go(`#/whatsapp/${u.id}`); } }); }
    };
    body.oninput = (e) => { if (e.target.matches("[data-k=sp]")) $("[data-k=spv]", body).textContent = `${dec(+e.target.value)} °C`; };
    body.onchange = (e) => { if (e.target.matches("[data-k=waen]")) { u.waEnabled = e.target.checked; toast(L(`Notifikasi WA ${u.id} ${u.waEnabled ? "diaktifkan" : "dimatikan"}`, `WhatsApp alerts for ${u.id} ${u.waEnabled ? "on" : "off"}`), { icon: "bell" }); } };
  } else if (drawer.tab === "perangkat") {
    const rows = [
      [L("Kontroler", "Controller"), L("ESP32-S3 dengan modul relai dan driver blower", "ESP32-S3 with relay module and blower driver")],
      [it("Firmware"), `${u.fw} (${L("terbaru", "latest")} v1.3.2)`], [L("Konektivitas", "Connectivity"), `${u.net} · RSSI ${u.rssi} dBm`],
      [L("Protokol", "Protocol"), `MQTT (TLS) · kalora/${u.id.toLowerCase()}/telemetry`], [L("Interval kirim data", "Report interval"), L("60 detik", "60 seconds")],
      [L("Terakhir terlihat", "Last seen"), `${hhmm(u.lastSeen)} WIB (${u.online ? it("online") : it("offline")})`],
      [L("Sensor suhu", "Temperature sensor"), L("DS18B20 tahan air ×2 di zona DOC", "Waterproof DS18B20 ×2 in the brooding zone")],
      [L("Sensor gas CO", "CO sensor"), L("Modul elektrokimia, kalibrasi tiap 7 hari", "Electrochemical module, calibrated every 7 days")],
      [L(`Sensor ${it("hopper")}`, "Hopper sensor"), L("Ultrasonik untuk level bahan bakar", "Ultrasonic fuel level")],
      [L("Cadangan daya", "Backup power"), L("UPS LiFePO4 dan panel surya", "LiFePO4 UPS and solar panel")],
      ["Uptime", L(`${u.uptimeH} jam sejak dipasang`, `${u.uptimeH} h since install`)],
      [L(`Kapasitas ${it("hopper")}`, "Hopper capacity"), `${u.cap} kg · ±${dec(u.kgph)} kg/${L("jam", "h")}`],
    ];
    body.innerHTML = `<p class="text-[13.5px] text-faint">${L("Spesifikasi ini contoh untuk demo. Sesuaikan dengan rancangan teknis di proposal.", "These specs are examples for the demo. Match them to the technical design in the proposal.")}</p>
      <dl class="mt-2 divide-y divide-line">${rows.map(([k, v]) => `<div class="grid grid-cols-[150px_1fr] gap-3 py-2.5 text-[14px]"><dt class="text-faint">${k}</dt><dd class="font-medium text-body">${v}</dd></div>`).join("")}</dl>
      <div class="mt-3 flex flex-wrap gap-2">
        <button class="btn btn-outline btn-sm" data-k="ping">${ic("activity", "w-4 h-4")}${L(`${it("Ping")} perangkat`, "Ping device")}</button>
        <button class="btn btn-outline btn-sm" data-k="ota">${ic("download", "w-4 h-4")}${L(`Cek pembaruan ${it("firmware")}`, "Check for firmware update")}</button>
        <button class="btn btn-outline btn-sm" data-k="cal">${ic("gauge", "w-4 h-4")}${L("Jadwalkan kalibrasi", "Schedule calibration")}</button>
      </div>`;
    body.onclick = (e) => {
      if (e.target.closest("[data-k=ping]")) toast(u.online ? L(`${it("Ping")} ${u.id}: balasan ${80 + Math.round(Math.random() * 120)} ms`, `Ping ${u.id}: reply in ${80 + Math.round(Math.random() * 120)} ms`) : L(`${it("Ping")} ${u.id}: tidak ada balasan`, `Ping ${u.id}: no reply`), { tone: u.online ? "dark" : "red", icon: "activity" });
      if (e.target.closest("[data-k=ota]")) toast(u.fw === "v1.3.2" ? L(`${u.id} sudah memakai ${it("firmware")} terbaru`, `${u.id} already runs the latest firmware`) : L(`Pembaruan v1.3.2 dijadwalkan pukul ${hhmm(23 * 60)} WIB saat beban rendah`, `Update v1.3.2 scheduled for ${hhmm(23 * 60)} WIB at low load`), { icon: "download" });
      if (e.target.closest("[data-k=cal]")) { const tk = createTicket(u, TICKET_REASONS[1], "jadwal"); toast(L(`Tiket ${tk.id} dibuat, kalibrasi oleh ${tk.tech}`, `Ticket ${tk.id} created, calibration by ${tk.tech}`), { icon: "wrench" }); }
    };
  } else {
    const tl = [...u.timeline].sort((a, b) => b.t - a.t);
    const tone = { red: "bg-red-600", amber: "bg-amber-500", green: "bg-emerald-600", sky: "bg-sky-500" };
    body.innerHTML = tl.length ? `<ol class="relative border-l border-line ml-2">${tl.map((e) => `
      <li class="ml-4 pb-4"><span class="absolute -left-[5px] mt-1.5 w-2.5 h-2.5 rounded-full ring-2 ring-surface ${tone[e.tone] || "bg-slate-400"}"></span>
      <div class="text-[13px] font-semibold text-faint tnum">${dayWord(e.t)}, ${hhmm(e.t)} WIB</div><div class="text-[14.5px] text-body">${typeof e.text === "string" ? esc(e.text) : tx(e.text)}</div></li>`).join("")}</ol>` : emptyState("history", L("Belum ada kejadian.", "No events yet."));
  }
}
function tickDrawer() {
  if (!drawer) return;
  const u = unitById(drawer.id);
  $("[data-d=status]", drawer.root).innerHTML = statusChip(u);
  if (drawer.tab === "ringkas") { const m = $("[data-d=metrics]", drawer.root); if (m) m.innerHTML = drawerMetrics(u); drawer.charts.forEach(updateTempChart); return; }
  const sig = `${u.burner}|${u.mode}|${u.online}|${u.timeline.length}|${u.waEnabled}`;
  if (drawer.sig !== sig) {
    const typing = drawer.root.contains(document.activeElement) && document.activeElement.matches("input[type=range]");
    if (!typing) { drawer.sig = sig; renderDrawerBody(); }
  }
}

/* ---------------------------------------------------------- MODAL BERSAMA */
const TICKET_REASONS = [
  () => L("Pemeriksaan tungku dan cerobong", "Stove and flue inspection"),
  () => L("Kalibrasi sensor CO dan suhu", "CO and temperature sensor calibration"),
  () => L("Perbaikan koneksi perangkat", "Device connection repair"),
  () => L("Perawatan rutin UPS dan panel surya", "Routine UPS and solar panel service"),
];
function openTicketModal(unitId) {
  const u = unitById(unitId);
  openModal({
    title: L(`Tugaskan teknisi ke ${u.id}`, `Assign a technician to ${u.id}`),
    body: `<div class="space-y-4">
      <div><label class="label">${L("Teknisi", "Technician")}</label><select class="field" data-f="tech">${TECHS.map((t) => `<option ${t.name === nearestTech(u) ? "selected" : ""}>${t.name}</option>`).join("")}</select><p class="text-[13px] text-faint mt-1">${L(`Disarankan ${nearestTech(u)} (wilayah ${u.kota})`, `Suggested: ${nearestTech(u)} (covers ${u.kota})`)}</p></div>
      <div><label class="label">${L("Keperluan", "Reason")}</label><select class="field" data-f="reason">${TICKET_REASONS.map((r, i) => `<option value="${i}">${r()}</option>`).join("")}</select></div>
      <label class="flex items-center gap-2 text-[14px]"><input type="checkbox" checked data-f="wa" class="w-[18px] h-[18px] accent-[#16A34A]">${L("Beri tahu peternak lewat WhatsApp", "Tell the farmer on WhatsApp")}</label></div>`,
    footer: `<button class="btn btn-outline" data-close>${L("Batal", "Cancel")}</button><button class="btn btn-primary" data-ok>${ic("wrench", "w-4 h-4")}${L("Buat tiket", "Create ticket")}</button>`,
    onMount: (el) => $("[data-ok]", el).addEventListener("click", () => {
      const reason = TICKET_REASONS[+$("[data-f=reason]", el).value];
      const tk = createTicket(u, reason, "ops", $("[data-f=tech]", el).value);
      if ($("[data-f=wa]", el).checked) sendBot(u.id, () => L(`🧰 *KUNJUNGAN TEKNISI · ${u.id}*\nTeknisi *${tk.tech}* dijadwalkan datang untuk ${reason().toLowerCase()}.\nPerkiraan tiba ${hhmm(tk.eta)} WIB.`, `🧰 *TECHNICIAN VISIT · ${u.id}*\nTechnician *${tk.tech}* is booked for: ${reason().toLowerCase()}.\nExpected at ${hhmm(tk.eta)} WIB.`), S.now, "kunjungan_teknisi");
      closeModal(); toast(L(`Tiket ${tk.id} dibuat, ${tk.tech} ditugaskan ke ${u.id}`, `Ticket ${tk.id} created, ${tk.tech} assigned to ${u.id}`), { icon: "wrench", action: () => go("#/notifikasi"), actionLabel: L("Lihat tiket", "View ticket") });
      emit("change");
    }),
  });
}

function openDeliveryModal(unitId) {
  const opts = S.units.map((u) => `<option value="${u.id}" ${u.id === unitId ? "selected" : ""}>${u.id} · ${u.mitra} (${Math.round(u.hopper)}%)</option>`).join("");
  openModal({
    title: L("Jadwalkan pengiriman biomassa", "Schedule a biomass delivery"),
    body: `<div class="grid grid-cols-2 gap-4">
      <div class="col-span-2"><label class="label">${L("Unit tujuan", "Destination unit")}</label><select class="field" data-f="unit">${opts}</select></div>
      <div><label class="label">${L("Jumlah (kg)", "Amount (kg)")}</label><input type="number" min="20" step="10" class="field tnum" data-f="kg"></div>
      <div><label class="label">${L("Perkiraan tiba", "Expected arrival")}</label><select class="field" data-f="eta">${[60, 90, 120, 180, 240].map((m) => `<option value="${m}">${hhmm(S.now + m)} WIB (+${dec(m / 60, m % 60 ? 1 : 0)} ${L("jam", "h")})</option>`).join("")}</select></div>
      <div class="col-span-2"><label class="label">${L("Kurir atau armada", "Courier or fleet")}</label><select class="field" data-f="courier">${COURIERS.map((c, i) => `<option value="${i}">${c()}</option>`).join("")}</select></div>
      <p class="col-span-2 text-[14px] text-soft leading-relaxed" data-f="mix"></p>
      <label class="col-span-2 flex items-center gap-2 text-[14px]"><input type="checkbox" checked data-f="wa" class="w-[18px] h-[18px] accent-[#16A34A]">${L("Kirim info jadwal ke peternak lewat WhatsApp", "Send the schedule to the farmer on WhatsApp")}</label></div>`,
    footer: `<button class="btn btn-outline" data-close>${L("Batal", "Cancel")}</button><button class="btn btn-primary" data-ok>${ic("truck", "w-4 h-4")}${L("Jadwalkan", "Schedule")}</button>`,
    onMount: (el) => {
      const upd = (setKg) => {
        const u = unitById($("[data-f=unit]", el).value);
        if (setKg) $("[data-f=kg]", el).value = Math.max(20, Math.ceil((((100 - u.hopper) / 100) * u.cap) / 10) * 10);
        const kg = +$("[data-f=kg]", el).value || 0;
        $("[data-f=mix]", el).innerHTML = L(`Campuran 90:10, yaitu <b>${num(kg * 0.9)} kg cangkang sawit</b> dan <b>${num(kg * 0.1)} kg pelet kayu SNI</b>. Stok gudang sesudah dikirim: cangkang ${num(S.stock.cangkang - kg * 0.9)} kg, pelet ${num(S.stock.pelet - kg * 0.1)} kg.`, `90:10 blend, that is <b>${num(kg * 0.9)} kg palm kernel shell</b> and <b>${num(kg * 0.1)} kg SNI wood pellets</b>. Warehouse stock after dispatch: shell ${num(S.stock.cangkang - kg * 0.9)} kg, pellets ${num(S.stock.pelet - kg * 0.1)} kg.`);
      };
      upd(true);
      $("[data-f=unit]", el).addEventListener("change", () => upd(true));
      $("[data-f=kg]", el).addEventListener("input", () => upd(false));
      $("[data-ok]", el).addEventListener("click", () => {
        const u = unitById($("[data-f=unit]", el).value);
        const kg = +$("[data-f=kg]", el).value;
        if (!kg || kg < 20) { toast(L("Isi jumlah minimal 20 kg", "Enter at least 20 kg"), { tone: "red", icon: "circle-alert" }); return; }
        const room = Math.ceil(((100 - u.hopper) / 100) * u.cap);
        if (kg > Math.max(room, 20) + 10) { toast(L(`${it("Hopper")} ${u.id} hanya muat ±${room} kg lagi (kapasitas ${u.cap} kg)`, `Hopper ${u.id} only has room for about ${room} kg (capacity ${u.cap} kg)`), { tone: "red", icon: "circle-alert" }); return; }
        if (kg * 0.9 > S.stock.cangkang || kg * 0.1 > S.stock.pelet) { toast(L("Stok gudang tidak cukup untuk pengiriman ini", "Not enough warehouse stock for this delivery"), { tone: "red", icon: "circle-alert" }); return; }
        const d = { id: `D-0${++S.delSeq}`, unit: u.id, kg, courier: +$("[data-f=courier]", el).value, eta: S.now + +$("[data-f=eta]", el).value, status: "dijadwalkan", t: S.now };
        S.deliveries.unshift(d);
        S.alerts.filter((a) => a.unit === u.id && a.type === "hopper" && a.status === "baru").forEach((a) => (a.status = "ditangani"));
        logT(u, () => L(`Pengiriman ${d.id} (${kg} kg) dijadwalkan, tiba ±${hhmm(d.eta)} WIB`, `Delivery ${d.id} (${kg} kg) scheduled, arriving about ${hhmm(d.eta)} WIB`));
        if ($("[data-f=wa]", el).checked && S.settings.notify.logistik) sendBot(u.id, () => L(`🚚 *PENGIRIMAN BIOMASSA DIJADWALKAN*\n${kg} kg (${num(kg * 0.9)} kg cangkang sawit dan ${num(kg * 0.1)} kg pelet kayu) tiba ±${hhmm(d.eta)} WIB.\nKurir: ${courierName(d.courier)}.`, `🚚 *BIOMASS DELIVERY SCHEDULED*\n${kg} kg (${num(kg * 0.9)} kg palm kernel shell and ${num(kg * 0.1)} kg wood pellets) arriving about ${hhmm(d.eta)} WIB.\nCourier: ${courierName(d.courier)}.`), S.now, "info_pengiriman");
        closeModal(); toast(L(`Pengiriman ${d.id} ke ${u.id} dijadwalkan`, `Delivery ${d.id} to ${u.id} scheduled`), { icon: "truck" });
        emit("change");
      });
    },
  });
}

function openScenarioModal() {
  const opts = S.units.map((u) => `<option value="${u.id}">${u.id} · ${u.mitra}</option>`).join("");
  openModal({
    title: `${ic("flask-conical", "w-5 h-5 inline -mt-1 mr-1 text-heat-600")}${L("Skenario demo", "Demo scenarios")}`,
    width: "max-w-2xl",
    body: `<p class="text-[14.5px] text-soft leading-relaxed">${L(`Picu kejadian di lapangan untuk menunjukkan respons otomatis Kalora, yaitu peringatan di ${it("dashboard")}, pesan WhatsApp ke peternak, dan tindakan pengaman.`, "Trigger a field event to show how Kalora responds on its own: a dashboard alert, a WhatsApp message to the farmer, and a safety action.")}</p>
      <div class="mt-4 flex flex-wrap items-end gap-3">
        <div class="flex-1 min-w-[220px]"><label class="label">${L("Unit sasaran", "Target unit")}</label><select class="field" data-f="unit">${opts}</select></div>
        <div><label class="label">${L("Kecepatan simulasi", "Simulation speed")}</label><div class="seg" data-f="speed">${[1, 5, 15].map((s) => `<button data-v="${s}" aria-pressed="${S.settings.speed === s}">${s}×</button>`).join("")}</div></div>
      </div>
      <p class="mt-1.5 text-[13px] text-faint">${L("1× berarti 1 menit simulasi tiap 2 detik.", "1× means 1 simulated minute every 2 seconds.")}</p>
      <div class="mt-3 divide-y divide-line" data-f="list"></div>
      <p class="mt-3 text-[13.5px] text-soft flex gap-2">${ic("lightbulb", "w-4 h-4 mt-0.5 t-amber flex-none")}<span>${L("Saran untuk presentasi: pilih <b>KLR-01</b>, picu <b>Kebocoran gas CO</b> pada 5×, lalu buka <b>WhatsApp peternak</b> untuk menunjukkan pesan yang diterima anak kandang.", "For a pitch: pick <b>KLR-01</b>, trigger <b>CO leak</b> at 5×, then open <b>Farmer WhatsApp</b> to show the message the farmhand receives.")}</span></p>`,
    footer: `<button class="btn btn-outline" data-reset>${ic("rotate-ccw", "w-4 h-4")}${L("Pulihkan semua unit", "Restore all units")}</button><button class="btn btn-primary" data-close>${L("Selesai", "Done")}</button>`,
    onMount: (el) => {
      const draw = () => {
        const u = unitById($("[data-f=unit]", el).value);
        $("[data-f=list]", el).innerHTML = Object.entries(SCENARIOS).map(([k, s]) => {
          const act = s.active(u);
          return `<div class="py-3.5 flex items-start gap-3">
            <span class="w-10 h-10 rounded-xl grid place-items-center flex-none ${act ? "bg-heat-600 text-white" : "bg-muted text-body"}">${ic(s.icon, "w-5 h-5")}</span>
            <div class="flex-1 min-w-0"><div class="flex items-center gap-2"><b class="text-[15px]">${s.title()}</b>${act ? `<span class="chip tone-orange">${L("Aktif", "Active")}</span>` : ""}</div>
              <p class="text-[13.5px] text-soft mt-0.5">${s.desc()}</p></div>
            <button class="btn ${act ? "btn-outline" : "btn-heat"} btn-sm flex-none" data-sc="${k}" data-mode="${act ? "undo" : "run"}">${act ? s.undoLabel() : L("Picu", "Trigger")}</button></div>`;
        }).join("");
      };
      draw();
      $("[data-f=unit]", el).addEventListener("change", draw);
      el.addEventListener("click", (e) => {
        const sp = e.target.closest("[data-f=speed] [data-v]");
        if (sp) { S.settings.speed = +sp.dataset.v; saveSettings(); $$("[data-f=speed] [data-v]", el).forEach((b) => b.setAttribute("aria-pressed", String(b === sp))); updateChrome(); return; }
        const b = e.target.closest("[data-sc]");
        if (b) {
          const u = unitById($("[data-f=unit]", el).value); const sc = SCENARIOS[b.dataset.sc];
          if (b.dataset.mode === "run") { sc.run(u); toast(L(`Skenario <b>${sc.title()}</b> dipicu di ${u.id}`, `Scenario <b>${sc.title()}</b> triggered at ${u.id}`), { tone: "amber", icon: sc.icon }); }
          else { sc.undo(u); toast(`${sc.undoLabel()}: ${u.id}`, { icon: "check" }); }
          S.running = true; emit("change"); draw();
        }
        if (e.target.closest("[data-reset]")) {
          for (const u of S.units) { if (u.power === "ups") setPower(u, "pln"); if (!u.online) setOnline(u, true); if (u.burner !== "on" || u.coLeakOn) emergencyStop(u, false); if (u.hopper < S.settings.hopperWarn) refillHopper(u, 100, () => L(`Simulasi: ${it("hopper")} diisi penuh`, "Simulation: hopper filled")); }
          toast(L("Semua unit kembali normal", "All units back to normal"), { icon: "rotate-ccw" }); emit("change"); draw();
        }
      });
    },
  });
}

function openGuide(first = false) {
  const steps = [
    ["layout-dashboard", L("Ringkasan", "Overview"), L("Angka utama armada, grafik suhu per unit, dan tabel status. Klik baris tabel untuk detail dan kontrol jarak jauh.", "Fleet figures, live temperature chart per unit and a status table. Click a row for details and remote control."), "#/ringkasan"],
    ["flask-conical", L("Skenario demo", "Demo scenarios"), L(`Picu PLN padam, kebocoran CO, ${it("hopper")} menipis, atau perangkat ${it("offline")}, lalu lihat respons otomatisnya.`, "Trigger a grid outage, CO leak, low hopper or offline device and watch the automatic response."), "scenario"],
    ["message-circle", L("WhatsApp peternak", "Farmer WhatsApp"), L("Lihat pesan yang diterima anak kandang dan coba balas STATUS, SUHU, ISI, atau BANTU.", "See what the farmhand receives and try replying STATUS, SUHU, ISI or BANTU."), "#/whatsapp"],
    ["map", L("Peta unit", "Unit map"), L("Sebaran kandang mitra, gudang biomassa, dan rute pengiriman aktif.", "Partner houses, the biomass warehouse and active delivery routes."), "#/peta"],
    ["truck", L("Logistik biomassa", "Biomass logistics"), L(`Prakiraan ${it("hopper")} habis dan jadwal isi ulang. Kurir berangkat dan tiba mengikuti jam simulasi.`, "Hopper forecasts and refill scheduling. Couriers leave and arrive on the simulation clock."), "#/logistik"],
    ["chart-column", L("Laporan dan dampak", "Reports and impact"), L("Energi tersalur, biomassa terpakai, estimasi LPG tergantikan, dan emisi yang dihindari. Bisa diunduh sebagai CSV.", "Heat delivered, biomass used, estimated LPG replaced and emissions avoided. Downloadable as CSV."), "#/laporan"],
  ];
  openModal({
    title: L("Selamat datang di demo Kalora", "Welcome to the Kalora demo"),
    width: "max-w-2xl",
    body: `<div class="flex items-start gap-3">${logoMark(40)}<p class="text-[15px] text-body leading-relaxed">${L(`Kalora menyediakan pemanas ${it("brooding")} biomassa sebagai layanan (${it("Heat-as-a-Service")}) untuk kandang ayam broiler. Halaman ini menyimulasikan pusat pemantauan tim Kalora dan notifikasi WhatsApp untuk peternak pada fase ${it("pilot")} 6 kandang.`, "Kalora provides biomass brooding heat as a service (Heat-as-a-Service) for broiler houses. This page simulates the Kalora monitoring center and WhatsApp alerts for farmers during a 6-house pilot.")}</p></div>
      <ol class="mt-4 divide-y divide-line">${steps.map(([i, t, d, target], n) => `
        <li><button class="w-full text-left py-3 flex gap-3 hover:bg-muted rounded-lg px-2 -mx-2" data-go="${target}">
          <span class="w-8 h-8 rounded-full bg-muted text-brand grid place-items-center flex-none text-[14px] font-bold">${n + 1}</span>
          <span class="min-w-0"><span class="flex items-center gap-2 text-[15px] font-semibold">${ic(i, "w-4 h-4 text-faint")}${t}</span><span class="block text-[14px] text-soft mt-0.5 leading-snug">${d}</span></span></button></li>`).join("")}</ol>
      <p class="mt-3 text-[13.5px] text-faint">${L("Tombol ID/EN dan ikon bulan di bagian atas mengganti bahasa dan mode malam.", "The ID/EN switch and the moon icon at the top change language and dark mode.")}</p>`,
    footer: `<button class="btn btn-primary" data-close>${L("Mulai jelajahi", "Start exploring")}</button>`,
    onMount: (el) => el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-go]"); if (!b) return;
      closeModal();
      if (b.dataset.go === "scenario") openScenarioModal(); else go(b.dataset.go);
    }),
  });
  if (first) localStorage.setItem("kalora-guide-seen", "1");
}

function renderBellPop() {
  const list = S.alerts.slice(0, 6);
  $("#bell-pop").innerHTML = `
    <div class="flex items-center justify-between px-4 py-3 border-b border-line"><b class="text-[15px]">${L("Notifikasi", "Alerts")}</b><button class="text-[13px] font-semibold text-brand hover:underline" data-action="read-all">${L("Tandai semua dibaca", "Mark all as read")}</button></div>
    <div class="max-h-[400px] overflow-y-auto divide-y divide-line">${list.map((a) => `
      <button class="w-full text-left px-4 py-3 flex gap-3 hover:bg-muted ${a.read ? "" : "soft-green"}" data-alert="${a.id}">
        <span class="mt-1.5 w-2 h-2 rounded-full flex-none ${SEV[a.sev].dot}"></span>
        <span class="min-w-0"><span class="block text-[14px] font-semibold text-ink leading-snug">${tx(a.title)}</span><span class="block text-[13px] text-faint mt-0.5">${dayWord(a.t)}, ${hhmm(a.t)} WIB${a.waSent ? ` · ${L("WA terkirim", "WhatsApp sent")}` : ""}</span></span>
      </button>`).join("") || emptyState("bell-off", L("Belum ada notifikasi", "No alerts yet"))}</div>
    <a href="#/notifikasi" class="block text-center text-[14px] font-semibold text-brand py-2.5 border-t border-line hover:bg-muted">${L("Lihat semua notifikasi", "See all alerts")}</a>`;
}
