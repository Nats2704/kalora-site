/**
 * Title Case otomatis untuk judul dan subjudul.
 * Setiap kata diawali huruf kapital. Singkatan (DOC, WIB), kata ber-angka, dan satuan (kg, kWh) dibiarkan.
 * Berjalan lewat MutationObserver supaya tetap berlaku setelah halaman dirender ulang atau bahasa diganti.
 */
(function () {
  const SELECTOR = [
    "h1", "h2", "h3", "h4", "h5", "h6", "summary", "legend", "th",
    ".h-sec", ".label", ".eyebrow", ".ttl", ".chip", "[data-title]",
    "label:has(input[type=checkbox])", ".btn", ".seg button",
    "button[data-action]", "button[data-t=go]",
    ".nav-item > span.flex-1", "[data-tab]",
  ].join(",");

  // Satuan dan simbol yang harus tetap huruf kecil.
  const KEEP = new Set(["kg", "kw", "kwh", "m", "mm", "cm", "ppm", "wib", "°c", "%", "ml", "l", "m²", "m2", "ha", "h", "v", "a", "w"]);

  function titleWord(w) {
    // Pisahkan tanda baca di awal, mis. "(kg)" atau "“Halo".
    const m = w.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}][\s\S]*)$/u);
    if (!m) return w;
    const [, lead, rest] = m;
    const core = rest.replace(/[^\p{L}\p{N}°%²]+$/u, "");
    if (KEEP.has(core.toLowerCase())) return w;
    if (/\d/.test(core)) return w;               // ESP32, 24 jam, dll.
    if (/\p{Lu}/u.test(core.slice(1))) return w; // DOC, WIB, WhatsApp
    return lead + rest.charAt(0).toLocaleUpperCase() + rest.slice(1);
  }

  const titleCase = (s) => s.replace(/[^\s/\u2013\u2014-]+/gu, titleWord);

  function fix(el) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const next = titleCase(n.nodeValue);
      if (next !== n.nodeValue) n.nodeValue = next; // hanya tulis bila berubah, mencegah loop observer
    }
  }

  function scan(root) {
    if (root.nodeType !== 1) root = root.parentElement;
    if (!root || root.closest("svg, .info-pop")) return;
    if (root.matches && root.matches(SELECTOR)) fix(root);
    root.querySelectorAll && root.querySelectorAll(SELECTOR).forEach(fix);
    const host = root.closest && root.closest(SELECTOR);
    if (host && host !== root) fix(host);
  }

  let queued = false;
  const pending = new Set();
  function flush() { queued = false; pending.forEach(scan); pending.clear(); }

  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === "characterData") pending.add(m.target.parentElement);
      else m.addedNodes.forEach((n) => pending.add(n));
    }
    if (!queued) { queued = true; requestAnimationFrame(flush); }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });

  scan(document.body);
})();
