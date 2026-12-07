/* Faculty Curriculum Management System — vanilla JS, no dependencies.
   All text is inserted with textContent (never innerHTML) so content is rendered safely. */
(function () {
  "use strict";
  const C = window.SITE_CONFIG, F = C.faculty;
  const $ = (s, r) => (r || document).querySelector(s);

  /* ---------- helpers ---------- */
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") e.className = v; else if (k === "text") e.textContent = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
    }
    kids.flat().forEach(c => { if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : document.createTextNode(c)); });
    return e;
  }
  const clear = el => { while (el.firstChild) el.removeChild(el.firstChild); return el; };
  const state = (msg, err) => h("p", { class: "state" + (err ? " err" : ""), role: err ? "alert" : null, text: msg });
  const startYear = y => parseInt(String(y).slice(0, 4), 10) || 0;
  const uniq = a => [...new Set(a)];
  const cmp = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true });

  async function getJSON(url) {
    const r = await fetch(url, { cache: "no-cache" });
    if (!r.ok) throw new Error(url + " (" + r.status + ")");
    return r.json();
  }
  /* Safe content paths: relative, inside contentRoot, no "..", no scheme. */
  function safeRel(p) {
    if (typeof p !== "string" || !p || /^[a-z][a-z0-9+.-]*:/i.test(p) || p.startsWith("/") || p.includes("\\")) return false;
    return !p.split("/").some(s => s === ".." || s === ".");
  }
  const enc = p => p.split("/").map(encodeURIComponent).join("/");
  function subjectBase(s) {
    if (!safeRel(s.path) || !s.path.startsWith(C.contentRoot)) throw new Error("Invalid subject path");
    return enc(s.path.endsWith("/") ? s.path : s.path + "/");
  }
  const loadIndex = async () => (await getJSON(C.contentRoot + "academic-index.json")).subjects || [];

  /* ---------- theme, header, footer ---------- */
  function applyTheme() {
    const r = document.documentElement.style;
    r.setProperty("--primary", C.theme.primary); r.setProperty("--accent", C.theme.accent);
    let t = null; try { t = localStorage.getItem("theme"); } catch (e) {}
    if (!t) t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.dataset.theme = t;
    if (t === "dark") r.removeProperty("--primary");
  }
  function toggleTheme() {
    const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", t); } catch (e) {}
    applyTheme();
  }
  const NAV = [["index.html", "Home", "home"], ["subjects.html", "Subjects", "subjects"],
    ["archive.html", "Academic Archive", "archive"], ["profile.html", "Faculty Profile", "profile"], ["profile.html#contact", "Contact", ""]];
  function chrome() {
    document.title = ($("body").dataset.page === "home" ? "" : "") + C.websiteTitle;
    const page = document.body.dataset.page;
    const logo = h("img", { src: C.college.logo, alt: C.college.shortName + " logo" });
    logo.addEventListener("error", () => logo.remove());
    const nav = h("nav", { class: "main", id: "nav", "aria-label": "Main" },
      NAV.map(([href, label, id]) => h("a", { href, text: label, "aria-current": id && id === page ? "page" : null })),
      h("button", { class: "btn", onclick: toggleTheme, "aria-label": "Toggle dark mode", text: "Theme" }));
    const menu = h("button", { class: "btn", id: "menu", "aria-label": "Menu", "aria-expanded": "false", text: "Menu",
      onclick: () => menu.setAttribute("aria-expanded", nav.classList.toggle("open")) });
    const hd = $("#site-header"); hd.className = "bar";
    hd.append(h("div", { class: "wrap" }, h("a", { class: "brand", href: "index.html" }, logo, h("span", { text: F.name })), menu, nav));
    const ft = $("#site-footer"); ft.className = "foot";
    ft.append(h("p", {}, C.college.name + " (", h("a", { href: C.college.website, target: "_blank", rel: "noopener noreferrer", text: C.college.website }), ")"),
      h("p", { text: "An individual faculty resource portal. Not the official college website." }));
  }

  /* ---------- subject cards + cascading filters ---------- */
  async function countResources(s) {
    try { return ((await getJSON(subjectBase(s) + "materials.json")).materials || []).length; } catch (e) { return 0; }
  }
  async function countModules(s) {
    try { return ((await getJSON(subjectBase(s) + "subject.json")).modules || []).length; } catch (e) { return 0; }
  }
  function card(s, mods, res) {
    return h("article", { class: "card" }, h("h3", { text: s.subjectName }),
      h("div", { class: "meta", text: s.subjectCode }),
      h("div", { class: "meta", text: s.academicYear + " · " + s.branch + " · " + s.semester }),
      h("div", { class: "meta", text: mods + " modules · " + res + " resources" }),
      h("a", { class: "btn primary", href: "subject.html?id=" + encodeURIComponent(s.id), text: "View subject" }));
  }
  async function catalog(mode) { // mode: "current" | "all" | "archive"
    const grid = $("#cards"); grid.append(state("Loading subjects…"));
    let all;
    try { all = await loadIndex(); } catch (e) { clear(grid).append(state("Could not load academic-index.json. Serve the site over HTTP (see README).", true)); return; }
    const cur = startYear(C.currentAcademicYear);
    let pool = all;
    if (mode === "archive") pool = all.filter(s => startYear(s.academicYear) < cur);
    if (mode === "current") pool = all.filter(s => s.academicYear === C.currentAcademicYear);
    const fy = $("#f-year"), fb = $("#f-branch"), fs = $("#f-sem"), q = $("#q");
    const title = $("#cat-title"); if (title) title.textContent = mode === "archive" ? "Academic archive" : "Subjects";
    const fill = (sel, vals, label) => {
      const keep = sel.value; clear(sel).append(h("option", { value: "", text: "All " + label }));
      vals.forEach(v => sel.append(h("option", { value: v, text: v }))); sel.value = vals.includes(keep) ? keep : "";
    };
    const cache = new Map();
    async function draw() {
      const byY = pool.filter(s => !fy || !fy.value || s.academicYear === fy.value);
      if (fb) fill(fb, uniq(byY.map(s => s.branch)).sort(cmp), "branches");
      const byB = byY.filter(s => !fb || !fb.value || s.branch === fb.value);
      if (fs) fill(fs, uniq(byB.map(s => s.semester)).sort(cmp), "semesters");
      const term = q ? q.value.trim().toLowerCase() : "";
      const list = byB.filter(s => (!fs || !fs.value || s.semester === fs.value) &&
        (!term || (s.subjectName + " " + s.subjectCode).toLowerCase().includes(term)));
      if (!list.length) { clear(grid).append(state(mode === "archive" ? "No archived subjects yet. Subjects from earlier academic years appear here." : "No subjects match these filters.")); return; }
      const nodes = await Promise.all(list.map(async s => {
        if (!cache.has(s.id)) cache.set(s.id, await Promise.all([countModules(s), countResources(s)]));
        const [m, r] = cache.get(s.id); return card(s, m, r);
      }));
      clear(grid).append(...nodes);
    }
    if (fy) { fill(fy, uniq(pool.map(s => s.academicYear)).sort(cmp).reverse(), "years"); fy.addEventListener("change", draw); }
    [fb, fs].forEach(el => el && el.addEventListener("change", draw));
    if (q) q.addEventListener("input", draw);
    draw();
  }

  /* ---------- previews ---------- */
  const TEXT = ["txt", "md", "py", "c", "cpp", "java", "js", "sql", "csv"], IMG = ["jpg", "jpeg", "png", "webp"];
  const ext = f => (f.split(".").pop() || "").toLowerCase();
  const dlg = () => $("#preview");
  function mdToNodes(src) { // minimal safe Markdown: headings, lists, bold, italics, code
    const out = []; let ul = null;
    const inline = t => t.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map(p =>
      p.startsWith("**") ? h("strong", { text: p.slice(2, -2) }) : p.startsWith("`") ? h("code", { text: p.slice(1, -1) })
      : p.startsWith("*") && p.length > 2 ? h("em", { text: p.slice(1, -1) }) : p);
    src.split("\n").forEach(line => {
      const m = line.match(/^(#{1,4})\s+(.*)/), li = line.match(/^\s*(?:[-*]|\d+\.)\s+(.*)/);
      if (li) { if (!ul) { ul = h("ul"); out.push(ul); } ul.append(h("li", {}, inline(li[1]))); return; }
      ul = null;
      if (m) out.push(h("h" + (m[1].length + 1), {}, inline(m[2]))); else if (line.trim()) out.push(h("p", {}, inline(line)));
    });
    return out;
  }
  async function preview(m, url) {
    const body = clear($("#preview-body")); $("#preview-title").textContent = m.title;
    const e = ext(m.file);
    if (!dlg().open) dlg().showModal();
    if (e === "pdf") body.append(h("iframe", { src: url, title: m.title }));
    else if (IMG.includes(e)) body.append(h("img", { src: url, alt: m.title }));
    else if (TEXT.includes(e)) {
      body.append(state("Loading…"));
      try {
        const r = await fetch(url); if (!r.ok) throw 0; const t = await r.text();
        clear(body); e === "md" ? body.append(...mdToNodes(t)) : body.append(h("pre", {}, h("code", { text: t })));
      } catch (x) { clear(body).append(state("Could not load this file.", true)); }
    }
  }

  /* ---------- subject page ---------- */
  const CAT_LABEL = { syllabus: "Syllabus", modules: "Modules", presentations: "Classroom presentations", assignments: "Assignments",
    "lab-materials": "Lab manuals", "sample-programs": "Sample programs", "question-papers": "Question papers",
    references: "Reference materials", "additional-resources": "Additional resources" };
  const catLabel = c => CAT_LABEL[c] || c.replace(/-/g, " ").replace(/^./, x => x.toUpperCase());
  function resRow(m, base) {
    const url = base + enc(m.file), e = ext(m.file), can = e === "pdf" || IMG.includes(e) || TEXT.includes(e);
    return h("div", { class: "res" }, h("span", { class: "ext", text: e.toUpperCase() || "FILE" }),
      h("div", { class: "info" }, h("strong", { text: m.title }), h("div", { class: "meta", text: [m.type, catLabel(m.category), m.description].filter(Boolean).join(" · ") })),
      can && h("button", { class: "btn", text: "Preview", onclick: () => preview(m, url) }),
      h("a", { class: "btn", href: url, download: "", text: "Download" }));
  }
  async function subjectPage() {
    const box = $("#subject"), id = new URLSearchParams(location.search).get("id");
    let s;
    try { s = (await loadIndex()).find(x => x.id === id); } catch (e) { clear(box).append(state("Could not load academic-index.json. Serve the site over HTTP (see README).", true)); return; }
    if (!s) { clear(box).append(state("Subject not found. Check the link or browse the subjects page.", true)); return; }
    let meta, mats;
    try {
      const base = subjectBase(s);
      [meta, mats] = await Promise.all([getJSON(base + "subject.json"), getJSON(base + "materials.json")]);
    } catch (e) { clear(box).append(state("Could not load this subject's files.", true)); return; }
    const base = subjectBase(s), list = (mats.materials || []).filter(m => safeRel(m.file));
    document.title = meta.subjectName + " | " + F.name;
    $("#crumbs").append(...[s.academicYear, s.branch, s.semester, s.subjectName].map(t => h("span", { text: t })));
    const q = h("input", { type: "search", placeholder: "Search materials in this subject", "aria-label": "Search materials" });
    const holder = h("div");
    const groups = () => {
      const t = q.value.trim().toLowerCase();
      const hit = m => !t || (m.title + " " + (m.description || "") + " " + (m.type || "")).toLowerCase().includes(t);
      const out = [];
      (meta.modules || []).forEach(mod => {
        const items = list.filter(m => m.category === "modules" && m.module === mod.id && hit(m));
        out.push(h("details", { open: t ? "" : null }, h("summary", { text: mod.name + " (" + items.length + ")" }),
          h("div", { class: "body" }, items.length ? items.map(m => resRow(m, base)) : h("p", { class: "meta", text: "No materials in this module yet." }))));
      });
      uniq(list.filter(m => m.category !== "modules").map(m => m.category)).forEach(cat => {
        const items = list.filter(m => m.category === cat && hit(m)); if (!items.length) return;
        out.push(h("details", { open: t ? "" : null }, h("summary", { text: catLabel(cat) + " (" + items.length + ")" }), h("div", { class: "body" }, items.map(m => resRow(m, base)))));
      });
      clear(holder).append(...out);
      if (t && !holder.querySelector(".res")) holder.append(state("No materials match your search."));
    };
    q.addEventListener("input", groups); groups();
    clear(box).append(h("h1", { text: meta.subjectName }), h("p", { class: "meta", text: meta.subjectCode + " · " + meta.scheme }),
      h("p", { class: "meta", text: meta.academicYear + " · " + meta.branch + " · " + meta.semester }),
      h("p", { text: meta.description }), h("p", {}, q), holder);
  }

  /* ---------- home + profile ---------- */
  async function home() {
    document.title = C.websiteTitle;
    $("#h-college").textContent = C.college.name + " (" + C.college.shortName + ")";
    $("#h-name").textContent = F.name; $("#h-role").textContent = F.designation + ", " + F.department;
    $("#h-welcome").textContent = C.welcomeMessage; $("#h-year").textContent = "Current academic year: " + C.currentAcademicYear;
    const p = $("#h-photo"); p.src = F.photo; p.addEventListener("error", () => p.remove());
    $("#h-intro").textContent = F.bio || "";
    (F.expertise || []).forEach(t => $("#h-tags").append(h("li", { text: t })));
    catalog("current");
  }
  function profile() {
    const box = clear($("#profile")); document.title = "Faculty profile | " + F.name;
    const sec = (title, node) => node && h("section", { class: "sec" }, h("h2", { text: title }), node);
    const list = a => a && a.length ? h("ul", {}, a.map(x => h("li", { text: x }))) : null;
    const tags = a => a && a.length ? h("ul", { class: "tags" }, a.map(x => h("li", { text: x }))) : null;
    const ph = h("img", { class: "photo", src: F.photo, alt: F.name }); ph.addEventListener("error", () => ph.remove());
    const links = (F.links || []).filter(l => l.url);
    box.append(h("div", { class: "hero-grid", style: "grid-template-columns:1fr 200px" }, h("div", {}, h("h1", { text: F.name }), h("p", { class: "role", text: F.designation + ", " + F.department })), ph),
      sec("About", F.bio && h("p", { text: F.bio })), sec("Qualifications", list(F.qualifications)),
      sec("Teaching experience", F.experience && h("p", { text: F.experience })),
      sec("Areas of expertise", tags(F.expertise)), sec("Research interests", tags(F.research)),
      sec("Research publications", list(F.publications)), sec("Professional achievements", list(F.achievements)),
      sec("Profile links", links.length && h("ul", {}, links.map(l => h("li", {}, h("a", { href: l.url, target: "_blank", rel: "noopener noreferrer", text: l.label }))))));
    const contact = [F.email && h("li", {}, "Email: ", h("a", { href: "mailto:" + F.email, text: F.email })), F.phone && h("li", { text: "Phone: " + F.phone })].filter(Boolean);
    const c = sec("Contact", contact.length && h("ul", {}, contact)); if (c) { c.id = "contact"; box.append(c); }
  }

  /* ---------- boot ---------- */
  applyTheme(); chrome();
  $("#preview-close").addEventListener("click", () => dlg().close());
  dlg().addEventListener("click", e => { if (e.target === dlg()) dlg().close(); });
  const page = document.body.dataset.page;
  ({ home, subjects: () => catalog("all"), archive: () => catalog("archive"), subject: subjectPage, profile }[page] || (() => {}))();
})();
