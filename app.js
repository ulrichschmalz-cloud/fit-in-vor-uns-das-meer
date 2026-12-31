/* Vor uns das Meer – Übungen. Ulrich Schmalz, StD.
   Läuft ohne Server und ohne fremde Inhalte. */
(function () {
  "use strict";
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") e.textContent = attrs[k];
      else if (k === "html") e.innerHTML = attrs[k];
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  var store = {
    get: function (k) { try { return localStorage.getItem("vudm_" + k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem("vudm_" + k, v); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem("vudm_" + k); } catch (e) { /* egal */ } }
  };
  function norm(s) {
    return s.toLowerCase().replace(/[„“"‚‘’'.,!?]/g, "").replace(/\s+/g, " ").trim();
  }

  /* Jede Aufgabe liefert ein Objekt mit check(): {p: Punkte, max: Höchstpunkte} */
  var types = {
    mc: function (t, box) {
      var multi = Array.isArray(t.a), right = multi ? t.a : [t.a], sel = [];
      var wrap = el("div", { class: "opts" });
      var order = t.fest ? t.o.map(function (_, i) { return i; }) : shuffle(t.o.map(function (_, i) { return i; }));
      var btns = order.map(function (i) {
        var b = el("button", { type: "button", class: "opt", "aria-pressed": "false", text: t.o[i], "data-i": i, onclick: function () {
          if (multi) { sel = sel.indexOf(i) < 0 ? sel.concat(i) : sel.filter(function (x) { return x !== i; }); }
          else sel = [i];
          btns.forEach(function (x) { x.setAttribute("aria-pressed", sel.indexOf(+x.dataset.i) >= 0); });
        } });
        wrap.appendChild(b); return b;
      });
      if (multi) box.appendChild(el("p", { text: "Mehrere Antworten sind richtig." }));
      box.appendChild(wrap);
      return {
        ready: function () { return sel.length > 0; },
        check: function () {
          btns.forEach(function (b) {
            var i = +b.dataset.i; b.disabled = true;
            if (right.indexOf(i) >= 0) b.classList.add("good");
            else if (sel.indexOf(i) >= 0) b.classList.add("bad");
          });
          var ok = sel.length === right.length && right.every(function (x) { return sel.indexOf(x) >= 0; });
          return { p: ok ? 1 : 0, max: 1 };
        },
        solve: function () { sel = right.slice(); }
      };
    },
    match: function (t, box) {
      var opts = t.kat || shuffle(t.p.map(function (x) { return x[1]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }));
      var rows = shuffle(t.p).map(function (x) {
        var s = el("select", { "aria-label": x[0] });
        s.appendChild(el("option", { value: "", text: "auswählen" }));
        opts.forEach(function (o) { s.appendChild(el("option", { value: o, text: o })); });
        var r = el("div", { class: "row" }, [el("span", { text: x[0] }), s]);
        box.appendChild(r);
        return { s: s, x: x, r: r };
      });
      return {
        ready: function () { return rows.every(function (r) { return r.s.value; }); },
        check: function () {
          var p = 0;
          rows.forEach(function (r) {
            r.s.disabled = true;
            if (r.s.value === r.x[1]) { p++; r.r.classList.add("good"); r.s.style.borderColor = "#1d7a45"; }
            else { r.s.style.borderColor = "#b3341f"; r.r.appendChild(el("span", { class: "fb bad", text: "Richtig: " + r.x[1] })); }
          });
          return { p: p, max: rows.length };
        },
        solve: function () { rows.forEach(function (r) { r.s.value = r.x[1]; }); }
      };
    },
    order: function (t, box) {
      var cur = shuffle(t.s.map(function (_, i) { return i; })), done = false;
      if (cur.every(function (v, i) { return v === i; })) cur.reverse();
      var ul = el("ol", { class: "ord" });
      function draw(focus) {
        ul.innerHTML = "";
        cur.forEach(function (v, k) {
          function mv(d) { return function () { var a = cur[k]; cur[k] = cur[k + d]; cur[k + d] = a; draw([k + d, d]); }; }
          var up = el("button", { type: "button", "aria-label": "nach oben: " + t.s[v], text: "↑", onclick: mv(-1) });
          var dn = el("button", { type: "button", "aria-label": "nach unten: " + t.s[v], text: "↓", onclick: mv(1) });
          up.disabled = done || k === 0; dn.disabled = done || k === cur.length - 1;
          var li = el("li", {}, [el("span", { text: (k + 1) + ". " + t.s[v] }), up, dn]);
          if (done) li.classList.add(v === k ? "good" : "bad");
          ul.appendChild(li);
          if (focus && focus[0] === k) { var b = focus[1] < 0 ? up : dn; (b.disabled ? (b === up ? dn : up) : b).focus(); }
        });
      }
      draw(); box.appendChild(ul);
      return {
        ready: function () { return true; },
        check: function () {
          var p = cur.filter(function (v, k) { return v === k; }).length;
          done = true; draw();
          if (p < cur.length) box.appendChild(el("p", { class: "fb", text: "Richtige Reihenfolge: " + t.s.map(function (x, i) { return (i + 1) + ". " + x; }).join(" ") }));
          return { p: p, max: cur.length };
        },
        solve: function () { cur.sort(function (a, b) { return a - b; }); draw(); }
      };
    },
    gap: function (t, box) {
      var ins = [];
      t.z.forEach(function (z) {
        var p = el("p"), parts = z.split(/\[\[|\]\]/);
        parts.forEach(function (s, i) {
          if (i % 2) {
            var i2 = el("input", { type: "text", "aria-label": "Lücke", autocomplete: "off", autocapitalize: "off", size: Math.max(8, s.split("|")[0].length + 2) });
            ins.push({ e: i2, a: s.split("|") }); p.appendChild(i2);
          } else p.appendChild(document.createTextNode(s));
        });
        box.appendChild(p);
      });
      return {
        ready: function () { return ins.every(function (x) { return x.e.value.trim(); }); },
        check: function () {
          var p = 0;
          ins.forEach(function (x) {
            x.e.disabled = true;
            var ok = x.a.some(function (a) { return norm(a) === norm(x.e.value); });
            x.e.style.borderColor = ok ? "#1d7a45" : "#b3341f";
            x.e.style.background = ok ? "#dff2e6" : "#fae3dd";
            if (ok) p++; else x.e.insertAdjacentElement("afterend", el("strong", { text: " → " + x.a[0] }));
          });
          return { p: p, max: ins.length };
        },
        solve: function () { ins.forEach(function (x) { x.e.value = x.a[0]; }); }
      };
    }
  };

  function run(cfg) {
    var root = document.getElementById("app"), score = 0, max = 0, left = cfg.tasks.length, objs = [];
    root.innerHTML = "";
    cfg.tasks.forEach(function (t, n) {
      if (t.h) root.appendChild(el("h2", { text: t.h }));
      var box = el("section", { class: "task" });
      box.appendChild(el("p", { class: "q", text: (n + 1) + ". " + t.q }));
      var o = types[t.t](t, box); objs.push(o);
      var fb = el("p", { class: "fb", role: "status" });
      var b = el("button", { type: "button", class: "main", text: "Prüfen", onclick: function () {
        if (!o.ready()) { fb.textContent = "Bearbeite zuerst die ganze Aufgabe."; return; }
        var r = o.check(); score += r.p; max += r.max; left--; b.remove();
        var full = r.p === r.max;
        fb.className = "fb " + (full ? "good" : "bad");
        fb.textContent = (full ? "Richtig. " : r.max > 1 ? r.p + " von " + r.max + " richtig. " : "Noch nicht. ") + (t.e || "");
        if (!left) finish();
      } });
      box.appendChild(b); box.appendChild(fb); root.appendChild(box);
    });
    function finish() {
      var q = score / max;
      store.set("done_" + cfg.id, score + "/" + max);
      var txt = q >= .85 ? "Du bist sicher. Hilf jemandem aus deiner Crew oder probiere eine Vertiefung." :
        q >= .6 ? "Das meiste sitzt. Sieh dir die rot markierten Stellen noch einmal im Roman an." :
          "Lies die Rückmeldungen in Ruhe, schlage im Roman nach und versuche es noch einmal.";
      var s = el("section", { class: "sum" }, [
        el("p", { class: "big", text: score + " / " + max }), el("p", { text: txt }),
        el("button", { type: "button", text: "Noch einmal", onclick: function () { run(cfg); scrollTo(0, 0); } })
      ]);
      s.querySelector("button").style.color = "#14283a";
      root.appendChild(s);
      if (cfg.note) {
        var P = Math.round(q * 100);
        var g = P >= 90 ? "sehr gut" : P >= 75 ? "gut" : P >= 60 ? "befriedigend" : P >= 45 ? "ausreichend" : P >= 20 ? "mangelhaft" : "ungenügend";
        s.insertBefore(el("p", { text: "Score: " + P + " % · Orientierung für den Wissensteil: " + g + ". Deine Schreibleistung zeigt dieser Selbsttest nicht." }), s.lastChild);
        root.appendChild(el("p", { class: "erfolg", text: "Viel Erfolg!" }));
        root.appendChild(document.getElementById("klee").content.cloneNode(true));
      }
    }
    window.__objs = objs;
  }
  window.Fit = { run: run, el: el, store: store, shuffle: shuffle };
})();
