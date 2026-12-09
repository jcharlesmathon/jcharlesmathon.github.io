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
    { name: "Q1", speed: 105, gapMin: 150, gapMax: 230, obs: 0.60, mix: { obj: 0.5, sec: 0.5 } },
    { name: "Q2", speed: 120, gapMin: 145, gapMax: 220, obs: 0.65, mix: { obj: 0.35, sec: 0.3, buyer: 0.35 } },
    { name: "Q3", speed: 135, gapMin: 140, gapMax: 210, obs: 0.70, mix: { obj: 0.25, sec: 0.2, buyer: 0.15, phone: 0.2, rival: 0.2 } },
    { name: "Q4", speed: 150, gapMin: 125, gapMax: 190, obs: 0.78, mix: { obj: 0.15, sec: 0.15, buyer: 0.15, phone: 0.15, rival: 0.2, meet: 0.2 } }
  ];
  var VALUE = {
    contract: { score: 10, gauge: 3.6 },
    hand:     { score: 25, gauge: 8 },
    cal:      { score: 15, gauge: 5 }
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

  // Petit pinceau : dessine des rectangles de 1 pixel sur un canvas de travail.
  function paint(w, h, fn) {
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var g = c.getContext("2d");
    fn(function (col, x, y, rw, rh) { g.fillStyle = col; g.fillRect(x, y, rw, rh); }, g);
    return c;
  }
  function flip(src) {
    var c = document.createElement("canvas"); c.width = src.width; c.height = src.height;
    var g = c.getContext("2d"); g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0);
    return c;
  }
  var INK = "#111827";
  var LEGS = {
    a: { p: [[4, 17, 3, 5], [9, 17, 3, 3]], s: [[3, 22, 4, 2], [9, 20, 4, 2]] },
    b: { p: [[5, 17, 3, 5], [8, 17, 3, 5]], s: [[4, 22, 4, 2], [8, 22, 4, 2]] },
    c: { p: [[4, 17, 3, 3], [9, 17, 3, 5]], s: [[3, 20, 4, 2], [9, 22, 4, 2]] },
    jump: { p: [[4, 17, 3, 4], [9, 17, 3, 3]], s: [[3, 21, 4, 2], [9, 20, 4, 2]] }
  };
  // Personnage de 16 x 24 pixels, tourné vers la droite (flip pour la gauche).
  function person(R, o, legKey) {
    var L = LEGS[legKey] || LEGS.b;
    // cheveux
    if (o.hair === "short") { R(o.hc, 5, 0, 6, 1); R(o.hc, 4, 1, 8, 2); R(o.hc, 4, 3, 1, 2); }
    else if (o.hair === "slick") { R(o.hc, 5, 0, 7, 1); R(o.hc, 4, 1, 8, 2); R(o.hc, 4, 3, 1, 2); R(o.hc, 11, 1, 1, 1); }
    else if (o.hair === "bald") { R(o.hc, 4, 3, 1, 3); R(o.hc, 5, 1, 5, 1); }
    else if (o.hair === "bun") { R(o.hc, 6, 0, 4, 2); R(o.hc, 4, 2, 8, 2); R(o.hc, 4, 4, 1, 3); R(o.hc, 11, 4, 1, 2); }
    // visage
    R(o.skin, 5, 3, 6, 5); R(o.skin, 11, 5, 1, 1); R(o.skin, 7, 8, 2, 1);
    if (o.shades) { R(INK, 6, 4, 6, 2); R("#38bdf8", 7, 4, 1, 1); }
    else {
      R(INK, 7, 4, 1, 1); R(INK, 9, 4, 1, 1);
      if (o.glasses) { R("#475569", 6, 3, 5, 1); R("#475569", 6, 5, 1, 1); R("#475569", 8, 5, 1, 1); R("#475569", 10, 5, 1, 1); R("#475569", 6, 4, 1, 1); R("#475569", 8, 4, 1, 1); R("#475569", 10, 4, 1, 1); }
      if (o.angry) { R(INK, 6, 3, 2, 1); R(INK, 9, 3, 2, 1); }
    }
    if (o.frown) R(INK, 8, 7, 3, 1); else R(o.mouth || "#9a3412", 8, 7, 2, 1);
    // buste
    R(o.suit, 3, 9, 10, 7);
    R(o.suitD, 3, 9, 1, 7);
    R(o.shirt, 6, 9, 4, 2);
    R(o.tie, 7, 9, 2, 6);
    R(INK, 3, 16, 10, 1);
    if (!o.bust) {
      R(o.suitD, 1, 10, 2, 6); R(o.suitD, 13, 10, 2, 6);
      R(o.skin, 1, 16, 2, 1); R(o.skin, 13, 16, 2, 1);
      L.p.forEach(function (r) { R(o.pants, r[0], r[1], r[2], r[3]); });
      L.s.forEach(function (r) { R(o.shoe || INK, r[0], r[1], r[2], r[3]); });
      if (o.kase) { R(o.kase, 12, 17, 4, 4); R(INK, 13, 16, 2, 1); R("#fbbf24", 13, 18, 2, 1); }
      if (o.sheet) { R("#f8fafc", 12, 12, 4, 6); R("#ef4444", 13, 13, 2, 1); R("#94a3b8", 13, 15, 2, 1); R("#94a3b8", 13, 17, 2, 1); }
    }
  }
  var PEOPLE = {
    player: { hair: "short", hc: "#4b2e1e", skin: "#f5c9a0", suit: "#2563eb", suitD: "#1d4ed8", shirt: "#f8fafc", tie: "#ef4444", pants: "#1e3a8a", kase: "#b45309" },
    buyer: { hair: "bald", hc: "#94a3b8", skin: "#e8b48a", suit: "#64748b", suitD: "#475569", shirt: "#f8fafc", tie: "#f59e0b", pants: "#334155", glasses: true, angry: true, frown: true, sheet: true },
    rival: { hair: "slick", hc: "#111827", skin: "#f5c9a0", suit: "#dc2626", suitD: "#b91c1c", shirt: "#f8fafc", tie: "#f8fafc", pants: "#7f1d1d", shades: true, mouth: "#7c2d12", kase: "#1f2937" },
    secretary: { hair: "bun", hc: "#5b3a29", skin: "#f1c6a0", suit: "#0f766e", suitD: "#115e59", shirt: "#f8fafc", tie: "#99f6e4", pants: "#115e59", glasses: true, mouth: "#be123c", bust: true }
  };
  function makePerson(key, legKey, left) {
    var c = paint(16, 24, function (R) { person(R, PEOPLE[key], legKey); });
    return left ? flip(c) : c;
  }
  var PLAYER_FRAMES = {};
  ["a", "b", "c", "jump"].forEach(function (k) { PLAYER_FRAMES[k] = makePerson("player", k, false); });
  var RUN_SEQ = ["a", "b", "c", "b"];
  var PW = 16, PH = 24;

  // Ennemis : deux images chacun
  var ENEMY = {};
  ENEMY.buyer = [makePerson("buyer", "a", true), makePerson("buyer", "c", true)];
  ENEMY.rival = [makePerson("rival", "a", true), makePerson("rival", "c", true)];
  function makeSecretary(frame) {
    return paint(28, 26, function (R, g) {
      var bust = paint(16, 24, function (R2) { person(R2, PEOPLE.secretary, "b"); });
      g.drawImage(bust, 0, 0, 16, 14, 6, 0, 16, 14);
      R("#99f6e4", 5, 6, 1, 2);                      // oreillette
      R(INK, 4, 4, 1, 4);                            // arceau du casque
      R(INK, 5, 8, 2, 1);                            // micro
      // bureau
      R("#b45309", 0, 14, 28, 2); R("#92400e", 0, 16, 28, 10); R("#78350f", 0, 25, 28, 1);
      R("#78350f", 2, 18, 11, 6); R("#92400e", 3, 19, 9, 4); R("#fbbf24", 7, 20, 1, 1);
      R("#78350f", 15, 18, 11, 6); R("#92400e", 16, 19, 9, 4); R("#fbbf24", 20, 20, 1, 1);
      // téléphone sur le bureau
      R(INK, 19, 12, 7, 2); R("#dc2626", 20, 11, 5, 1);
      R(frame ? "#22c55e" : "#ef4444", 24, 12, 1, 1);
      // clavier / mains
      R("#cbd5e1", 7, 13, 8, 1);
      if (frame) { R("#f1c6a0", 17, 6, 2, 6); R(INK, 17, 4, 2, 3); R("#0f766e", 17, 10, 3, 4); }
      else { R("#f1c6a0", 8, 12, 2, 2); R("#f1c6a0", 12, 12, 2, 2); R("#0f766e", 6, 9, 2, 4); R("#0f766e", 14, 9, 2, 4); }
    });
  }
  ENEMY.sec = [makeSecretary(0), makeSecretary(1)];
  function makePhone(frame) {
    return paint(16, 12, function (R) {
      var up = frame ? 1 : 5;
      R("#e0f2fe", 0, up, 3, 3); R("#bae6fd", 1, up + 1, 2, 2);
      R("#e0f2fe", 13, up, 3, 3); R("#bae6fd", 13, up + 1, 2, 2);
      R(INK, 3, 2, 10, 3); R(INK, 2, 4, 2, 2); R(INK, 12, 4, 2, 2);
      R("#b91c1c", 3, 6, 10, 5); R("#7f1d1d", 3, 10, 10, 1);
      R("#fef3c7", 6, 7, 4, 3); R("#b91c1c", 7, 8, 2, 1);
    });
  }
  ENEMY.phone = [makePhone(0), makePhone(1)];
  function makeMeeting(frame) {
    return paint(34, 24, function (R) {
      R("#1d4ed8", 9, 0, 16, 7); R("#93c5fd", 10, 1, 14, 5); R("#2563eb", 12, 3, 6, 1); R("#2563eb", 12, 5, 9, 1);
      var heads = [[3, "#111827", "#f5c9a0", "#ef4444"], [14, "#b45309", "#d99a6c", "#f8fafc"], [25, "#6b7280", "#f1c6a0", "#0f766e"]];
      heads.forEach(function (h, i) {
        var dy = (frame + i) % 2;
        R(h[1], h[0], 8 + dy, 6, 2); R(h[2], h[0], 10 + dy, 6, 4); R(INK, h[0] + 1, 11 + dy, 1, 1); R(INK, h[0] + 4, 11 + dy, 1, 1);
        R(frame ? "#9a3412" : "#be123c", h[0] + 2, 13 + dy, 2, 1);
        R(h[3], h[0] - 1, 15 + dy, 8, 3);
      });
      R("#b45309", 0, 17, 34, 3); R("#78350f", 0, 20, 34, 1); R("#78350f", 3, 20, 3, 4); R("#78350f", 28, 20, 3, 4);
      R("#f8fafc", 13, 15, 5, 2); R("#fbbf24", 21, 16, 3, 1);
    });
  }
  ENEMY.meet = [makeMeeting(0), makeMeeting(1)];
  // Caractéristiques de chaque ennemi : taille du sprite et zone qui fait mal
  var EDEF = {
    sec:   { name: "Barrage secrétaire", say: "Il est en réunion", w: 28, h: 26, hb: [3, 3, 22, 23], vx: 0, rate: 3 },
    buyer: { name: "L'acheteur", say: "-15 % ou rien", w: 16, h: 24, hb: [4, 2, 9, 22], vx: 48, rate: 6, stomp: true },
    rival: { name: "Le concurrent", say: "Trop tard !", w: 16, h: 24, hb: [4, 2, 9, 22], vx: 115, rate: 10, stomp: true },
    phone: { name: "Le répondeur", say: "Laissez un message", w: 16, h: 12, hb: [3, 2, 10, 8], vx: 18, rate: 8 },
    meet:  { name: "La réunion", say: "Encore 5 minutes", w: 34, h: 24, hb: [3, 3, 28, 21], vx: 0, rate: 2 }
  };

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
    god: false, auto: false, msgIdx: 0, slow: 0,
    stats: { spawned: {}, stomps: 0, hits: {}, steals: 0, slows: 0, coffeeKills: 0 }
  };
  var P = { x: 48, y: GROUND - PH, prevFeet: GROUND, vy: 0, onGround: true, jumps: 0, coyote: 0, hurt: 0, coffee: 0, magnet: 0, anim: 0 };
  var items = [], obstacles = [], enemies = [], particles = [], floaters = [];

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
    stomp: function () { tone(180, 760, 0.14, "triangle", 0.07); tone(1318, null, 0.05, "square", 0.04, 0.12); tone(1760, null, 0.09, "square", 0.04, 0.17); },
    steal: function () { tone(520, 190, 0.18, "square", 0.045); },
    slow: function () { tone(330, 110, 0.4, "sawtooth", 0.04); },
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
    var bw = Math.ceil(tw) + 8, bh = 24, tail = 4;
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

  function addEnemy(kind, xp) {
    var d = EDEF[kind], L = LEVELS[Math.min(S.level, LEVELS.length) - 1], x = xp;
    // Les ennemis mobiles partent plus loin pour arriver au même moment qu'un obstacle fixe
    if (d.vx > 0) x = P.x + (xp - P.x) * (L.speed + d.vx) / L.speed;
    var e = { k: kind, x: x, y: GROUND - d.h, w: d.w, h: d.h, vx: d.vx, t: 0, ph: Math.random() * 6.28, bt: 0, said: false, dead: 0, loot: 0 };
    if (kind === "phone") { e.cy = GROUND - 44; e.amp = 26; e.y = e.cy - e.h / 2; }
    enemies.push(e);
    var st = S.stats.spawned; st[S.level] = st[S.level] || {}; st[S.level][kind] = (st[S.level][kind] || 0) + 1;
    return e;
  }
  function pickHazard(L) {
    var r = Math.random(), acc = 0, k;
    for (k in L.mix) { acc += L.mix[k]; if (r < acc) return k; }
    return "obj";
  }

  // Un "motif" d'objets posés à partir de x (coordonnée écran). Renvoie sa largeur.
  function spawnPattern(x) {
    var L = LEVELS[S.level - 1], w = 80, r = Math.random(), o, o2, e;
    if (r < L.obs) {
      var hz = pickHazard(L);
      if (hz === "obj") {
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
      } else if (hz === "sec" || hz === "meet") {
        e = addEnemy(hz, x + 24);
        arcOver(e);
        w = 24 + e.w + 20;
      } else {
        e = addEnemy(hz, x + 24);
        groundRow(x + 24 + e.w + 24, 3);
        w = 24 + e.w + 24 + 3 * 17 + 8;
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
    items.length = 0; obstacles.length = 0; enemies.length = 0; particles.length = 0; floaters.length = 0; S.slow = 0;
    S.stats = { spawned: {}, stomps: 0, hits: {}, steals: 0, slows: 0, coffeeKills: 0 };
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
    if (double) { P.vy = DJUMP_V; P.jumps = 2; sfx("djump"); burst(P.x + PW / 2, P.y + PH, ["#e0f2fe", "#93c5fd"], 4, 40); }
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
    if (withBurst) obstacles.concat(enemies).forEach(function (o) { burst(o.x + o.w / 2, o.y + o.h / 2, ["#fecaca", "#ef4444", "#fff"], 8, 80); });
    obstacles.length = 0; enemies.length = 0; S.slow = 0;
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
    (S.stats.log = S.stats.log || []).push({ lvl: S.level, cause: o ? "obj" : S.lastTouch, py: Math.round(P.y), vy: Math.round(P.vy), jumps: P.jumps, near: enemies.concat(obstacles).filter(function (z) { return z.x > P.x - 30 && z.x < P.x + 60; }).map(function (z) { return (z.k || "obj") + "@" + Math.round(z.x); }) });
    S.lives--; P.hurt = 1.6; P.vy = -170; P.onGround = false; P.jumps = 1;
    S.shake = reduceMotion ? 0 : 0.28; S.flash = 0.12;
    burst(P.x + PW / 2, P.y + 8, ["#ef4444", "#fecaca", "#fff"], 12, 90);
    sfx("hit");
    if (o) { var i = obstacles.indexOf(o); if (i >= 0) obstacles.splice(i, 1); }
    if (S.lives <= 0) { S.lives = 0; gameOver(); }
  }

  function overlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  // ---- Ennemis : rencontres
  function nearScreen(x) { return Math.max(54, Math.min(W - 54, x)); }
  function neutralize(e, pts, label, color) {
    e.dead = 0.45; e.bt = 0; addScore(pts);
    burst(e.x + e.w / 2, e.y + e.h / 2, ["#fef3c7", "#fbbf24", "#fff", "#f97316"], 12, 90);
    floatText(nearScreen(e.x + e.w / 2), e.y - 4, label, color);
  }
  function stomp(e) {
    S.stats.stomps++;
    P.vy = -255; P.onGround = false; P.jumps = 1; P.coyote = 0;
    neutralize(e, 50, "Objection traitée !", "#86efac");
    sfx("stomp");
    addGauge(4);
  }
  function steal(e) {
    if (e.loot >= 1) return;
    for (var j = items.length - 1; j >= 0; j--) {
      var it = items[j];
      if (it.k === "contract" && it.x + it.w > e.x + 3 && it.x < e.x + e.w - 3 && it.y + it.h > e.y && it.y < e.y + e.h) {
        items.splice(j, 1); e.loot++; e.bt = 1; S.stats.steals++;
        floatText(nearScreen(it.x), it.y - 4, "Volé !", "#fca5a5");
        sfx("steal");
      }
    }
  }
  function touch(e) {
    e.bt = 1.3; S.lastTouch = e.k;
    S.stats.hits[e.k] = (S.stats.hits[e.k] || 0) + 1;
    if (e.k === "buyer") {
      var loss = Math.max(25, Math.round(S.score * 0.15));
      S.score = Math.max(0, S.score - loss);
      P.hurt = 1.2; P.vy = -140; P.onGround = false; P.jumps = 1;
      S.shake = reduceMotion ? 0 : 0.14;
      floatText(nearScreen(P.x + 8), P.y - 4, "-15 %", "#fca5a5");
      burst(P.x + PW / 2, P.y + 8, ["#fca5a5", "#f59e0b", "#fff"], 8, 70);
      sfx("steal");
    } else if (e.k === "meet") {
      e.used = true; S.slow = 2.5; S.stats.slows++;
      floatText(nearScreen(P.x + 8), P.y - 4, "Ralenti !", "#c4b5fd");
      sfx("slow");
    } else {
      hit(null);
    }
  }

  function update(dt) {
    var L = LEVELS[Math.min(S.level, LEVELS.length) - 1];
    var sp = S.mode === "victory" ? 110 : L.speed * (P.coffee > 0 ? 1.35 : 1);
    if (S.slow > 0) { sp *= 0.55; S.slow -= dt; }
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
    P.prevFeet = P.y + PH;
    P.vy = Math.min(MAX_FALL, P.vy + GRAVITY * dt);
    P.y += P.vy * dt;
    if (P.y + PH >= GROUND) {
      P.y = GROUND - PH; P.vy = 0;
      if (!P.onGround) { burst(P.x + PW / 2, GROUND, ["#94a3b8", "#cbd5e1"], 3, 30); }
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
    var i, it, hx = P.x + 1, hy = P.y, hw = PW - 2, hh = PH;
    for (i = items.length - 1; i >= 0; i--) {
      it = items[i];
      if (!it) continue;
      it.x -= sp * dt;
      if (P.magnet > 0 && it.k === "contract") {
        var dx = (P.x + PW / 2) - (it.x + it.w / 2), dy = (P.y + PH / 2) - (it.y + it.h / 2), d = Math.sqrt(dx * dx + dy * dy);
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
      if (S.mode === "playing" && P.hurt <= 0 && overlap(P.x + 4, P.y + 3, 8, 21, o.x + 9, o.y + 3, o.w - 18, o.h - 3)) {
        if (P.coffee > 0) {
          addScore(20); floatText(o.x, o.y, "+20", "#fecaca");
          burst(o.x + o.w / 2, o.y + o.h / 2, ["#fecaca", "#ef4444", "#fff"], 10, 90);
          sfx("smash"); obstacles.splice(i, 1);
        } else { hit(o); }
      }
    }
    // Ennemis
    for (i = enemies.length - 1; i >= 0; i--) {
      var e = enemies[i];
      if (!e) continue;
      e.t += dt;
      if (e.dead > 0) { e.dead -= dt; e.x -= sp * dt; if (e.dead <= 0) enemies.splice(i, 1); continue; }
      e.x -= (sp + e.vx) * dt;
      if (e.k === "phone") e.y = e.cy - e.h / 2 + e.amp * Math.sin(e.t * 2.6 + e.ph);
      if (e.bt > 0) e.bt -= dt;
      if (!e.said && e.x < W - 40) { e.said = true; e.bt = 2; }
      if (e.x + e.w < -12) { enemies.splice(i, 1); continue; }
      if (e.k === "rival") steal(e);
      if (S.mode !== "playing" || e.used) continue;
      var d = EDEF[e.k], bx = e.x + d.hb[0], by = e.y + d.hb[1];
      if (!overlap(P.x + 4, P.y + 3, 8, 21, bx, by, d.hb[2], d.hb[3])) continue;
      if (d.stomp && P.vy > 0 && P.prevFeet <= by + 9) { stomp(e); continue; }
      if (P.coffee > 0) { neutralize(e, 20, "+20", "#fde68a"); S.stats.coffeeKills++; sfx("smash"); continue; }
      if (P.hurt > 0) continue;
      touch(e);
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

  // Pilote automatique de test (mode debug) : simule quelques instants à l'avance,
  // saute seulement si un contact est prévu et si le saut l'évite.
  function threatRect(t, tau, sp) {
    var r = { x: 0, y: 0, w: 0, h: 0 };
    if (t.bh !== undefined) { r.x = t.x - sp * tau + 9; r.y = t.y + 3; r.w = t.w - 18; r.h = t.h - 3; return r; }
    var d = EDEF[t.k];
    r.x = t.x - (sp + t.vx) * tau + d.hb[0];
    r.y = (t.k === "phone" ? t.cy - t.h / 2 + t.amp * Math.sin((t.t + tau) * 2.6 + t.ph) : t.y) + d.hb[1];
    r.w = d.hb[2]; r.h = d.hb[3];
    return r;
  }
  function simulate(action, threats, sp) {
    var y = P.y, vy = P.vy, grounded = P.onGround || P.coyote > 0, jumps = P.jumps, tau = 0, M = 3, plan = (action === 3), i;
    if (action === 1 || action === 3) { vy = JUMP_V; grounded = false; jumps = 1; }
    else if (action === 2) { vy = DJUMP_V; jumps = 2; }
    var dt = 1 / 60;
    while (tau < 1.5) {
      if (plan && jumps === 1 && vy > 0) { vy = DJUMP_V; jumps = 2; plan = false; }
      vy = Math.min(MAX_FALL, vy + GRAVITY * dt); y += vy * dt;
      if (y + PH >= GROUND) { y = GROUND - PH; vy = 0; }
      tau += dt;
      for (i = 0; i < threats.length; i++) {
        var r = threatRect(threats[i], tau, sp);
        if (overlap(P.x + 4, y + 3, 8, 21, r.x - M, r.y - M, r.w + 2 * M, r.h + 2 * M)) return tau;
      }
    }
    return Infinity;
  }
  function autopilot() {
    if (S.banner || P.hurt > 0.2 && false) return;
    var threats = [], i, sp = S.speed;
    for (i = 0; i < obstacles.length; i++) if (obstacles[i].x < P.x + 420 && obstacles[i].x + obstacles[i].w > P.x - 10) threats.push(obstacles[i]);
    for (i = 0; i < enemies.length; i++) { var e = enemies[i]; if (!e.dead && !e.used && e.x < P.x + 520 && e.x + e.w > P.x - 10) threats.push(e); }
    if (!threats.length || P.coffee > 0 || P.hurt > 0) return;
    if (simulate(0, threats, sp) === Infinity) return;
    var ground = P.onGround || P.coyote > 0;
    if (ground) { if (simulate(1, threats, sp) === Infinity || simulate(3, threats, sp) === Infinity) S.jumpBuf = 0.1; }
    else if (P.jumps < 2) { if (simulate(2, threats, sp) === Infinity) S.jumpBuf = 0.1; }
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
    txt(o.txt[0], x + o.w / 2, y + 7, 7.5, "#7f1d1d", "center");
    txt(o.txt[1], x + o.w / 2, y + 17, 7.5, "#7f1d1d", "center");
  }

  function drawEnemy(e) {
    var spr = ENEMY[e.k][Math.floor(e.t * EDEF[e.k].rate) % 2];
    var x = Math.round(e.x), y = Math.round(e.y);
    if (e.dead > 0) {
      ctx.globalAlpha = Math.max(0, Math.min(1, e.dead / 0.3));
      var hh = Math.floor(spr.height / 3);
      ctx.drawImage(spr, 0, 0, spr.width, spr.height, x, y + spr.height - hh, spr.width, hh);
      ctx.globalAlpha = 1; return;
    }
    if (e.k !== "phone") { ctx.fillStyle = "rgba(2,6,23,0.35)"; ctx.fillRect(x + 1, GROUND, e.w - 2, 2); }
    else { ctx.fillStyle = "rgba(2,6,23,0.25)"; ctx.fillRect(x + 3, GROUND, e.w - 6, 1); }
    ctx.drawImage(spr, x, y);
  }
  function drawBubble(text, cx, topY, alpha) {
    ctx.font = "bold 8px " + FONT;
    var bw = Math.ceil(ctx.measureText(text).width) + 8, bh = 13;
    var bx = Math.round(Math.max(3, Math.min(W - bw - 3, cx - bw / 2))), by = Math.round(Math.max(26, topY - bh - 4));
    ctx.globalAlpha = alpha;
    box(bx, by, bw, bh, "#ffffff", "#1e293b");
    var tx = Math.round(Math.max(bx + 4, Math.min(bx + bw - 8, cx - 2)));
    ctx.fillStyle = "#1e293b"; ctx.fillRect(tx, by + bh, 5, 1); ctx.fillRect(tx + 1, by + bh + 1, 3, 1); ctx.fillRect(tx + 2, by + bh + 2, 1, 1);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(tx + 1, by + bh, 3, 1); ctx.fillRect(tx + 2, by + bh + 1, 1, 1);
    txt(text, bx + bw / 2, by + bh / 2 + 0.5, 8, "#0f172a", "center");
    ctx.globalAlpha = 1;
  }

  function drawPlayer(x, y) {
    var key;
    if (S.mode === "gameover") key = "jump";
    else if (!P.onGround) key = "jump";
    else key = RUN_SEQ[Math.floor(P.anim * 9) % 4];
    var blink = P.hurt > 0 && S.mode !== "title" && Math.floor(S.t * 14) % 2 === 0;
    // ombre
    ctx.fillStyle = "rgba(2,6,23,0.4)";
    var sh = Math.max(5, 16 - Math.floor((GROUND - (y + PH)) / 8));
    ctx.fillRect(Math.round(x + PW / 2 - sh / 2), GROUND, sh, 2);
    if (P.coffee > 0 && S.mode === "playing") {
      ctx.fillStyle = "rgba(253,230,138,0.55)";
      for (var i = 0; i < 4; i++) ctx.fillRect(Math.round(x - 8 - i * 7 - (S.t * 90 % 7)), Math.round(y + 4 + i * 4), 8, 1);
    }
    if (P.magnet > 0 && S.mode === "playing") {
      ctx.strokeStyle = "rgba(34,211,238," + (0.35 + 0.25 * Math.sin(S.t * 10)) + ")"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x + PW / 2, y + PH / 2, 20 + Math.sin(S.t * 8) * 2, 0, Math.PI * 2); ctx.stroke();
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
    if (S.slow > 0) { shadowText("LENT", 6, by + 5, 7, "#c4b5fd", "left"); box(34, by + 3, 28, 4, "#0b1437", "#c4b5fd"); ctx.fillStyle = "#8b5cf6"; ctx.fillRect(35, by + 4, Math.round(26 * S.slow / 2.5), 2); by += 13; }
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
    for (i = 0; i < enemies.length; i++) drawEnemy(enemies[i]);
    drawPlayer(P.x, P.y);
    for (i = 0; i < enemies.length; i++) {
      var en = enemies[i];
      if (en.bt > 0 && en.dead <= 0) drawBubble(EDEF[en.k].say, en.x + en.w / 2, en.y, Math.min(1, en.bt / 0.3));
    }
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

  // Galerie des ennemis (blocs HTML sous le jeu) : dessine leur sprite
  var gal = document.querySelectorAll("canvas[data-pnj]");
  var galItems = [];
  Array.prototype.forEach.call(gal, function (cv) {
    var k = cv.getAttribute("data-pnj"), frames = ENEMY[k];
    if (!frames) return;
    cv.width = frames[0].width; cv.height = frames[0].height;
    galItems.push({ cv: cv, g: cv.getContext("2d"), frames: frames });
  });
  var galFrame = 0;
  function drawGallery() {
    galItems.forEach(function (it) { it.g.clearRect(0, 0, it.cv.width, it.cv.height); it.g.drawImage(it.frames[galFrame % 2], 0, 0); });
  }
  drawGallery();
  if (galItems.length && !reduceMotion) setInterval(function () { if (!document.hidden) { galFrame++; drawGallery(); } }, 450);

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
          speed: S.speed, shake: S.shake, scroll: Math.round(S.scroll), slow: S.slow > 0,
          enemies: enemies.map(function (e) { return e.k; }), stats: JSON.parse(JSON.stringify(S.stats)) };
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
        if (EDEF[kind]) { var e = addEnemy(kind, x + 40); return; }
        if (kind === "obstacle") addObstacle(x); else if (kind === "contract" || kind === "hand" || kind === "cal" || kind === "coffee" || kind === "ai") addItem(kind, x, GROUND - 16);
      },
      lives: function (n) { S.lives = n; },
      score: function (n) { S.score = n; },
      coffee: function (n) { P.coffee = n; },
      // place un ennemi juste au-dessus du joueur, qui tombe dessus (test du rebond)
      stompTest: function (kind) {
        var e = addEnemy(kind, P.x - 2); e.x = P.x + 3; e.vx = 0; e.said = true;
        P.y = e.y - PH - 4; P.vy = 120; P.onGround = false; P.jumps = 1; P.hurt = 0;
      },
      // place un ennemi sur le joueur, qui reste au sol (test du contact)
      touchTest: function (kind) { var e = addEnemy(kind, P.x - 2); e.x = P.x - 3; e.vx = 0; e.said = true; if (kind === "phone") { e.amp = 0; e.cy = P.y + 12; e.y = P.y + 6; } },
      clearEnemies: function () { enemies.length = 0; obstacles.length = 0; },
      enemiesList: function () { return enemies.map(function (e) { return { k: e.k, x: Math.round(e.x), y: Math.round(e.y) }; }); },
      showBubbles: function () { enemies.forEach(function (e) { e.said = true; e.bt = 9; }); },
      sheet: function () {
        var keys = ["sec", "buyer", "rival", "phone", "meet"], c = document.createElement("canvas");
        c.width = 220; c.height = 40; var g = c.getContext("2d"); g.fillStyle = "#1e3a8a"; g.fillRect(0, 0, 220, 40);
        var x = 2; g.drawImage(PLAYER_FRAMES.a, x, 4); x += 20;
        keys.forEach(function (k) { ENEMY[k].forEach(function (f) { g.drawImage(f, x, 4); x += f.width + 2; }); x += 2; });
        return c.toDataURL();
      },
      obstacleAhead: function () { return obstacles.length ? { x: Math.round(obstacles[0].x), w: obstacles[0].w } : null; },
      sprites: function () { return { player: PLAYER_FRAMES.a.width + "x" + PLAYER_FRAMES.a.height }; }
    };
  }

  requestAnimationFrame(frame);
})();
