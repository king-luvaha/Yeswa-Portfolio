// Tiny Snake game for the home-page arcade.
(function () {
  "use strict";
  var board = document.getElementById("snake-board");
  if (board) {
    var ctx = board.getContext("2d");
    var scoreEl = document.getElementById("snake-score");
    var bestEl = document.getElementById("snake-best");
    var statusEl = document.getElementById("snake-status");
    var startBtn = document.getElementById("snake-start");
    var resetBtn = document.getElementById("snake-reset");
    var cells = 15, cell = board.width / cells;
    var snake, food, direction, queued, score, best = 0, timer = null, playing = false, over = false;
    try { best = Number(localStorage.getItem("portfolio-snake-best")) || 0; } catch (e) {}
    bestEl.textContent = String(best).padStart(3, "0");

    function placeFood() {
      do {
        food = { x: Math.floor(Math.random() * cells), y: Math.floor(Math.random() * cells) };
      } while (snake.some(function (p) { return p.x === food.x && p.y === food.y; }));
    }
    function draw() {
      // Colours come from the page's CSS variables, so they follow the current theme.
      var cs = getComputedStyle(document.documentElement);
      function color(name, fallback) { return cs.getPropertyValue(name).trim() || fallback; }
      ctx.fillStyle = color("--card", "#ecebe6");
      ctx.fillRect(0, 0, board.width, board.height);
      ctx.strokeStyle = color("--line", "#d9d7d0");
      ctx.lineWidth = 0.5;
      for (var i = 0; i <= cells; i++) {
        ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, board.height); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(board.width, i * cell); ctx.stroke();
      }
      ctx.fillStyle = color("--warn", "#b26b00");
      ctx.fillRect(food.x * cell + 3, food.y * cell + 3, cell - 6, cell - 6);
      var head = color("--accent", "#0a7d4f"), body = color("--fg", "#161616");
      snake.forEach(function (p, i) {
        ctx.fillStyle = i === 0 ? head : body;
        ctx.fillRect(p.x * cell + 1, p.y * cell + 1, cell - 2, cell - 2);
      });
    }
    function freshGame() {
      snake = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }];
      direction = { x: 1, y: 0 }; queued = direction;
      score = 0; scoreEl.textContent = "000"; over = false;
      placeFood(); draw();
    }
    function finish() {
      playing = false; over = true; clearInterval(timer); timer = null;
      startBtn.textContent = "Play again";
      statusEl.textContent = "Game over — score " + score + ". Give it another go.";
    }
    function tick() {
      if (blocked()) { pause(); return; } // safety net: board hidden, tab in background, or a dialog is open
      direction = queued;
      var head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
      var ate = head.x === food.x && head.y === food.y;
      if (head.x < 0 || head.y < 0 || head.x >= cells || head.y >= cells ||
          snake.slice(0, ate ? snake.length : -1).some(function (p) { return p.x === head.x && p.y === head.y; })) {
        finish(); return;
      }
      snake.unshift(head);
      if (ate) {
        score += 10; scoreEl.textContent = String(score).padStart(3, "0");
        if (score > best) {
          best = score; bestEl.textContent = String(best).padStart(3, "0");
          try { localStorage.setItem("portfolio-snake-best", String(best)); } catch (e) {}
        }
        placeFood();
      } else snake.pop();
      draw();
    }
    function startGame() {
      if (playing) return;
      if (!snake || over) freshGame(); // a paused game resumes where it stopped
      playing = true; startBtn.textContent = "Playing…";
      statusEl.textContent = "Nice. Keep growing.";
      timer = setInterval(tick, 145);
    }
    var KEYS = {
      ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 }
    };
    function setDirection(key) {
      var next = KEYS[key];
      if (!next || !playing) return;
      if (next.x !== -direction.x || next.y !== -direction.y) queued = next;
    }

    // The board is off screen on other views (display: none) and on small screens, where the arcade is hidden.
    function visible() { return board.offsetParent !== null; }
    function blocked() {
      return !visible() || document.hidden || !!document.querySelector("dialog[open]");
    }
    function pause() {
      if (!playing) return;
      playing = false; clearInterval(timer); timer = null;
      startBtn.textContent = "Resume";
      statusEl.textContent = "Paused. Press resume to continue.";
    }
    function pauseIfBlocked() { if (playing && blocked()) pause(); }
    function typingIn(t) {
      var tag = t && t.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || !!(t && t.isContentEditable);
    }

    document.addEventListener("keydown", function (e) {
      // Only steer while a game is running on a visible board, never while typing,
      // and leave shortcuts (Ctrl/Cmd/Alt + key) and page scrolling alone otherwise.
      if (!e.key || !playing || blocked()) return;
      if (e.ctrlKey || e.metaKey || e.altKey || typingIn(e.target)) return;
      var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!KEYS[key]) return;
      e.preventDefault();
      setDirection(key);
    });
    // main.js swaps views in its own hashchange handler, which runs after this one,
    // so look again once it has finished.
    window.addEventListener("hashchange", function () { setTimeout(pauseIfBlocked, 0); });
    document.addEventListener("visibilitychange", pauseIfBlocked);
    startBtn.addEventListener("click", startGame);
    resetBtn.addEventListener("click", function () {
      clearInterval(timer); timer = null; playing = false;
      freshGame(); startBtn.textContent = "Start game";
      statusEl.textContent = "Fresh board. Press start when ready.";
    });
    // The canvas keeps whatever colours it was last painted with, so repaint when the theme changes:
    // the toggle button sets data-theme on <html>, and the OS can flip prefers-color-scheme.
    function repaint() { if (snake) draw(); }
    if (typeof MutationObserver === "function") {
      new MutationObserver(repaint).observe(document.documentElement, {
        attributes: true, attributeFilter: ["data-theme"]
      });
    }
    if (window.matchMedia) {
      var scheme = window.matchMedia("(prefers-color-scheme: dark)");
      if (scheme.addEventListener) scheme.addEventListener("change", repaint);
      else if (scheme.addListener) scheme.addListener(repaint);
    }

    freshGame();
  }
})();