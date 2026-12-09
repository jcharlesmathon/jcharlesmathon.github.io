// Objectif atteint : mini jeu d'arcade rétro (canvas 2D, JavaScript natif).
// Aucun fichier externe, aucune requête réseau. Les sprites sont définis ici en pixel art.
// Seul stockage : le meilleur score, dans le localStorage du navigateur.
(function () {
  "use strict";

  var canvas = document.getElementById("jeu-canvas");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d", { alpha: false });

  var W = 320, H = 180, GROUND = 148;
  var DEBUG = /[?&]debug=1(&|$)/.test(location.search);
  var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduceMotion = !!(mqReduce && mqReduce.matches);
  if (mqReduce && mqReduce.addEventListener) mqReduce.addEventListener("change", function () { reduceMotion = mqReduce.matches; });
  var coarse = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

  var FONT = '"Courier New", ui-monospace, Menlo, Consolas, monospace';
  var BEST_KEY = "jeu-objectif-meilleur-score";

  // ------------------------------------------------------------ Réglages
  var GRAVITY = 850, JUMP_V = -345, DJUMP_V = -300, MAX_FALL = 430;
  var LEVELS = [
    { name: "Q1", speed: 105, gapMin: 150, gapMax: 230, obs: 0.60 },
    { name: "Q2", speed: 120, gapMin: 140, gapMax: 215, obs: 0.65 },
    { name: "Q3", speed: 135, gapMin: 135, gapMax: 205, obs: 0.70 },
    { name: "Q4", speed: 150, gapMin: 130, gapMax: 195, obs: 0.75 }
  ];
  var VALUE = {
    contract: { score: 10, gauge: 3.2 },
    hand:     { score: 25, gauge: 7 },
    cal:      { score: 15, gauge: 4.5 }
  };
  var OBJECTIONS = [
    ["Pas le", "budget"],
    ["Rappelez-", "moi lundi"],
    ["On a déjà un", "fournisseur"],
    ["Envoyez-moi", "une doc"],
    ["C'est", "trop cher"]
  ];

  // ------------------------------------------------------------ Sprites (pixel art)
  function makeSprite(rows, pal) {
    var h = rows.length, w = rows[0].length;
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    var g = c.getContext("2d");
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var ch = rows[y].charAt(x);
        if (ch !== "." && pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); }
      }
    }
    return c;
  }

  var PAL_PLAYER = { h: "#4b2e1e", s: "#f5c9a0", k: "#111827", w: "#f8fafc", t: "#ef4444", j: "#2563eb", J: "#1d4ed8", p: "#1e3a8a", b: "#b45309", B: "#78350f" };
  var UPPER = [
    "...hhhhh....",
    "..hhhhhhh...",
    "..hhssssss..",
    "..hsssskss..",
    "...ssssssss.",
    "....sssss...",
    "....wwtw....",
    "...jjjtjj...",
    "..jjjjtjjj..",
    "..JjjjjjjjS.",
    "..JjjjjjjbbB",
    "..JjjjjjjBBB"
  ];
  var LEGS = {
    a: ["...ppppppBBB", "...pppppp...", "..ppp..ppp..", ".ppp....ppp.", ".kkk....kkk.", "kkk......kkk"],
    b: ["...ppppppBBB", "...pppppp...", "...ppppp....", "...pp.pp....", "...kk.kkk...", "..kkk.kkkk.."],
    c: ["...ppppppBBB", "...pppppp...", "..ppp..ppp..", "..pp....pp..", "..kk....kk..", ".kkk....kkk."],
    jump: ["...ppppppBBB", "..pppppppp..", "..ppp..ppp..", "..kkk..kkk..", "............", "............"]
  };
  PAL_PLAYER.S = "#f5c9a0";
  var PLAYER_FRAMES = {};
  Object.keys(LEGS).forEach(function (k) { PLAYER_FRAMES[k] = makeSprite(UPPER.concat(LEGS[k]), PAL_PLAYER); });
  var RUN_SEQ = ["a", "b", "c", "b"];
  var PW = 12, PH = 18;

  var SPR = {};
  SPR.contract = makeSprite([
    "oooooooo..",
    "owwwwwwoo.",
    "owggggwwwo",
    "owwwwwwwwo",
    "owgggggggo",
    "owwwwwwwwo",
    "owgggggwwo",
    "owwwwwwwwo",
    "owrrrwrwwo",
    "owwwrrrwyo",
    "owwwwwwyyo",
    "oooooooooo"
  ], { o: "#b45309", w: "#fffbeb", g: "#cbd5e1", r: "#dc2626", y: "#fbbf24" });
  SPR.hand = makeSprite([
    "............",
    "............",
    "jjjj.ss.iiii",
    "jjjjssssiiii",
    "jjjjsSsSiiii",
    "jjjjssssiiii",
    "jjjj.ss.iiii",
    "............"
  ], { j: "#2563eb", i: "#4f46e5", s: "#f5c9a0", S: "#d99a6c" });
  SPR.cal = makeSprite([
    "kkkkkkkkkkk",
    "krrrrrrrrrk",
    "krwrrrrrwrk",
    "kwwwwwwwwwk",
    "kwbwbwbwwwk",
    "kwwwwwwwwwk",
    "kwbwbwbwbwk",
    "kwwwwwwwwwk",
    "kwbwyyywbwk",
    "kwwwwwwwwwk",
    "kkkkkkkkkkk"
  ], { k: "#1e1b4b", r: "#ef4444", w: "#ffffff", b: "#2563eb", y: "#fbbf24" });
  SPR.coffee = makeSprite([
    "..s...s...",
    "...s...s..",
    "..........",
    "wwwwwwwww.",
    "wbbbbbbbw.",
    "wbbbbbbbww",
    "wbbbbbbbww",
    "wbbbbbbbw.",
    ".wbbbbbw..",
    "..wwwww..."
  ], { s: "#e5e7eb", w: "#fff7ed", b: "#92400e" });
  SPR.ai = makeSprite([
    "..p.p.p.p...",
    ".bbbbbbbbbb.",
    "pbccccccccbp",
    ".bccwccwccb.",
    ".bcwcwcwccb.",
    ".bcwwwcwccb.",
    ".bcwcwcwccb.",
    ".bcwcwcwccb.",
    "pbccccccccbp",
    ".bbbbbbbbbb.",
    "..p.p.p.p..."
  ], { p: "#a5f3fc", b: "#164e63", c: "#0891b2", w: "#ffffff" });
  SPR.heart = makeSprite([
    ".rr.rr.",
    "rhrrrrr",
    "rrrrrrr",
    ".rrrrr.",
    "..rrr..",
    "...r..."
  ], { r: "#ef4444", h: "#fecaca" });
  SPR.heartEmpty = makeSprite([
    ".rr.rr.",
    "r.r.r.r",
    "r.....r",
    ".r...r.",
    "..r.r..",
    "...r..."
  ], { r: "#475569" });
  var SIZE = {
    contract: [10, 12], hand: [12, 8], cal: [11, 11], coffee: [10, 10], ai: [12, 11]
  };

  // ------------------------------------------------------------ Décor (rendu une fois)
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var TILE_W = 640;
  function layerCanvas() {
    var c = document.createElement("canvas"); c.width = TILE_W; c.height = H; return c;
  }
  function buildLayers() {
    var r = rng(20261209);
    // Ciel : bandes plates (rétro), soleil rayé, étoiles
    var sky = document.createElement("canvas"); sky.width = W; sky.height = H;
    var g = sky.getContext("2d");
    var bands = [["#0b1437", 0], ["#111c4d", 30], ["#172554", 52], ["#1e3a8a", 72], ["#1d4ed8", 90], ["#2563eb", 104], ["#0891b2", 118], ["#22b8cf", 130]];
    bands.forEach(function (b, i) {
      var y1 = i + 1 < bands.length ? bands[i + 1][1] : GROUND;
      g.fillStyle = b[0]; g.fillRect(0, b[1], W, y1 - b[1]);
    });
    g.fillStyle = "#e0f2fe";
    for (var s = 0; s < 26; s++) { g.fillRect(Math.floor(r() * W), Math.floor(r() * 66), 1, 1); }
    // Soleil couchant avec rayures
    g.fillStyle = "#fbbf24";
    g.beginPath(); g.arc(238, 112, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#f59e0b";
    g.beginPath(); g.arc(238, 112, 22, 0, Math.PI); g.fill();
    var sunCut = ["#2563eb", "#0891b2"];
    for (var i = 0; i < 4; i++) { g.fillStyle = sunCut[i % 2]; g.fillRect(212, 114 + i * 5, 52, 1 + (i >> 1)); }

    function buildings(col, win, winLit, minH, maxH, minW, maxW, seed, litChance) {
      var rr = rng(seed), c = layerCanvas(), q = c.getContext("2d"), x = 0;
      while (x < TILE_W) {
        var bw = minW + Math.floor(rr() * (maxW - minW)), bh = minH + Math.floor(rr() * (maxH - minH));
        if (x + bw > TILE_W) bw = TILE_W - x;
        if (bw < 6) break;
        q.fillStyle = col; q.fillRect(x, GROUND - bh, bw, bh);
        if (rr() < 0.3) { q.fillRect(x + 3, GROUND - bh - 4, Math.max(2, bw - 8), 4); }
        for (var wy = GROUND - bh + 5; wy < GROUND - 6; wy += 7) {
          for (var wx = x + 3; wx < x + bw - 3; wx += 6) {
            q.fillStyle = rr() < litChance ? winLit : win;
            q.fillRect(wx, wy, 3, 3);
          }
        }
        x += bw + Math.floor(rr() * 3);
      }
      return c;
    }
    var far = buildings("#1e1b4b", "#27236b", "#fbbf24", 28, 70, 14, 30, 11, 0.06);
    var mid = buildings("#3730a3", "#4338ca", "#fde68a", 44, 96, 22, 40, 23, 0.14);

    // Premier plan : lampadaires, arbustes, panneaux de bureaux
    var near = layerCanvas(), q = near.getContext("2d");
    for (var lx = 40; lx < TILE_W; lx += 160) {
      q.fillStyle = "#0f172a"; q.fillRect(lx, GROUND - 46, 2, 46); q.fillRect(lx, GROUND - 46, 9, 2);
      q.fillStyle = "#fde68a"; q.fillRect(lx + 7, GROUND - 44, 5, 3);
      q.fillStyle = "rgba(253,230,138,0.14)"; q.fillRect(lx + 2, GROUND - 40, 12, 36);
    }
    for (var bx = 100; bx < TILE_W; bx += 210) {
      q.fillStyle = "#0e7490"; q.fillRect(bx, GROUND - 9, 14, 9); q.fillRect(bx + 2, GROUND - 12, 10, 3);
      q.fillStyle = "#164e63"; q.fillRect(bx, GROUND - 3, 14, 3);
    }
    return { sky: sky, far: far, mid: mid, near: near };
  }
  var LAYERS = buildLayers();

  // ------------------------------------------------------------ Etat
  var S = {
    mode: "title", level: 1, score: 0, lives: 3, gauge: 0, best: 0,
    scroll: 0, speed: 100, t: 0, nextSpawn: 0, jumpBuf: 0, banner: null,
    shake: 0, powerCD: 0, endAt: 0, timeScale: 1, cleared: 0, flash: 0,
    god: false, auto: false, msgIdx: 0
  };
  var P = { x: 48, y: GROUND - PH, vy: 0, onGround: true, jumps: 0, coyote: 0, hurt: 0, coffee: 0, magnet: 0, anim: 0 };
  var items = [], obstacles = [], particles = [], floaters = [];

  try { S.best = parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { S.best = 0; }
  function saveBest() { try { localStorage.setItem(BEST_KEY, String(S.best)); } catch (e) { /* stockage indisponible */ } }

  // ------------------------------------------------------------ Son (WebAudio, coupé par défaut)
  var audio = { ctx: null, on: false };
  function ensureAudio() {
    if (!audio.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try { audio.ctx = new AC(); } catch (e) { return false; }
    }
    if (audio.ctx.state === "suspended") audio.ctx.resume();
    return true;
  }
  function tone(f0, f1, dur, type, vol, delay) {
    if (!audio.on || !audio.ctx) return;
    var t = audio.ctx.currentTime + (delay || 0);
    var o = audio.ctx.createOscillator(), g = audio.ctx.createGain();
    o.type = type || "square";
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol || 0.05, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(audio.ctx.destination);
    o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(dur, vol) {
    if (!audio.on || !audio.ctx) return;
    var n = Math.floor(audio.ctx.sampleRate * dur), buf = audio.ctx.createBuffer(1, n, audio.ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = audio.ctx.createBufferSource(), g = audio.ctx.createGain();
    s.buffer = buf; g.gain.value = vol || 0.06; s.connect(g); g.connect(audio.ctx.destination); s.start();
  }
  var SFX = {
    jump: function () { tone(280, 620, 0.12, "square", 0.04); },
    djump: function () { tone(420, 880, 0.12, "square", 0.04); },
    coin: function () { tone(988, null, 0.06, "square", 0.04); tone(1319, null, 0.1, "square", 0.04, 0.06); },
    big: function () { tone(660, null, 0.07, "square", 0.045); tone(880, null, 0.07, "square", 0.045, 0.07); tone(1175, null, 0.12, "square", 0.045, 0.14); },
    hit: function () { noise(0.2, 0.07); tone(220, 60, 0.25, "sawtooth", 0.05); },
    power: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, null, 0.08, "triangle", 0.06, i * 0.06); }); },
    smash: function () { tone(500, 200, 0.08, "square", 0.04); },
    level: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, null, 0.11, "square", 0.045, i * 0.09); }); },
    over: function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, null, 0.2, "square", 0.05, i * 0.17); }); },
    win: function () { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(f, null, 0.13, "square", 0.05, i * 0.11); }); },
    start: function () { tone(330, 660, 0.14, "square", 0.04); tone(660, 990, 0.16, "square", 0.04, 0.12); },
    pause: function () { tone(440, null, 0.06, "triangle", 0.05); }
  };
  function sfx(name) { if (audio.on && SFX[name]) SFX[name](); }

  // ------------------------------------------------------------ Objets du jeu
  function addItem(kind, x, y) {
    var sz = SIZE[kind];
    var it = { k: kind, x: x, y: y, w: sz[0], h: sz[1], ph: Math.random() * 6.28 };
    items.push(it); return it;
  }
  function addObstacle(x) {
    var txt = OBJECTIONS[Math.floor(Math.random() * OBJECTIONS.length)];
    ctx.font = "bold 7.5px " + FONT;
    var tw = Math.max(ctx.measureText(txt[0]).width, ctx.measureText(txt[1]).width);
    var bw = Math.ceil(tw) + 8, bh = 22, tail = 4;
    var o = { x: x, y: GROUND - bh - tail, w: bw, h: bh + tail, bh: bh, txt: txt, bob: Math.random() * 6.28 };
    obstacles.push(o); return o;
  }
  function arcOver(o) {
    var cx = o.x + o.w / 2, n = 5, i, t;
    for (i = 0; i < n; i++) {
      t = i / (n - 1);
      addItem("contract", cx - 36 + t * 72 - 5, GROUND - 28 - Math.sin(Math.PI * t) * 38 - 6);
    }
  }
  function groundRow(x, n, kind) {
    for (var i = 0; i < n; i++) addItem(kind || "contract", x + i * 17, GROUND - 16);
  }

  // Un "motif" d'objets posés à partir de x (coordonnée écran). Renvoie sa largeur.
  function spawnPattern(x) {
    var L = LEVELS[S.level - 1], w = 80, r = Math.random(), o, o2;
    if (r < L.obs) {
      o = addObstacle(x + 24);
      arcOver(o);
      w = 24 + o.w + 20;
      if (S.level >= 2 && Math.random() < 0.3) {
        var gap = Math.round(L.speed * 1.0 + 25);
        o2 = addObstacle(o.x + o.w + gap);
        arcOver(o2);
        groundRow(o.x + o.w + 14, Math.max(2, Math.floor((gap - 28) / 17)));
        w = o2.x + o2.w + 20 - x;
      }
    } else {
      var kind = Math.random();
      if (kind < 0.4) {
        groundRow(x + 10, 6); w = 130;
      } else if (kind < 0.7) {
        for (var i = 0; i < 4; i++) addItem("contract", x + 10 + i * 18, GROUND - 16 - i * 12);
        addItem("cal", x + 10 + 4 * 18, GROUND - 16 - 4 * 12 - 3);
        w = 130;
      } else {
        addItem("hand", x + 40, GROUND - 66);
        groundRow(x + 14, 3); groundRow(x + 74, 3);
        w = 130;
      }
    }
    if (S.powerCD <= 0 && Math.random() < 0.32) {
      addItem(Math.random() < 0.5 ? "coffee" : "ai", x + w + 18, GROUND - 40 - Math.floor(Math.random() * 20));
      S.powerCD = 3; w += 36;
    } else { S.powerCD--; }
    return w;
  }

  // ------------------------------------------------------------ Particules et textes flottants
  function burst(x, y, colors, n, spd) {
    if (reduceMotion) n = Math.ceil(n / 2);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = (0.4 + Math.random() * 0.8) * (spd || 70);
      particles.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, life: 0.35 + Math.random() * 0.35, max: 0.7, c: colors[i % colors.length], s: Math.random() < 0.3 ? 2 : 1 });
    }
  }
  function floatText(x, y, text, color) { floaters.push({ x: x, y: y, text: text, c: color || "#fde68a", t: 0.8 }); }

  // ------------------------------------------------------------ Logique de partie
  function resetWorld() {
    items.length = 0; obstacles.length = 0; particles.length = 0; floaters.length = 0;
    P.y = GROUND - PH; P.vy = 0; P.onGround = true; P.jumps = 0; P.hurt = 0; P.coffee = 0; P.magnet = 0; P.coyote = 0;
    S.jumpBuf = 0; S.banner = null; S.powerCD = 1; S.shake = 0;
  }
  function startGame() {
    resetWorld();
    S.mode = "playing"; S.level = 1; S.score = 0; S.lives = 3; S.gauge = 0; S.cleared = 0;
    S.nextSpawn = S.scroll + W + 70;
    hideEnd(); setStatus("");
    updatePauseBtn();
    sfx("start");
    canvas.focus({ preventScroll: true });
  }
  function jumpPress() {
    if (S.mode === "title") { startGame(); return; }
    if (S.mode === "paused") { togglePause(); return; }
    if (S.mode === "gameover" || S.mode === "victory") { if (performance.now() - S.endAt > 700) startGame(); return; }
    if (S.mode === "playing") S.jumpBuf = 0.13;
  }
  function doJump(double) {
    if (double) { P.vy = DJUMP_V; P.jumps = 2; sfx("djump"); burst(P.x + 6, P.y + PH, ["#e0f2fe", "#93c5fd"], 4, 40); }
    else { P.vy = JUMP_V; P.jumps = 1; P.onGround = false; sfx("jump"); }
  }
  function addScore(n) { S.score += n; }
  function addGauge(n) {
    if (S.banner || S.mode !== "playing") return;
    S.gauge = Math.min(100, S.gauge + n);
    if (S.gauge >= 100) levelComplete();
  }
  function levelComplete() {
    addScore(300);
    S.cleared = S.level;
    clearField(true);
    if (S.level >= LEVELS.length) { victory(); return; }
    var done = LEVELS[S.level - 1].name;
    S.level++; S.gauge = 0;
    S.banner = { t: 2.4, a: "Objectif atteint !", b: done + " validé. Cap sur le " + LEVELS[S.level - 1].name + "." };
    P.hurt = Math.max(P.hurt, 2.4);
    sfx("level");
    setStatus("Objectif atteint. " + done + " validé.");
    S.nextSpawn = Infinity;
  }
  function clearField(withBurst) {
    if (withBurst) obstacles.forEach(function (o) { burst(o.x + o.w / 2, o.y + o.h / 2, ["#fecaca", "#ef4444", "#fff"], 8, 80); });
    obstacles.length = 0;
  }
  function victory() {
    S.mode = "victory"; S.endAt = performance.now();
    addScore(S.lives * 100);
    finishScore();
    items.length = 0;
    sfx("win");
    showEnd("Année validée. Bravo, et merci d'avoir joué. Si vous avez un vrai objectif à atteindre, parlons-en.");
    setStatus("Année validée. Score " + S.score + ".");
    updatePauseBtn();
  }
  function gameOver() {
    S.mode = "gameover"; S.endAt = performance.now();
    finishScore();
    sfx("over");
    var msgs = [
      "Les objections font partie du métier. Une autre partie ?",
      "Pas le budget pour continuer ? Rejouer ne coûte rien.",
      "On rappelle lundi ? Ou tout de suite, c'est gratuit."
    ];
    S.msgIdx = (S.msgIdx + 1) % msgs.length;
    showEnd(msgs[S.msgIdx]);
    setStatus("Partie terminée. Score " + S.score + ".");
    updatePauseBtn();
  }
  function finishScore() {
    if (S.score > S.best) { S.best = S.score; saveBest(); }
  }
  function hit(o) {
    if (S.god) return;
    S.lives--; P.hurt = 1.6; P.vy = -170; P.onGround = false; P.jumps = 1;
    S.shake = reduceMotion ? 0 : 0.28; S.flash = 0.12;
    burst(P.x + 6, P.y + 8, ["#ef4444", "#fecaca", "#fff"], 12, 90);
    sfx("hit");
    if (o) { var i = obstacles.indexOf(o); if (i >= 0) obstacles.splice(i, 1); }
    if (S.lives <= 0) { S.lives = 0; gameOver(); }
  }

  function overlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function update(dt) {
    var L = LEVELS[Math.min(S.level, LEVELS.length) - 1];
    var sp = S.mode === "victory" ? 110 : L.speed * (P.coffee > 0 ? 1.35 : 1);
    S.speed = sp;
    S.scroll += sp * dt;
    P.anim += dt * (sp / 105);

    if (P.hurt > 0) P.hurt -= dt;
    if (P.coffee > 0) P.coffee -= dt;
    if (P.magnet > 0) P.magnet -= dt;
    if (S.jumpBuf > 0) S.jumpBuf -= dt;
    if (S.banner) { S.banner.t -= dt; if (S.banner.t <= 0) { S.banner = null; S.nextSpawn = S.scroll + W + 60; } }

    // Pilote automatique (mode debug uniquement)
    if (DEBUG && S.auto && S.mode === "playing") autopilot();

    // Saut
    if (S.jumpBuf > 0 && S.mode === "playing") {
      if (P.onGround || P.coyote > 0) { doJump(false); S.jumpBuf = 0; }
      else if (P.jumps < 2) { doJump(true); S.jumpBuf = 0; }
    }
    // Physique
    P.vy = Math.min(MAX_FALL, P.vy + GRAVITY * dt);
    P.y += P.vy * dt;
    if (P.y + PH >= GROUND) {
      P.y = GROUND - PH; P.vy = 0;
      if (!P.onGround) { burst(P.x + 6, GROUND, ["#94a3b8", "#cbd5e1"], 3, 30); }
      P.onGround = true; P.jumps = 0; P.coyote = 0.08;
    } else {
      if (P.onGround) { P.onGround = false; P.coyote = 0.08; if (P.jumps === 0) P.jumps = 0; }
      if (P.coyote > 0) P.coyote -= dt;
    }

    // Apparition des motifs
    if (S.mode === "playing" && !S.banner) {
      var guard = 0;
      while (S.scroll + W + 40 >= S.nextSpawn && guard++ < 4) {
        var w = spawnPattern(S.nextSpawn - S.scroll);
        S.nextSpawn += w + L.gapMin + Math.random() * (L.gapMax - L.gapMin);
      }
    }

    // Objets
    var i, it, hx = P.x + 1, hy = P.y + 1, hw = PW - 2, hh = PH - 1;
    for (i = items.length - 1; i >= 0; i--) {
      it = items[i];
      if (!it) continue;
      it.x -= sp * dt;
      if (P.magnet > 0 && it.k === "contract") {
        var dx = (P.x + 6) - (it.x + it.w / 2), dy = (P.y + 9) - (it.y + it.h / 2), d = Math.sqrt(dx * dx + dy * dy);
        if (d < 95 && d > 1) { it.x += dx / d * 230 * dt; it.y += dy / d * 230 * dt; }
      }
      if (it.x + it.w < -12) { items.splice(i, 1); continue; }
      if (S.mode === "playing" && overlap(hx - 1, hy - 1, hw + 2, hh + 2, it.x, it.y, it.w, it.h)) {
        collect(it); items.splice(i, 1);
      }
    }
    // Objections
    for (i = obstacles.length - 1; i >= 0; i--) {
      var o = obstacles[i];
      o.x -= sp * dt;
      if (o.x + o.w < -12) { obstacles.splice(i, 1); continue; }
      if (S.mode === "playing" && P.hurt <= 0 && overlap(hx + 1, hy, hw - 2, hh, o.x + 5, o.y + 3, o.w - 10, o.h - 3)) {
        if (P.coffee > 0) {
          addScore(20); floatText(o.x, o.y, "+20", "#fecaca");
          burst(o.x + o.w / 2, o.y + o.h / 2, ["#fecaca", "#ef4444", "#fff"], 10, 90);
          sfx("smash"); obstacles.splice(i, 1);
        } else { hit(o); }
      }
    }
    // Confettis en cas de victoire
    if (S.mode === "victory" && Math.random() < 0.6) {
      particles.push({ x: Math.random() * W, y: -4, vx: (Math.random() - 0.5) * 20, vy: 30 + Math.random() * 40, life: 3, max: 3, c: ["#fbbf24", "#ef4444", "#22d3ee", "#a5b4fc", "#fff"][Math.floor(Math.random() * 5)], s: 2 });
    }
  }

  function collect(it) {
    var cx = it.x + it.w / 2, cy = it.y + it.h / 2;
    if (it.k === "coffee") {
      P.coffee = 4; P.hurt = Math.max(P.hurt, 0);
      burst(cx, cy, ["#fde68a", "#f59e0b", "#fff"], 12, 80); floatText(cx, cy - 6, "CAFÉ !", "#fde68a"); sfx("power");
    } else if (it.k === "ai") {
      P.magnet = 6;
      burst(cx, cy, ["#67e8f9", "#0891b2", "#fff"], 12, 80); floatText(cx, cy - 6, "IA !", "#67e8f9"); sfx("power");
    } else {
      var v = VALUE[it.k];
      addScore(v.score);
      burst(cx, cy, it.k === "contract" ? ["#fbbf24", "#f59e0b", "#fff"] : ["#fde68a", "#93c5fd", "#fff"], it.k === "contract" ? 6 : 10, 70);
      floatText(cx, cy - 6, "+" + v.score);
      sfx(it.k === "contract" ? "coin" : "big");
      addGauge(v.gauge);
    }
  }

  function updateFx(dt) {
    var i;
    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt; if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy += 220 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (i = floaters.length - 1; i >= 0; i--) {
      var f = floaters[i]; f.t -= dt; f.y -= 18 * dt;
      if (f.t <= 0) floaters.splice(i, 1);
    }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt);
  }

  // Pilote automatique de test : saute devant les objections.
  function autopilot() {
    var near = null, i;
    for (i = 0; i < obstacles.length; i++) {
      var o = obstacles[i];
      if (o.x + o.w > P.x - 2 && (!near || o.x < near.x)) near = o;
    }
    if (!near) return;
    var d = near.x - (P.x + PW);
    if (P.onGround && d < S.speed * 0.17 && d > -2) { S.jumpBuf = 0.1; }
    else if (!P.onGround && P.jumps === 1 && P.vy > 40 && P.y + PH > GROUND - 24 && near.x + near.w - P.x > 4) { S.jumpBuf = 0.1; }
  }

  function tick(dt) {
    S.t += dt;
    updateFx(dt);
    if (S.mode === "title") {
      S.scroll += 55 * dt; P.anim += dt * 0.9;
      return;
    }
    if (S.mode === "paused" || S.mode === "gameover") return;
    update(dt);
  }

  // ------------------------------------------------------------ Rendu
  var K = 2;
  function fit() {
    var rect = canvas.getBoundingClientRect();
    var dpr = window.devicePixelRatio || 1;
    var k = Math.max(1, Math.min(8, Math.round(rect.width * dpr / W)));
    if (canvas.width !== W * k || canvas.height !== H * k) { canvas.width = W * k; canvas.height = H * k; }
    K = k;
  }

  function txt(s, x, y, size, color, align, outline) {
    ctx.font = "bold " + size + "px " + FONT;
    ctx.textAlign = align || "left"; ctx.textBaseline = "middle";
    if (outline) {
      ctx.lineJoin = "round"; ctx.lineWidth = Math.max(2, size / 5); ctx.strokeStyle = outline;
      ctx.strokeText(s, x, y);
    }
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  }
  function shadowText(s, x, y, size, color, align) {
    ctx.font = "bold " + size + "px " + FONT; ctx.textAlign = align || "left"; ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(11,20,55,0.85)"; ctx.fillText(s, x + 1, y + 1);
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  }
  function pad(n, len) { var s = String(Math.max(0, Math.floor(n))); while (s.length < len) s = "0" + s; return s; }
  function box(x, y, w, h, fill, border) {
    ctx.fillStyle = border; ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2);
    ctx.fillStyle = fill; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  }

  function drawBackground() {
    var par = reduceMotion ? [0.04, 0.08, 0.35] : [0.14, 0.38, 0.8];
    ctx.drawImage(LAYERS.sky, 0, 0);
    var o, layers = [LAYERS.far, LAYERS.mid, LAYERS.near];
    for (var i = 0; i < 3; i++) {
      o = Math.floor((S.scroll * par[i]) % TILE_W);
      ctx.drawImage(layers[i], -o, 0);
      ctx.drawImage(layers[i], TILE_W - o, 0);
    }
    // Sol
    ctx.fillStyle = "#334155"; ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = "#64748b"; ctx.fillRect(0, GROUND, W, 2);
    ctx.fillStyle = "#475569"; ctx.fillRect(0, GROUND + 2, W, 5);
    var off = Math.floor(S.scroll % 24);
    ctx.fillStyle = "#334155";
    for (var x = -off; x < W; x += 24) ctx.fillRect(x, GROUND + 2, 1, 5);
    ctx.fillStyle = "#1e293b"; ctx.fillRect(0, GROUND + 7, W, H - GROUND - 7);
    var off2 = Math.floor((S.scroll * 1.0) % 40);
    ctx.fillStyle = "#94a3b8";
    for (var x2 = -off2; x2 < W; x2 += 40) ctx.fillRect(x2, GROUND + 18, 18, 2);
  }

  function drawItem(it) {
    var bob = Math.round(Math.sin(S.t * 5 + it.ph) * 1.5);
    var x = Math.round(it.x), y = Math.round(it.y) + bob;
    if (it.k === "coffee" || it.k === "ai") {
      ctx.fillStyle = it.k === "coffee" ? "rgba(251,191,36,0.25)" : "rgba(34,211,238,0.25)";
      ctx.fillRect(x - 2, y - 2, it.w + 4, it.h + 4);
    }
    ctx.drawImage(SPR[it.k], x, y);
  }

  function drawObstacle(o) {
    var x = Math.round(o.x), y = Math.round(o.y + Math.sin(S.t * 3 + o.bob) * 1);
    var bh = o.bh;
    box(x, y, o.w, bh, "#fee2e2", "#b91c1c");
    // queue de la bulle
    var tx = x + Math.floor(o.w / 2) - 3;
    ctx.fillStyle = "#b91c1c"; ctx.fillRect(tx, y + bh, 7, 1); ctx.fillRect(tx + 1, y + bh + 1, 5, 1); ctx.fillRect(tx + 2, y + bh + 2, 3, 1); ctx.fillRect(tx + 3, y + bh + 3, 1, 1);
    ctx.fillStyle = "#fee2e2"; ctx.fillRect(tx + 1, y + bh, 5, 1); ctx.fillRect(tx + 2, y + bh + 1, 3, 1);
    txt(o.txt[0], x + o.w / 2, y + 6.5, 7.5, "#7f1d1d", "center");
    txt(o.txt[1], x + o.w / 2, y + 15.5, 7.5, "#7f1d1d", "center");
  }

  function drawPlayer(x, y) {
    var key;
    if (S.mode === "gameover") key = "jump";
    else if (!P.onGround) key = "jump";
    else key = RUN_SEQ[Math.floor(P.anim * 9) % 4];
    var blink = P.hurt > 0 && S.mode !== "title" && Math.floor(S.t * 14) % 2 === 0;
    // ombre
    ctx.fillStyle = "rgba(2,6,23,0.4)";
    var sh = Math.max(4, 12 - Math.floor((GROUND - (y + PH)) / 8));
    ctx.fillRect(Math.round(x + 6 - sh / 2), GROUND, sh, 2);
    if (P.coffee > 0 && S.mode === "playing") {
      ctx.fillStyle = "rgba(253,230,138,0.55)";
      for (var i = 0; i < 4; i++) ctx.fillRect(Math.round(x - 8 - i * 7 - (S.t * 90 % 7)), Math.round(y + 4 + i * 4), 8, 1);
    }
    if (P.magnet > 0 && S.mode === "playing") {
      ctx.strokeStyle = "rgba(34,211,238," + (0.35 + 0.25 * Math.sin(S.t * 10)) + ")"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x + 6, y + 9, 17 + Math.sin(S.t * 8) * 2, 0, Math.PI * 2); ctx.stroke();
    }
    if (blink) ctx.globalAlpha = 0.35;
    ctx.drawImage(PLAYER_FRAMES[key], Math.round(x), Math.round(y));
    if (P.coffee > 0 && S.mode === "playing") {
      ctx.globalAlpha = 0.28; ctx.fillStyle = "#fde68a"; ctx.fillRect(Math.round(x), Math.round(y), PW, PH);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud() {
    var i;
    for (i = 0; i < 3; i++) ctx.drawImage(i < S.lives ? SPR.heart : SPR.heartEmpty, 6 + i * 9, 6);
    // jauge Objectif
    var lvl = LEVELS[Math.min(S.level, LEVELS.length) - 1].name;
    shadowText("OBJECTIF " + lvl, 160, 8, 8, "#fef3c7", "center");
    var gx = 100, gy = 15, gw = 120, gh = 8;
    box(gx, gy, gw, gh, "#0b1437", "#e0f2fe");
    var fw = Math.round((gw - 2) * (S.gauge / 100));
    if (fw > 0) {
      ctx.fillStyle = "#f59e0b"; ctx.fillRect(gx + 1, gy + 1, fw, gh - 2);
      ctx.fillStyle = "#fde68a"; ctx.fillRect(gx + 1, gy + 1, fw, 1);
    }
    shadowText(pad(S.score, 6), W - 6, 8, 9, "#ffffff", "right");
    shadowText("MEILLEUR " + pad(S.best, 6), W - 6, 19, 7.5, "#bfdbfe", "right");
    // bonus actifs
    var by = 20;
    if (P.coffee > 0) { ctx.drawImage(SPR.coffee, 6, by); box(18, by + 3, 28, 4, "#0b1437", "#fde68a"); ctx.fillStyle = "#f59e0b"; ctx.fillRect(19, by + 4, Math.round(26 * P.coffee / 4), 2); by += 13; }
    if (P.magnet > 0) { ctx.drawImage(SPR.ai, 6, by); box(20, by + 3, 28, 4, "#0b1437", "#67e8f9"); ctx.fillStyle = "#22d3ee"; ctx.fillRect(21, by + 4, Math.round(26 * P.magnet / 6), 2); }
  }

  function dim(a) { ctx.fillStyle = "rgba(6,10,31," + a + ")"; ctx.fillRect(0, 0, W, H); }

  function drawTitle() {
    dim(0.38);
    box(30, 20, 260, 132, "rgba(11,20,55,0.82)", "#93c5fd");
    txt("OBJECTIF", 160, 44, 25, "#fbbf24", "center", "#7c2d12");
    txt("ATTEINT", 160, 68, 25, "#fbbf24", "center", "#7c2d12");
    shadowText("Le petit jeu d'arcade du commercial", 160, 87, 7.5, "#bfdbfe", "center");
    if (reduceMotion || S.t % 1.2 < 0.85) {
      shadowText(coarse ? "Touchez l'écran pour jouer" : "Appuyez sur Espace ou touchez pour jouer", 160, 103, 9, "#ffffff", "center");
    }
    shadowText(coarse ? "Touchez : sauter. 2 fois : double saut" : "Espace, Haut ou clic : sauter (2 fois : double saut)", 160, 116, 7.5, "#a5f3fc", "center");
    shadowText("P ou Échap : pause", 160, 126, 7.5, "#a5f3fc", "center");
    shadowText("Meilleur score : " + pad(S.best, 6), 160, 143, 8, "#fde68a", "center");
  }
  function drawPause() {
    dim(0.55);
    txt("PAUSE", 160, 72, 22, "#ffffff", "center", "#1e1b4b");
    shadowText(coarse ? "Touchez pour reprendre" : "Appuyez sur P ou Échap pour reprendre", 160, 98, 8, "#bfdbfe", "center");
  }
  function drawBanner() {
    var b = S.banner; if (!b) return;
    var a = Math.min(1, b.t / 0.3, (2.4 - b.t) / 0.25 + 0.15);
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    box(50, 56, 220, 54, "rgba(11,20,55,0.88)", "#fbbf24");
    txt("OBJECTIF ATTEINT !", 160, 74, 15, "#fbbf24", "center", "#7c2d12");
    shadowText(b.b, 160, 96, 8, "#ffffff", "center");
    ctx.globalAlpha = 1;
  }
  function drawGameOver() {
    dim(0.62);
    box(60, 34, 200, 98, "rgba(11,20,55,0.9)", "#ef4444");
    txt("GAME OVER", 160, 54, 20, "#fecaca", "center", "#7f1d1d");
    shadowText("Score  " + pad(S.score, 6), 160, 80, 9, "#ffffff", "center");
    shadowText("Meilleur  " + pad(S.best, 6), 160, 94, 7.5, S.score >= S.best && S.score > 0 ? "#fde68a" : "#bfdbfe", "center");
    shadowText("Trimestre atteint : " + LEVELS[Math.min(S.level, LEVELS.length) - 1].name, 160, 107, 7.5, "#bfdbfe", "center");
    if (performance.now() - S.endAt > 700 && Math.floor(S.t * 2) % 2 === 0) shadowText(coarse ? "Touchez pour rejouer" : "Espace ou touchez pour rejouer", 160, 122, 8, "#ffffff", "center");
  }
  function drawVictory() {
    dim(0.35);
    box(50, 30, 220, 104, "rgba(11,20,55,0.88)", "#fbbf24");
    txt("ANNÉE VALIDÉE", 160, 52, 19, "#fbbf24", "center", "#7c2d12");
    shadowText("Q1  Q2  Q3  Q4  OK", 160, 72, 8, "#86efac", "center");
    shadowText("Score  " + pad(S.score, 6), 160, 90, 9, "#ffffff", "center");
    shadowText("Meilleur  " + pad(S.best, 6), 160, 104, 7.5, S.score >= S.best ? "#fde68a" : "#bfdbfe", "center");
    if (performance.now() - S.endAt > 700 && Math.floor(S.t * 2) % 2 === 0) shadowText(coarse ? "Touchez pour rejouer" : "Espace ou touchez pour rejouer", 160, 121, 8, "#ffffff", "center");
  }

  function render() {
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1;
    var sx = 0, sy = 0;
    if (S.shake > 0 && !reduceMotion) { sx = Math.round((Math.random() - 0.5) * 6 * (S.shake / 0.28)); sy = Math.round((Math.random() - 0.5) * 4 * (S.shake / 0.28)); }
    ctx.save();
    ctx.translate(sx, sy);
    drawBackground();
    var i;
    for (i = 0; i < items.length; i++) drawItem(items[i]);
    for (i = 0; i < obstacles.length; i++) drawObstacle(obstacles[i]);
    drawPlayer(P.x, P.y);
    for (i = 0; i < particles.length; i++) {
      var p = particles[i]; ctx.fillStyle = p.c; ctx.globalAlpha = Math.min(1, p.life / 0.25);
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
    }
    ctx.globalAlpha = 1;
    for (i = 0; i < floaters.length; i++) {
      var f = floaters[i]; ctx.globalAlpha = Math.min(1, f.t / 0.3);
      shadowText(f.text, Math.round(f.x), Math.round(f.y), 8, f.c, "center");
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (S.flash > 0) { ctx.fillStyle = "rgba(239,68,68," + (S.flash / 0.12 * 0.3) + ")"; ctx.fillRect(0, 0, W, H); }
    if (S.mode !== "title") drawHud();
    if (S.mode === "title") drawTitle();
    else if (S.mode === "paused") drawPause();
    else if (S.mode === "gameover") drawGameOver();
    else if (S.mode === "victory") drawVictory();
    drawBanner();
  }

  // ------------------------------------------------------------ Boucle principale
  var last = 0, raf = 0;
  function frame(ts) {
    raf = requestAnimationFrame(frame);
    if (!last) last = ts;
    var dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    var remaining = dt * S.timeScale;
    while (remaining > 1e-6) { var d = Math.min(remaining, 1 / 60); tick(d); remaining -= d; }
    render();
  }

  // ------------------------------------------------------------ Interface HTML
  var btnPause = document.getElementById("jeu-pause");
  var btnSound = document.getElementById("jeu-sound");
  var btnReplay = document.getElementById("jeu-replay");
  var endBox = document.getElementById("jeu-end");
  var endMsg = document.getElementById("jeu-end-msg");
  var statusEl = document.getElementById("jeu-status");
  function setStatus(t) { if (statusEl) statusEl.textContent = t; }
  function showEnd(msg) { if (endBox) { endMsg.textContent = msg; endBox.hidden = false; } }
  function hideEnd() { if (endBox) endBox.hidden = true; }
  function updatePauseBtn() {
    if (!btnPause) return;
    btnPause.disabled = !(S.mode === "playing" || S.mode === "paused");
    btnPause.textContent = S.mode === "paused" ? "Reprendre" : "Pause";
  }
  function togglePause() {
    if (S.mode === "playing") { S.mode = "paused"; sfx("pause"); }
    else if (S.mode === "paused") { S.mode = "playing"; last = 0; sfx("pause"); }
    updatePauseBtn();
  }
  function setSound(on) {
    if (on && !ensureAudio()) { on = false; }
    audio.on = on;
    if (btnSound) { btnSound.setAttribute("aria-pressed", on ? "true" : "false"); btnSound.innerHTML = on ? "Son&nbsp;: activé" : "Son&nbsp;: coupé"; }
    if (on) tone(660, 990, 0.1, "square", 0.04);
  }

  if (btnPause) btnPause.addEventListener("click", function () { togglePause(); canvas.focus({ preventScroll: true }); });
  if (btnSound) btnSound.addEventListener("click", function () { setSound(!audio.on); });
  if (btnReplay) btnReplay.addEventListener("click", function () { startGame(); });

  canvas.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    jumpPress();
  });
  canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  function canvasInView() {
    var r = canvas.getBoundingClientRect(), vh = window.innerHeight || document.documentElement.clientHeight;
    return r.bottom > 40 && r.top < vh - 40;
  }
  document.addEventListener("keydown", function (e) {
    var code = e.code || e.key;
    var t = e.target, tag = t && t.tagName;
    var typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable);
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (code === "KeyP" || code === "Escape") {
      if (S.mode === "playing" || S.mode === "paused") { e.preventDefault(); togglePause(); }
      return;
    }
    var isJump = code === "Space" || code === "ArrowUp" || code === "KeyW" || code === " " || code === "ArrowUp";
    if (!isJump) return;
    var onButton = tag === "BUTTON" || tag === "A";
    if (onButton) return;
    var free = t === canvas || t === document.body || t === document.documentElement || !t;
    if (!free || !canvasInView()) return;
    e.preventDefault();
    if (e.repeat) return;
    jumpPress();
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && S.mode === "playing") togglePause();
    last = 0;
  });

  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(canvas);
  window.addEventListener("resize", fit);
  fit();

  // ------------------------------------------------------------ Mode debug (?debug=1 uniquement)
  if (DEBUG) {
    window.__jeu = {
      state: function () {
        return { mode: S.mode, level: S.level, score: S.score, lives: S.lives, gauge: Math.round(S.gauge * 10) / 10, best: S.best,
          items: items.length, obstacles: obstacles.length, particles: particles.length, py: Math.round(P.y), vy: Math.round(P.vy),
          onGround: P.onGround, jumps: P.jumps, coffee: P.coffee > 0, magnet: P.magnet > 0, hurt: P.hurt > 0, banner: S.banner ? S.banner.a : null,
          speed: S.speed, shake: S.shake, scroll: Math.round(S.scroll) };
      },
      start: startGame,
      jump: jumpPress,
      pause: togglePause,
      god: function (on) { S.god = !!on; },
      auto: function (on) { S.auto = !!on; },
      speed: function (n) { S.timeScale = n; },
      addGauge: function (n) { addGauge(n); },
      setLevel: function (n) { S.level = n; S.gauge = 0; S.banner = null; S.nextSpawn = S.scroll + W + 60; },
      hit: function () { hit(null); },
      spawn: function (kind) {
        var x = P.x + 90;
        if (kind === "obstacle") addObstacle(x); else if (kind === "contract" || kind === "hand" || kind === "cal" || kind === "coffee" || kind === "ai") addItem(kind, x, GROUND - 16);
      },
      lives: function (n) { S.lives = n; },
      obstacleAhead: function () { return obstacles.length ? { x: Math.round(obstacles[0].x), w: obstacles[0].w } : null; },
      sprites: function () { return { player: PLAYER_FRAMES.a.width + "x" + PLAYER_FRAMES.a.height }; }
    };
  }

  requestAnimationFrame(frame);
})();
