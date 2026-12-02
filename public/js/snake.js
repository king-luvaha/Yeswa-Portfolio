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
    var snake, food, direction, queued, score, best = 0, timer = null, playing = false;
    try { best = Number(localStorage.getItem("portfolio-snake-best")) || 0; } catch (e) {}
    bestEl.textContent = String(best).padStart(3, "0");

    function placeFood() {
      do {
        food = { x: Math.floor(Math.random() * cells), y: Math.floor(Math.random() * cells) };
      } while (snake.some(function (p) { return p.x === food.x && p.y === food.y; }));
    }
    function draw() {
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--card").trim() || "#ecebe6";
      ctx.fillRect(0, 0, board.width, board.height);
      ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--line").trim() || "#d9d7d0";
      ctx.lineWidth = 0.5;
      for (var i = 0; i <= cells; i++) {
        ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, board.height); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(board.width, i * cell); ctx.stroke();
      }
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--warn").trim() || "#b26b00";
      ctx.fillRect(food.x * cell + 3, food.y * cell + 3, cell - 6, cell - 6);
      snake.forEach(function (p, i) {
        ctx.fillStyle = i === 0
          ? (getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#0a7d4f")
          : (getComputedStyle(document.documentElement).getPropertyValue("--fg").trim() || "#161616");
        ctx.fillRect(p.x * cell + 1, p.y * cell + 1, cell - 2, cell - 2);
      });
    }
    function freshGame() {
      snake = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }];
      direction = { x: 1, y: 0 }; queued = direction;
      score = 0; scoreEl.textContent = "000";
      placeFood(); draw();
    }
    function finish() {
      playing = false; clearInterval(timer); timer = null;
      startBtn.textContent = "Play again";
      statusEl.textContent = "Game over — score " + score + ". Give it another go.";
    }
    function tick() {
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
      if (!snake || statusEl.textContent.indexOf("Game over") === 0) freshGame();
      playing = true; startBtn.textContent = "Playing…";
      statusEl.textContent = "Nice. Keep growing.";
      timer = setInterval(tick, 145);
    }
    function setDirection(key) {
      var map = {
        ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 }
      };
      var next = map[key];
      if (!next || !playing) return;
      if (next.x !== -direction.x || next.y !== -direction.y) queued = next;
    }
    document.addEventListener("keydown", function (e) {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(e.key) >= 0 &&
          document.getElementById("v-home").classList.contains("on")) e.preventDefault();
      setDirection(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    startBtn.addEventListener("click", startGame);
    resetBtn.addEventListener("click", function () {
      clearInterval(timer); timer = null; playing = false;
      freshGame(); startBtn.textContent = "Start game";
      statusEl.textContent = "Fresh board. Press start when ready.";
    });
    freshGame();
  }
})();
