/* app.js — واجهة المساعد + مولّد اللوجو */
(function () {
  "use strict";

  var messagesEl = document.getElementById("messages");
  var form = document.getElementById("chat-form");
  var input = document.getElementById("q");
  var index = null;
  var data = null;

  /* ---------------- أدوات عرض ---------------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function scrollDown() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function addUser(text) {
    var m = el("div", "msg user");
    m.appendChild(el("div", "avatar", "أنت"));
    var b = el("div", "bubble");
    b.appendChild(el("p", null, text));
    m.appendChild(b);
    messagesEl.appendChild(m);
    scrollDown();
  }

  function addBot(node) {
    var m = el("div", "msg bot");
    m.appendChild(el("div", "avatar", "؟"));
    var b = el("div", "bubble");
    b.appendChild(node);
    m.appendChild(b);
    messagesEl.appendChild(m);
    scrollDown();
    return m;
  }

  function typing() {
    var wrap = el("div", "typing");
    wrap.innerHTML = "<i></i><i></i><i></i>";
    var m = addBot(wrap);
    return m;
  }

  function chipRow(items, onPick) {
    var row = el("div", "chips");
    items.forEach(function (it) {
      var b = el("button", "chip", it.label || it.title);
      b.type = "button";
      b.addEventListener("click", function () { onPick(it); });
      row.appendChild(b);
    });
    return row;
  }

  /* ---------------- الترحيب ---------------- */
  function welcome() {
    var frag = document.createDocumentFragment();
    var p = el("p");
    p.innerHTML = "أهلًا 👋 أنا مساعد مكتبة المحتوى. اسألني في <strong>الفوتوشوب</strong>، <strong>إليستريتور</strong>، <strong>التصميم</strong>، <strong>المونتاج</strong>، أو <strong>البرمجة</strong> وأنا أرد عليك من الشروحات اللي جوه الموقع.";
    frag.appendChild(p);
    var p2 = el("p");
    p2.style.color = "var(--muted)";
    p2.style.fontSize = ".84rem";
    p2.textContent = "المكتبة فيها " + data.articles.length + " مقال و" + index.docs.length + " قسم. مفيش إنترنت ولا تخمين: الإجابة دايمًا من مصدر مكتوب هنا.";
    frag.appendChild(p2);
    addBot(frag);

    var picks = [
      "إزاي أشيل خلفية صورة؟",
      "الفرق بين فوتوشوب وإليستريتور",
      "إزاي أظبط ألوان الفيديو؟",
      "إزاي أعمل لوجو؟",
      "إزاي أنشر موقع مجاني؟",
      "إزاي أتعلم برمجة من الصفر؟"
    ].map(function (t) { return { label: t, q: t }; });
    var row = chipRow(picks, function (it) { ask(it.q); });
    var m = el("div", "msg bot");
    m.appendChild(el("div", "avatar", "؟"));
    var b = el("div", "bubble");
    b.style.padding = "10px 12px";
    b.appendChild(el("p", null, "جرّب واحدة من دول:")).style.cssText = "font-size:.8rem;color:var(--muted);margin-bottom:8px";
    b.appendChild(row);
    m.appendChild(b);
    messagesEl.appendChild(m);
    scrollDown();
  }

  /* ---------------- الإجابة ---------------- */
  function renderAnswer(res) {
    var frag = document.createDocumentFragment();

    res.sections.forEach(function (s) {
      var p = el("p");
      p.appendChild(el("span", "sec-h", s.h));
      p.appendChild(document.createTextNode(s.t));
      frag.appendChild(p);
    });

    var src = el("div", "src");
    src.appendChild(document.createTextNode("المصدر:"));
    var tag = el("span", "tag", res.article.cat);
    src.appendChild(tag);
    src.appendChild(el("span", null, res.article.title));
    frag.appendChild(src);

    var art = data.articles.filter(function (a) { return a.id === res.article.id; })[0];
    if (art && art.sections.length > res.sections.length) {
      var det = el("details", "more");
      det.appendChild(el("summary", null, "اقرأ باقي المقال (" + art.sections.length + " أقسام)"));
      var body = el("div", "more-body");
      art.sections.forEach(function (s) {
        var p = el("p");
        p.appendChild(el("span", "sec-h", s.h));
        p.appendChild(document.createTextNode(s.t));
        body.appendChild(p);
      });
      det.appendChild(body);
      frag.appendChild(det);
    }

    if (res.related && res.related.length) {
      var wrap = el("div", "related");
      wrap.appendChild(el("span", null, "كمان:")).style.cssText = "font-size:.72rem;color:var(--muted);align-self:center";
      res.related.forEach(function (r) {
        var b = el("button", null, r.title);
        b.type = "button";
        b.addEventListener("click", function () { ask(r.title); });
        wrap.appendChild(b);
      });
      frag.appendChild(wrap);
    }
    return frag;
  }

  function renderNoAnswer(res) {
    var frag = document.createDocumentFragment();
    var p = el("p");
    p.innerHTML = "مفيش إجابة للسؤال ده في مكتبة المحتوى. المكتبة فيها الشروحات اللي تحت بس، ومش بجاوب من برّه.";
    frag.appendChild(p);
    var cats = index.categories();
    var p2 = el("p");
    p2.style.cssText = "font-size:.84rem;color:var(--muted)";
    p2.textContent = "المواضيع المتاحة: " + cats.join(" · ");
    frag.appendChild(p2);
    var picks = (res.suggestions || []).slice(0, 4).map(function (s) {
      return { label: s.title, q: s.title };
    });
    if (picks.length) frag.appendChild(chipRow(picks, function (it) { ask(it.q); }));
    return frag;
  }

  function ask(text) {
    var q = (text || "").trim();
    if (!q || !index) return;
    addUser(q);
    var t = typing();
    setTimeout(function () {
      var res = SearchLib.search(index, q);
      t.remove();
      if (res.status === "answer") addBot(renderAnswer(res));
      else addBot(renderNoAnswer(res));
    }, 220);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = input.value;
    input.value = "";
    ask(v);
  });

  /* ---------------- التبويبات ---------------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) {
        t.classList.toggle("is-active", t === tab);
        t.setAttribute("aria-selected", t === tab ? "true" : "false");
      });
      document.getElementById("view-chat").classList.toggle("is-active", tab.dataset.view === "chat");
      document.getElementById("view-logo").classList.toggle("is-active", tab.dataset.view === "logo");
    });
  });

  /* ---------------- مولّد اللوجو ---------------- */
  var L = { name: "مذاق", tag: "قهوة مختصة", shape: "star", color: "#c9a24a", bg: "light" };

  function polyPoints(cx, cy, r, n, rot) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a = (Math.PI * 2 * i) / n - Math.PI / 2 + (rot || 0);
      pts.push([(cx + r * Math.cos(a)).toFixed(1), (cy + r * Math.sin(a)).toFixed(1)].join(","));
    }
    return pts.join(" ");
  }

  function starPoints(cx, cy, r, inner) {
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var rr = i % 2 ? inner : r;
      var a = (Math.PI * 2 * i) / 10 - Math.PI / 2;
      pts.push([(cx + rr * Math.cos(a)).toFixed(1), (cy + rr * Math.sin(a)).toFixed(1)].join(","));
    }
    return pts.join(" ");
  }

  function markSvg(cx, cy, r, fill) {
    switch (L.shape) {
      case "star": return '<polygon points="' + starPoints(cx, cy, r, r * 0.44) + '" fill="' + fill + '"/>';
      case "diamond": return '<polygon points="' + polyPoints(cx, cy, r, 4, Math.PI / 4) + '" fill="' + fill + '"/>';
      case "circle": return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"/>';
      case "hex": return '<polygon points="' + polyPoints(cx, cy, r, 6, Math.PI / 6) + '" fill="' + fill + '"/>';
      case "shield":
        return '<path d="M' + cx + ' ' + (cy - r) + ' L' + (cx + r) + ' ' + (cy - r * 0.62) +
          ' L' + (cx + r) + ' ' + (cy + r * 0.12) + ' Q' + cx + ' ' + (cy + r * 1.06) + ' ' +
          (cx - r) + ' ' + (cy + r * 0.12) + ' L' + (cx - r) + ' ' + (cy - r * 0.62) + ' Z" fill="' + fill + '"/>';
      default:
        return '<rect x="' + (cx - r) + '" y="' + (cy - r) + '" width="' + r * 2 + '" height="' + r * 2 +
          '" rx="' + r * 0.32 + '" fill="' + fill + '"/>';
    }
  }

  function luminance(hex) {
    var h = String(hex).replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16) / 255,
      g = parseInt(h.slice(2, 4), 16) / 255,
      b = parseInt(h.slice(4, 6), 16) / 255;
    function f(c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }

  function escapeXml(s) {
    return String(s).replace(/[<>&"']/g, function (c) {
      return { "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[c];
    });
  }

  function buildLogo() {
    var light = L.bg === "light";
    var bg = light ? "#f7f4ec" : "#10131a";
    var ink = light ? "#141821" : "#f3f1ea";
    var sub = light ? "#6b6459" : "#9aa1ae";
    var name = (L.name || "").trim() || "اسمك";
    var tag = (L.tag || "").trim();
    var letter = name.replace(/^ال/, "").charAt(0) || name.charAt(0);
    var size = name.length > 18 ? 42 : name.length > 12 ? 50 : 58;
    var cy = 232, r = 108;
    var letterColor = luminance(L.color) > 0.35 ? "#141821" : "#ffffff";
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600" role="img" aria-label="' + escapeXml(name) + '">';
    s += '<rect width="600" height="600" fill="' + bg + '"/>';
    s += '<circle cx="300" cy="232" r="150" fill="' + L.color + '" opacity="' + (light ? ".08" : ".14") + '"/>';
    s += markSvg(300, cy, r, L.color);
    s += '<text x="300" y="' + (cy + 2) + '" text-anchor="middle" dominant-baseline="central" font-family="Segoe UI, Tahoma, Arial, sans-serif" font-size="' + (r * 0.95) + '" font-weight="700" fill="' + letterColor + '">' + escapeXml(letter) + "</text>";
    s += '<text x="300" y="' + (452) + '" text-anchor="middle" font-family="Segoe UI, Tahoma, Arial, sans-serif" font-size="' + size + '" font-weight="700" fill="' + ink + '" letter-spacing="0.5">' + escapeXml(name) + "</text>";
    if (tag) {
      s += '<line x1="240" y1="' + 480 + '" x2="360" y2="' + 480 + '" stroke="' + L.color + '" stroke-width="2" opacity=".55"/>';
      s += '<text x="300" y="' + 516 + '" text-anchor="middle" font-family="Segoe UI, Tahoma, Arial, sans-serif" font-size="23" fill="' + sub + '">' + escapeXml(tag) + "</text>";
    }
    s += "</svg>";
    return s;
  }

  function renderLogo() {
    var box = document.getElementById("logo-canvas");
    box.innerHTML = buildLogo();
  }

  function download(name, mime, content) {
    var blob = content instanceof Blob ? content : new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function slug(s) {
    return (s || "logo").trim().replace(/\s+/g, "-").replace(/[^\p{L}\p{N}\-]/gu, "").slice(0, 30) || "logo";
  }

  function initLogo() {
    var nameEl = document.getElementById("brand-name");
    var tagEl = document.getElementById("brand-tag");
    nameEl.value = L.name;
    tagEl.value = L.tag;
    nameEl.addEventListener("input", function () { L.name = nameEl.value; renderLogo(); });
    tagEl.addEventListener("input", function () { L.tag = tagEl.value; renderLogo(); });

    Array.prototype.forEach.call(document.querySelectorAll(".shape"), function (b) {
      b.addEventListener("click", function () {
        L.shape = b.dataset.shape;
        document.querySelectorAll(".shape").forEach(function (x) { x.classList.toggle("is-active", x === b); });
        renderLogo();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll(".sw"), function (b) {
      b.addEventListener("click", function () {
        L.color = b.dataset.color;
        document.querySelectorAll(".sw").forEach(function (x) { x.classList.toggle("is-active", x === b); });
        renderLogo();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("#bg-toggle button"), function (b) {
      b.addEventListener("click", function () {
        L.bg = b.dataset.bg;
        document.querySelectorAll("#bg-toggle button").forEach(function (x) { x.classList.toggle("is-active", x === b); });
        renderLogo();
      });
    });

    document.getElementById("dl-svg").addEventListener("click", function () {
      download("logo-" + slug(L.name) + ".svg", "image/svg+xml;charset=utf-8", buildLogo());
    });

    document.getElementById("dl-png").addEventListener("click", function () {
      var svg = buildLogo();
      var img = new Image();
      img.onload = function () {
        var c = document.createElement("canvas");
        c.width = 1200; c.height = 1200;
        var ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, 1200, 1200);
        c.toBlob(function (blob) {
          download("logo-" + slug(L.name) + ".png", "image/png", blob);
        }, "image/png");
      };
      img.onerror = function () { download("logo-" + slug(L.name) + ".svg", "image/svg+xml;charset=utf-8", svg); };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    });

    renderLogo();
  }

  /* ---------------- التشغيل ---------------- */
  fetch("data.json", { cache: "no-store" })
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then(function (d) {
      data = d;
      index = SearchLib.buildIndex(d);
      document.getElementById("tagline").textContent =
        "إجابات من " + d.articles.length + " مقال في المكتبة، مش من الإنترنت";
      welcome();
      initLogo();
      var params = new URLSearchParams(location.search);
      if (params.get("q")) {
        input.value = params.get("q");
        ask(params.get("q"));
      }
    })
    .catch(function (err) {
      var frag = document.createDocumentFragment();
      frag.appendChild(el("p", null, "مش قادر أحمّل ملف المحتوى (data.json)."));
      frag.appendChild(el("p", null, "لو بتفتح الصفحة من الملفات مباشرة، شغّلها من خلال سيرفر أو من لينك الموقع. التفاصيل: " + err.message));
      addBot(frag);
      initLogo();
    });
})();
