/* search.js — محرك بحث محلي عربي في مكتبة المحتوى (BM25)
   يعمل في المتصفح (window.SearchLib) وفي Node (module.exports) */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SearchLib = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

  function normalize(text) {
    if (!text) return "";
    return String(text)
      .normalize("NFKC")
      .replace(DIACRITICS, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/ئ/g, "ي")
      .replace(/ؤ/g, "و")
      .replace(/[\u200c-\u200f\u202a-\u202e]/g, "")
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06f0); })
      .toLowerCase();
  }

  var STOP = {};
  ("من في علي عن الي ان او ثم قد ما لا هو هي هم هما كان كانت يكون هذا هذه ذلك تلك التي الذي اللي مع كل بعض بعد قبل حتي لكن بس زي يعني ازاي ايه ليه لماذا هل كده عشان فيه فيها مش ولا يا انت انا احنا ممكن برضو كمان ذات دي ده دول اول تاني عني عند عندي عندك عاوز عايزه بي به لها له بيه ليه هت فيه ايه بتاع بتاعت شويه جدا قوي يبقي تكون نكون ونحن انتو اخوات ذو ذي كيف كام ايه اشيل اعمل انشر اتعلم اظبط اضيف اغير اصلح اشغل اكتب اصمم اعرف اختار ابدأ اعرض جرب ينفع محتاج محتاجه عايزه عاوزة عايز عاوز عايزين محتاجين اشرح اقول ابحث ادخل اطلع ارجع استخدم استعمل اعملها بعمل بعملها بتعمل هعمل بضيف بغير بمشي بستخدم بتستخدم بخلي خلي خليني تعالى قولي وريني بص شوف شوفلي عرفني ايه هي ايه هو مين وين فين امتي ليه ليه؟ بس خلاص طيب تمام اوكي ماشي "
  + "the a an of to in is are and or for on how what why do does i it this that with my me we you your be can").split(/\s+/).forEach(function (w) { if (w) STOP[w] = 1; });

  var PREFIX = ["وال", "بال", "كال", "فال", "لل", "ال"];
  var SUFFIX = ["هما", "هم", "ها", "كم", "نا", "ات", "ون", "ين", "ان", "يه", "ه", "ي"];

  function stem(word) {
    if (!word) return word;
    if (/^[a-z]+$/.test(word)) {
      return word.length > 4 && word.charAt(word.length - 1) === "s" ? word.slice(0, -1) : word;
    }
    var w = word, i, guard = 0;
    while (guard++ < 3 && w.length - 2 >= 3 && w.slice(0, 2) === "ال") { w = w.slice(2); }
    for (i = 0; i < PREFIX.length; i++) {
      var p = PREFIX[i];
      if (p === "ال") continue;
      if (w.length - p.length >= 3 && w.indexOf(p) === 0) { w = w.slice(p.length); break; }
    }
    for (i = 0; i < SUFFIX.length; i++) {
      var s = SUFFIX[i];
      if (w.length - s.length >= 3 && w.slice(-s.length) === s) { w = w.slice(0, w.length - s.length); break; }
    }
    return w;
  }

  var SYNONYMS = {
    "الوان": ["لون", "color"],
    "لون": ["color"],
    "خطوط": ["خط", "font"],
    "خط": ["font"],
    "لوجو": ["logo", "شعار"],
    "شعار": ["logo"],
    "فوتوشوب": ["photoshop"],
    "الفوتوشوب": ["photoshop"],
    "اليستريتور": ["illustrator"],
    "الستريتور": ["illustrator"],
    "بريمير": ["premiere"],
    "مونتاج": ["montage", "editing"],
    "تصدير": ["export"],
    "خلفيه": ["background"],
    "ازاله": ["remove"],
    "قص": ["crop"],
    "طبقات": ["layers"],
    "قناع": ["mask"],
    "اقنعه": ["mask"],
    "تباين": ["contrast"],
    "فيديو": ["video"],
    "برمجه": ["programming"],
    "موقع": ["website", "site"],
    "استضافه": ["hosting"],
    "بايثون": ["python"],
    "جافاسكريبت": ["javascript"],
    "اندرويد": ["android"],
    "فلاتر": ["flutter"],
    "موبايل": ["mobile"],
    "واجهه": ["ui"],
    "تجربه": ["ux"],
    "صور": ["صوره", "image"],
    "صوره": ["image"],
    "قياس": ["size"],
    "حجم": ["size"],
    "سرعه": ["speed"],
    "صوت": ["audio"],
    "موسيقي": ["music"],
    "طباعه": ["print"],
    "هويه": ["brand"],
    "عميل": ["client"],
    "نص": ["نصوص", "text"],
    "نصوص": ["نص", "text"],
    "كتابه": ["text", "نص"],
    "طبقه": ["طبقات", "layers"],
    "ايقونه": ["ايقونات", "icon"],
    "ايقونات": ["ايقونه", "icon"],
    "شعارات": ["شعار", "logo"],
    "مقاطع": ["مقطع", "clip"],
    "مقطع": ["clip"],
    "ملفات": ["ملف", "file"],
    "ملف": ["file"],
    "دروس": ["درس", "lesson"],
    "خطا": ["اخطاء", "error"],
    "اخطاء": ["خطا", "error"],
    "فيديو": ["video", "مونتاج"],
    "تصميم": ["design"],
    "تطبيق": ["app", "تطبيقات"],
    "تطبيقات": ["تطبيق", "app"],
    "ماسك": ["قناع", "اقنعه", "mask"],
    "اقنعه": ["قناع", "ماسك", "mask"],
    "اقص": ["قص", "crop"],
    "قلم": ["pen"]
  };

  function tokenize(text, keepStop) {
    var norm = normalize(text);
    var raw = norm.match(/[\p{L}\p{N}]+/gu) || [];
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var t = raw[i];
      if (t.length < 2 && !/[0-9]/.test(t)) continue;
      if (!keepStop && STOP[t]) continue;
      out.push(t);
    }
    return out;
  }

  function expandQuery(query) {
    var primary = tokenize(query);
    var weighted = [];
    var seen = {};
    primary.forEach(function (t) {
      var st = stem(t);
      if (!seen[st]) { seen[st] = 1; weighted.push({ t: st, w: 1 }); }
      var syn = SYNONYMS[t] || SYNONYMS[st] || [];
      syn.forEach(function (s) {
        var sst = stem(normalize(s));
        if (sst && !seen[sst]) { seen[sst] = 1; weighted.push({ t: sst, w: 0.65 }); }
      });
    });
    var normTokens = tokenize(query);
    var bigrams = [];
    for (var i = 0; i + 1 < normTokens.length; i++) {
      bigrams.push(normTokens[i] + " " + normTokens[i + 1]);
    }
    return { primary: primary.map(stem), weighted: weighted, bigrams: bigrams };
  }

  var CATS = { "فوتوشوب": "فوتوشوب", "اليستريتور": "إليستريتور", "برمجه": "برمجة" };

  var K1 = 1.5, B = 0.75;

  function buildIndex(data) {
    var docs = [], df = {}, totalLen = 0;
    var articles = (data && data.articles) || data || [];
    articles.forEach(function (a, ai) {
      (a.sections || []).forEach(function (sec, si) {
        var tokens = []
          .concat(tokenize(a.title), tokenize(a.title), tokenize(a.title))
          .concat(tokenize((a.keywords || []).join(" ")), tokenize((a.keywords || []).join(" ")))
          .concat(tokenize(sec.h), tokenize(sec.h))
          .concat(tokenize(sec.t));
        var tf = {};
        tokens.forEach(function (t) {
          var st = stem(t);
          tf[st] = (tf[st] || 0) + 1;
        });
        Object.keys(tf).forEach(function (t) { df[t] = (df[t] || 0) + 1; });
        totalLen += tokens.length;
        var ntext = normalize([a.title, (a.keywords || []).join(" "), sec.h, sec.t].join(" "))
          .replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
        docs.push({ ai: ai, si: si, tf: tf, dl: tokens.length, ntext: ntext });
      });
    });
    var N = docs.length || 1;
    var avgdl = totalLen / N || 1;
    var idf = {};
    Object.keys(df).forEach(function (t) {
      idf[t] = Math.log(1 + (N - df[t] + 0.5) / (df[t] + 0.5));
    });
    return { docs: docs, idf: idf, avgdl: avgdl, N: N, articles: articles };
  }

  function scoreDoc(index, doc, weighted) {
    var score = 0, matched = 0, primaryMatched = 0;
    weighted.forEach(function (q) {
      var f = doc.tf[q.t];
      if (!f) return;
      var idf = index.idf[q.t] || 0;
      if (idf <= 0) return;
      matched++;
      score += q.w * idf * (f * (K1 + 1)) / (f + K1 * (1 - B + B * doc.dl / index.avgdl));
    });
    return { score: score, matched: matched };
  }

  function search(index, query, opts) {
    opts = opts || {};
    var rawTokens = tokenize(query || "");
    var catHits = {};
    rawTokens.forEach(function (t) {
      var k = t.replace(/^و/, "");
      if (CATS[t]) catHits[CATS[t]] = 1;
      else if (CATS[k]) catHits[CATS[k]] = 1;
    });
    var catKeys = Object.keys(catHits);
    var catFilter = catKeys.length === 1 ? catKeys[0] : null;

    var q = expandQuery(query || "");
    if (catFilter) {
      var kept = rawTokens.filter(function (t) {
        var k = t.replace(/^و/, "");
        return CATS[t] !== catFilter && CATS[k] !== catFilter;
      });
      if (kept.length) q = expandQuery(kept.join(" "));
    }
    if (!q.weighted.length) {
      return { status: "empty", query: query, suggestions: suggest(index, 6) };
    }

    var primaryCount = Math.max(1, q.primary.length);
    var primarySet = {};
    q.primary.forEach(function (t) { primarySet[t] = 1; });

    var best = null;
    for (var i = 0; i < index.docs.length; i++) {
      var doc = index.docs[i];
      if (catFilter && index.articles[doc.ai].cat !== catFilter) continue;
      var r = scoreDoc(index, doc, q.weighted);
      if (!r.score) continue;
      var cov = 0, strong = false;
      Object.keys(primarySet).forEach(function (t) {
        if (!doc.tf[t]) return;
        cov++;
        if ((index.idf[t] || 0) >= 1.0) strong = true;
      });
      if (r.matched >= 2 && !strong) strong = true;
      var coverage = cov / primaryCount;
      var final = r.score * (0.7 + 0.3 * coverage);
      if (q.bigrams.length) {
        var hit = 0;
        for (var b = 0; b < q.bigrams.length; b++) {
          if (doc.ntext.indexOf(q.bigrams[b]) !== -1) hit++;
        }
        if (hit) final += 3.2 * (hit / q.bigrams.length) * (0.6 + 0.4 * coverage);
      }
      if (!best || final > best.score) {
        best = { score: final, raw: r.score, coverage: coverage, strong: strong, doc: doc };
      }
    }

    var minScore = opts.minScore != null ? opts.minScore : 4.4;
    if (!best || best.score < minScore || !best.strong) {
      return {
        status: "none",
        query: query,
        best: best ? { score: Math.round(best.score * 100) / 100, coverage: Math.round(best.coverage * 100) / 100 } : null,
        suggestions: suggest(index, 6)
      };
    }

    var article = index.articles[best.doc.ai];
    var picked = [best.doc.si];
    var sections = [article.sections[best.doc.si]];
    // قسم تانٍ من نفس المقال لو قريب في الصلة
    var second = null;
    for (var j = 0; j < index.docs.length; j++) {
      var d2 = index.docs[j];
      if (d2.ai !== best.doc.ai || d2.si === best.doc.si) continue;
      var r2 = scoreDoc(index, d2, q.weighted);
      if (r2.score > (second ? second.raw : 0)) second = { raw: r2.score, si: d2.si };
    }
    if (second && second.raw >= best.raw * 0.55) {
      picked.push(second.si);
      picked.sort(function (a, b) { return a - b; });
      sections = picked.map(function (si) { return article.sections[si]; });
    }

    // مقالات ذات صلة
    var related = [];
    var used = {};
    used[article.id] = 1;
    var scored = index.docs.map(function (d) {
      var sc = scoreDoc(index, d, q.weighted).score;
      if (sc && index.articles[d.ai].cat === article.cat) sc *= 1.6;
      return { d: d, s: sc };
    }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; });
    for (var k = 0; k < scored.length && related.length < 3; k++) {
      var a2 = index.articles[scored[k].d.ai];
      if (used[a2.id] || a2.cat !== article.cat) continue;
      used[a2.id] = 1;
      related.push({ id: a2.id, title: a2.title, cat: a2.cat });
    }
    if (related.length < 2) {
      for (var k2 = 0; k2 < scored.length && related.length < 3; k2++) {
        var a3 = index.articles[scored[k2].d.ai];
        if (used[a3.id]) continue;
        used[a3.id] = 1;
        related.push({ id: a3.id, title: a3.title, cat: a3.cat });
      }
    }

    return {
      status: "answer",
      query: query,
      article: { id: article.id, title: article.title, cat: article.cat },
      sections: sections,
      related: related,
      score: Math.round(best.score * 100) / 100,
      coverage: Math.round(best.coverage * 100) / 100
    };
  }

  function suggest(index, n) {
    var out = [];
    for (var i = 0; i < index.articles.length && out.length < n; i++) {
      out.push({ id: index.articles[i].id, title: index.articles[i].title, cat: index.articles[i].cat });
    }
    return out;
  }

  function byCategory(index, cat) {
    return index.articles.filter(function (a) { return a.cat === cat; })
      .map(function (a) { return { id: a.id, title: a.title, cat: a.cat }; });
  }

  function categories(index) {
    var seen = {}, out = [];
    index.articles.forEach(function (a) { if (!seen[a.cat]) { seen[a.cat] = 1; out.push(a.cat); } });
    return out;
  }

  return {
    normalize: normalize,
    tokenize: tokenize,
    stem: stem,
    buildIndex: buildIndex,
    search: search,
    suggest: suggest,
    byCategory: byCategory,
    categories: categories
  };
});
