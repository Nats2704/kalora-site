/* =========================================================================
   pages.js : halaman per menu, router, dan boot aplikasi
   ========================================================================= */
"use strict";

const page = () => $("#page");
const wrap = (inner, cls = "") => `<div class="p-3 sm:p-5 lg:p-6 max-w-[1600px] mx-auto ${cls}">${inner}</div>`;
const sectionHead = (title, right = "") => `<div class="flex flex-wrap items-center justify-between gap-2 px-5 pt-4 pb-3"><h3 class="h-sec">${title}</h3>${right}</div>`;
const note = (t, cls = "") => `<p class="note-src hidden text-[13.5px] text-faint leading-relaxed ${cls}">${t}</p>`;
const TK_STATUS = {
  ditugaskan: { label: () => L("Ditugaskan", "Assigned"), tone: "tone-slate" },
  "dalam perjalanan": { label: () => L("Dalam perjalanan", "On the way"), tone: "tone-amber" },
  "tiba di lokasi": { label: () => L("Tiba di lokasi", "On site"), tone: "tone-sky" },
  selesai: { label: () => L("Selesai", "Done"), tone: "tone-green" },
};
const DEL_STATUS = {
  dijadwalkan: { label: () => L("Dijadwalkan", "Scheduled"), tone: "tone-slate" },
  perjalanan: { label: () => L("Dalam perjalanan", "On the way"), tone: "tone-amber" },
  selesai: { label: () => L("Selesai", "Delivered"), tone: "tone-green" },
};
const PAY = {
  lunas: { label: () => L("Lunas", "Paid"), tone: "tone-green" },
  menunggu: { label: () => L("Menunggu", "Pending"), tone: "tone-slate" },
  "jatuh-tempo": { label: () => L("Jatuh tempo", "Overdue"), tone: "tone-red" },
};

/* =================================================================== RINGKASAN */
const PageRingkasan = {
  chart: null, filter: "semua",
  mount(el) {
    el.innerHTML = wrap(`
      <section id="kpis"></section>
      <section class="mt-5 grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div class="card xl:col-span-2 flex flex-col">
          <div class="px-5 pt-4 flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0"><h3 class="h-sec" id="chart-title"></h3>
              <div class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-soft">
                <span class="flex items-center gap-1.5"><span class="w-4 h-[3px] rounded bg-heat-600"></span>${L("Suhu aktual", "Actual temperature")}</span>
                <span class="flex items-center gap-1.5"><span class="w-4 h-2.5 rounded-sm bg-emerald-500/25"></span>${L("Rentang ideal", "Ideal range")}</span>
                <span class="flex items-center gap-1.5"><span class="w-4 border-t-2 border-dashed border-slate-400"></span>${L("Batas aman", "Safe limit")}</span>
                <span class="flex items-center gap-1.5"><span class="w-4 h-2.5 rounded-sm bg-amber-500/30"></span>${L("PLN padam (UPS)", "Grid outage (UPS)")}</span>
              </div></div>
            <div class="flex items-center gap-2">
              <select class="field w-auto" id="chart-unit">${S.units.map((u) => `<option value="${u.id}">${u.id} · ${u.kota}</option>`).join("")}</select>
              <div class="seg" id="chart-range"><button data-v="360">${L("6 jam", "6 h")}</button><button data-v="1440">${L("24 jam", "24 h")}</button></div>
            </div>
          </div>
          <div class="relative h-[300px] lg:h-[330px] px-3 pb-3 mt-2"><canvas id="main-chart"></canvas></div>
        </div>
        <div class="card flex flex-col min-h-[320px]">
          ${sectionHead(L("Perlu tindakan", "Needs action"), `<a href="#/notifikasi" class="text-[13.5px] font-semibold text-brand hover:underline">${L("Semua notifikasi", "All alerts")} →</a>`)}
          <div id="active-alerts" class="flex-1 overflow-y-auto max-h-[340px] divide-y divide-line border-t border-line"></div>
        </div>
      </section>
      <section class="mt-5 card overflow-hidden">
        ${sectionHead(L("Status armada kandang pilot", "Pilot house fleet status"), `<div class="seg" id="fleet-filter"><button data-v="semua">${L("Semua unit", "All units")}</button><button data-v="tindakan">${L("Perlu tindakan", "Needs action")}</button></div>`)}
        <div class="overflow-x-auto border-t border-line"><table class="w-full min-w-[1000px]">
          <thead><tr><th class="th pl-5">${L("Unit dan mitra", "Unit and partner")}</th><th class="th">${L("Umur DOC", "Chick age")}</th><th class="th">${L("Suhu", "Temp")}</th><th class="th">${L("Gas CO", "CO")}</th><th class="th">${L("Sumber daya", "Power")}</th><th class="th">${L(`Sisa ${it("hopper")}`, "Hopper left")}</th><th class="th">Status</th><th class="th text-right pr-4">${L("Aksi", "Actions")}</th></tr></thead>
          <tbody id="fleet-body" class="divide-y divide-line"></tbody></table></div>
      </section>
      <p class="mt-4 text-[13px] text-faint flex flex-wrap items-center gap-x-4 gap-y-1">
        <span class="flex items-center gap-1.5">${ic("leaf", "w-4 h-4 t-green")}${L("Bahan bakar 90% cangkang sawit dan 10% pelet kayu SNI", "Fuel: 90% palm kernel shell and 10% SNI wood pellets")}</span>
        <span class="flex items-center gap-1.5">${ic("radio-tower", "w-4 h-4")}${L("Protokol MQTT dari ESP32", "MQTT from ESP32")}</span></p>`);
    $("#chart-unit").value = S.chartUnit || "KLR-01";
    this.range = this.range || 1440;
    this.chart = makeTempChart($("#main-chart"), unitById($("#chart-unit").value), this.range);
    this.syncControls();
    $("#chart-unit").addEventListener("change", (e) => { S.chartUnit = e.target.value; this.chart._k.unit = e.target.value; this.syncControls(); updateTempChart(this.chart); });
    $("#chart-range").addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (!b) return; this.range = +b.dataset.v; this.chart._k.range = this.range; this.syncControls(); updateTempChart(this.chart); });
    $("#fleet-filter").addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (!b) return; this.filter = b.dataset.v; this.syncControls(); this.renderFleet(); });
    $("#fleet-body").addEventListener("click", (e) => {
      const a = e.target.closest("[data-row-act]");
      const row = e.target.closest("[data-unit]"); if (!row) return;
      const id = row.dataset.unit;
      if (!a) return openUnit(id);
      e.stopPropagation();
      if (a.dataset.rowAct === "wa") go(`#/whatsapp/${id}`);
      if (a.dataset.rowAct === "kirim") openDeliveryModal(id);
      if (a.dataset.rowAct === "chart") { S.chartUnit = id; $("#chart-unit").value = id; this.chart._k.unit = id; this.syncControls(); updateTempChart(this.chart); $("#main-chart").scrollIntoView({ behavior: "smooth", block: "center" }); }
    });
    $("#active-alerts").addEventListener("click", (e) => {
      const b = e.target.closest("[data-aa]"); if (!b) return;
      const a = S.alerts.find((x) => x.id === +b.dataset.id);
      if (b.dataset.aa === "open") { a.read = true; openUnit(a.unit); }
      if (b.dataset.aa === "handle") { a.status = "ditangani"; a.read = true; toast(L("Peringatan ditandai <b>ditangani</b>", "Alert marked <b>in progress</b>"), { icon: "check" }); emit("change"); }
      if (b.dataset.aa === "kirim") openDeliveryModal(a.unit);
    });
    this.tick();
  },
  syncControls() {
    $$("#chart-range [data-v]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.v === this.range)));
    $$("#fleet-filter [data-v]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === this.filter)));
    const u = unitById($("#chart-unit").value);
    $("#chart-title").textContent = L(`Suhu ruang DOC dan batas aman, ${this.range === 1440 ? "24 jam" : "6 jam"} terakhir · ${u.id}, ${u.kota}`, `Brooding temperature and safe limits, last ${this.range === 1440 ? "24 h" : "6 h"} · ${u.id}, ${u.kota}`);
  },
  renderKpis() {
    const us = S.units, on = us.filter((u) => u.online);
    const avgT = on.reduce((a, u) => a + u.temp, 0) / (on.length || 1);
    const avgCo = on.reduce((a, u) => a + u.co, 0) / (on.length || 1);
    const maxCo = Math.max(...on.map((u) => u.co), 0);
    const normal = us.filter((u) => !needsAction(u)).length;
    const ups = us.filter((u) => u.power === "ups").length;
    const avgBat = us.reduce((a, u) => a + u.battery, 0) / us.length;
    const inIdeal = on.filter((u) => { const b = bandNow(u); return u.temp >= b.idealMin && u.temp <= b.idealMax; }).length;
    const coSafe = maxCo < S.settings.coWarn;
    $("#kpis").innerHTML = statGrid([
      { label: L("Unit aktif", "Active units"), icon: "warehouse", iconTone: "t-green", href: "#/peta", value: `${on.length}/${us.length} ${unitTxt(L("kandang", "houses"))}`, sub: L(`${normal} normal · ${us.length - normal} perlu tindakan`, `${normal} normal · ${us.length - normal} need action`) },
      { label: L("Rata-rata suhu", "Average temperature"), icon: "thermometer", iconTone: "t-orange", value: `${dec(avgT)} ${unitTxt("°C")}`, sub: L(`${inIdeal} dari ${on.length} unit di rentang ideal`, `${inIdeal} of ${on.length} units in the ideal range`) },
      { label: L("Keamanan gas CO", "CO safety"), icon: "shield-check", iconTone: coSafe ? "t-green" : "t-red", value: `${dec(avgCo)} ${unitTxt("ppm")}`, tone: coSafe ? "" : "t-red", sub: L(`${coSafe ? "Aman" : "Waspada"} · maks ${dec(maxCo)} ppm · cutoff ≥ ${S.settings.coCutoff}`, `${coSafe ? "Safe" : "Caution"} · max ${dec(maxCo)} ppm · cutoff ≥ ${S.settings.coCutoff}`) },
      { label: L("Daya hibrida", "Hybrid power"), icon: "zap", iconTone: "t-amber", value: `${us.length - ups} ${unitTxt("PLN")} <span class="text-faint font-light">|</span> ${ups} ${unitTxt("UPS")}`, sub: L(`Baterai LiFePO4 rata-rata ${Math.round(avgBat)}%`, `LiFePO4 battery average ${Math.round(avgBat)}%`) },
    ]);
  },
  renderFleet() {
    const list = S.units.filter((u) => this.filter === "semua" || needsAction(u));
    $("#fleet-body").innerHTML = list.map((u) => {
      const off = !u.online; const st = unitStatus(u);
      return `<tr class="hover:bg-muted cursor-pointer ${["hopper", "co"].includes(st.key) ? "soft-orange" : ["cutoff", "suhu", "mati", "offline"].includes(st.key) ? "soft-red" : ""}" data-unit="${u.id}">
        <td class="td pl-5"><span class="font-semibold">${u.id}</span><span class="text-faint mx-1.5">·</span><span class="text-body">${u.mitra} (${u.kota})</span></td>
        <td class="td text-body">${L("Hari", "Day")} ${ageAt(u, S.now)}</td>
        <td class="td tnum font-medium">${off ? dash : `${dec(u.temp)} °C`}</td>
        <td class="td tnum ${u.co >= S.settings.coWarn ? "t-orange font-semibold" : "text-body"}">${off ? dash : `${dec(u.co)} ppm`}</td>
        <td class="td text-body">${off ? `<span class="flex items-center gap-1.5 text-faint">${ic("wifi-off", "w-4 h-4")}${L("Terakhir", "Last")} ${hhmm(u.lastSeen)}</span>` : powerCell(u)}</td>
        <td class="td">${hopperBar(u)}</td>
        <td class="td">${statusChip(u)}</td>
        <td class="td pr-4"><div class="flex justify-end gap-0.5">
          <button class="icon-btn w-9 h-9" data-row-act="chart" title="${L("Tampilkan di grafik", "Show on chart")}">${ic("chart-line", "w-4 h-4")}</button>
          <button class="icon-btn w-9 h-9" data-row-act="wa" title="${L("Buka WhatsApp peternak", "Open farmer WhatsApp")}">${ic("message-circle", "w-4 h-4")}</button>
          <button class="icon-btn w-9 h-9" data-row-act="kirim" title="${L("Jadwalkan isi ulang", "Schedule refill")}">${ic("truck", "w-4 h-4")}</button>
          <button class="icon-btn w-9 h-9" title="${L("Detail dan kontrol", "Details and control")}">${ic("chevron-right", "w-4 h-4")}</button></div></td></tr>`;
    }).join("") || `<tr><td colspan="8">${emptyState("circle-check", L("Semua unit dalam kondisi normal.", "All units are normal."))}</td></tr>`;
  },
  renderAlerts() {
    const act = S.alerts.filter((a) => a.status !== "selesai").slice(0, 8);
    $("#active-alerts").innerHTML = act.map((a) => `
      <div class="px-5 py-3.5">
        <div class="flex items-start gap-3"><span class="mt-0.5 ${SEV[a.sev].text}">${ic(SEV[a.sev].icon, "w-[18px] h-[18px]")}</span>
          <div class="min-w-0 flex-1"><div class="text-[14.5px] font-semibold leading-snug">${tx(a.title)}</div>
            <div class="text-[13px] text-faint mt-0.5 flex flex-wrap items-center gap-x-2">${hhmm(a.t)} WIB · <span class="chip ${ALERT_STATUS[a.status].tone}">${ALERT_STATUS[a.status].label()}</span>${a.waSent ? `<span class="flex items-center gap-1">${ic("message-circle", "w-3.5 h-3.5 text-[#25D366]")}WA</span>` : ""}</div>
            <div class="mt-2 flex flex-wrap gap-1.5">
              <button class="btn btn-outline btn-sm" data-aa="open" data-id="${a.id}">${L("Buka unit", "Open unit")}</button>
              ${a.type === "hopper" ? `<button class="btn btn-outline btn-sm" data-aa="kirim" data-id="${a.id}">${L("Jadwalkan isi", "Schedule refill")}</button>` : ""}
              ${a.status === "baru" ? `<button class="btn btn-ghost btn-sm" data-aa="handle" data-id="${a.id}">${L("Tandai ditangani", "Mark in progress")}</button>` : ""}
            </div></div></div></div>`).join("") || emptyState("circle-check", L("Tidak ada peringatan aktif.", "No active alerts."));
  },
  tick() { this.renderKpis(); this.renderFleet(); this.renderAlerts(); if (this.chart) updateTempChart(this.chart); },
  unmount() { if (this.chart) this.chart.destroy(); this.chart = null; },
};

/* =================================================================== PETA */
const PageMap = {
  map: null, markers: {}, filter: "semua", showRoutes: true, layers: null,
  mount(el, arg) {
    el.innerHTML = `<div class="h-full flex flex-col lg:flex-row">
      <div class="lg:w-[380px] flex-none border-b lg:border-b-0 lg:border-r border-line bg-surface flex flex-col max-h-[45dvh] lg:max-h-none">
        <div class="p-4 space-y-3">
          <div class="seg w-full" id="map-filter"><button data-v="semua" class="flex-1">${L("Semua", "All")}</button><button data-v="tindakan" class="flex-1">${L("Perlu tindakan", "Needs action")}</button><button data-v="ups" class="flex-1">${L("Mode UPS", "UPS mode")}</button></div>
          <label class="flex items-center gap-2 text-[14px] text-body"><input type="checkbox" id="map-routes" class="w-[18px] h-[18px] accent-[#16A34A]" ${this.showRoutes ? "checked" : ""}>${L("Tampilkan gudang dan rute pengiriman aktif", "Show warehouse and active delivery routes")}</label>
        </div>
        <div id="map-list" class="flex-1 overflow-y-auto divide-y divide-line border-t border-line"></div>
        <div class="p-3 border-t border-line text-[13px] text-faint flex flex-wrap gap-x-3.5 gap-y-1">
          ${[["#16A34A", "Optimal"], ["#CA8A04", L("Mode UPS", "UPS mode")], ["#EA580C", L("Perlu tindakan", "Needs action")], ["#DC2626", L("Kritis", "Critical")], ["#64748B", "Offline"]].map(([c, l]) => `<span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full" style="background:${c}"></span>${l}</span>`).join("")}
        </div>
      </div>
      <div class="flex-1 relative min-h-[420px]"><div id="map" class="absolute inset-0"></div></div>
    </div>`;
    if (!window.L || !window.L.map) { $("#map").innerHTML = emptyState("map-pin-off", L("Peta tidak dapat dimuat.", "The map could not be loaded.")); return; }
    this.map = window.L.map("map", { zoomControl: true, attributionControl: true }).setView([-6.55, 106.8], 9);
    // Tile Esri World Street Map (tanpa API key; OSM dan CARTO memblokir klien tanpa key/Referer).
    // Mode gelap dibuat lewat filter CSS pada .leaflet-tile-pane (lihat custom.css).
    window.L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 18, attribution: 'Tiles &copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, OpenStreetMap contributors',
    }).addTo(this.map);
    this.layers = window.L.layerGroup().addTo(this.map);
    this.markers = {};
    for (const u of S.units) {
      const m = window.L.marker([u.lat, u.lng], { icon: this.icon(u) }).addTo(this.map);
      m.bindPopup(() => this.popup(u), { minWidth: 260 });
      m.on("popupopen", (e) => {
        const pel = e.popup.getElement(); if (pel._kBound) return; pel._kBound = true;
        pel.addEventListener("click", (ev) => {
          const b = ev.target.closest("[data-pop]"); if (!b) return;
          if (b.dataset.pop === "detail") openUnit(u.id);
          if (b.dataset.pop === "wa") go(`#/whatsapp/${u.id}`);
          if (b.dataset.pop === "kirim") openDeliveryModal(u.id);
        });
      });
      this.markers[u.id] = m;
    }
    this.drawRoutes();
    this.map.fitBounds(window.L.latLngBounds([...S.units.map((u) => [u.lat, u.lng]), [WAREHOUSE.lat, WAREHOUSE.lng]]).pad(0.15));
    $("#map-filter").addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) { this.filter = b.dataset.v; this.tick(); } });
    $("#map-routes").addEventListener("change", (e) => { this.showRoutes = e.target.checked; this.drawRoutes(); });
    $("#map-list").addEventListener("click", (e) => { const b = e.target.closest("[data-unit]"); if (b) this.focus(b.dataset.unit); });
    this.tick();
    setTimeout(() => this.map && this.map.invalidateSize(), 60);
    if (arg) setTimeout(() => this.focus(arg), 120);
  },
  icon(u) {
    const s = unitStatus(u);
    return window.L.divIcon({ className: "k-marker", iconSize: [64, 40], iconAnchor: [32, 34], popupAnchor: [0, -30],
      html: `<div style="display:flex;flex-direction:column;align-items:center;gap:2px"><span style="font:700 12px Inter,sans-serif;background:var(--color-surface);color:var(--color-ink);border:1px solid var(--color-line-strong);border-radius:6px;padding:1px 6px;white-space:nowrap">${u.id}</span><span style="width:18px;height:18px;border-radius:50%;background:${s.color};border:3px solid #fff;box-shadow:0 0 0 1.5px ${s.color}66,0 2px 6px rgba(15,23,42,.3)"></span></div>` });
  },
  popup(u) {
    const b = bandNow(u); const off = !u.online;
    return `<div style="font-family:Inter,sans-serif;min-width:250px">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><b style="font-size:16px">${u.id}</b>${statusChip(u)}</div>
      <div style="color:var(--color-soft);font-size:14px">${u.mitra} · ${u.kota}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;margin-top:8px;font-size:14px">
        <span>${off ? "–" : dec(u.temp) + " °C"}</span><span>${L("Ideal", "Ideal")} ${b.idealMin}–${b.idealMax} °C</span>
        <span>CO ${off ? "–" : dec(u.co) + " ppm"}</span><span>${u.power === "ups" ? "UPS " + Math.round(u.battery) + "%" : L("PLN normal", "Grid normal")}</span>
        <span>Hopper ${Math.round(u.hopper)}%</span><span>DOC ${L("hari", "day")} ${ageAt(u, S.now)}</span></div>
      <div style="display:flex;gap:6px;margin-top:10px">
        <button class="btn btn-primary btn-sm" data-pop="detail">${L("Detail", "Details")}</button><button class="btn btn-outline btn-sm" data-pop="wa">WhatsApp</button><button class="btn btn-outline btn-sm" data-pop="kirim">${L("Isi ulang", "Refill")}</button></div></div>`;
  },
  drawRoutes() {
    if (!this.layers) return;
    this.layers.clearLayers();
    if (!this.showRoutes) return;
    window.L.marker([WAREHOUSE.lat, WAREHOUSE.lng], { icon: window.L.divIcon({ className: "k-marker", iconSize: [34, 34], iconAnchor: [17, 17], html: `<div style="width:34px;height:34px;border-radius:10px;background:#0F5132;color:#fff;display:grid;place-items:center;box-shadow:0 2px 8px rgba(15,23,42,.35)">${ic("warehouse", "w-[18px] h-[18px]")}</div>` }) })
      .bindPopup(`<b>${WAREHOUSE.name()}</b><br><span>${WAREHOUSE.kota}</span><br>${L("Stok", "Stock")}: ${num(S.stock.cangkang)} kg ${L("cangkang sawit", "palm kernel shell")} · ${num(S.stock.pelet)} kg ${L("pelet kayu", "wood pellets")}`).addTo(this.layers);
    for (const d of S.deliveries.filter((x) => x.status !== "selesai")) {
      const u = unitById(d.unit);
      window.L.polyline([[WAREHOUSE.lat, WAREHOUSE.lng], [u.lat, u.lng]], { color: d.status === "perjalanan" ? "#EA580C" : (UI.theme === "dark" ? "#5EE38F" : "#0F5132"), weight: 3, dashArray: d.status === "perjalanan" ? null : "6 8", opacity: 0.85 })
        .bindTooltip(`${d.id} · ${d.kg} kg → ${u.id} · ${DEL_STATUS[d.status].label().toLowerCase()} (${L("tiba", "ETA")} ±${hhmm(d.eta)})`, { sticky: true }).addTo(this.layers);
    }
  },
  focus(id) {
    const u = unitById(id); const m = this.markers[id]; if (!u || !m || !this.map) return;
    this.map.flyTo([u.lat, u.lng], 12, { duration: 0.6 });
    setTimeout(() => m.openPopup(), 650);
  },
  tick() {
    if (!this.map) return;
    $$("#map-filter [data-v]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === this.filter)));
    const list = S.units.filter((u) => this.filter === "semua" || (this.filter === "tindakan" ? needsAction(u) : u.power === "ups"));
    $("#map-list").innerHTML = list.map((u) => {
      const s = unitStatus(u);
      return `<button class="w-full text-left px-4 py-3.5 hover:bg-muted flex gap-3" data-unit="${u.id}">
        <span class="mt-1.5 w-3 h-3 rounded-full flex-none" style="background:${s.color}"></span>
        <span class="flex-1 min-w-0"><span class="flex items-center justify-between gap-2"><b class="text-[15px]">${u.id}</b>${statusChip(u)}</span>
        <span class="block text-[14px] text-body truncate">${u.mitra} · ${u.kota}</span>
        <span class="block text-[13.5px] text-faint tnum mt-0.5">${u.online ? `${dec(u.temp)} °C · CO ${dec(u.co)} ppm · hopper ${Math.round(u.hopper)}%` : L(`Offline sejak ${hhmm(u.lastSeen)}`, `Offline since ${hhmm(u.lastSeen)}`)}</span></span></button>`;
    }).join("") || emptyState("map-pin", L("Tidak ada unit pada filter ini.", "No units match this filter."));
    for (const u of S.units) {
      const m = this.markers[u.id]; if (!m) continue;
      const key = unitStatus(u).key;
      if (m._k !== key) { m.setIcon(this.icon(u)); m._k = key; }
      m.setOpacity(list.includes(u) ? 1 : 0.3);
      if (m.isPopupOpen()) m.setPopupContent(this.popup(u));
    }
  },
  onChange() { this.drawRoutes(); this.tick(); },
  unmount() { if (this.map) this.map.remove(); this.map = null; this.markers = {}; },
};

/* =================================================================== NOTIFIKASI */
const PageNotif = {
  filter: "semua",
  mount(el) {
    el.innerHTML = wrap(`<div class="grid grid-cols-1 xl:grid-cols-3 gap-5">
      <section class="card xl:col-span-2 overflow-hidden">
        <div class="px-5 pt-4 pb-3 flex flex-wrap items-center justify-between gap-2">
          <div class="seg flex-wrap" id="nf-filter"></div>
          <button class="btn btn-ghost btn-sm" data-nf="readall">${ic("check-check", "w-4 h-4")}${L("Tandai semua dibaca", "Mark all as read")}</button>
        </div>
        <div id="nf-list" class="divide-y divide-line border-t border-line"></div>
      </section>
      <section class="space-y-5">
        <div class="card overflow-hidden">${sectionHead(L("Tiket teknisi", "Technician tickets"), `<span class="text-[13.5px] text-faint" id="tk-count"></span>`)}<div id="tk-list" class="divide-y divide-line border-t border-line"></div></div>
        <div class="px-1">
          <h3 class="h-sec">${L("Saluran notifikasi", "Alert channels")}</h3>
          <ul class="mt-2 space-y-2 text-[14.5px] text-body">
            <li class="flex items-start gap-2.5">${ic("monitor", "w-[18px] h-[18px] mt-0.5 text-faint")}${L(`${it("Dashboard")} tim operasional, waktu nyata`, "Operations dashboard, real time")}</li>
            <li class="flex items-start gap-2.5">${ic("message-circle", "w-[18px] h-[18px] mt-0.5 text-[#25D366]")}${L("WhatsApp peternak dan anak kandang, otomatis", "WhatsApp to farmers and farmhands, automatic")}</li>
            <li class="flex items-start gap-2.5">${ic("smartphone", "w-[18px] h-[18px] mt-0.5 text-faint")}${L("Telepon otomatis bila status kritis tidak dibaca 10 menit (rencana)", "Automatic call if a critical alert stays unread for 10 minutes (planned)")}</li>
          </ul><a href="#/pengaturan" class="btn btn-outline btn-sm mt-3">${ic("sliders-horizontal", "w-4 h-4")}${L("Atur ambang dan saluran", "Set thresholds and channels")}</a></div>
      </section></div>`);
    el.onclick = (e) => {
      const f = e.target.closest("#nf-filter [data-v]"); if (f) { this.filter = f.dataset.v; return this.tick(); }
      if (e.target.closest("[data-nf=readall]")) { S.alerts.forEach((a) => (a.read = true)); emit("change"); return; }
      const b = e.target.closest("[data-na]");
      if (b) {
        const a = S.alerts.find((x) => x.id === +b.dataset.id); a.read = true;
        const k = b.dataset.na;
        if (k === "open") openUnit(a.unit);
        if (k === "wa") go(`#/whatsapp/${a.unit}`);
        if (k === "handle") { a.status = "ditangani"; toast(L("Peringatan ditandai ditangani", "Alert marked in progress"), { icon: "check" }); }
        if (k === "done") { a.status = "selesai"; toast(L("Peringatan diselesaikan", "Alert resolved"), { icon: "circle-check" }); }
        if (k === "tech") openTicketModal(a.unit);
        if (k === "kirim") openDeliveryModal(a.unit);
        emit("change"); return;
      }
      const row = e.target.closest("[data-nrow]"); if (row) { const a = S.alerts.find((x) => x.id === +row.dataset.nrow); if (a && !a.read) { a.read = true; emit("change"); } }
      const t = e.target.closest("[data-tk]");
      if (t) {
        const tk = S.tickets.find((x) => x.id === t.dataset.id);
        if (t.dataset.tk === "next") {
          tk.status = { ditugaskan: "dalam perjalanan", "dalam perjalanan": "tiba di lokasi", "tiba di lokasi": "selesai" }[tk.status] || "selesai";
          if (tk.status === "selesai") logT(unitById(tk.unit), () => L(`Tiket ${tk.id} selesai dikerjakan ${tk.tech}`, `Ticket ${tk.id} finished by ${tk.tech}`), "green");
          toast(`${tk.id}: ${TK_STATUS[tk.status].label().toLowerCase()}`, { icon: "wrench" });
        }
        emit("change");
      }
    };
    this.tick();
  },
  tick() {
    const counts = { semua: S.alerts.length, belum: S.alerts.filter((a) => !a.read).length, kritis: S.alerts.filter((a) => a.sev === "kritis").length, peringatan: S.alerts.filter((a) => a.sev === "peringatan").length, info: S.alerts.filter((a) => a.sev === "info").length, aktif: S.alerts.filter((a) => a.status !== "selesai").length };
    const labels = { semua: L("Semua", "All"), belum: L("Belum dibaca", "Unread"), aktif: L("Aktif", "Active"), kritis: L("Kritis", "Critical"), peringatan: L("Peringatan", "Warning"), info: "Info" };
    $("#nf-filter").innerHTML = Object.keys(labels).map((k) => `<button data-v="${k}" aria-pressed="${this.filter === k}">${labels[k]} <span class="tnum text-faint">${counts[k]}</span></button>`).join("");
    const list = S.alerts.filter((a) => this.filter === "semua" || (this.filter === "belum" ? !a.read : this.filter === "aktif" ? a.status !== "selesai" : a.sev === this.filter));
    $("#nf-list").innerHTML = list.map((a) => `
      <div class="px-5 py-4 flex gap-3.5 ${a.read ? "" : "soft-green"}" data-nrow="${a.id}">
        <span class="mt-0.5 ${SEV[a.sev].text}">${ic(SEV[a.sev].icon, "w-5 h-5")}</span>
        <div class="flex-1 min-w-0">
          <div class="flex flex-wrap items-center gap-2"><b class="text-[15px]">${tx(a.title)}</b>${!a.read ? `<span class="w-2 h-2 rounded-full bg-emerald-500"></span>` : ""}</div>
          <p class="text-[14px] text-soft mt-0.5">${tx(a.msg)}</p>
          <div class="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-faint">${sevChip(a.sev)}<span class="chip ${ALERT_STATUS[a.status].tone}">${ALERT_STATUS[a.status].label()}</span><span class="tnum">${dayWord(a.t)}, ${hhmm(a.t)} WIB</span>${a.unit ? `<span>· ${a.unit}</span>` : ""}${a.waSent ? `<span class="flex items-center gap-1 t-green font-semibold">${ic("check-check", "w-4 h-4")}${L("WA terkirim", "WhatsApp sent")}</span>` : ""}</div>
          <div class="mt-2.5 flex flex-wrap gap-1.5">
            ${a.unit ? `<button class="btn btn-outline btn-sm" data-na="open" data-id="${a.id}">${ic("eye", "w-4 h-4")}${L("Buka unit", "Open unit")}</button>` : ""}
            ${a.waSent ? `<button class="btn btn-outline btn-sm" data-na="wa" data-id="${a.id}">${ic("message-circle", "w-4 h-4")}${L("Lihat WA", "View WhatsApp")}</button>` : ""}
            ${a.type === "hopper" && a.status !== "selesai" ? `<button class="btn btn-outline btn-sm" data-na="kirim" data-id="${a.id}">${ic("truck", "w-4 h-4")}${L("Jadwalkan isi", "Schedule refill")}</button>` : ""}
            ${["co", "offline", "suhu"].includes(a.type) && a.status !== "selesai" ? `<button class="btn btn-outline btn-sm" data-na="tech" data-id="${a.id}">${ic("wrench", "w-4 h-4")}${L("Tugaskan teknisi", "Assign technician")}</button>` : ""}
            ${a.status === "baru" ? `<button class="btn btn-ghost btn-sm" data-na="handle" data-id="${a.id}">${L("Tangani", "Take on")}</button>` : ""}
            ${a.status !== "selesai" ? `<button class="btn btn-ghost btn-sm" data-na="done" data-id="${a.id}">${L("Selesaikan", "Resolve")}</button>` : ""}
          </div></div></div>`).join("") || emptyState("bell-off", L("Tidak ada notifikasi pada filter ini.", "No alerts match this filter."));
    const next = { ditugaskan: L("Berangkat", "Depart"), "dalam perjalanan": L("Tiba di lokasi", "Arrived"), "tiba di lokasi": L("Selesai", "Finish") };
    $("#tk-count").textContent = L(`${S.tickets.filter((t) => t.status !== "selesai").length} aktif`, `${S.tickets.filter((t) => t.status !== "selesai").length} active`);
    $("#tk-list").innerHTML = S.tickets.map((tk) => `<div class="px-5 py-3.5">
      <div class="flex items-center justify-between gap-2"><b class="text-[14.5px]">${tk.id} · ${tk.unit}</b><span class="chip ${TK_STATUS[tk.status].tone}">${TK_STATUS[tk.status].label()}</span></div>
      <p class="text-[14px] text-soft mt-0.5">${tx(tk.reason)}</p>
      <div class="flex items-center justify-between gap-2 mt-1.5"><span class="text-[13.5px] text-faint">${ic("user", "w-4 h-4 inline -mt-0.5")} ${tk.tech} · ETA ${hhmm(tk.eta)} WIB</span>
      ${next[tk.status] ? `<button class="btn btn-outline btn-sm" data-tk="next" data-id="${tk.id}">${next[tk.status]}</button>` : ""}</div></div>`).join("") || emptyState("wrench", L("Belum ada tiket.", "No tickets yet."));
  },
  unmount() { page().onclick = null; },
};

/* =================================================================== LOGISTIK */
const PageLogistik = {
  mount(el) {
    el.innerHTML = wrap(`
      <section id="lg-kpi"></section>
      <section class="mt-5 grid grid-cols-1 2xl:grid-cols-5 gap-5">
        <div class="card 2xl:col-span-3 overflow-hidden">
          ${sectionHead(L(`Prakiraan ${it("hopper")} per unit`, "Hopper forecast per unit"), `<button class="btn btn-primary btn-sm" data-lg="new">${ic("plus", "w-4 h-4")}${L("Jadwalkan pengiriman", "Schedule delivery")}</button>`)}
          <div class="overflow-x-auto border-t border-line"><table class="w-full min-w-[740px]"><thead><tr><th class="th pl-5">Unit</th><th class="th">${L(`Sisa ${it("hopper")}`, "Hopper left")}</th><th class="th">${L("Konsumsi", "Usage")}</th><th class="th">${L("Perkiraan habis", "Runs out")}</th><th class="th">${L("Rekomendasi", "Advice")}</th><th class="th pr-4"></th></tr></thead><tbody id="lg-units" class="divide-y divide-line"></tbody></table></div>
        </div>
        <div class="card 2xl:col-span-2 overflow-hidden">${sectionHead(L("Jadwal pengiriman", "Delivery schedule"), `<span class="text-[13px] text-faint">${L("Asal", "From")}: ${WAREHOUSE.name()}</span>`)}<div id="lg-del" class="divide-y divide-line border-t border-line"></div></div>
      </section>
      ${note(L(`Kurir berangkat otomatis 30 menit sebelum perkiraan tiba, dan ${it("hopper")} terisi saat tiba. Tombol di jadwal bisa dipakai untuk mempercepat. Prakiraan memakai laju konsumsi rata-rata tiap unit. Pengiriman dibulatkan ke 10 kg dengan campuran 90% cangkang sawit dan 10% pelet kayu SNI.`, "Couriers leave automatically 30 minutes before the expected arrival and the hopper fills on arrival. The buttons in the schedule can speed this up. Forecasts use each unit's average usage. Deliveries are rounded to 10 kg with a 90% palm kernel shell and 10% SNI wood pellet blend."), "mt-4")}`);
    el.onclick = (e) => {
      const b = e.target.closest("[data-lg]"); if (!b) return;
      const k = b.dataset.lg;
      if (k === "new") openDeliveryModal(b.dataset.unit || S.units.slice().sort((a, c) => a.hopper - c.hopper)[0].id);
      if (k === "unit") openUnit(b.dataset.unit);
      if (k === "go" || k === "arrive" || k === "cancel") {
        const d = S.deliveries.find((x) => x.id === b.dataset.id); const u = unitById(d.unit);
        if (k === "go") { deliveryGo(d); toast(L(`${d.id} berangkat, peternak diberi tahu lewat WA`, `${d.id} left, the farmer was told on WhatsApp`), { icon: "truck" }); }
        if (k === "arrive") { deliveryArrive(d); toast(L(`${d.id} selesai, ${it("hopper")} ${u.id} kini ${Math.round(u.hopper)}%`, `${d.id} delivered, hopper ${u.id} is now ${Math.round(u.hopper)}%`), { icon: "circle-check" }); }
        if (k === "cancel") { S.deliveries = S.deliveries.filter((x) => x !== d); toast(L(`${d.id} dibatalkan`, `${d.id} cancelled`), { icon: "x" }); }
        emit("change");
      }
    };
    this.tick();
  },
  tick() {
    const need = S.units.filter((u) => hoursLeft(u) < 8);
    const perDay = S.units.reduce((a, u) => a + u.kgph, 0) * 24;
    const stockDays = (S.stock.cangkang + S.stock.pelet) / perDay;
    $("#lg-kpi").innerHTML = statGrid([
      { label: L("Stok cangkang sawit", "Palm kernel shell stock"), icon: "warehouse", iconTone: "t-green", value: `${num(S.stock.cangkang)} ${unitTxt("kg")}`, sub: WAREHOUSE.name() },
      { label: L("Stok pelet kayu SNI", "SNI wood pellet stock"), icon: "package", iconTone: "t-amber", value: `${num(S.stock.pelet)} ${unitTxt("kg")}`, sub: L("Campuran 10% untuk nyala stabil", "10% blend for a steady burn") },
      { label: L("Cukup untuk armada", "Fleet coverage"), icon: "calendar-clock", iconTone: "t-sky", value: `±${dec(stockDays, 1)} ${unitTxt(L("hari", "days"))}`, sub: L(`Konsumsi ±${num(perDay)} kg per hari`, `Usage about ${num(perDay)} kg per day`) },
      { label: L("Unit habis < 8 jam", "Units out in < 8 h"), icon: "triangle-alert", iconTone: need.length ? "t-orange" : "t-green", value: `${need.length} ${unitTxt("unit")}`, tone: need.length ? "t-orange" : "", sub: L(`${S.deliveries.filter((d) => d.status !== "selesai").length} pengiriman aktif`, `${S.deliveries.filter((d) => d.status !== "selesai").length} active deliveries`) },
    ]);
    $("#lg-units").innerHTML = S.units.slice().sort((a, b) => hoursLeft(a) - hoursLeft(b)).map((u) => {
      const h = hoursLeft(u); const pend = S.deliveries.find((d) => d.unit === u.id && d.status !== "selesai");
      const rec = pend ? `<span class="chip tone-sky">${ic("truck", "w-3.5 h-3.5")}${pend.id} · ${L("tiba", "ETA")} ${hhmm(pend.eta)}</span>` : h < 4 ? `<span class="chip tone-red">${L("Kirim sekarang", "Send now")}</span>` : h < 8 ? `<span class="chip tone-orange">${L("Kirim hari ini", "Send today")}</span>` : `<span class="chip tone-green">${L("Aman", "Fine")}</span>`;
      return `<tr class="hover:bg-muted"><td class="td pl-5"><button class="font-semibold hover:underline" data-lg="unit" data-unit="${u.id}">${u.id}</button><div class="text-[13px] text-faint">${u.mitra}</div></td>
        <td class="td">${hopperBar(u, "w-20")}</td><td class="td tnum text-body">${dec(u.kgph)} kg/${L("jam", "h")}</td>
        <td class="td tnum">${u.burner === "on" ? `${hhmm(S.now + h * 60)} WIB <span class="text-faint">(±${dec(h, 1)} ${L("j", "h")})</span>` : `<span class="text-faint">${L("pemanas tidak aktif", "heater not running")}</span>`}</td><td class="td">${rec}</td>
        <td class="td pr-4 text-right">${pend ? "" : `<button class="btn btn-outline btn-sm" data-lg="new" data-unit="${u.id}">${ic("truck", "w-4 h-4")}${L("Kirim", "Send")}</button>`}</td></tr>`;
    }).join("");
    $("#lg-del").innerHTML = S.deliveries.map((d) => { const u = unitById(d.unit); const step = ["dijadwalkan", "perjalanan", "selesai"].indexOf(d.status); return `
      <div class="px-5 py-3.5">
        <div class="flex items-center justify-between gap-2"><b class="text-[14.5px]">${d.id} → ${u.id}</b><span class="chip ${DEL_STATUS[d.status].tone}">${DEL_STATUS[d.status].label()}</span></div>
        <div class="text-[14px] text-soft mt-0.5">${d.kg} kg (${num(d.kg * 0.9)} ${L("cangkang", "shell")} + ${num(d.kg * 0.1)} ${L("pelet", "pellets")}) · ${esc(courierName(d.courier))}</div>
        <div class="mt-2 flex items-center gap-1.5">${[0, 1, 2].map((i) => `<span class="h-1.5 flex-1 rounded-full ${i <= step ? "bg-kalora-600" : "bg-muted"}"></span>`).join("")}</div>
        <div class="mt-2 flex items-center justify-between gap-2"><span class="text-[13.5px] text-faint tnum">${d.status === "selesai" ? `${L("Tiba", "Arrived")} ${hhmm(d.done ?? d.eta)} WIB` : `${L("Perkiraan tiba", "Expected")} ${hhmm(d.eta)} WIB`}</span>
          <span class="flex gap-1.5">${d.status === "dijadwalkan" ? `<button class="btn btn-ghost btn-sm" data-lg="cancel" data-id="${d.id}">${L("Batalkan", "Cancel")}</button><button class="btn btn-primary btn-sm" data-lg="go" data-id="${d.id}">${L("Berangkatkan", "Dispatch")}</button>` : d.status === "perjalanan" ? `<button class="btn btn-primary btn-sm" data-lg="arrive" data-id="${d.id}">${L("Tandai tiba", "Mark arrived")}</button>` : ""}</span></div></div>`; }).join("") || emptyState("truck", L("Belum ada pengiriman.", "No deliveries yet."));
  },
  unmount() { page().onclick = null; },
};

/* =================================================================== LAPORAN */
const PageLaporan = {
  period: "siklus", charts: [],
  calc() {
    const a = S.settings.assume;
    const P = { siklus: { label: () => L("siklus berjalan", "current cycle"), days: null, duty: 0.8 }, "7": { label: () => L("7 hari terakhir", "last 7 days"), days: 7, duty: 0.8 }, "30": { label: () => L("30 hari terakhir", "last 30 days"), days: 30, duty: 0.45 } }[this.period];
    const rows = S.units.map((u) => {
      const days = P.days ?? ageAt(u, S.now);
      const kg = u.kgph * 24 * days * P.duty;
      const heat = kg * a.lhv * a.effBio;
      const lpg = heat / (a.lpgKwh * a.effLpg);
      return { u, days, kg, heat, lpg, co2: lpg * a.lpgCo2, costBio: kg * a.bioPrice, costLpg: lpg * a.lpgPrice };
    });
    const sum = (k) => rows.reduce((x, r) => x + r[k], 0);
    return { P, rows, kg: sum("kg"), heat: sum("heat"), lpg: sum("lpg"), co2: sum("co2"), costBio: sum("costBio"), costLpg: sum("costLpg") };
  },
  /** Persentase waktu suhu dalam rentang ideal per unit, dihitung dari telemetri simulasi 24 jam terakhir. */
  tirPerUnit() {
    return S.units.map((u) => {
      let n = 0, ok = 0;
      for (const p of u.history) {
        if (p.offline || p.t < S.now - 1440) continue;
        const b = bandFor(ageAt(u, p.t)); n++;
        if (p.temp >= b.idealMin - 0.3 && p.temp <= b.idealMax + 0.3) ok++;
      }
      return { id: u.id, v: n ? (ok / n) * 100 : 0 };
    });
  },
  mount(el) {
    el.innerHTML = wrap(`
      <div class="flex flex-wrap items-center justify-between gap-3 no-print">
        <div class="seg" id="rp-period"><button data-v="siklus">${L("Siklus berjalan", "Current cycle")}</button><button data-v="7">${L("7 hari", "7 days")}</button><button data-v="30">${L("30 hari", "30 days")}</button></div>
        <div class="flex gap-2"><button class="btn btn-outline" data-rp="csv">${ic("download", "w-4 h-4")}${L("Unduh CSV", "Download CSV")}</button><button class="btn btn-outline" data-rp="print">${ic("printer", "w-4 h-4")}${L("Cetak atau PDF", "Print or PDF")}</button></div>
      </div>
      <section id="rp-kpi" class="mt-4"></section>
      <section class="mt-5 grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div class="card"><div class="px-5 pt-4"><h3 class="h-sec">${L("Biomassa terpakai per unit (kg)", "Biomass used per unit (kg)")}</h3><p class="text-[13.5px] text-faint">${L("Cangkang sawit dan pelet kayu", "Palm kernel shell and wood pellets")}</p></div><div class="relative h-[270px] p-3"><canvas id="rp-bar"></canvas></div></div>
        <div class="card"><div class="px-5 pt-4"><h3 class="h-sec">${L("Waktu suhu dalam rentang ideal per unit (%)", "Time in the ideal range per unit (%)")}</h3><p class="text-[13.5px] text-faint">${L("Dihitung dari telemetri simulasi 24 jam terakhir", "Calculated from the last 24 hours of simulated telemetry")}</p></div><div class="relative h-[270px] p-3"><canvas id="rp-line"></canvas></div></div>
      </section>
      <section class="mt-6">
        <h3 class="h-sec flex items-center gap-2">${ic("leaf", "w-5 h-5 t-green")}${L("Dampak dan ekonomi (estimasi)", "Impact and economics (estimate)")}</h3>
        <p class="text-[13.5px] text-faint mt-0.5">${L("Dibandingkan bila panas yang sama dihasilkan brooder LPG. Asumsi bisa diubah dan angka ikut menyesuaikan.", "Compared with producing the same heat in an LPG brooder. Assumptions can be edited and the numbers follow.")}</p>
        <div id="rp-impact" class="mt-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-x-8 gap-y-5"></div>
        <details class="mt-5 no-print">
          <summary class="text-[14.5px] font-semibold cursor-pointer text-body">${L("Asumsi perhitungan", "Calculation assumptions")}</summary>
          <div class="mt-3 grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3" id="rp-assume"></div>
        </details>
      </section>`);
    const A = [["lhv", L("Nilai kalor biomassa (kWh/kg)", "Biomass heating value (kWh/kg)"), 0.1], ["effBio", L("Efisiensi tungku biomassa", "Biomass stove efficiency"), 0.01], ["lpgKwh", L("Nilai kalor LPG (kWh/kg)", "LPG heating value (kWh/kg)"), 0.1], ["effLpg", L("Efisiensi brooder LPG", "LPG brooder efficiency"), 0.01], ["lpgCo2", L("Faktor emisi LPG (kg CO₂/kg)", "LPG emission factor (kg CO₂/kg)"), 0.01], ["lpgPrice", L("Harga LPG (Rp/kg)", "LPG price (Rp/kg)"), 500], ["bioPrice", L("Harga biomassa (Rp/kg)", "Biomass price (Rp/kg)"), 100]];
    $("#rp-assume").innerHTML = A.map(([k, l, s]) => `<label><span class="label">${l}</span><input type="number" step="${s}" class="field tnum" data-as="${k}" value="${S.settings.assume[k]}"></label>`).join("");
    el.oninput = (e) => { const i = e.target.closest("[data-as]"); if (i && i.value !== "") { S.settings.assume[i.dataset.as] = +i.value; saveSettings(); this.render(); } };
    el.onclick = (e) => {
      const p = e.target.closest("#rp-period [data-v]"); if (p) { this.period = p.dataset.v; this.render(); }
      const b = e.target.closest("[data-rp]"); if (!b) return;
      if (b.dataset.rp === "print") window.print();
      if (b.dataset.rp === "csv") this.csv();
    };
    this.render();
  },
  render() {
    $$("#rp-period [data-v]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === this.period)));
    const c = this.calc(); const col = CT();
    const outages = S.units.reduce((a, u) => a + u.outages.length, 0);
    const cut = S.units.reduce((a, u) => a + u.cutoffs.length, 0);
    const tir = this.tirPerUnit(); const tirAvg = tir.reduce((a, x) => a + x.v, 0) / tir.length;
    $("#rp-kpi").innerHTML = statGrid([
      { label: L("Energi panas tersalur", "Heat delivered"), value: `${dec(c.heat / 1000, 1)} ${unitTxt("MWh")}`, sub: L(`termal · ${c.P.label()}`, `thermal · ${c.P.label()}`) },
      { label: L("Biomassa terpakai", "Biomass used"), value: `${dec(c.kg / 1000, 2)} ${unitTxt("ton")}`, sub: L("90% cangkang sawit", "90% palm kernel shell") },
      { label: L("Suhu dalam rentang ideal", "Time in ideal range"), value: `${dec(tirAvg, 1)}%`, sub: L("rata-rata armada, 24 jam terakhir", "fleet average, last 24 h") },
      { label: L("PLN padam tertangani", "Outages covered"), value: `${outages}/${outages}`, sub: L("ditopang UPS LiFePO4", "carried by the LiFePO4 UPS") },
      { label: "Auto-cutoff CO", value: `${cut}×`, sub: cut ? L("semua tercatat dan ditindaklanjuti", "all logged and followed up") : L("tidak ada kejadian", "no events") },
      { label: L("Ketersediaan layanan", "Service availability"), value: dec(99.4, 1) + "%", sub: L("contoh, belum dari data pilot", "example, not from pilot data") },
    ], "grid-cols-2 xl:grid-cols-3");
    $("#rp-impact").innerHTML = [
      ["flame", L("LPG tergantikan", "LPG replaced"), `${num(c.lpg)} kg`, L(`≈ ${num(c.lpg / 12)} tabung 12 kg`, `≈ ${num(c.lpg / 12)} cylinders of 12 kg`), "t-orange"],
      ["cloud", L("Emisi CO₂ fosil dihindari", "Fossil CO₂ avoided"), `${dec(c.co2 / 1000, 2)} ton`, L("dari pembakaran LPG yang tidak terjadi", "from LPG that is not burned"), "t-sky"],
      ["recycle", L("Limbah sawit termanfaatkan", "Palm waste used"), `${dec((c.kg * 0.9) / 1000, 2)} ton`, L("cangkang sawit sebagai bahan bakar", "palm kernel shell as fuel"), "t-green"],
      ["wallet", L("Selisih biaya energi", "Energy cost difference"), rp(c.costLpg - c.costBio), L(`biomassa ${rp(c.costBio)} vs LPG ${rp(c.costLpg)}`, `biomass ${rp(c.costBio)} vs LPG ${rp(c.costLpg)}`), "t-amber"],
    ].map(([i, l, v, s, t]) => `<div><div class="flex items-center gap-2 text-[14px] font-semibold text-soft"><span class="${t}">${ic(i, "w-[18px] h-[18px]")}</span>${l}</div><div class="text-[24px] font-bold tracking-tight tnum mt-0.5">${v}</div><div class="text-[13.5px] text-faint">${s}</div></div>`).join("");
    this.charts.forEach((x) => x.destroy()); this.charts = [];
    const scales = (fmt) => ({ x: { grid: { display: false }, ticks: { color: col.tick } }, y: { grid: { color: col.grid }, border: { display: false }, ticks: { color: col.tick, callback: fmt } } });
    this.charts.push(new Chart($("#rp-bar"), {
      type: "bar", data: { labels: c.rows.map((r) => r.u.id), datasets: [{ data: c.rows.map((r) => Math.round(r.kg)), backgroundColor: col.bar, borderRadius: { topLeft: 4, topRight: 4 }, borderSkipped: "bottom", maxBarThickness: 28 }] },
      options: { animation: false, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { backgroundColor: col.tip, callbacks: { label: (x) => `${num(x.parsed.y)} kg` } } }, scales: scales((v) => num(v)) },
    }));
    const sc = scales((v) => `${v}%`); sc.y.min = Math.min(80, Math.floor(Math.min(...tir.map((x) => x.v)) / 5) * 5); sc.y.max = 100;
    this.charts.push(new Chart($("#rp-line"), {
      type: "bar", data: { labels: tir.map((x) => x.id), datasets: [{ data: tir.map((x) => +x.v.toFixed(1)), backgroundColor: col.line, borderRadius: { topLeft: 4, topRight: 4 }, borderSkipped: "bottom", maxBarThickness: 28 }] },
      options: { animation: false, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { backgroundColor: col.tip, callbacks: { label: (x) => L(`${dec(x.parsed.y)}% dalam rentang ideal`, `${dec(x.parsed.y)}% in the ideal range`) } } }, scales: sc },
    }));
  },
  csv() {
    const c = this.calc(); const sep = LANG === "en" ? "," : ";";
    const head = L(["Unit", "Mitra", "Kota", "Hari dihitung", "Biomassa (kg)", "Panas tersalur (kWh)", "LPG setara (kg)", "CO2 dihindari (kg)", "Biaya biomassa (Rp)", "Biaya LPG setara (Rp)"], ["Unit", "Partner", "City", "Days counted", "Biomass (kg)", "Heat delivered (kWh)", "LPG equivalent (kg)", "CO2 avoided (kg)", "Biomass cost (Rp)", "LPG-equivalent cost (Rp)"]);
    const lines = [head, ...c.rows.map((r) => [r.u.id, r.u.mitra, r.u.kota, r.days, Math.round(r.kg), Math.round(r.heat), Math.round(r.lpg), Math.round(r.co2), Math.round(r.costBio), Math.round(r.costLpg)])];
    const csv = "﻿" + lines.map((l) => l.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(sep)).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `kalora-report-${this.period}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast(L("Laporan CSV diunduh, siap dibuka di Excel", "CSV report downloaded, ready for Excel"), { icon: "download" });
  },
  tick() {},
  unmount() { this.charts.forEach((x) => x.destroy()); this.charts = []; page().oninput = page().onclick = null; },
};

/* =================================================================== MITRA DAN TAGIHAN */
const PageMitra = {
  mount(el) {
    el.innerHTML = wrap(`
      <div class="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-6">
        <p class="flex-1 text-[15px] text-body leading-relaxed">${ic("handshake", "w-5 h-5 inline -mt-1 mr-2 text-brand")}${L(`<b>Model ${it("Heat-as-a-Service")}.</b> Peternak tidak membeli mesin. Mereka membayar per ekor DOC per siklus ${it("brooding")}, sedangkan pemasangan, biomassa, pemantauan 24 jam, UPS, dan perawatan ditanggung Kalora.`, "<b>Heat-as-a-Service model.</b> Farmers do not buy a machine. They pay per chick per brooding cycle, and Kalora covers installation, biomass, 24-hour monitoring, UPS and maintenance.")}</p>
        <label class="flex items-center gap-2 text-[14px] font-semibold whitespace-nowrap">${L("Tarif ilustrasi Rp", "Illustrative rate Rp")} <input type="number" step="10" min="0" class="field w-24 tnum" id="tariff" value="${S.settings.tariff}"> ${L("per ekor per siklus", "per bird per cycle")}</label>
      </div>
      <section id="mt-kpi" class="mt-4"></section>
      <section class="mt-5 card overflow-hidden">${sectionHead(L("Kontrak dan tagihan siklus berjalan", "Contracts and invoices, current cycle"))}
        <div class="overflow-x-auto border-t border-line"><table class="w-full min-w-[920px]"><thead><tr><th class="th pl-5">${L("Mitra", "Partner")}</th><th class="th">${L("Kontak WA", "WhatsApp contact")}</th><th class="th">${L("Populasi", "Population")}</th><th class="th">${L("Mulai siklus", "Cycle start")}</th><th class="th">${L("Tagihan", "Invoice")}</th><th class="th">Status</th><th class="th pr-4 text-right">${L("Aksi", "Actions")}</th></tr></thead><tbody id="mt-body" class="divide-y divide-line"></tbody></table></div></section>
      ${note(L("Tarif, populasi, dan status pembayaran adalah contoh untuk demo. Sesuaikan dengan skema harga di proposal.", "Rate, population and payment status are examples for the demo. Match them to the pricing in the proposal."), "mt-4")}`);
    $("#tariff").addEventListener("input", (e) => { S.settings.tariff = +e.target.value || 0; saveSettings(); this.tick(); });
    el.onclick = (e) => {
      const b = e.target.closest("[data-mt]"); if (!b) return;
      const u = unitById(b.dataset.unit); const amt = u.pop * S.settings.tariff;
      if (b.dataset.mt === "inv") this.invoice(u);
      if (b.dataset.mt === "paid") {
        u.pay = "lunas"; logT(u, () => L(`Pembayaran siklus diterima (${rp(amt)})`, `Cycle payment received (${rp(amt)})`), "green");
        sendBot(u.id, () => L(`🧾 *PEMBAYARAN DITERIMA*\nTerima kasih, pembayaran siklus ${u.id} sebesar ${rp(amt)} sudah kami terima. ✅`, `🧾 *PAYMENT RECEIVED*\nThank you, the cycle payment for ${u.id} of ${rp(amt)} has been received. ✅`), S.now, "tagihan_lunas");
        toast(L(`${u.mitra} ditandai lunas`, `${u.mitra} marked as paid`), { icon: "circle-check" }); this.tick();
      }
      if (b.dataset.mt === "unit") openUnit(u.id);
    };
    this.tick();
  },
  invoice(u) {
    const amt = u.pop * S.settings.tariff; const no = `INV-2612-${u.id.slice(-2)}`;
    openModal({
      title: `${L("Tagihan", "Invoice")} ${no}`, width: "max-w-xl",
      body: `<div class="flex items-start justify-between"><div class="flex items-center gap-2">${logoMark(30)}<div><b class="text-brand text-[18px]">Kalora</b><div class="text-[13px] text-faint"><i>Heat-as-a-Service</i></div></div></div><div class="text-right text-[13px] text-faint">No. ${no}<br>${L("Siklus mulai", "Cycle start")} ${startLabel(u)}</div></div>
        <div class="mt-4 text-[14.5px]"><div class="text-faint">${L("Ditagihkan kepada", "Billed to")}</div><b>${u.mitra}</b>, ${u.peternak}, ${u.kota}</div>
        <table class="w-full mt-4 text-[14.5px]"><thead><tr class="border-b border-line text-faint"><th class="text-left py-2 font-semibold">${L("Uraian", "Description")}</th><th class="text-right font-semibold">${L("Jumlah", "Amount")}</th></tr></thead>
          <tbody><tr class="border-b border-line"><td class="py-2.5">${L("Layanan panas brooding", "Brooding heat service")} ${num(u.pop)} ${L("ekor", "birds")} × ${rp(S.settings.tariff)}<div class="text-[13px] text-faint">${L("Termasuk biomassa, pemantauan 24 jam, UPS, dan perawatan", "Includes biomass, 24-hour monitoring, UPS and maintenance")}</div></td><td class="text-right tnum">${rp(amt)}</td></tr></tbody>
          <tfoot><tr><td class="py-2.5 font-bold">Total</td><td class="text-right font-bold tnum">${rp(amt)}</td></tr></tfoot></table>
        ${note(L("Contoh tagihan untuk demo, bukan dokumen resmi.", "Sample invoice for the demo, not an official document."), "mt-3")}`,
      footer: `<button class="btn btn-outline" data-close>${L("Tutup", "Close")}</button><button class="btn btn-primary" data-send>${ic("message-circle", "w-4 h-4")}${L("Kirim lewat WhatsApp", "Send on WhatsApp")}</button>`,
      onMount: (el) => $("[data-send]", el).addEventListener("click", () => {
        sendBot(u.id, () => L(`🧾 *TAGIHAN KALORA · ${no}*\nLayanan panas ${iw("brooding")} ${num(u.pop)} ekor × ${rp(S.settings.tariff)}\nTotal: *${rp(amt)}*\nSilakan transfer ke rekening Kalora (demo). Balas *TAGIHAN* untuk cek status.`, `🧾 *KALORA INVOICE · ${no}*\nBrooding heat service ${num(u.pop)} birds × ${rp(S.settings.tariff)}\nTotal: *${rp(amt)}*\nPlease transfer to the Kalora account (demo). Reply *TAGIHAN* to check status.`), S.now, "tagihan_siklus");
        closeModal(); toast(L(`Tagihan ${no} terkirim ke WhatsApp ${u.peternak}`, `Invoice ${no} sent to ${u.peternak} on WhatsApp`), { tone: "wa", icon: "message-circle", action: () => go(`#/whatsapp/${u.id}`) });
      }),
    });
  },
  tick() {
    const tot = S.units.reduce((a, u) => a + u.pop * S.settings.tariff, 0);
    const paid = S.units.filter((u) => u.pay === "lunas").reduce((a, u) => a + u.pop * S.settings.tariff, 0);
    $("#mt-kpi").innerHTML = statGrid([
      { label: L("Mitra aktif", "Active partners"), icon: "users", iconTone: "t-green", value: `${S.units.length} ${unitTxt(L("kandang", "houses"))}`, sub: L("4 kabupaten dan kota", "4 regencies and cities") },
      { label: L("DOC dilayani", "Chicks served"), icon: "bird", iconTone: "t-amber", value: `${num(S.units.reduce((a, u) => a + u.pop, 0))} ${unitTxt(L("ekor", "birds"))}`, sub: L("siklus berjalan", "current cycle") },
      { label: L("Nilai tagihan siklus", "Cycle invoice value"), icon: "receipt", iconTone: "t-sky", value: rp(tot), sub: L(`tarif ${rp(S.settings.tariff)} per ekor`, `rate ${rp(S.settings.tariff)} per bird`) },
      { label: L("Sudah dibayar", "Paid so far"), icon: "wallet", iconTone: "t-green", value: rp(paid), sub: L(`${Math.round((paid / (tot || 1)) * 100)}% dari total`, `${Math.round((paid / (tot || 1)) * 100)}% of total`) },
    ]);
    $("#mt-body").innerHTML = S.units.map((u) => `<tr class="hover:bg-muted">
      <td class="td pl-5"><button class="font-semibold hover:underline" data-mt="unit" data-unit="${u.id}">${u.mitra}</button><div class="text-[13px] text-faint">${u.id} · ${u.peternak} · ${u.kota}</div></td>
      <td class="td text-body tnum">${u.wa}</td><td class="td tnum">${num(u.pop)} ${L("ekor", "birds")}</td><td class="td">${startLabel(u)} (${L("hari ke-", "day ")}${ageAt(u, S.now)})</td>
      <td class="td tnum font-semibold">${rp(u.pop * S.settings.tariff)}</td><td class="td"><span class="chip ${PAY[u.pay].tone}">${PAY[u.pay].label()}</span></td>
      <td class="td pr-4"><div class="flex justify-end gap-1.5"><button class="btn btn-outline btn-sm" data-mt="inv" data-unit="${u.id}">${ic("receipt", "w-4 h-4")}${L("Lihat tagihan", "View invoice")}</button>${u.pay !== "lunas" ? `<button class="btn btn-ghost btn-sm" data-mt="paid" data-unit="${u.id}">${L("Tandai lunas", "Mark paid")}</button>` : ""}</div></td></tr>`).join("");
  },
  unmount() { page().onclick = null; },
};

/* =================================================================== WHATSAPP */
const PageWA = {
  unit: "KLR-01", screen: "chat", typing: false,
  verified: `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" fill="#25D366"/><path d="m8.6 12.2 2.4 2.4 4.6-4.8" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,
  cmds: () => [["STATUS", L("Kondisi kandang saat ini", "House conditions now")], ["SUHU", L("Suhu dan tren 3 jam", "Temperature and 3-hour trend")], ["HOPPER", L("Sisa bahan bakar", "Fuel left")], ["ISI", L(`Konfirmasi ${it("hopper")} sudah diisi`, "Confirm the hopper was refilled")], ["LAPOR", L("Ringkasan harian", "Daily summary")], ["TAGIHAN", L("Status tagihan siklus", "Cycle invoice status")], ["BANTU", L("Minta teknisi (membuat tiket)", "Ask for a technician (creates a ticket)")], ["MENU", L("Daftar perintah", "Command list")]],
  mount(el, arg) {
    if (arg && unitById(arg)) { this.unit = arg; this.screen = "chat"; }
    const flow = [["cpu", L("Sensor dan ESP32", "Sensors and ESP32")], ["radio-tower", "MQTT (TLS)"], ["server", L("Kalora Cloud, aturan peringatan", "Kalora Cloud, alert rules")], ["message-circle", "WhatsApp Business API"], ["smartphone", L("HP peternak", "Farmer's phone")]];
    el.innerHTML = wrap(`<div class="grid grid-cols-1 xl:grid-cols-[auto_1fr] gap-8 items-start">
      <section class="flex flex-col items-center gap-3">
        <label class="w-full max-w-[380px]"><span class="label">${L("Lihat sebagai peternak atau anak kandang", "View as a farmer or farmhand")}</span>
          <select class="field" id="wa-unit">${S.units.map((u) => `<option value="${u.id}">${u.anak} (${L("anak kandang", "farmhand")}) · ${u.id} ${u.mitra}</option>`).join("")}</select></label>
        <div class="phone"><span class="hw power"></span><span class="hw vol1"></span><span class="hw vol2"></span><div class="screen" id="wa-screen"></div></div>
        ${note(L("Simulasi tampilan WhatsApp di iPhone peternak. Implementasi nyata memakai WhatsApp Business Platform dengan template pesan yang disetujui.", "Simulated WhatsApp on the farmer's iPhone. The real build uses the WhatsApp Business Platform with approved message templates."), "text-center max-w-[380px]")}
      </section>
      <section class="space-y-7 min-w-0">
        <div><h3 class="h-sec">${L("Perintah bot yang didukung", "Supported bot commands")}</h3><p class="text-[13.5px] text-faint">${L("Klik untuk mengirim sebagai peternak.", "Click to send as the farmer.")}</p>
          <div class="mt-2 grid sm:grid-cols-2 gap-x-6 divide-y sm:divide-y-0 divide-line" id="wa-cmds">${this.cmds().map(([c, d]) => `<button class="text-left py-2.5 sm:border-b border-line hover:bg-muted rounded px-2 -mx-2 flex items-baseline gap-3" data-cmd="${c}"><b class="text-[14px] font-mono text-[#128C7E] dark:text-[#25D366] w-[84px] flex-none">${c}</b><span class="text-[14px] text-soft">${d}</span></button>`).join("")}</div></div>
        <div><h3 class="h-sec">${L("Kirim pesan dari tim ops", "Send a message from the ops team")}</h3>
          <div class="mt-2 flex flex-col sm:flex-row gap-2"><input class="field" id="wa-ops" placeholder="${L("Contoh: Pak, teknisi kami datang jam 10 untuk kalibrasi sensor.", "Example: Our technician arrives at 10 to calibrate the sensors.")}"><button class="btn btn-primary" id="wa-ops-send">${ic("send", "w-4 h-4")}${L("Kirim", "Send")}</button></div></div>
        <div class="card overflow-hidden">${sectionHead(L("Log notifikasi WhatsApp", "WhatsApp alert log"), `<span class="text-[13.5px] text-faint" id="wa-log-count"></span>`)}
          <div class="overflow-x-auto border-t border-line max-h-[340px] overflow-y-auto"><table class="w-full min-w-[580px]"><thead class="sticky top-0 bg-surface"><tr><th class="th pl-5">${L("Waktu", "Time")}</th><th class="th">Unit</th><th class="th">${L("Penerima", "Recipient")}</th><th class="th">Template</th><th class="th pr-4">Status</th></tr></thead><tbody id="wa-log" class="divide-y divide-line"></tbody></table></div></div>
        <div><h3 class="h-sec">${L("Alur data notifikasi", "Alert data flow")}</h3>
          <p class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-2 text-[14.5px] font-semibold text-body">${flow.map(([ico, l], i) => `<span class="flex items-center gap-1.5">${ic(ico, "w-[18px] h-[18px] text-brand")}${l}</span>${i < flow.length - 1 ? ic("arrow-right", "w-4 h-4 text-faint") : ""}`).join("")}</p>
          ${note(L("Target waktu dari kejadian di kandang sampai pesan terkirim adalah di bawah 1 menit (asumsi rancangan).", "The target from a barn event to a sent message is under 1 minute (design assumption)."), "mt-2")}</div>
      </section></div>`);
    $("#wa-unit").value = this.unit;
    $("#wa-unit").addEventListener("change", (e) => { this.unit = e.target.value; this.screen = "chat"; this.renderPhone(); history.replaceState(null, "", `#/whatsapp/${this.unit}`); });
    $("#wa-cmds").addEventListener("click", (e) => { const b = e.target.closest("[data-cmd]"); if (b) this.send(b.dataset.cmd); });
    const opsSend = () => { const v = $("#wa-ops").value.trim(); if (!v) return; sendBot(this.unit, `*${L("Tim Ops Kalora", "Kalora Ops Team")}:*\n${v}`, S.now, "pesan_manual", "ops"); $("#wa-ops").value = ""; toast(L("Pesan terkirim ke peternak", "Message sent to the farmer"), { tone: "wa", icon: "send" }); };
    $("#wa-ops-send").addEventListener("click", opsSend);
    $("#wa-ops").addEventListener("keydown", (e) => { if (e.key === "Enter") opsSend(); });
    this.renderPhone(); this.renderLog();
  },
  send(text) {
    if (!text.trim()) return;
    this.screen = "chat";
    farmerSend(this.unit, text.trim());
    this.typing = true; this.renderPhone();
    setTimeout(() => { this.typing = false; if (S.route === "whatsapp") this.renderPhone(); }, 900);
  },
  fmt(text) {
    return esc(text).replace(/\*([^*\n]+)\*/g, "<b>$1</b>").replace(/(^|[\s(>])_([^_\n]+)_(?=[\s).,:;!?<]|$)/g, "$1<i>$2</i>");
  },
  bubbles(id) {
    const msgs = waChat(id); let html = ""; let lastDay = null; let lastFrom = null;
    const opsLabel = L("Tim Ops Kalora", "Kalora Ops Team");
    for (const m of msgs) {
      const d = dayWord(m.t);
      if (d !== lastDay) { html += `<div class="date-chip">${d}</div>`; lastDay = d; lastFrom = null; }
      const out = m.from === "farmer";
      const tail = m.from !== lastFrom ? "tail" : ""; lastFrom = m.from;
      const ticks = out ? `<svg width="16" height="11" viewBox="0 0 16 11"><path d="M11.07.65 4.85 7.4 2.1 4.8.9 6.06l3.98 3.77L12.3 1.9z" fill="#53BDEB"/><path d="m15.1.65-6.22 6.75-.93-.88-1.2 1.26 2.18 2.05L16.3 1.9z" fill="#53BDEB"/></svg>` : "";
      let body = tx(m.text);
      if (m.from === "ops") body = body.replace(/^\*[^*\n]+:\*\n/, "");
      html += `<div class="bubble ${out ? "out" : "in"} ${tail}">${m.from === "ops" ? `<span class="who">${opsLabel}</span>` : ""}${this.fmt(body)}<span class="sp"></span><span class="ts">${hhmm(m.t)}${ticks}</span></div>`;
    }
    if (this.typing && id === this.unit) html += `<div class="typing"><i></i><i></i><i></i></div>`;
    return html;
  },
  renderPhone() {
    const scr = $("#wa-screen"); if (!scr) return;
    const u = unitById(this.unit);
    const status = `<span class="island"></span><div class="sb"><span class="sb-time">${hhmm(S.now)}</span><span class="flex items-center gap-1.5">${ic("signal", "w-[17px] h-[17px]")}${ic("wifi", "w-[17px] h-[17px]")}${ic("battery-full", "w-[22px] h-[22px]")}</span></div>`;
    if (this.screen === "list") {
      scr.innerHTML = `${status}<div class="wa-h px-4"><span class="text-[22px] font-bold flex-1">WhatsApp</span>${ic("camera", "w-[22px] h-[22px]")}<span class="w-4"></span>${ic("search", "w-[22px] h-[22px]")}<span class="w-4"></span>${ic("ellipsis", "w-[22px] h-[22px]")}</div>
        <div class="flex-1 overflow-y-auto wa-list"><div class="px-4 py-2 text-[13px]" style="color:var(--wa-meta)">${L("Mode demo: semua kandang ditampilkan", "Demo mode: all houses are shown")}</div>${S.units.map((x) => { const last = waChat(x.id).slice(-1)[0]; const n = S.waUnread[x.id] || 0; return `<button class="wa-list-item" data-wa-open="${x.id}"><span class="wa-av">K</span><span class="row flex-1 min-w-0 pb-2.5"><span class="flex justify-between gap-2"><b class="t1 font-medium text-[16px] truncate">Kalora Bot · ${L("Kandang", "House")} ${x.kandang}</b><span class="text-[12.5px] ${n ? "text-[#25D366] font-semibold" : "t2"}">${last ? hhmm(last.t) : ""}</span></span><span class="flex justify-between gap-2"><span class="t2 text-[14.5px] truncate">${last ? esc(strip(tx(last.text)).replace(/[*_]/g, "").split("\n")[0]) : ""}</span>${n ? `<span class="min-w-5 h-5 px-1 rounded-full bg-[#25D366] text-white text-[12px] font-bold grid place-items-center">${n}</span>` : ""}</span></span></button>`; }).join("")}</div><div class="navbar light"><i></i></div>`;
      scr.onclick = (e) => { const b = e.target.closest("[data-wa-open]"); if (b) { this.unit = b.dataset.waOpen; $("#wa-unit").value = this.unit; this.screen = "chat"; this.renderPhone(); } };
      return;
    }
    S.waUnread[this.unit] = 0; updateChrome();
    scr.innerHTML = `${status}
      <div class="wa-h"><button class="p-1" data-wa="back" aria-label="${L("Kembali ke daftar chat", "Back to chat list")}">${ic("arrow-left", "w-[22px] h-[22px]")}</button><span class="wa-av mr-1.5">K</span>
        <div class="min-w-0 flex-1"><div class="wa-name">Kalora Bot · ${L("Kandang", "House")} ${u.kandang} ${this.verified}</div><div class="wa-sub">${this.typing ? L("mengetik…", "typing…") : L("Layanan pemantauan otomatis", "Automatic monitoring service")}</div></div>
        <div class="flex items-center gap-4 pr-2">${ic("phone", "w-5 h-5")}${ic("ellipsis-vertical", "w-5 h-5")}</div></div>
      <div class="chat" id="wa-chat">${this.bubbles(this.unit)}</div>
      <div class="wa-quick">${["STATUS", "SUHU", "HOPPER", "ISI", "BANTU", "MENU"].map((c) => `<button data-q="${c}">${c}</button>`).join("")}</div>
      <form class="wa-in" id="wa-form"><div class="fieldbox">${ic("smile", "w-[22px] h-[22px]")}<input id="wa-input" placeholder="${L("Ketik pesan", "Message")}" autocomplete="off" aria-label="${L("Ketik pesan sebagai peternak", "Type a message as the farmer")}">${ic("paperclip", "w-[20px] h-[20px]")}</div><button class="send" aria-label="${L("Kirim", "Send")}">${ic("send-horizontal", "w-5 h-5")}</button></form>
      <div class="navbar"><i></i></div>`;
    const chat = $("#wa-chat"); chat.scrollTop = chat.scrollHeight;
    scr.onclick = (e) => {
      if (e.target.closest("[data-wa=back]")) { this.screen = "list"; this.renderPhone(); }
      const q = e.target.closest("[data-q]"); if (q) this.send(q.dataset.q);
    };
    $("#wa-form").addEventListener("submit", (e) => { e.preventDefault(); const v = $("#wa-input").value; $("#wa-input").value = ""; this.send(v); setTimeout(() => $("#wa-input") && $("#wa-input").focus(), 50); });
  },
  renderLog() {
    const el = $("#wa-log"); if (!el) return;
    $("#wa-log-count").textContent = L(`${S.waLog.length} pesan`, `${S.waLog.length} messages`);
    el.innerHTML = S.waLog.slice(0, 60).map((l) => `<tr><td class="td pl-5 tnum text-soft">${dayWord(l.t)}, ${hhmm(l.t)}</td><td class="td font-semibold">${l.unit}</td><td class="td tnum text-soft">${l.to}</td><td class="td"><code class="text-[13px] text-soft">${l.template}</code></td>
      <td class="td pr-4"><span class="flex items-center gap-1 ${l.status === "dibaca" ? "t-green" : "text-faint"} font-semibold text-[13px]">${ic(l.status === "dibaca" ? "check-check" : "check", "w-4 h-4")}${l.status === "dibaca" ? L("Dibaca", "Read") : L("Terkirim", "Sent")}</span></td></tr>`).join("");
  },
  onWa(p) { if (p.unitId === this.unit && this.screen === "chat") { const inp = $("#wa-input"); const val = inp ? inp.value : ""; const foc = document.activeElement === inp; this.renderPhone(); if (val) $("#wa-input").value = val; if (foc) $("#wa-input").focus(); } else if (this.screen === "list") this.renderPhone(); this.renderLog(); },
  tick() { const sb = $("#wa-screen .sb-time"); if (sb) sb.textContent = hhmm(S.now); this.renderLog(); },
  unmount() {},
};

/* =================================================================== PENGATURAN */
const PageSettings = {
  mount(el) {
    const st = S.settings;
    const num_ = (k, l, unit, step = 1) => `<label><span class="label">${l}</span><div class="flex items-center gap-2"><input type="number" step="${step}" class="field tnum" data-set="${k}" value="${st[k]}"><span class="text-[13.5px] text-faint w-12">${unit}</span></div></label>`;
    const notif = [["daya", L("Info daya (PLN padam atau normal, baterai)", "Power info (outage or restored, battery)")], ["co", L("Peringatan gas CO dan auto-cutoff", "CO warnings and auto-cutoff")], ["hopper", L(`Pengingat isi ulang ${it("hopper")}`, "Hopper refill reminders")], ["suhu", L("Suhu di luar batas aman", "Temperature outside safe limits")], ["offline", L(`Perangkat ${it("offline")}`, "Device offline")], ["logistik", L("Info pengiriman biomassa", "Biomass delivery info")], ["tagihan", L("Tagihan dan pembayaran", "Invoices and payments")]];
    el.innerHTML = wrap(`<div class="grid grid-cols-1 xl:grid-cols-2 gap-x-10 gap-y-8">
      <section><h3 class="h-sec">${L("Tampilan", "Appearance")}</h3><p class="text-[13.5px] text-faint">${L("Tersimpan di browser ini.", "Saved in this browser.")}</p>
        <div class="mt-3 flex flex-wrap items-center gap-x-8 gap-y-3">
          <div><span class="label">${L("Bahasa", "Language")}</span><div class="seg"><button data-action="lang" data-v="id" aria-pressed="${LANG === "id"}">Bahasa Indonesia</button><button data-action="lang" data-v="en" aria-pressed="${LANG === "en"}">English</button></div></div>
          <div><span class="label">${L("Mode", "Mode")}</span><div class="seg"><button data-theme="light" aria-pressed="${UI.theme !== "dark"}">${ic("sun", "w-4 h-4 inline -mt-0.5 mr-1")}${L("Terang", "Light")}</button><button data-theme="dark" aria-pressed="${UI.theme === "dark"}">${ic("moon", "w-4 h-4 inline -mt-0.5 mr-1")}${L("Malam", "Dark")}</button></div></div>
        </div></section>
      <section><h3 class="h-sec">${L("Ambang peringatan", "Alert thresholds")}</h3><p class="text-[13.5px] text-faint">${L("Berlaku untuk semua unit dan dikirim ke perangkat sebagai konfigurasi.", "Applies to all units and is sent to the devices as configuration.")}</p>
        <div class="mt-3 grid grid-cols-2 gap-4">${num_("coWarn", L("CO waspada", "CO caution"), "ppm", 0.5)}${num_("coCutoff", "CO auto-cutoff", "ppm", 0.5)}${num_("hopperWarn", L(`${it("Hopper")} menipis`, "Hopper low"), "%")}${num_("hopperCrit", L(`${it("Hopper")} kritis`, "Hopper critical"), "%")}${num_("batteryWarn", L("Baterai UPS rendah", "UPS battery low"), "%")}${num_("offlineMin", L(`${it("Offline")} setelah`, "Offline after"), L("menit", "min"))}</div></section>
      <section><h3 class="h-sec">${L("Notifikasi WhatsApp ke peternak", "WhatsApp alerts to farmers")}</h3><p class="text-[13.5px] text-faint">${L("Jenis pesan otomatis yang dikirim bot.", "Kinds of automatic messages the bot sends.")}</p>
        <div class="mt-2 divide-y divide-line">${notif.map(([k, l]) => `<label class="flex items-center justify-between gap-3 py-3 text-[14.5px]"><span>${l}</span><input type="checkbox" class="w-[18px] h-[18px] accent-[#16A34A]" data-notif="${k}" ${st.notify[k] ? "checked" : ""}></label>`).join("")}</div></section>
      <section><h3 class="h-sec">${L("Rentang suhu per umur DOC (°C)", "Temperature range by chick age (°C)")}</h3><p class="text-[13.5px] text-faint">${L("Ideal adalah sasaran kendali otomatis. Aman adalah batas peringatan. Sesuaikan dengan pedoman yang dipakai di proposal.", "Ideal is the automatic control target. Safe is the alert limit. Match it to the guideline used in the proposal.")}</p>
        <div class="overflow-x-auto mt-2"><table class="w-full min-w-[480px]"><thead><tr><th class="th pl-0">${L("Umur DOC", "Chick age")}</th><th class="th">${L("Ideal min", "Ideal min")}</th><th class="th">${L("Ideal maks", "Ideal max")}</th><th class="th">${L("Aman min", "Safe min")}</th><th class="th">${L("Aman maks", "Safe max")}</th></tr></thead><tbody class="divide-y divide-line">
        ${st.bands.map((b, i) => `<tr><td class="td pl-0 font-semibold">${L("Hari", "Day")} ${b.from}–${b.to}</td>${["idealMin", "idealMax", "safeMin", "safeMax"].map((k) => `<td class="td"><input type="number" step="0.5" class="field w-24 tnum" data-band="${i}" data-k="${k}" value="${b[k]}"></td>`).join("")}</tr>`).join("")}</tbody></table></div></section>
      <section class="xl:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-line">
        <div><h3 class="h-sec">${L("Data demo", "Demo data")}</h3><p class="text-[13.5px] text-faint">${L(`Pengaturan tersimpan di browser ini. Reset mengembalikan semua data simulasi ke awal (${hhmm(START_MIN)} WIB).`, `Settings are saved in this browser. Reset returns all simulated data to the start (${hhmm(START_MIN)} WIB).`)}</p></div>
        <div class="flex gap-2"><button class="btn btn-outline" data-s="default">${ic("undo-2", "w-4 h-4")}${L("Kembalikan pengaturan awal", "Restore default settings")}</button><button class="btn btn-danger" data-s="reset">${ic("rotate-ccw", "w-4 h-4")}${L("Reset data demo", "Reset demo data")}</button></div></section></div>`);
    el.oninput = (e) => {
      const i = e.target;
      if (i.matches("[data-set]") && i.value !== "") { st[i.dataset.set] = +i.value; saveSettings(); this.saved(); }
      if (i.matches("[data-band]") && i.value !== "") { st.bands[+i.dataset.band][i.dataset.k] = +i.value; saveSettings(); this.saved(); }
    };
    el.onchange = (e) => { if (e.target.matches("[data-notif]")) { st.notify[e.target.dataset.notif] = e.target.checked; saveSettings(); this.saved(); } };
    el.onclick = (e) => {
      const th = e.target.closest("[data-theme]"); if (th) { setTheme(th.dataset.theme); return; }
      const b = e.target.closest("[data-s]"); if (!b) return;
      if (b.dataset.s === "default") confirmModal({ title: L("Kembalikan pengaturan awal?", "Restore default settings?"), text: L("Ambang batas, rentang suhu, notifikasi, tarif, dan asumsi laporan kembali ke nilai bawaan.", "Thresholds, temperature ranges, alerts, rate and report assumptions go back to their defaults."), okLabel: L("Kembalikan", "Restore"), tone: "primary", onOk: () => { S.settings = structuredClone(DEFAULT_SETTINGS); saveSettings(); route(); toast(L("Pengaturan dikembalikan", "Settings restored"), { icon: "undo-2" }); } });
      if (b.dataset.s === "reset") resetDemo();
    };
  },
  saved: (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => toast(L("Pengaturan disimpan dan disinkronkan ke perangkat", "Settings saved and synced to devices"), { icon: "check" }), 500); }; })(),
  tick() {},
  unmount() { const p = page(); p.oninput = p.onchange = p.onclick = null; },
};

/* =================================================================== ROUTER */
const PAGES = { ringkasan: PageRingkasan, peta: PageMap, notifikasi: PageNotif, logistik: PageLogistik, laporan: PageLaporan, mitra: PageMitra, whatsapp: PageWA, pengaturan: PageSettings };
let current = null;
function route() {
  const [, name = "ringkasan", arg] = (location.hash || "#/ringkasan").match(/^#\/([^/]+)(?:\/(.+))?/) || [];
  const id = PAGES[name] ? name : "ringkasan";
  if (current && current.unmount) current.unmount();
  const p = page(); p.onclick = p.oninput = p.onchange = null;
  S.route = id; current = PAGES[id];
  const meta = NAV.find((n) => n.id === id);
  $("#page-title").textContent = navTitle(meta); $("#page-sub").textContent = strip(meta.sub());
  document.title = `${meta.label()} · Kalora Demo`;
  $$("[data-nav]").forEach((a) => (a.dataset.nav === id ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  p.scrollTop = 0;
  p.classList.toggle("overflow-hidden", id === "peta");
  current.mount(p, arg && decodeURIComponent(arg));
  closeSidebar();
  updateChrome();
}

/* =================================================================== GLOBAL UI */
function openSidebar() { $("#sidebar").classList.remove("-translate-x-full"); $("#backdrop").classList.remove("hidden"); }
function closeSidebar() { const s = $("#sidebar"); if (!s) return; s.classList.add("-translate-x-full"); $("#backdrop").classList.add("hidden"); }
function closePops(except) { ["#bell-pop", "#user-pop", "#search-results"].forEach((s) => { const e = $(s); if (e && s !== except) e.classList.add("hidden"); }); }

function resetDemo() {
  confirmModal({ title: L("Reset data demo?", "Reset demo data?"), text: L(`Semua kejadian, pesan WhatsApp, pengiriman, dan tiket kembali ke kondisi awal pukul ${hhmm(START_MIN)} WIB. Pengaturan Anda tetap tersimpan.`, `All events, WhatsApp messages, deliveries and tickets go back to the starting state at ${hhmm(START_MIN)} WIB. Your settings stay saved.`), okLabel: "Reset", onOk: () => { closeDrawer(); bootState(); route(); toast(L("Data demo direset", "Demo data reset"), { icon: "rotate-ccw" }); } });
}

/** Pendengar tingkat dokumen, dipasang sekali. */
function bindDoc() {
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-action]");
    if (!e.target.closest("#bell-pop, [data-action=bell], #user-pop, [data-action=user], #search-results, #search")) closePops();
    if (!a) return;
    const k = a.dataset.action;
    if (k === "lang") setLang(a.dataset.v);
    if (k === "theme") setTheme(UI.theme === "dark" ? "light" : "dark");
    if (k === "menu") openSidebar();
    if (k === "scenario") openScenarioModal();
    if (k === "guide") { closePops(); openGuide(); }
    if (k === "toggle-run") { S.running = !S.running; updateChrome(); toast(S.running ? L("Simulasi dilanjutkan", "Simulation resumed") : L("Simulasi dijeda", "Simulation paused"), { icon: S.running ? "play" : "pause", ms: 2000 }); }
    if (k === "bell") { renderBellPop(); $("#bell-pop").classList.toggle("hidden"); closePops("#bell-pop"); }
    if (k === "user") { $("#user-pop").classList.toggle("hidden"); closePops("#user-pop"); }
    if (k === "read-all") { S.alerts.forEach((x) => (x.read = true)); emit("change"); }
    if (k === "reset") { closePops(); resetDemo(); }
    if (k === "fullscreen") { closePops(); if (!document.fullscreenElement) document.documentElement.requestFullscreen?.(); else document.exitFullscreen?.(); }
  });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); const s = $("#search"); if (s) s.focus(); }
    if (e.key === "Escape") { if ($("#modal-root").children.length) closeModal(); else if (drawer) closeDrawer(); else closePops(); }
  });
  window.addEventListener("hashchange", route);
  window.addEventListener("resize", () => placeToasts());
}

/** Pendengar untuk elemen kerangka, dipasang ulang setiap kerangka digambar. */
function bindShell() {
  $("#bell-pop").addEventListener("click", (e) => { const b = e.target.closest("[data-alert]"); if (!b) return; const al = S.alerts.find((x) => x.id === +b.dataset.alert); al.read = true; closePops(); if (al.unit) openUnit(al.unit); emit("change"); });
  $("#backdrop").addEventListener("click", closeSidebar);
  $("#sidebar").addEventListener("click", (e) => { if (e.target.closest("[data-nav]")) closeSidebar(); });
  const inp = $("#search"), res = $("#search-results");
  const doSearch = () => {
    const q = inp.value.trim().toLowerCase();
    if (!q) { res.classList.add("hidden"); return; }
    const units = S.units.filter((u) => `${u.id} ${u.mitra} ${u.kota} ${u.peternak} ${u.anak}`.toLowerCase().includes(q));
    const pages = NAV.filter((n) => n.label().toLowerCase().includes(q));
    res.innerHTML = [...units.map((u) => `<button class="w-full text-left px-3 py-2.5 hover:bg-muted flex items-center gap-2" data-sr-unit="${u.id}">${ic("warehouse", "w-4 h-4 text-faint")}<span class="min-w-0"><b class="text-[14px]">${u.id}</b> <span class="text-[13.5px] text-soft">${u.mitra} · ${u.kota}</span></span></button>`),
      ...pages.map((n) => `<a href="#/${n.id}" class="w-full px-3 py-2.5 hover:bg-muted flex items-center gap-2 text-[14px]">${ic(n.icon, "w-4 h-4 text-faint")}${L("Buka", "Open")} ${n.label()}</a>`)].join("") || `<div class="px-3 py-3 text-[14px] text-faint">${L("Tidak ditemukan.", "Nothing found.")}</div>`;
    res.classList.remove("hidden");
  };
  inp.addEventListener("input", doSearch);
  inp.addEventListener("focus", doSearch);
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { const f = res.querySelector("[data-sr-unit], a"); if (f) f.click(); } if (e.key === "Escape") { inp.blur(); res.classList.add("hidden"); } });
  res.addEventListener("click", (e) => { const b = e.target.closest("[data-sr-unit]"); if (b) { openUnit(b.dataset.srUnit); } inp.value = ""; res.classList.add("hidden"); });
}

/* Event dari mesin simulasi */
function onEngine(type, p) {
  if (!current) return;
  if (type === "tick" || type === "change") {
    updateChrome();
    if (current.tick) current.tick();
    if (type === "change" && current.onChange) current.onChange();
    tickDrawer();
  }
  if (type === "alert") {
    updateChrome();
    if (p.sev !== "info" || p.waSent) {
      const tone = p.sev === "kritis" ? "red" : p.sev === "peringatan" ? "amber" : "dark";
      toast(`<b>${tx(p.title)}</b>${p.waSent ? `<br><span class="opacity-80">${L("Pesan WhatsApp otomatis terkirim ke peternak.", "An automatic WhatsApp message was sent to the farmer.")}</span>` : ""}`, { tone, icon: SEV[p.sev].icon, action: () => (p.waSent ? go(`#/whatsapp/${p.unit}`) : openUnit(p.unit)), actionLabel: p.waSent ? L("Lihat WA", "View WA") : L("Buka", "Open"), ms: 6000 });
    }
  }
  if (type === "delivery") {
    const u = unitById(p.d.unit);
    toast(p.kind === "go" ? L(`${p.d.id} berangkat ke ${u.id}, tiba ±${hhmm(p.d.eta)} WIB`, `${p.d.id} left for ${u.id}, arriving about ${hhmm(p.d.eta)} WIB`) : L(`${p.d.id} tiba, ${it("hopper")} ${u.id} kini ${Math.round(u.hopper)}%`, `${p.d.id} arrived, hopper ${u.id} is now ${Math.round(u.hopper)}%`), { icon: "truck", action: () => go("#/logistik"), actionLabel: L("Lihat", "View") });
  }
  if (type === "wa" && S.route === "whatsapp") PageWA.onWa(p);
  if (type === "wa") updateChrome();
}

function bootState() {
  Object.assign(S, { now: START_MIN, running: true, alerts: [], alertSeq: 100, deliveries: [], delSeq: 412, tickets: [], ticketSeq: 26, wa: {}, waLog: [], waUnread: {}, stock: { cangkang: 2450, pelet: 280 } });
  initUnits(); seedInitial();
}

function boot() {
  applyTheme();
  renderShell();
  bootState();
  bindDoc(); bindShell();
  on(onEngine);
  route();
  startLoop();
  if (!localStorage.getItem("kalora-guide-seen")) setTimeout(() => openGuide(true), 400);
}
document.addEventListener("DOMContentLoaded", boot);
