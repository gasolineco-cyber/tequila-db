/* Tequila DB — links to the note articles.
   Adds a "noteで読む" section to a brand's detail sheet when that brand has an article,
   and a link to the note series in the footer. Kept outside index.html so it survives rebuilds
   (tools/build.py copies this file and adds the script tag).
   To add an article: put { t: "title", u: "https://note.com/..." } under the brand id below. */
(function () {
  const NOTE = "https://note.com/cute_pansy3389";
  const DB_MAGAZINE = "https://note.com/cute_pansy3389/m/mbc17f2c46ca4";
  const LINKS = {
    "teremana":          [{ t: "DB #001｜Teremana", u: NOTE + "/n/nb6c1dc03d29f" }],
    "el-charro":         [{ t: "DB #002｜EL CHARRO", u: NOTE + "/n/nc019cc652b74" },
                          { t: "神田の角煮カレーにEL CHARRO【10皿目】", u: NOTE + "/n/n54a7090dac51" }],
    "tierra-noble":      [{ t: "DB #003｜Tierra Noble", u: NOTE + "/n/n55669bfd2d39" }],
    "patron":            [{ t: "DB #004｜Patrón Reposado", u: NOTE + "/n/n13aef3885a89" }],
    "jose-cuervo":       [{ t: "DB #005｜Jose Cuervo Tradicional Silver", u: NOTE + "/n/n18f713173121" }],
    "gran-corralejo":    [{ t: "DB #006｜Gran Corralejo Añejo", u: NOTE + "/n/n86757d83f0bb" }],
    "agave-boom":        [{ t: "DB #007｜AGAVE BOOM Blanco", u: NOTE + "/n/n3a9dcd7e6096" }],
    "1800":              [{ t: "DB #008｜1800 Cristalino Añejo", u: NOTE + "/n/n1db8bc209203" }],
    "don-ramon":         [{ t: "DB #009｜Don Ramón Punta Diamante Silver", u: NOTE + "/n/n0d390205aa86" }],
    "casa-1989":         [{ t: "DB #010｜CASA 1989 Blanco", u: NOTE + "/n/n04084db6de17" }],
    "tres-generaciones": [{ t: "DB #011｜Tres Generaciones Plata", u: NOTE + "/n/n0b0009cdf4ea" }]
  };

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const css = document.createElement("style");
  css.textContent =
    ".note-links ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}" +
    ".note-links a{display:block;padding:12px 14px;border:1px solid var(--line,#ddd);border-radius:12px;color:inherit;text-decoration:none;font-weight:600}" +
    ".note-links a:hover,.note-links a:focus-visible{border-color:var(--bc,#1f6e66)}" +
    ".note-links a small{display:block;font-weight:400;color:var(--muted,#666);margin-top:2px}" +
    ".note-foot{margin-top:12px}.note-foot a{color:inherit}";
  document.head.appendChild(css);

  function openId() {
    try { return typeof state !== "undefined" && state ? state.open : null; } catch (_) { return null; }
  }
  function decorate(sheet) {
    const id = openId();
    const list = id && LINKS[id];
    if (!list || sheet.querySelector(".note-links")) return;
    const first = sheet.querySelector(".sec");
    if (!first) return;
    const sec = document.createElement("div");
    sec.className = "sec note-links";
    sec.innerHTML = "<h3>noteで読む</h3><ul>" + list.map(l =>
      `<li><a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.t)}<small>買った店・値段・飲んだ感想まで書いた記事（note）</small></a></li>`
    ).join("") + "</ul>";
    first.parentNode.insertBefore(sec, first);
  }
  function footer() {
    const f = document.querySelector("footer");
    if (!f || f.querySelector(".note-foot")) return;
    const p = document.createElement("p");
    p.className = "note-foot";
    p.innerHTML = `実際に飲んだ1本は、値段と入手先までnoteの連載「<a href="${DB_MAGAZINE}" target="_blank" rel="noopener">日本で買えるテキーラDB</a>」に書いています。作者：<a href="${NOTE}" target="_blank" rel="noopener">Hiroki｜テキーラマエストロ</a>`;
    const exp = f.querySelector("#expWrap");
    exp ? f.insertBefore(p, exp) : f.appendChild(p);
  }
  function start() {
    footer();
    const sheet = document.getElementById("sheet");
    if (!sheet) return;
    new MutationObserver(() => decorate(sheet)).observe(sheet, { childList: true });
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start();
})();
