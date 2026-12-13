/* =========================================================================
   KALORA · DEMO INTERAKTIF
   core.js : utilitas, bahasa (ID/EN), data contoh, simulasi, peringatan, bot WA
   Semua angka adalah SIMULASI untuk ilustrasi konsep (rencana pilot ESP32 + IoT).
   ========================================================================= */
"use strict";

/* ---------------------------------------------------- PREFERENSI TAMPILAN */
const UI = (() => {
  try { return { lang: "id", theme: "light", ...JSON.parse(localStorage.getItem("kalora-ui") || "{}") }; }
  catch (e) { return { lang: "id", theme: "light" }; }
})();
const saveUI = () => localStorage.setItem("kalora-ui", JSON.stringify(UI));

/* ---------------------------------------------------------------- BAHASA */
let LANG = UI.lang === "en" ? "en" : "id";
/** Pilih teks sesuai bahasa aktif. */
const L = (id, en) => (LANG === "en" ? en : id);
/** Jalankan fn untuk kedua bahasa dan simpan hasilnya, supaya isi tersimpan ikut berganti bahasa. */
function bi(fn) {
  if (typeof fn !== "function") return fn;
  const keep = LANG;
  LANG = "id"; const a = fn();
  LANG = "en"; const b = fn();
  LANG = keep;
  return { id: a, en: b };
}
const tx = (v) => (v && typeof v === "object" ? (v[LANG] ?? v.id) : (v ?? ""));
/** Istilah bahasa Inggris dimiringkan di teks berbahasa Indonesia (HTML). */
const it = (s) => (LANG === "id" ? `<i>${s}</i>` : s);
/** Sama, untuk pesan WhatsApp (_miring_). */
const iw = (s) => (LANG === "id" ? `_${s}_` : s);
const strip = (s) => String(s).replace(/<[^>]+>/g, "");

/* ---------------------------------------------------------------- UTIL */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dec = (v, d = 1) => { const s = Number(v).toFixed(d); return LANG === "en" ? s : s.replace(".", ","); };
const num = (v) => Math.round(v).toLocaleString(LANG === "en" ? "en-US" : "id-ID");
const rp = (v) => "Rp " + Math.round(v).toLocaleString(LANG === "en" ? "en-US" : "id-ID");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pad = (n) => String(n).padStart(2, "0");
/** Jam: 07.30 (PUEBI) untuk Indonesia, 07:30 untuk Inggris. */
const hhmm = (m) => { const x = ((Math.floor(m) % 1440) + 1440) % 1440; return `${pad(Math.floor(x / 60))}${LANG === "en" ? ":" : "."}${pad(x % 60)}`; };
/** Label hari relatif terhadap jam simulasi saat ini. */
const dayWord = (m) => {
  const d = Math.floor(m / 1440) - Math.floor(S.now / 1440);
  return d === 0 ? L("Hari ini", "Today") : d === -1 ? L("Kemarin", "Yesterday") : d < 0 ? L(`${-d} hari lalu`, `${-d} days ago`) : L("Besok", "Tomorrow");
};
const rnd = (a) => (Math.random() - 0.5) * 2 * a;
function seeded(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const toPascal = (n) => n.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
/** Ikon Lucide sebagai string SVG. */
function ic(name, cls = "w-4 h-4", sw = 2) {
  const node = window.lucide && lucide.icons[toPascal(name)];
  if (!node) return "";
  const inner = node.map(([t, a]) => `<${t} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(" ")}/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 ${cls}" aria-hidden="true">${inner}</svg>`;
}

let _logoSeq = 0;
function logoMark(size = 32) {
  const g = `klg${++_logoSeq}`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" class="shrink-0">
    <defs>
      <linearGradient id="${g}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F59E0B"/><stop offset="1" stop-color="#EA580C"/></linearGradient>
      <linearGradient id="${g}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22C55E"/><stop offset="1" stop-color="#0F5132"/></linearGradient>
    </defs>
    <path d="M18 2.5c.7 4.3 3.9 6.6 6 9.7 1.5 2.2 2.3 4.5 2.3 6.9 0 5.6-4.3 9.9-9.8 9.9-1.2 0-2.3-.2-3.3-.6 4.2-2.2 5.6-6.6 4.4-11.6-1.4 1.6-3.1 2.3-4.9 2.4 1.9-5 2.1-11 5.3-16.7Z" fill="url(#${g}f)"/>
    <path d="M4.6 28.4c-.9-6.4 2.4-11.6 10.5-12.9 1.4 7.3-2.6 12.6-10.5 12.9Z" fill="url(#${g}l)"/>
    <path d="M5.6 27.4c2.2-3.3 4.8-6 8.1-8.6" stroke="#fff" stroke-width="1.3" stroke-linecap="round" fill="none" opacity=".9"/>
  </svg>`;
}

/* ---------------------------------------------------------- DATA CONTOH */
const START_MIN = 7 * 60 + 30; // jam simulasi awal 07.30 WIB

const DEFAULT_SETTINGS = {
  coWarn: 3, coCutoff: 5, hopperWarn: 25, hopperCrit: 10, batteryWarn: 30, offlineMin: 5,
  // Rentang suhu per umur DOC (°C). Ideal = sasaran kendali, Aman = batas peringatan.
  bands: [
    { from: 1, to: 3, idealMin: 32, idealMax: 34, safeMin: 30, safeMax: 35 },
    { from: 4, to: 7, idealMin: 31, idealMax: 33, safeMin: 30, safeMax: 35 },
    { from: 8, to: 14, idealMin: 28, idealMax: 31, safeMin: 26, safeMax: 32 },
    { from: 15, to: 40, idealMin: 25, idealMax: 28, safeMin: 23, safeMax: 30 },
  ],
  notify: { daya: true, co: true, hopper: true, suhu: true, offline: true, logistik: true, tagihan: true },
  speed: 1,
  tariff: 450,           // Rp per ekor per siklus (ILUSTRASI, samakan dengan proposal)
  assume: {              // asumsi perhitungan dampak (ILUSTRASI, bisa diubah di halaman Laporan)
    lhv: 4.9,            // kWh per kg cangkang sawit (±17,6 MJ/kg)
    effBio: 0.75,        // efisiensi tungku biomassa
    lpgKwh: 12.8,        // kWh per kg LPG
    effLpg: 0.9,         // efisiensi brooder gas
    lpgCo2: 3.0,         // kg CO2 per kg LPG
    lpgPrice: 16000,     // Rp per kg LPG nonsubsidi
    bioPrice: 2000,      // Rp per kg biomassa sampai lokasi
  },
};

const UNIT_SEED = [
  { id: "KLR-01", kandang: "#01", mitra: "Kandang Pak Hendra", peternak: "Pak Hendra", anak: "Dedi", wa: "+62 812-••••-1204", kota: "Tangerang", lat: -6.2146, lng: 106.4870, pop: 5000, age: 4, startDay: 6, coBase: 0.55, power: "pln", battery: 97, hopper: 95, cap: 120, kgph: 6.7, fw: "v1.3.2", rssi: -61, net: "Wi-Fi", pay: "lunas" },
  { id: "KLR-02", kandang: "#02", mitra: "Mitra Berkah Farm", peternak: "Bu Sri", anak: "Asep", wa: "+62 813-••••-7781", kota: "Bandung Barat", lat: -6.8640, lng: 107.4820, pop: 8000, age: 2, startDay: 8, coBase: 0.85, power: "ups", battery: 88, hopper: 65, cap: 160, kgph: 9.6, fw: "v1.3.2", rssi: -70, net: "4G", pay: "menunggu" },
  { id: "KLR-03", kandang: "#03", mitra: "Kandang Sari Jaya", peternak: "Pak Ujang", anak: "Rian", wa: "+62 857-••••-3390", kota: "Bogor", lat: -6.5310, lng: 106.7480, pop: 4000, age: 6, startDay: 4, coBase: 0.5, power: "pln", battery: 95, hopper: 18, cap: 120, kgph: 5.6, fw: "v1.3.1", rssi: -66, net: "Wi-Fi", pay: "lunas" },
  { id: "KLR-04", kandang: "#04", mitra: "Plasma Mandiri 02", peternak: "Pak Darto", anak: "Ilham", wa: "+62 821-••••-5512", kota: "Tangerang", lat: -6.2810, lng: 106.4210, pop: 6000, age: 9, startDay: 1, coBase: 0.4, power: "pln", battery: 96, hopper: 82, cap: 120, kgph: 4.8, fw: "v1.3.2", rssi: -58, net: "Wi-Fi", pay: "jatuh-tempo" },
  { id: "KLR-05", kandang: "#05", mitra: "Kandang Barokah", peternak: "Pak Rohmat", anak: "Fikri", wa: "+62 878-••••-2046", kota: "Serang", lat: -6.1700, lng: 106.1000, pop: 5000, age: 3, startDay: 7, coBase: 1.0, power: "pln", battery: 95, hopper: 71, cap: 120, kgph: 6.5, fw: "v1.3.2", rssi: -73, net: "4G", pay: "menunggu" },
  { id: "KLR-06", kandang: "#06", mitra: "Peternakan Maju Bersama", peternak: "Bu Nining", anak: "Yoga", wa: "+62 838-••••-9175", kota: "Sukabumi", lat: -6.9020, lng: 106.8900, pop: 7000, age: 5, startDay: 5, coBase: 1.1, power: "pln", battery: 94, hopper: 54, cap: 160, kgph: 8.4, fw: "v1.3.2", rssi: -68, net: "4G", pay: "lunas" },
];
const startLabel = (u) => `${u.startDay} ${L("Des", "Dec")}`;

const WAREHOUSE = { name: () => L("Gudang Biomassa Kalora", "Kalora Biomass Warehouse"), kota: "Legok, Tangerang", lat: -6.3350, lng: 106.5900 };
const COURIERS = [
  () => L("Armada 1, mobil bak (Rudi)", "Fleet 1, pickup truck (Rudi)"),
  () => L("Armada 2, mobil bak (Yanto)", "Fleet 2, pickup truck (Yanto)"),
  () => L("Mitra logistik lokal Bandung", "Local logistics partner, Bandung"),
  () => L("Mitra logistik lokal Sukabumi", "Local logistics partner, Sukabumi"),
];
const TECHS = [
  { name: "Agus", area: ["Tangerang", "Serang"] },
  { name: "Fajar", area: ["Bogor", "Sukabumi"] },
  { name: "Rizal", area: ["Bandung Barat"] },
];

/* ---------------------------------------------------------------- STATE */
function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem("kalora-settings") || "null");
    if (s) return { ...structuredClone(DEFAULT_SETTINGS), ...s, notify: { ...DEFAULT_SETTINGS.notify, ...s.notify }, assume: { ...DEFAULT_SETTINGS.assume, ...s.assume } };
  } catch (e) { /* abaikan */ }
  return structuredClone(DEFAULT_SETTINGS);
}
function saveSettings() { localStorage.setItem("kalora-settings", JSON.stringify(S.settings)); }

const S = {
  now: START_MIN, running: true, tickMs: 2000,
  units: [], alerts: [], alertSeq: 100, deliveries: [], delSeq: 412, tickets: [], ticketSeq: 26,
  wa: {}, waLog: [], waUnread: {}, stock: { cangkang: 2450, pelet: 280 },
  settings: loadSettings(),
  listeners: new Set(),
};

const unitById = (id) => S.units.find((u) => u.id === id);
const ageAt = (u, t) => u.age + Math.floor(t / 1440);
function bandFor(age) { const b = S.settings.bands; return b.find((x) => age >= x.from && age <= x.to) || b[b.length - 1]; }
const bandNow = (u) => bandFor(ageAt(u, S.now));
const bandMid = (age) => { const b = bandFor(age); return (b.idealMin + b.idealMax) / 2; };
/** Target suhu berubah bertahap 22.00 sampai 04.00 saat umur DOC bertambah, tidak melompat di tengah malam. */
function midAt(u, t) {
  const d = ((t % 1440) + 1440) % 1440, age = ageAt(u, t);
  if (d >= 1320) { const w = (d - 1320) / 360; return bandMid(age) * (1 - w) + bandMid(age + 1) * w; }
  if (d < 240) { const w = (d + 120) / 360; return bandMid(age - 1) * (1 - w) + bandMid(age) * w; }
  return bandMid(age);
}
const setpointFor = (u) => midAt(u, S.now);
const hoursLeft = (u) => (u.hopper / 100) * u.cap / u.kgph;
const batteryHours = (u) => u.battery / (13 * (u.kgph / 6.7));

/** Catat kejadian di riwayat unit (dua bahasa). */
function logT(u, fn, tone = "sky", t = S.now) { u.timeline.push({ t, text: bi(fn), tone }); }

/* ------------------------------------------------- RIWAYAT 24 JAM (seeded) */
function buildHistory(u, i) {
  const r = seeded(1000 + i * 77);
  const hist = [];
  let temp = null, co = u.coBase;
  for (let t = START_MIN - 1440; t <= START_MIN; t += 5) {
    const mid = midAt(u, t);
    const night = Math.cos(((t - 180) / 1440) * 2 * Math.PI); // paling dingin sekitar 03.00
    const target = mid + 0.25 * Math.sin(((t - 600) / 1440) * 2 * Math.PI) - 0.15 * Math.max(0, night);
    temp = temp == null ? target : temp + 0.35 * (target - temp) + (r() - 0.5) * 0.18;
    co = co + 0.3 * (u.coBase - co) + (r() - 0.5) * 0.12;
    hist.push({ t, temp: +temp.toFixed(2), co: +Math.max(0.1, co).toFixed(2) });
  }
  return hist;
}

function initUnits() {
  S.units = UNIT_SEED.map((seed, i) => {
    const u = {
      ...structuredClone(seed),
      burner: "on", mode: "otomatis", online: true, lastSeen: START_MIN, coLeak: 0, coLeakOn: false,
      outages: [], cutoffs: [], flags: {}, timeline: [], blower: 62, uptimeH: 96 + i * 13, waEnabled: true,
    };
    if (u.id === "KLR-01") u.outages.push({ from: 2 * 60 + 13, to: 4 * 60 + 40 });
    if (u.id === "KLR-02") u.outages.push({ from: 6 * 60 + 52, to: null });
    u.setpoint = setpointFor(u);
    u.history = buildHistory(u, i);
    const last = u.history[u.history.length - 1];
    u.temp = last.temp; u.co = last.co;
    return u;
  });
  const u1 = unitById("KLR-01");
  logT(u1, () => L("PLN padam. UPS LiFePO4 dan panel surya aktif otomatis", "Grid outage. LiFePO4 UPS and solar panel took over automatically"), "amber", 133);
  logT(u1, () => L("PLN kembali normal, UPS kembali siaga", "Grid power restored, UPS back on standby"), "green", 280);
  logT(u1, () => L(`Pengingat isi ulang ${it("hopper")} dikirim (22%)`, "Hopper refill reminder sent (22%)"), "amber", 365);
  logT(u1, () => L(`${it("Hopper")} diisi ulang oleh Dedi (konfirmasi lewat WhatsApp)`, "Hopper refilled by Dedi (confirmed on WhatsApp)"), "green", 398);
  logT(unitById("KLR-02"), () => L("PLN padam, mode UPS aktif", "Grid outage, UPS mode on"), "amber", 412);
  logT(unitById("KLR-03"), () => L(`${it("Hopper")} 22%, pengiriman biomassa dijadwalkan ${hhmm(540)}`, `Hopper at 22%, biomass delivery booked for ${hhmm(540)}`), "amber", 360);
}

/* ---------------------------------------------------------- PERINGATAN */
const SEV = {
  kritis: { label: () => L("Kritis", "Critical"), icon: "octagon-alert", tone: "tone-red", dot: "bg-red-600", text: "t-red", soft: "soft-red" },
  peringatan: { label: () => L("Peringatan", "Warning"), icon: "triangle-alert", tone: "tone-orange", dot: "bg-orange-500", text: "t-orange", soft: "soft-orange" },
  info: { label: () => "Info", icon: "info", tone: "tone-sky", dot: "bg-sky-500", text: "t-sky", soft: "soft-sky" },
};
const ALERT_STATUS = {
  baru: { label: () => L("Baru", "New"), tone: "tone-slate" },
  ditangani: { label: () => L("Ditangani", "In progress"), tone: "tone-amber" },
  selesai: { label: () => L("Selesai", "Resolved"), tone: "tone-green" },
};

function addAlert({ unit, sev, type, title, msg, wa, t = S.now, status = "baru", read = false, silent = false }) {
  const a = { id: ++S.alertSeq, unit: unit && unit.id, sev, type, title: bi(title), msg: bi(msg), t, status, read, waSent: false };
  S.alerts.unshift(a);
  if (unit) unit.timeline.push({ t, text: a.title, tone: sev === "kritis" ? "red" : sev === "peringatan" ? "amber" : "sky" });
  if (wa && unit && S.settings.notify[type] !== false && unit.waEnabled) {
    sendBot(unit.id, wa, t, templateName(type, a.title.en));
    a.waSent = true;
  }
  if (!silent) emit("alert", a);
  return a;
}
function templateName(type, title) {
  const map = { daya: "info_daya", co: "peringatan_co", hopper: "pengingat_hopper", suhu: "suhu_di_luar_batas", offline: "perangkat_offline", logistik: "info_pengiriman", tagihan: "tagihan_siklus" };
  return (map[type] || "pesan") + (/cutoff/i.test(title) ? "_cutoff" : "");
}
function resolveAlerts(unitId, type) {
  S.alerts.forEach((a) => { if (a.unit === unitId && a.type === type && a.status !== "selesai") { a.status = "selesai"; a.read = true; } });
}

/* ----------------------------------------------------- TEMPLATE PESAN WA */
const tempWord = (u) => { const b = bandNow(u); return u.temp < b.safeMin || u.temp > b.safeMax ? L("di luar batas", "out of range") : u.temp < b.idealMin || u.temp > b.idealMax ? L("perlu dipantau", "keep an eye on it") : L("aman", "fine"); };
const powerText = (u) => (u.power === "pln" ? L("PLN normal", "grid normal") : L(`UPS, baterai ${Math.round(u.battery)}%`, `UPS, battery ${Math.round(u.battery)}%`));
const burnerText = (u) => (u.burner === "on" ? (u.hopper <= 0 ? L("bahan bakar habis", "out of fuel") : L("menyala (otomatis)", "on (automatic)")) : u.burner === "cutoff" ? L(`DIMATIKAN (${iw("auto-cutoff")} CO)`, "OFF (CO auto-cutoff)") : L("dimatikan manual", "switched off manually"));
const WA = {
  menu: () => L(
    `👋 *MENU KALORA BOT*\nBalas salah satu kata ini:\n• *STATUS* kondisi kandang sekarang\n• *SUHU* suhu dan tren 3 jam\n• *HOPPER* sisa bahan bakar\n• *ISI* konfirmasi ${iw("hopper")} sudah diisi\n• *LAPOR* ringkasan harian\n• *TAGIHAN* status tagihan siklus\n• *BANTU* minta bantuan teknisi`,
    `👋 *KALORA BOT MENU*\nReply with one of these words:\n• *STATUS* current house conditions\n• *SUHU* temperature and 3-hour trend\n• *HOPPER* fuel left\n• *ISI* confirm the hopper was refilled\n• *LAPOR* daily summary\n• *TAGIHAN* cycle invoice status\n• *BANTU* ask for a technician`),
  status: (u) => { const b = bandNow(u); return L(
    `📊 *STATUS ${u.id} · ${hhmm(S.now)} WIB*\n• Umur DOC: hari ke-${ageAt(u, S.now)} (${num(u.pop)} ekor)\n• Suhu ruang DOC: ${dec(u.temp)} °C, ideal ${b.idealMin}–${b.idealMax} °C (${tempWord(u)})\n• Kadar CO: ${dec(u.co)} ppm (${u.co < S.settings.coWarn ? "aman" : "waspada"})\n• Listrik: ${powerText(u)}\n• Pemanas: ${burnerText(u)}\n• Sisa ${iw("hopper")}: ${Math.round(u.hopper)}% (±${dec(hoursLeft(u), 0)} jam)`,
    `📊 *STATUS ${u.id} · ${hhmm(S.now)} WIB*\n• Chick age: day ${ageAt(u, S.now)} (${num(u.pop)} birds)\n• Brooding temperature: ${dec(u.temp)} °C, ideal ${b.idealMin}–${b.idealMax} °C (${tempWord(u)})\n• CO level: ${dec(u.co)} ppm (${u.co < S.settings.coWarn ? "safe" : "caution"})\n• Power: ${powerText(u)}\n• Heater: ${burnerText(u)}\n• Hopper: ${Math.round(u.hopper)}% (about ${dec(hoursLeft(u), 0)} h left)`); },
  suhu: (u) => {
    const h = u.history.filter((p) => p.t >= S.now - 180 && !p.offline);
    const mn = Math.min(...h.map((p) => p.temp), u.temp), mx = Math.max(...h.map((p) => p.temp), u.temp);
    const b = bandNow(u);
    return L(
      `🌡️ *SUHU RUANG DOC · ${u.id}*\nSekarang: *${dec(u.temp)} °C*\n3 jam terakhir: ${dec(mn)}–${dec(mx)} °C\nRentang ideal hari ke-${ageAt(u, S.now)}: ${b.idealMin}–${b.idealMax} °C\nBatas aman: ${b.safeMin}–${b.safeMax} °C`,
      `🌡️ *BROODING TEMPERATURE · ${u.id}*\nNow: *${dec(u.temp)} °C*\nLast 3 hours: ${dec(mn)}–${dec(mx)} °C\nIdeal range for day ${ageAt(u, S.now)}: ${b.idealMin}–${b.idealMax} °C\nSafe limits: ${b.safeMin}–${b.safeMax} °C`);
  },
  hopper: (u) => L(
    `🪵 *SISA ${iw("HOPPER")} · ${u.id}*\n${Math.round(u.hopper)}% dari ${u.cap} kg, cukup ±${dec(hoursLeft(u), 0)} jam lagi.\n${u.hopper < S.settings.hopperWarn ? "Mohon segera isi ulang, lalu balas *ISI*." : "Stok masih cukup."}`,
    `🪵 *HOPPER LEVEL · ${u.id}*\n${Math.round(u.hopper)}% of ${u.cap} kg, enough for about ${dec(hoursLeft(u), 0)} more hours.\n${u.hopper < S.settings.hopperWarn ? "Please refill soon, then reply *ISI*." : "Fuel level is fine."}`),
  laporan: (u) => {
    const h = u.history.filter((p) => p.t >= S.now - 720 && !p.offline);
    const avg = h.length ? h.reduce((a, p) => a + p.temp, 0) / h.length : u.temp;
    const b = bandNow(u);
    return L(
      `☀️ *LAPORAN KALORA · DOC HARI ${ageAt(u, S.now)}*\n• Suhu rata-rata 12 jam: ${dec(avg)} °C (target ${b.idealMin}–${b.idealMax} °C)\n• Kadar CO ruang DOC: ${dec(u.co)} ppm (${u.co < S.settings.coWarn ? "aman, tanpa asap" : "waspada"})\n• Listrik: ${u.power === "pln" ? "PLN normal" : "mode UPS"}\n• Sisa ${iw("hopper")} biomassa: ${Math.round(u.hopper)}%`,
      `☀️ *KALORA REPORT · CHICK DAY ${ageAt(u, S.now)}*\n• 12-hour average temperature: ${dec(avg)} °C (target ${b.idealMin}–${b.idealMax} °C)\n• CO in the brooding area: ${dec(u.co)} ppm (${u.co < S.settings.coWarn ? "safe, no smoke" : "caution"})\n• Power: ${u.power === "pln" ? "grid normal" : "UPS mode"}\n• Biomass hopper: ${Math.round(u.hopper)}%`);
  },
  dayaPadam: (u) => L(
    `⚡ *INFO DAYA · KANDANG ${u.kandang} (${u.id})*\nListrik PLN PADAM pukul ${hhmm(S.now)} WIB.\n\n✅ UPS baterai LiFePO4 dan panel surya OTOMATIS AKTIF.\n• Suhu ruang DOC: ${dec(u.temp)} °C (${tempWord(u)})\n• Sisa baterai: ${Math.round(u.battery)}%, tahan ±${dec(batteryHours(u), 0)} jam\n\nTidak perlu tindakan manual. Mesin tetap menjaga suhu kandang.`,
    `⚡ *POWER UPDATE · HOUSE ${u.kandang} (${u.id})*\nGrid power went OFF at ${hhmm(S.now)} WIB.\n\n✅ LiFePO4 UPS and solar panel took over AUTOMATICALLY.\n• Brooding temperature: ${dec(u.temp)} °C (${tempWord(u)})\n• Battery: ${Math.round(u.battery)}%, about ${dec(batteryHours(u), 0)} h of backup\n\nNo action needed. The heater keeps the house warm.`),
  dayaNormal: (u) => L(
    `✅ *PLN KEMBALI NORMAL · ${u.id}*\nListrik PLN kembali pukul ${hhmm(S.now)} WIB. UPS kembali siaga dan baterai diisi ulang (${Math.round(u.battery)}%).`,
    `✅ *GRID POWER RESTORED · ${u.id}*\nGrid power came back at ${hhmm(S.now)} WIB. The UPS is on standby and recharging (${Math.round(u.battery)}%).`),
  baterai: (u) => L(
    `🔋 *BATERAI UPS MENIPIS · ${u.id}*\nSisa ${Math.round(u.battery)}% (±${dec(batteryHours(u), 1)} jam). Tim Kalora sedang memantau. Siapkan genset bila PLN belum pulih.`,
    `🔋 *UPS BATTERY LOW · ${u.id}*\n${Math.round(u.battery)}% left (about ${dec(batteryHours(u), 1)} h). The Kalora team is watching. Get a generator ready if grid power does not return.`),
  bateraiHabis: (u) => L(
    `🪫 *BATERAI UPS HABIS · ${u.id}*\nPemanas berhenti pukul ${hhmm(S.now)} WIB karena PLN belum pulih. Suhu ruang DOC ${dec(u.temp)} °C dan akan turun.\nSegera nyalakan genset atau pindahkan DOC ke area hangat. Teknisi Kalora sudah diberi tahu.`,
    `🪫 *UPS BATTERY EMPTY · ${u.id}*\nThe heater stopped at ${hhmm(S.now)} WIB because grid power is still out. Brooding temperature is ${dec(u.temp)} °C and falling.\nStart a generator or move the chicks to a warm area. A Kalora technician has been told.`),
  coWarn: (u) => L(
    `⚠️ *PERINGATAN GAS CO · ${u.id}*\nKadar CO ruang DOC naik ke ${dec(u.co)} ppm. ${iw("Auto-cutoff")} aktif pada ${dec(S.settings.coCutoff)} ppm.\nMohon cek tirai, ventilasi, dan sambungan cerobong tungku.`,
    `⚠️ *CO WARNING · ${u.id}*\nCO in the brooding area rose to ${dec(u.co)} ppm. Auto-cutoff triggers at ${dec(S.settings.coCutoff)} ppm.\nPlease check curtains, ventilation and the flue connection.`),
  coCutoff: (u) => L(
    `🛑 *${iw("AUTO-CUTOFF")} AKTIF · ${u.id}*\nKadar CO mencapai ${dec(u.co)} ppm pukul ${hhmm(S.now)} WIB.\n• Pemanas biomassa DIMATIKAN otomatis\n• ${iw("Blower")} pembuangan dinyalakan\n\nJauhkan DOC dari area tungku dan buka ventilasi. Teknisi Kalora sudah diberi tahu. Balas *BANTU* bila perlu ditelepon.`,
    `🛑 *AUTO-CUTOFF ON · ${u.id}*\nCO reached ${dec(u.co)} ppm at ${hhmm(S.now)} WIB.\n• Biomass heater switched OFF automatically\n• Exhaust blower switched on\n\nKeep the chicks away from the stove and open the vents. A Kalora technician has been told. Reply *BANTU* if you want a call.`),
  hopperWarn: (u) => L(
    `🪵 *PENGINGAT ISI ULANG ${iw("HOPPER")}*\nCangkang sawit di ${iw("hopper")} tersisa ±${Math.round(u.hopper)}% (cukup ±${dec(hoursLeft(u), 0)} jam).\nMohon isi ulang sebelum pukul ${hhmm(S.now + Math.max(30, hoursLeft(u) * 60 - 60))} WIB.\n\nButuh teknisi? Balas *BANTU*.`,
    `🪵 *HOPPER REFILL REMINDER*\nPalm kernel shell in the hopper is down to about ${Math.round(u.hopper)}% (about ${dec(hoursLeft(u), 0)} h left).\nPlease refill before ${hhmm(S.now + Math.max(30, hoursLeft(u) * 60 - 60))} WIB.\n\nNeed a technician? Reply *BANTU*.`),
  hopperCrit: (u) => L(
    `🚨 *${iw("HOPPER")} HAMPIR HABIS · ${u.id}*\nTersisa ${Math.round(u.hopper)}% (±${dec(hoursLeft(u), 1)} jam). Segera isi ulang agar suhu DOC tidak turun. Balas *ISI* setelah diisi.`,
    `🚨 *HOPPER NEARLY EMPTY · ${u.id}*\n${Math.round(u.hopper)}% left (about ${dec(hoursLeft(u), 1)} h). Refill now so the chicks stay warm. Reply *ISI* when done.`),
  suhuAlarm: (u) => { const b = bandNow(u); return L(
    `🌡️ *SUHU DI LUAR BATAS · ${u.id}*\nSuhu ruang DOC ${dec(u.temp)} °C. Batas aman hari ke-${ageAt(u, S.now)} adalah ${b.safeMin}–${b.safeMax} °C.\nSistem menyesuaikan nyala tungku. Mohon cek tirai dan sekat ${iw("brooding")}.`,
    `🌡️ *TEMPERATURE OUT OF RANGE · ${u.id}*\nBrooding temperature is ${dec(u.temp)} °C. Safe limits for day ${ageAt(u, S.now)} are ${b.safeMin}–${b.safeMax} °C.\nThe controller is adjusting the stove. Please check the curtains and brooding guard.`); },
  offline: (u) => L(
    `📡 *PERANGKAT TIDAK MENGIRIM DATA · ${u.id}*\nTidak ada data sejak ${hhmm(u.lastSeen)} WIB. Mesin tetap bekerja dengan pengaturan terakhir.\nMohon cek lampu indikator dan sinyal di panel kontrol. Balas *BANTU* untuk bantuan teknisi.`,
    `📡 *DEVICE NOT REPORTING · ${u.id}*\nNo data since ${hhmm(u.lastSeen)} WIB. The heater keeps running on its last settings.\nPlease check the indicator light and signal on the control panel. Reply *BANTU* for a technician.`),
  online: (u) => L(
    `✅ Perangkat ${u.id} terhubung lagi pukul ${hhmm(S.now)} WIB. Data pemantauan kembali normal.`,
    `✅ Device ${u.id} reconnected at ${hhmm(S.now)} WIB. Monitoring data is back to normal.`),
};

/* ---------------------------------------------------- WHATSAPP (simulasi) */
function waChat(id) { return (S.wa[id] ||= []); }
/** text boleh fungsi (dibuat dua bahasa) atau string apa adanya. */
function sendBot(unitId, text, t = S.now, template = "pesan", from = "bot") {
  const msg = { from, text: bi(text), t, status: "terkirim" };
  waChat(unitId).push(msg);
  S.waUnread[unitId] = (S.waUnread[unitId] || 0) + 1;
  const u = unitById(unitId);
  S.waLog.unshift({ t, unit: unitId, to: u ? u.wa : "-", template, status: "terkirim", ref: msg });
  emit("wa", { unitId, msg });
  return msg;
}
function farmerSend(unitId, text) {
  const msg = { from: "farmer", text, t: S.now, status: "dibaca" };
  waChat(unitId).push(msg);
  emit("wa", { unitId, msg });
  setTimeout(() => botReply(unitId, text), 900);
}

function nearestTech(u) { return (TECHS.find((x) => x.area.includes(u.kota)) || TECHS[0]).name; }
function createTicket(u, reason, source, tech = nearestTech(u)) {
  const tk = { id: `T-${++S.ticketSeq}`, unit: u.id, reason: bi(reason), tech, t: S.now, eta: S.now + 45 + Math.round(Math.random() * 30), status: "ditugaskan", source };
  S.tickets.unshift(tk);
  logT(u, () => L(`Tiket ${tk.id}: teknisi ${tk.tech} ditugaskan`, `Ticket ${tk.id}: technician ${tk.tech} assigned`), "sky");
  emit("ticket", tk);
  return tk;
}

function botReply(unitId, raw) {
  const u = unitById(unitId); if (!u) return;
  const t = raw.trim().toUpperCase().replace(/[.!?]/g, "");
  const stale = !u.online && /^(STATUS|CEK|SUHU|HOPPER|STOK|LAPOR)/.test(t);
  const note = () => (stale ? L(`\n\n⚠️ _Perangkat sedang offline. Data di atas adalah data terakhir pukul ${hhmm(u.lastSeen)} WIB._`, `\n\n⚠️ _The device is offline. The data above was last received at ${hhmm(u.lastSeen)} WIB._`) : "");
  let reply;
  if (/^(MENU|HALO|HAI|HI|HELLO|P|INFO|START)$/.test(t)) reply = () => WA.menu();
  else if (t.startsWith("STATUS") || t === "CEK") reply = () => WA.status(u) + note();
  else if (t.startsWith("SUHU") || t.startsWith("TEMP")) reply = () => WA.suhu(u) + note();
  else if (t.startsWith("HOPPER") || t.startsWith("STOK")) reply = () => WA.hopper(u) + note();
  else if (/^(ISI|SUDAH ISI|SUDAH DIISI|SUDAH|DONE|REFILL)/.test(t)) {
    if (u.hopper >= 90) reply = () => L(`👍 ${iw("Hopper")} ${u.id} masih ${Math.round(u.hopper)}%, belum perlu diisi.`, `👍 Hopper ${u.id} is still at ${Math.round(u.hopper)}%, no refill needed yet.`);
    else {
      refillHopper(u, 100, () => L(`${it("Hopper")} diisi ulang oleh ${u.anak} (konfirmasi lewat WhatsApp)`, `Hopper refilled by ${u.anak} (confirmed on WhatsApp)`));
      reply = () => L(`✅ *TERIMA KASIH, ${u.anak.toUpperCase()}!*\nSensor ${iw("hopper")} membaca ${Math.round(u.hopper)}%, cukup ±${dec(hoursLeft(u), 0)} jam.\nPengingat berikutnya dikirim otomatis.`, `✅ *THANK YOU, ${u.anak.toUpperCase()}!*\nThe hopper sensor reads ${Math.round(u.hopper)}%, enough for about ${dec(hoursLeft(u), 0)} h.\nThe next reminder will be sent automatically.`);
    }
  } else if (t.startsWith("BANTU") || t.startsWith("TOLONG") || t.startsWith("HELP")) {
    const tk = createTicket(u, () => L("Permintaan bantuan dari peternak lewat WhatsApp", "Help request from the farmer on WhatsApp"), "wa");
    addAlert({ unit: u, sev: "info", type: "bantuan", title: () => L(`Permintaan bantuan dari ${u.anak} (${u.id})`, `Help request from ${u.anak} (${u.id})`), msg: () => L(`Tiket ${tk.id} dibuat otomatis dan ditugaskan ke teknisi ${tk.tech}.`, `Ticket ${tk.id} was created automatically and assigned to ${tk.tech}.`) });
    reply = () => L(`🧰 *TIKET BANTUAN ${tk.id}*\nTeknisi *${tk.tech}* sudah ditugaskan ke ${u.mitra}.\nPerkiraan tiba: ${hhmm(tk.eta)} WIB.\nTim Kalora akan menelepon Anda dalam 10 menit.`, `🧰 *HELP TICKET ${tk.id}*\nTechnician *${tk.tech}* is on the way to ${u.mitra}.\nExpected arrival: ${hhmm(tk.eta)} WIB.\nThe Kalora team will call you within 10 minutes.`);
  } else if (t.startsWith("LAPOR") || t.startsWith("REPORT")) reply = () => WA.laporan(u) + note();
  else if (t.startsWith("TAGIHAN") || t.startsWith("BAYAR") || t.startsWith("INVOICE")) {
    const amt = u.pop * S.settings.tariff;
    reply = () => L(`🧾 *TAGIHAN SIKLUS ${u.id}*\n${num(u.pop)} ekor × ${rp(S.settings.tariff)} = *${rp(amt)}*\nStatus: ${u.pay === "lunas" ? "LUNAS ✅" : u.pay === "jatuh-tempo" ? "JATUH TEMPO, mohon segera dibayar" : "menunggu pembayaran"}`, `🧾 *CYCLE INVOICE ${u.id}*\n${num(u.pop)} birds × ${rp(S.settings.tariff)} = *${rp(amt)}*\nStatus: ${u.pay === "lunas" ? "PAID ✅" : u.pay === "jatuh-tempo" ? "OVERDUE, please pay soon" : "awaiting payment"}`);
  } else reply = () => L(`Maaf, perintah *${raw.trim().slice(0, 30)}* belum dikenali 🙏\nKetik *MENU* untuk melihat daftar perintah.`, `Sorry, *${raw.trim().slice(0, 30)}* is not a known command 🙏\nType *MENU* to see the list.`);
  sendBot(unitId, reply, S.now, "balasan_otomatis");
}

/* ------------------------------------------------------- AKSI OPERASI */
function deliveryGo(d) {
  if (d.status !== "dijadwalkan") return;
  const u = unitById(d.unit);
  d.status = "perjalanan";
  logT(u, () => L(`${d.id} berangkat dari gudang`, `${d.id} left the warehouse`), "sky");
  if (S.settings.notify.logistik) sendBot(u.id, () => L(`🚚 *KURIR BERANGKAT*\nPengiriman ${d.id} (${d.kg} kg) sedang menuju ${u.mitra}. Perkiraan tiba ${hhmm(d.eta)} WIB.`, `🚚 *DELIVERY ON THE WAY*\nShipment ${d.id} (${d.kg} kg) is heading to ${u.mitra}. Expected at ${hhmm(d.eta)} WIB.`), S.now, "info_pengiriman");
}
function deliveryArrive(d) {
  if (d.status === "selesai") return;
  const u = unitById(d.unit);
  d.status = "selesai"; d.done = S.now;
  S.stock.cangkang = Math.max(0, S.stock.cangkang - d.kg * 0.9); S.stock.pelet = Math.max(0, S.stock.pelet - d.kg * 0.1);
  refillHopper(u, u.hopper + (d.kg / u.cap) * 100, () => L(`${d.id} tiba, ${d.kg} kg biomassa masuk ke ${it("hopper")}`, `${d.id} arrived, ${d.kg} kg of biomass loaded into the hopper`));
  if (S.settings.notify.logistik) sendBot(u.id, () => L(`✅ *BIOMASSA TIBA · ${u.id}*\n${d.kg} kg diterima dan dimasukkan ke ${iw("hopper")}. Level sekarang ${Math.round(u.hopper)}% (±${dec(hoursLeft(u), 0)} jam).`, `✅ *BIOMASS DELIVERED · ${u.id}*\n${d.kg} kg received and loaded into the hopper. Level is now ${Math.round(u.hopper)}% (about ${dec(hoursLeft(u), 0)} h).`), S.now, "info_pengiriman");
}
function refillHopper(u, toPct, note) {
  u.hopper = clamp(toPct, 0, 100);
  u.flags.hopperWarn = u.flags.hopperCrit = false;
  resolveAlerts(u.id, "hopper");
  logT(u, note, "green");
  emit("change");
}
function setPower(u, mode) {
  if (u.power === mode) return;
  u.power = mode;
  if (mode === "ups") {
    u.outages.push({ from: S.now, to: null });
    addAlert({ unit: u, sev: "info", type: "daya", title: () => L(`PLN padam di ${u.id}, mode UPS aktif`, `Grid outage at ${u.id}, UPS mode on`), msg: () => L(`Baterai LiFePO4 dan panel surya mengambil alih. Baterai ${Math.round(u.battery)}%.`, `LiFePO4 battery and solar panel took over. Battery at ${Math.round(u.battery)}%.`), wa: () => WA.dayaPadam(u) });
  } else {
    const o = u.outages.find((x) => x.to == null); if (o) o.to = S.now;
    resolveAlerts(u.id, "daya");
    u.flags.batt = false;
    if (u.burner === "off" && u.offByBattery) { u.burner = "on"; u.offByBattery = false; }
    addAlert({ unit: u, sev: "info", type: "daya", title: () => L(`PLN kembali normal di ${u.id}`, `Grid power restored at ${u.id}`), msg: () => L(`UPS kembali siaga, baterai ${Math.round(u.battery)}%.`, `UPS back on standby, battery at ${Math.round(u.battery)}%.`), wa: () => WA.dayaNormal(u), status: "selesai" });
  }
}
function setOnline(u, on) {
  if (u.online === on) return;
  u.online = on;
  if (on) {
    resolveAlerts(u.id, "offline"); u.flags.offline = false; u.lastSeen = S.now;
    addAlert({ unit: u, sev: "info", type: "offline", title: () => L(`${u.id} kembali ${it("online")}`, `${u.id} is back online`), msg: () => L("Koneksi MQTT pulih dan data tersinkron.", "MQTT connection restored and data synced."), wa: () => WA.online(u), status: "selesai" });
  } else {
    u.lastSeen = S.now;
    logT(u, () => L(`Koneksi perangkat terputus (MQTT ${it("keep-alive")} gagal)`, "Device connection lost (MQTT keep-alive failed)"), "red");
    emit("change");
  }
}
function emergencyStop(u, on) {
  if (on) { u.burner = "off"; u.offByBattery = false; logT(u, () => L(`Pemanas dimatikan manual dari ${it("dashboard")} (perintah MQTT)`, "Heater switched off from the dashboard (MQTT command)"), "red"); }
  else {
    const c = u.cutoffs.find((x) => x.to == null); if (c) { c.to = S.now; resolveAlerts(u.id, "co"); }
    u.burner = "on"; u.coLeakOn = false; u.coLeak = 0;
    logT(u, () => L(`Pemanas dinyalakan kembali dari ${it("dashboard")}`, "Heater switched back on from the dashboard"), "green");
  }
  emit("change");
}

/* --------------------------------------------------------- SIMULASI */
function stepMinute() {
  S.now += 1;
  const st = S.settings;
  for (const u of S.units) {
    if (u.mode === "otomatis") u.setpoint = midAt(u, S.now);
    // Gas CO
    if (u.coLeakOn && u.burner === "on") u.coLeak += 0.45;
    const coTarget = u.coBase + u.coLeak + (u.burner === "on" ? 0 : -0.2);
    u.co = Math.max(0.1, u.co + 0.35 * (coTarget - u.co) + rnd(0.04));
    if (u.burner === "cutoff") u.co = Math.max(0.2, u.co * 0.82);
    if (u.co >= st.coCutoff && u.burner === "on") {
      u.burner = "cutoff"; u.coLeakOn = false; u.coLeak = 0;
      u.cutoffs.push({ from: S.now, to: null });
      u.flags.coWarn = true;
      addAlert({ unit: u, sev: "kritis", type: "co", title: () => L(`${it("Auto-cutoff")} CO di ${u.id}`, `CO auto-cutoff at ${u.id}`), msg: () => L(`CO ${dec(u.co)} ppm melewati batas ${dec(st.coCutoff)} ppm. Pemanas dimatikan otomatis dan ${it("blower")} pembuangan menyala.`, `CO at ${dec(u.co)} ppm passed the ${dec(st.coCutoff)} ppm limit. The heater was switched off and the exhaust blower is running.`), wa: () => WA.coCutoff(u) });
      createTicket(u, () => L(`${it("Auto-cutoff")} CO. Periksa cerobong dan sambungan tungku`, "CO auto-cutoff. Inspect the flue and stove joints"), "sistem");
    }
    // Pemanas dan suhu
    const heating = u.burner === "on" && u.hopper > 0;
    if (heating) u.temp += 0.12 * (u.setpoint - u.temp) + rnd(0.05);
    else u.temp += Math.max(-0.07, 0.02 * (27 - u.temp)) + rnd(0.02);
    if (heating) u.hopper = Math.max(0, u.hopper - (u.kgph / 60 / u.cap) * 100 * (0.9 + Math.random() * 0.2));
    // Daya
    if (u.power === "ups") {
      u.battery = Math.max(0, u.battery - 0.22 * (u.kgph / 6.7));
      if (u.battery <= 3 && u.burner === "on") {
        u.burner = "off"; u.offByBattery = true;
        addAlert({ unit: u, sev: "kritis", type: "daya", title: () => L(`Baterai UPS ${u.id} habis, pemanas berhenti`, `UPS battery at ${u.id} is empty, heater stopped`), msg: () => L("PLN belum pulih dan baterai cadangan habis. Perlu genset atau tindakan manual.", "Grid power is still out and the backup battery is empty. A generator or manual action is needed."), wa: () => WA.bateraiHabis(u) });
      }
    } else u.battery = Math.min(100, u.battery + 0.35);
    u.blower = heating ? clamp(55 + (u.setpoint - u.temp) * 25, 30, 100) : u.burner === "cutoff" ? 100 : 0;
    if (u.online) u.lastSeen = S.now;
    if (S.now % 5 === 0) {
      u.history.push({ t: S.now, temp: +u.temp.toFixed(2), co: +u.co.toFixed(2), offline: !u.online });
      while (u.history.length && u.history[0].t < S.now - 1440) u.history.shift();
    }
    checkAlerts(u);
  }
  // Status pesan WA: terkirim lalu dibaca setelah 2 menit
  for (const l of S.waLog) if (l.status === "terkirim" && S.now - l.t >= 2) { l.status = "dibaca"; l.ref.status = "dibaca"; }
  // Pengiriman biomassa mengikuti jam simulasi
  for (const d of S.deliveries) {
    if (d.status === "dijadwalkan" && S.now >= d.eta - 30) { deliveryGo(d); emit("delivery", { d, kind: "go" }); }
    else if (d.status === "perjalanan" && S.now >= d.eta) { deliveryArrive(d); emit("delivery", { d, kind: "arrive" }); }
  }
  // Tiket teknisi
  for (const tk of S.tickets) {
    if (tk.status === "ditugaskan" && S.now >= tk.t + 10) tk.status = "dalam perjalanan";
    if (tk.status === "dalam perjalanan" && S.now >= tk.eta) { tk.status = "tiba di lokasi"; logT(unitById(tk.unit), () => L(`Teknisi ${tk.tech} tiba di lokasi (${tk.id})`, `Technician ${tk.tech} arrived on site (${tk.id})`), "sky"); }
  }
}

function checkAlerts(u) {
  const st = S.settings, f = u.flags, b = bandNow(u);
  if (!u.online) {
    if (!f.offline && S.now - u.lastSeen >= st.offlineMin) { f.offline = true; addAlert({ unit: u, sev: "kritis", type: "offline", title: () => L(`${u.id} tidak mengirim data`, `${u.id} stopped reporting`), msg: () => L(`Tidak ada telemetri sejak ${hhmm(u.lastSeen)} WIB (lebih dari ${st.offlineMin} menit).`, `No telemetry since ${hhmm(u.lastSeen)} WIB (more than ${st.offlineMin} minutes).`), wa: () => WA.offline(u) }); }
    return; // data lain tidak bisa dinilai saat offline
  }
  if (u.hopper < st.hopperCrit && !f.hopperCrit) { f.hopperCrit = true; f.hopperWarn = true; addAlert({ unit: u, sev: "kritis", type: "hopper", title: () => L(`${it("Hopper")} ${u.id} hampir habis (${Math.round(u.hopper)}%)`, `Hopper at ${u.id} nearly empty (${Math.round(u.hopper)}%)`), msg: () => L(`Perkiraan habis ±${dec(hoursLeft(u), 1)} jam. Jadwalkan isi ulang sekarang.`, `About ${dec(hoursLeft(u), 1)} h of fuel left. Schedule a refill now.`), wa: () => WA.hopperCrit(u) }); }
  else if (u.hopper < st.hopperWarn && !f.hopperWarn) { f.hopperWarn = true; addAlert({ unit: u, sev: "peringatan", type: "hopper", title: () => L(`${it("Hopper")} ${u.id} menipis (${Math.round(u.hopper)}%)`, `Hopper at ${u.id} running low (${Math.round(u.hopper)}%)`), msg: () => L(`Perkiraan habis ±${dec(hoursLeft(u), 0)} jam.`, `About ${dec(hoursLeft(u), 0)} h of fuel left.`), wa: () => WA.hopperWarn(u) }); }
  if (u.hopper > st.hopperWarn + 5) { f.hopperWarn = false; f.hopperCrit = false; }
  if (u.co >= st.coWarn && u.co < st.coCutoff && !f.coWarn) { f.coWarn = true; addAlert({ unit: u, sev: "peringatan", type: "co", title: () => L(`Kadar CO naik di ${u.id} (${dec(u.co)} ppm)`, `CO rising at ${u.id} (${dec(u.co)} ppm)`), msg: () => L(`Mendekati batas ${it("auto-cutoff")} ${dec(st.coCutoff)} ppm.`, `Approaching the ${dec(st.coCutoff)} ppm auto-cutoff limit.`), wa: () => WA.coWarn(u) }); }
  if (u.co < st.coWarn - 1 && f.coWarn && u.burner !== "cutoff") f.coWarn = false;
  const out = u.temp < b.safeMin || u.temp > b.safeMax;
  if (out && !f.suhu) { f.suhu = true; addAlert({ unit: u, sev: "kritis", type: "suhu", title: () => L(`Suhu ${u.id} di luar batas aman (${dec(u.temp)} °C)`, `${u.id} temperature out of range (${dec(u.temp)} °C)`), msg: () => L(`Batas aman hari ke-${ageAt(u, S.now)}: ${b.safeMin}–${b.safeMax} °C.`, `Safe limits for day ${ageAt(u, S.now)}: ${b.safeMin}–${b.safeMax} °C.`), wa: () => WA.suhuAlarm(u) }); }
  if (!out && f.suhu && u.temp > b.safeMin + 0.3 && u.temp < b.safeMax - 0.3) { f.suhu = false; resolveAlerts(u.id, "suhu"); }
  if (u.power === "ups" && u.battery < st.batteryWarn && !f.batt) { f.batt = true; addAlert({ unit: u, sev: "peringatan", type: "daya", title: () => L(`Baterai UPS ${u.id} tinggal ${Math.round(u.battery)}%`, `UPS battery at ${u.id} down to ${Math.round(u.battery)}%`), msg: () => L(`Perkiraan tahan ±${dec(batteryHours(u), 1)} jam lagi.`, `About ${dec(batteryHours(u), 1)} h of backup left.`), wa: () => WA.baterai(u) }); }
}

/* Status gabungan unit untuk tabel dan peta */
function unitStatus(u) {
  if (!u.online) return { key: "offline", label: "Offline", icon: "wifi-off", tone: "tone-slate", color: "#64748B" };
  if (u.burner === "cutoff") return { key: "cutoff", label: "Auto-cutoff", icon: "octagon-x", tone: "tone-red", color: "#DC2626" };
  const b = bandNow(u);
  if (u.temp < b.safeMin || u.temp > b.safeMax) return { key: "suhu", label: L("Suhu kritis", "Temp critical"), icon: "thermometer", tone: "tone-red", color: "#DC2626" };
  if (u.burner === "off") return { key: "mati", label: L("Pemanas mati", "Heater off"), icon: "power-off", tone: "tone-red", color: "#DC2626" };
  if (u.hopper < S.settings.hopperWarn) return { key: "hopper", label: L("Isi hopper", "Refill hopper"), icon: "triangle-alert", tone: "tone-orange", color: "#EA580C" };
  if (u.co >= S.settings.coWarn) return { key: "co", label: L("CO waspada", "CO caution"), icon: "triangle-alert", tone: "tone-orange", color: "#EA580C" };
  if (u.power === "ups") return { key: "ups", label: L("Mode UPS", "UPS mode"), icon: "battery-charging", tone: "tone-yellow", color: "#CA8A04" };
  return { key: "optimal", label: "Optimal", icon: "circle-check", tone: "tone-green", color: "#16A34A" };
}
const needsAction = (u) => !["optimal", "ups"].includes(unitStatus(u).key);

/* ----------------------------------------------------- SEED AWAL */
function seedInitial() {
  const u1 = unitById("KLR-01");
  const push = (id, from, t, text, template) => {
    const m = { from, text: bi(text), t, status: "dibaca" };
    waChat(id).push(m);
    if (from === "bot") S.waLog.push({ t, unit: id, to: unitById(id).wa, template, status: "dibaca", ref: m });
  };
  push("KLR-01", "bot", 134, () => L(
    `⚡ *INFO DAYA · KANDANG #01 (KLR-01)*\nListrik PLN PADAM pukul ${hhmm(133)} WIB.\n\n✅ UPS baterai LiFePO4 dan panel surya OTOMATIS AKTIF.\n• Suhu ruang DOC: ${dec(32.2)} °C (aman)\n• Sisa baterai: 92%, tahan ±7 jam\n\nTidak perlu tindakan manual. Mesin tetap menjaga suhu kandang.`,
    `⚡ *POWER UPDATE · HOUSE #01 (KLR-01)*\nGrid power went OFF at ${hhmm(133)} WIB.\n\n✅ LiFePO4 UPS and solar panel took over AUTOMATICALLY.\n• Brooding temperature: ${dec(32.2)} °C (fine)\n• Battery: 92%, about 7 h of backup\n\nNo action needed. The heater keeps the house warm.`), "info_daya");
  push("KLR-01", "bot", 281, () => L(`✅ *PLN KEMBALI NORMAL · KLR-01*\nListrik PLN kembali pukul ${hhmm(280)} WIB. UPS kembali siaga dan baterai diisi ulang (61%).`, `✅ *GRID POWER RESTORED · KLR-01*\nGrid power came back at ${hhmm(280)} WIB. The UPS is on standby and recharging (61%).`), "info_daya");
  push("KLR-01", "bot", 360, () => L(
    `☀️ *LAPORAN PAGI KALORA · DOC HARI 4*\n• Suhu rata-rata semalam: ${dec(32.4)} °C (target 31–33 °C)\n• Kadar CO ruang DOC: ${dec(0.6)} ppm (aman, tanpa asap)\n• Listrik: PLN normal kembali (${hhmm(280)} WIB)\n• Sisa ${iw("hopper")} biomassa: 22%`,
    `☀️ *KALORA MORNING REPORT · CHICK DAY 4*\n• Overnight average temperature: ${dec(32.4)} °C (target 31–33 °C)\n• CO in the brooding area: ${dec(0.6)} ppm (safe, no smoke)\n• Power: grid back to normal (${hhmm(280)} WIB)\n• Biomass hopper: 22%`), "laporan_pagi");
  push("KLR-01", "bot", 365, () => L(
    `🪵 *PENGINGAT ISI ULANG ${iw("HOPPER")}*\nCangkang sawit di ${iw("hopper")} tersisa ±22% (cukup ±3 jam).\nMohon isi ulang sebelum pukul ${hhmm(540)} WIB.\n\nButuh teknisi? Balas *BANTU*.`,
    `🪵 *HOPPER REFILL REMINDER*\nPalm kernel shell in the hopper is down to about 22% (about 3 h left).\nPlease refill before ${hhmm(540)} WIB.\n\nNeed a technician? Reply *BANTU*.`), "pengingat_hopper");
  push("KLR-01", "farmer", 397, () => L("Sudah diisi pak 👍", "Refilled, sir 👍"), null);
  push("KLR-01", "bot", 398, () => L(`✅ *TERIMA KASIH, DEDI!*\nSensor ${iw("hopper")} membaca 100%, cukup ±18 jam.\nPengingat berikutnya dikirim otomatis.`, `✅ *THANK YOU, DEDI!*\nThe hopper sensor reads 100%, enough for about 18 h.\nThe next reminder will be sent automatically.`), "balasan_otomatis");
  for (const u of S.units) {
    if (u.id === "KLR-01") continue;
    const h = u.history.filter((p) => p.t <= 360 && p.t > 0);
    const avg = h.reduce((a, p) => a + p.temp, 0) / h.length;
    const b = bandFor(u.age);
    const hopAt6 = Math.min(100, u.hopper + (90 / 60) * (u.kgph / u.cap) * 100);
    push(u.id, "bot", 360, () => L(
      `☀️ *LAPORAN PAGI KALORA · DOC HARI ${u.age}*\n• Suhu rata-rata semalam: ${dec(avg)} °C (target ${b.idealMin}–${b.idealMax} °C)\n• Kadar CO ruang DOC: ${dec(u.coBase)} ppm (aman, tanpa asap)\n• Listrik: PLN normal\n• Sisa ${iw("hopper")} biomassa: ${Math.round(hopAt6)}%`,
      `☀️ *KALORA MORNING REPORT · CHICK DAY ${u.age}*\n• Overnight average temperature: ${dec(avg)} °C (target ${b.idealMin}–${b.idealMax} °C)\n• CO in the brooding area: ${dec(u.coBase)} ppm (safe, no smoke)\n• Power: grid normal\n• Biomass hopper: ${Math.round(hopAt6)}%`), "laporan_pagi");
  }
  push("KLR-02", "bot", 413, () => L(
    `⚡ *INFO DAYA · KANDANG #02 (KLR-02)*\nListrik PLN PADAM pukul ${hhmm(412)} WIB.\n\n✅ UPS baterai LiFePO4 dan panel surya OTOMATIS AKTIF.\n• Suhu ruang DOC: ${dec(33.0)} °C (aman)\n• Sisa baterai: 100%, tahan ±5 jam\n\nTidak perlu tindakan manual. Mesin tetap menjaga suhu kandang.`,
    `⚡ *POWER UPDATE · HOUSE #02 (KLR-02)*\nGrid power went OFF at ${hhmm(412)} WIB.\n\n✅ LiFePO4 UPS and solar panel took over AUTOMATICALLY.\n• Brooding temperature: ${dec(33.0)} °C (fine)\n• Battery: 100%, about 5 h of backup\n\nNo action needed. The heater keeps the house warm.`), "info_daya");
  push("KLR-03", "bot", 366, () => L(
    `🪵 *PENGINGAT ISI ULANG ${iw("HOPPER")}*\nCangkang sawit di ${iw("hopper")} tersisa ±24% (cukup ±5 jam).\n\n🚚 Pengiriman biomassa 100 kg sudah dijadwalkan tiba ±${hhmm(540)} WIB. Kurir: ${COURIERS[1]()}.`,
    `🪵 *HOPPER REFILL REMINDER*\nPalm kernel shell in the hopper is down to about 24% (about 5 h left).\n\n🚚 A 100 kg biomass delivery is booked for around ${hhmm(540)} WIB. Courier: ${COURIERS[1]()}.`), "pengingat_hopper");
  S.waLog.sort((a, b) => b.t - a.t);

  addAlert({ unit: u1, sev: "info", type: "daya", title: () => L("PLN padam di KLR-01, mode UPS aktif", "Grid outage at KLR-01, UPS mode on"), msg: () => L(`UPS LiFePO4 dan panel surya menopang pemanas selama 2 jam 27 menit. Suhu tetap ${dec(32.2)}–${dec(32.6)} °C.`, `The LiFePO4 UPS and solar panel carried the heater for 2 h 27 min. Temperature held at ${dec(32.2)}–${dec(32.6)} °C.`), t: 133, status: "selesai", read: true, silent: true });
  addAlert({ unit: u1, sev: "peringatan", type: "hopper", title: () => L(`${it("Hopper")} KLR-01 menipis (22%)`, "Hopper at KLR-01 running low (22%)"), msg: () => L(`Diisi ulang oleh anak kandang pukul ${hhmm(397)} (konfirmasi lewat WhatsApp).`, `Refilled by the farmhand at ${hhmm(397)} (confirmed on WhatsApp).`), t: 365, status: "selesai", read: true, silent: true });
  addAlert({ unit: unitById("KLR-03"), sev: "peringatan", type: "hopper", title: () => L(`${it("Hopper")} KLR-03 menipis (18%)`, "Hopper at KLR-03 running low (18%)"), msg: () => L(`Pengiriman D-0412 (100 kg) dijadwalkan ${hhmm(540)} WIB.`, `Delivery D-0412 (100 kg) is booked for ${hhmm(540)} WIB.`), t: 366, status: "ditangani", silent: true });
  addAlert({ unit: unitById("KLR-02"), sev: "info", type: "daya", title: () => L("PLN padam di KLR-02, mode UPS aktif", "Grid outage at KLR-02, UPS mode on"), msg: () => L(`Baterai LiFePO4 menopang pemanas dan kontrol. Perkiraan tahan ±${dec(4.5)} jam.`, `The LiFePO4 battery is carrying the heater and controls. About ${dec(4.5)} h of backup.`), t: 412, status: "ditangani", silent: true });
  S.alerts.sort((a, b) => b.t - a.t);
  // addAlert di atas juga menulis ke riwayat unit, jadi buang duplikat
  for (const u of S.units) { const seen = new Set(); u.timeline = u.timeline.filter((e) => { const k = e.t + strip(tx(e.text)).slice(0, 12); if (seen.has(k)) return false; seen.add(k); return true; }); }
  unitById("KLR-03").flags.hopperWarn = true;
  S.waUnread = { "KLR-02": 1 };

  S.deliveries = [
    { id: "D-0412", unit: "KLR-03", kg: 100, courier: 1, eta: 9 * 60, status: "dijadwalkan", t: 366 },
    { id: "D-0411", unit: "KLR-01", kg: 100, courier: 0, eta: 6 * 60 + 30, status: "selesai", t: 300 },
  ];
  S.tickets = [{ id: "T-26", unit: "KLR-05", reason: bi(() => L("Kalibrasi rutin sensor CO (jadwal mingguan)", "Routine CO sensor calibration (weekly)")), tech: "Agus", t: 420, eta: 10 * 60, status: "ditugaskan", source: "jadwal" }];
}

/* ---------------------------------------------------- EVENT BUS DAN LOOP */
function emit(type, payload) { for (const fn of S.listeners) fn(type, payload); }
function on(fn) { S.listeners.add(fn); return () => S.listeners.delete(fn); }

let _timer = null;
function startLoop() {
  clearInterval(_timer);
  _timer = setInterval(() => {
    if (!S.running) return;
    for (let i = 0; i < S.settings.speed; i++) stepMinute();
    emit("tick");
  }, S.tickMs);
}

/* ----------------------------------------------------- SKENARIO DEMO */
const SCENARIOS = {
  pln: { title: () => L("PLN padam", "Grid outage"), icon: "zap-off", desc: () => L("Listrik PLN putus. UPS LiFePO4 dan panel surya mengambil alih otomatis.", "Grid power drops. The LiFePO4 UPS and solar panel take over automatically."), run: (u) => setPower(u, "ups"), undo: (u) => setPower(u, "pln"), undoLabel: () => L("Pulihkan PLN", "Restore grid"), active: (u) => u.power === "ups" },
  co: { title: () => L("Kebocoran gas CO", "CO leak"), icon: "cloud-alert", desc: () => L(`CO naik bertahap. Peringatan muncul di ${dec(S.settings.coWarn)} ppm dan pemanas mati otomatis di ${dec(S.settings.coCutoff)} ppm.`, `CO rises step by step. A warning fires at ${dec(S.settings.coWarn)} ppm and the heater cuts out at ${dec(S.settings.coCutoff)} ppm.`), run: (u) => { u.coLeakOn = true; logT(u, () => L("Simulasi: kebocoran gas CO dimulai", "Simulation: CO leak started"), "red"); }, undo: (u) => emergencyStop(u, false), undoLabel: () => L("Nyalakan ulang pemanas", "Restart heater"), active: (u) => u.coLeakOn || u.burner === "cutoff" },
  hopper: { title: () => L(`${it("Hopper")} menipis`, "Low hopper"), icon: "package-minus", desc: () => L("Stok biomassa turun ke 12%. Pengingat isi ulang dan rekomendasi logistik muncul.", "Biomass drops to 12%. A refill reminder and a delivery suggestion appear."), run: (u) => { u.hopper = Math.min(u.hopper, 12); u.flags.hopperWarn = false; u.flags.hopperCrit = false; }, undo: (u) => refillHopper(u, 100, () => L(`Simulasi: ${it("hopper")} diisi penuh`, "Simulation: hopper filled")), undoLabel: () => L(`Isi penuh ${it("hopper")}`, "Fill hopper"), active: (u) => u.hopper < S.settings.hopperWarn },
  offline: { title: () => L(`Perangkat ${it("offline")}`, "Device offline"), icon: "wifi-off", desc: () => L("ESP32 berhenti mengirim data. Peringatan muncul setelah batas waktu.", "The ESP32 stops sending data. A warning appears after the timeout."), run: (u) => setOnline(u, false), undo: (u) => setOnline(u, true), undoLabel: () => L("Sambungkan lagi", "Reconnect"), active: (u) => !u.online },
};
