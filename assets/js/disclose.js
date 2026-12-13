/**
 * Pengungkapan bertahap: teks penjelas disembunyikan, diganti ikon ⓘ kecil.
 * Klik ikon untuk membaca teks lengkapnya di popover.
 *
 * Sumber teks:
 *  - elemen teks tepat di bawah judul (.h-sec / .ttl) -> ikon di dalam judul
 *  - subjudul halaman (#page-sub)                      -> ikon di samping judul halaman
 *  - catatan kaki (.note-src)                          -> tombol "Catatan"
 *  - atribut data-info-html                            -> ikon setelah elemen itu
 */
(function () {
  const ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>';
  const sources = new WeakMap(); // tombol -> fungsi pengambil HTML
  let pop = null, owner = null;

  /* ---------- popover ---------- */
  function close() {
    if (!pop) return;
    pop.remove(); pop = null;
    if (owner) { owner.setAttribute("aria-expanded", "false"); owner = null; }
  }
  function open(btn) {
    const html = sources.get(btn)?.();
    if (!html) return;
    close();
    pop = document.createElement("div");
    pop.className = "info-pop";
    pop.setAttribute("role", "dialog");
    pop.innerHTML = html;
    document.body.appendChild(pop);
    owner = btn; btn.setAttribute("aria-expanded", "true");
    const r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    const left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 12));
    const below = r.bottom + 8 + h <= innerHeight - 12;
    pop.style.left = left + "px";
    pop.style.top = (below ? r.bottom + 8 : Math.max(12, r.top - 8 - h)) + "px";
  }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".info-btn");
    if (btn) { e.preventDefault(); e.stopPropagation(); btn === owner ? close() : open(btn); return; }
    if (pop && !pop.contains(e.target)) close();
  }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  addEventListener("hashchange", close);
  addEventListener("resize", close);
  document.addEventListener("scroll", close, true);

  /* ---------- pembuat tombol ---------- */
  function makeBtn(getHtml, label) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "info-btn";
    b.setAttribute("aria-expanded", "false");
    b.setAttribute("aria-label", label || "Info");
    b.innerHTML = ICON;
    sources.set(b, getHtml);
    return b;
  }
  const hasBtn = (el) => el.querySelector(":scope > .info-btn");

  /* ---------- pemindai ---------- */
  function fromHeading(h) {
    if (hasBtn(h)) return;
    const src = h.nextElementSibling;
    if (!src || !src.matches(".text-faint, .text-soft") || src.querySelector("button, input, select, canvas")) return;
    src.classList.add("info-src");
    h.appendChild(makeBtn(() => src.innerHTML));
  }
  function fromPageTitle(h) {
    if (hasBtn(h)) return;
    h.appendChild(makeBtn(() => { const s = document.getElementById("page-sub"); return s && s.innerHTML; }));
  }
  function fromNote(p) {
    if (p.dataset.infoDone) return;
    p.dataset.infoDone = "1";
    const b = makeBtn(() => p.innerHTML, "Catatan");
    b.classList.add("info-note");
    b.insertAdjacentHTML("beforeend", "<span>Catatan</span>");
    p.insertAdjacentElement("afterend", b);
  }
  function fromAttr(el) {
    if (el.dataset.infoDone) return;
    el.dataset.infoDone = "1";
    const html = el.getAttribute("data-info-html");
    el.insertAdjacentElement("afterend", makeBtn(() => html));
  }

  const SEL = "h3.h-sec, .ttl, #page-title, .note-src, [data-info-html]";
  function handle(el) {
    if (el.id === "page-title") fromPageTitle(el);
    else if (el.matches(".note-src")) fromNote(el);
    else if (el.hasAttribute("data-info-html")) fromAttr(el);
    else fromHeading(el);
  }
  function scan(root) {
    if (root && root.nodeType !== 1) root = root.parentElement;
    if (!root) return;
    if (root.matches(SEL)) handle(root);
    root.querySelectorAll(SEL).forEach(handle);
    const host = root.closest(SEL);
    if (host && host !== root) handle(host);
  }

  let queued = false; const pending = new Set();
  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === "characterData") pending.add(m.target.parentElement);
      else m.addedNodes.forEach((n) => pending.add(n));
    }
    if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; pending.forEach(scan); pending.clear(); }); }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  scan(document.body);
})();
