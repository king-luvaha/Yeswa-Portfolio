(function () {
  "use strict";

  var D = window.PORTFOLIO;
  if (!D) {
    console.error("data.js did not load: window.PORTFOLIO is missing.");
    return;
  }
  var root = document.documentElement;
  var $ = function (id) {
    return document.getElementById(id);
  };

  /* ---------- tiny DOM helpers (textContent only, so data can't inject HTML) ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) {
      if (arguments[i]) parent.appendChild(arguments[i]);
    }
    return parent;
  }
  function clamp(n) {
    return Math.max(0, Math.min(100, Number(n) || 0));
  }
  function bar(pct) {
    var b = el("div", "bar");
    var i = document.createElement("i");
    i.style.width = clamp(pct) + "%";
    return add(b, i);
  }
  function pill(text, kind) {
    return el("span", "pill" + (kind ? " " + kind : ""), text);
  }
  function link(label, url, cls) {
    var a = el("a", cls, label);
    a.setAttribute("href", url || "#");
    if (/^https?:/i.test(url || "")) {
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    }
    return a;
  }
  function fill(id, nodes) {
    var host = $(id);
    host.textContent = "";
    nodes.forEach(function (n) {
      host.appendChild(n);
    });
    return host;
  }

  /* ---------- builders ---------- */
  function projectCard(p) {
    var card = el("article", "card");
    add(card, add(el("div", "row"), el("h4", "", p.name), pill(p.status, p.kind)));
    add(card, el("p", "", p.pitch));
    add(card, bar(p.progress));
    add(
      card,
      add(
        el("div", "meta"),
        el("span", "", clamp(p.progress) + "% complete"),
        el("span", "", p.updated)
      )
    );
    var tags = el("div", "tags");
    (p.tags || []).forEach(function (t) {
      add(tags, el("span", "", t));
    });
    add(card, tags);
    if (p.next) {
      add(card, add(el("div", "next"), el("b", "", "Next:"), document.createTextNode(" " + p.next)));
    }
    return card;
  }

  function learningCard(l) {
    var card = el("article", "card");
    add(card, add(el("div", "row"), el("h4", "", l.name), pill(l.status, l.kind)));
    add(card, el("p", "", l.desc));
    add(card, bar(l.progress));
    var left = clamp(l.progress) + "%" + (l.detail ? " · " + l.detail : "");
    add(card, add(el("div", "meta"), el("span", "", left), el("span", "", l.cadence)));
    if (l.topics && l.topics.length) {
      var ul = el("ul", "check");
      l.topics.forEach(function (t) {
        add(ul, el("li", t.s || "", t.t));
      });
      add(card, ul);
    }
    return card;
  }

  /* ---------- render everything from data ---------- */
  function render() {
    var P = D.profile;

    document.title = P.name + " | Developer Portfolio";
    $("logo-handle").textContent = P.handle;
    $("status-text").textContent = P.status;
    $("tagline").textContent = P.tagline;
    $("copyright").textContent = "© " + new Date().getFullYear() + " " + P.name;
    $("name").textContent = P.name;

    // sidebar + contact links
    fill(
      "side-links",
      P.links
        .filter(function (l) {
          return l.side;
        })
        .map(function (l) {
          return link(l.label + " ↗", l.url);
        })
    );
    fill(
      "contact-links",
      P.links.map(function (l) {
        return link(l.label + " ↗", l.url);
      })
    );
    $("mail-line").textContent = "$ mail " + P.email;

    // home: stats
    function stat(label, value) {
      return add(el("div"), el("small", "", label), el("strong", "", String(value)));
    }
    fill("stats", [
      stat("In progress", D.projects.length),
      stat("Learning", D.learning.length),
      stat("Years building", P.yearsBuilding),
    ]);

    // home: Now
    fill(
      "now-log",
      D.now.map(function (n) {
        return add(el("li"), el("b", "", n.title), document.createTextNode(n.text));
      })
    );

    // home: Featured (hidden when nothing is flagged featured)
    var featured = D.projects.filter(function (p) {
      return p.featured;
    });
    $("home-featured").hidden = featured.length === 0;
    fill("featured-list", featured.map(projectCard));

    // home: Learning rows
    fill(
      "home-learning",
      D.learning.map(function (l) {
        var a = link("", "#learning", "lrow");
        add(
          a,
          add(
            el("div", "lrow-top"),
            el("span", "", l.name),
            el("span", "", clamp(l.progress) + "%")
          ),
          bar(l.progress)
        );
        return a;
      })
    );

    // full tabs
    fill("projects-list", D.projects.map(projectCard));
    fill("learning-list", D.learning.map(learningCard));

    // about
    var A = D.about;
    var intro = A.intro.map(function (text, i) {
      var p = el("p");
      if (i === 0) add(p, el("strong", "", "Hi, I’m " + P.name + "."), document.createTextNode(" "));
      add(p, document.createTextNode(text));
      return p;
    });
    fill("about-intro", intro);
    fill(
      "stack",
      A.stack.map(function (s) {
        return el("span", "", s);
      })
    );
    fill(
      "experience",
      A.experience.map(function (e) {
        return add(
          el("li"),
          el("b", "", e.role),
          document.createTextNode(e.period + " · " + e.summary)
        );
      })
    );
  }

  /* ---------- hash routing ---------- */
  var views = ["home", "projects", "learning", "about", "contact"];
  function show() {
    var h = (location.hash || "").slice(1);
    if (views.indexOf(h) < 0) h = "home";
    views.forEach(function (v) {
      $("v-" + v).classList.toggle("on", v === h);
    });
    document.querySelectorAll("#nav a").forEach(function (a) {
      a.classList.toggle("on", a.dataset.v === h);
    });
    window.scrollTo(0, 0);
  }

  /* ---------- theme toggle ---------- */
  function initTheme() {
    $("theme").addEventListener("click", function () {
      var cur = root.getAttribute("data-theme");
      if (!cur) cur = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      root.setAttribute("data-theme", cur === "dark" ? "light" : "dark");
    });
  }

  /* ---------- copy email ---------- */
  function initCopy() {
    var cb = $("copy");
    cb.addEventListener("click", function () {
      try {
        navigator.clipboard.writeText(D.profile.email).then(function () {
          cb.textContent = "Copied";
        });
      } catch (e) {
        cb.textContent = "Select it";
      }
      setTimeout(function () {
        cb.textContent = "Copy";
      }, 1500);
    });
  }

  /* ---------- draggable letters in the name ---------- */
  function initDraggableName() {
    var h = $("name");
    var txt = h.textContent;
    h.setAttribute("aria-label", txt);
    h.textContent = "";
    txt.split("").forEach(function (ch) {
      var s = el("span", "l", ch === " " ? "\u00a0" : ch);
      s.setAttribute("aria-hidden", "true");
      var x = 0, y = 0, sx, sy, ox, oy, on = false;
      h.appendChild(s);
      s.addEventListener("pointerdown", function (e) {
        on = true;
        sx = e.clientX;
        sy = e.clientY;
        ox = x;
        oy = y;
        s.classList.add("drag");
        s.setPointerCapture(e.pointerId);
      });
      s.addEventListener("pointermove", function (e) {
        if (!on) return;
        x = ox + e.clientX - sx;
        y = oy + e.clientY - sy;
        s.style.transform = "translate(" + x + "px," + y + "px)";
      });
      function end() {
        on = false;
        s.classList.remove("drag");
      }
      s.addEventListener("pointerup", end);
      s.addEventListener("pointercancel", end);
    });
  }

  /* ---------- boot ---------- */
  render();
  window.addEventListener("hashchange", show);
  show();
  initTheme();
  initCopy();
  initDraggableName();
})();