// Mini quiz « Est-ce que je corresponds à ce que vous cherchez ? »
// Tout se passe dans le navigateur : rien n'est envoyé ni enregistré.
(function () {
  var quiz = document.getElementById("quiz");
  if (!quiz) return;

  // score : 2 = correspond bien, 1 = à discuter, 0 = s'éloigne du profil
  // tierMax : palier maximal possible avec cette réponse (2 = très bon match, 1 = bon match à discuter)
  var questions = [
    {
      text: "Quel profil commercial recherchez-vous ?",
      options: [
        { label: "Un chasseur, qui va chercher de nouveaux clients", score: 2 },
        { label: "Un éleveur, qui développe les grands comptes dans la durée", score: 2 },
        { label: "Un manager, qui fait grandir une équipe commerciale", score: 2 },
        { label: "Un peu les trois à la fois", score: 2 },
        { label: "Un profil plutôt support ou administratif", score: 0 }
      ]
    },
    {
      text: "Quel niveau d'expérience attendez-vous ?",
      options: [
        { label: "Un profil junior, que l'on formera", score: 0, tierMax: 1 },
        { label: "Un profil confirmé, autonome sur son portefeuille", score: 2 },
        { label: "Un senior, qui a déjà managé une équipe", score: 2 },
        { label: "Peu importe, c'est surtout l'état d'esprit qui compte", score: 1 }
      ]
    },
    {
      text: "Quelle personnalité verriez-vous bien dans votre équipe ?",
      options: [
        { label: "Discrète et très cadrée", score: 1 },
        { label: "Engageante, qui donne envie d'avancer", score: 2 },
        { label: "Une force de proposition, qui bouscule un peu les habitudes", score: 2 },
        { label: "Calme sous pression, même quand le trimestre se corse", score: 2 }
      ]
    },
    {
      text: "Quelle place laissez-vous à l'initiative et aux idées nouvelles ?",
      options: [
        { label: "On suit surtout un cadre bien défini", score: 0 },
        { label: "Les idées sont bienvenues, sans tout bouleverser", score: 2 },
        { label: "On aime quand quelqu'un propose et fait avancer les choses", score: 2 },
        { label: "On cherche quelqu'un qui crée, pas seulement qui exécute", score: 2 }
      ]
    },
    {
      text: "Et côté ambition, que recherchez-vous chez la personne recrutée ?",
      options: [
        { label: "Devenir expert de ses comptes et de ses clients", score: 2 },
        { label: "Évoluer vers le management d'une équipe", score: 2 },
        { label: "Piloter l'activité commerciale plus largement", score: 2 },
        { label: "Pas de perspective particulière", score: 1 }
      ]
    },
    {
      text: "Quelle est votre culture de l'IA ?",
      options: [
        { label: "Elle nous intrigue, on commence à s'y intéresser", score: 2 },
        { label: "On l'utilise déjà, en appui du travail commercial", score: 2 },
        { label: "On cherche surtout un expert technique de l'automatisation", score: 0, tierMax: 1 },
        { label: "Ce n'est pas vraiment un sujet pour nous", score: 1 }
      ]
    },
    {
      text: "Dans quel domaine évolue votre entreprise ?",
      options: [
        { label: "Services B2B", score: 2 },
        { label: "Information financière, juridique ou risque client", score: 2 },
        { label: "SaaS ou logiciels", score: 2 },
        { label: "Un autre secteur B2B", score: 1 },
        { label: "Plutôt le B2C", score: 0, tierMax: 1 }
      ]
    },
    {
      text: "Comment décririez-vous l'ambiance dans votre équipe ?",
      options: [
        { label: "Collective et relationnelle, on avance ensemble", score: 2 },
        { label: "Un équilibre entre la relation et les résultats", score: 1 },
        { label: "Surtout une culture du chiffre", score: 0, tierMax: 1 }
      ]
    }
  ];

  var results = [
    {
      level: "Très bon match",
      title: "On dirait que ça colle",
      text: "Le profil que vous décrivez ressemble beaucoup à ma façon de travailler et à ce qui me motive. Je serais heureux d'en parler avec vous, tranquillement, pour voir si cela se confirme."
    },
    {
      level: "Bon match à discuter",
      title: "Il y a de bonnes bases, à vérifier ensemble",
      text: "Vos réponses rejoignent une bonne partie de mon profil, avec quelques points à éclaircir. Un échange permettrait de voir ce qui correspond vraiment, de votre côté comme du mien."
    },
    {
      level: "Peut-être pas le bon profil",
      title: "Peut-être pas cette fois",
      text: "Le profil que vous décrivez s'éloigne de ma personnalité ou de mon parcours. Je préfère vous le dire franchement. Si vous pensez que ce quiz passe à côté de quelque chose, je reste ouvert à un échange."
    }
  ];

  var intro = document.getElementById("quiz-intro");
  var play = document.getElementById("quiz-play");
  var result = document.getElementById("quiz-result");
  var startBtn = quiz.querySelector("[data-quiz-start]");
  var progressLabel = document.getElementById("quiz-progress-label");
  var progressPct = document.getElementById("quiz-progress-pct");
  var progressTrack = play.querySelector(".quiz-progress-track");
  var progressBar = document.getElementById("quiz-progress-bar");
  var stage = document.getElementById("quiz-stage");
  var questionEl = document.getElementById("quiz-question");
  var optionsEl = document.getElementById("quiz-options");
  var backBtn = document.getElementById("quiz-back");
  var restartBtn = document.getElementById("quiz-restart");
  var resLevel = document.getElementById("quiz-result-level");
  var resTitle = document.getElementById("quiz-result-title");
  var resText = document.getElementById("quiz-result-text");

  var total = questions.length;
  progressTrack.setAttribute("aria-valuemax", String(total));
  var current = 0;
  var answers = [];
  var locked = false;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var letters = "ABCDEFGH";
  var checkSvg = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  function show(screen) {
    intro.hidden = screen !== "intro";
    play.hidden = screen !== "play";
    result.hidden = screen !== "result";
  }

  function setProgress(n) {
    var pct = Math.round(n / total * 100);
    progressLabel.textContent = "Question " + n + " sur " + total;
    if (progressPct) progressPct.textContent = pct + " %";
    progressTrack.setAttribute("aria-valuenow", String(n));
    progressBar.style.width = pct + "%";
  }

  function fillQuestion() {
    var q = questions[current];
    setProgress(current + 1);
    questionEl.textContent = q.text;
    optionsEl.innerHTML = "";
    optionsEl.classList.remove("is-locked");
    q.options.forEach(function (opt, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "quiz-option";

      var letter = document.createElement("span");
      letter.className = "quiz-option-letter";
      letter.setAttribute("aria-hidden", "true");
      letter.textContent = letters.charAt(i);

      var text = document.createElement("span");
      text.className = "quiz-option-text";
      text.textContent = opt.label;

      var check = document.createElement("span");
      check.className = "quiz-option-check";
      check.setAttribute("aria-hidden", "true");
      check.innerHTML = checkSvg;

      b.appendChild(letter);
      b.appendChild(text);
      b.appendChild(check);

      if (answers[current] === i) {
        b.classList.add("is-selected");
        b.setAttribute("aria-pressed", "true");
      }
      b.addEventListener("click", function () { choose(i, b); });
      optionsEl.appendChild(b);
    });
    backBtn.hidden = current === 0;
    locked = false;
  }

  // Transition douce : la question sort vers la gauche, la suivante arrive de la droite.
  function transition(update, focusTarget) {
    if (reduceMotion || !stage) {
      update();
      if (focusTarget) focusTarget.focus({ preventScroll: true });
      return;
    }
    stage.classList.remove("is-entering");
    stage.classList.add("is-leaving");
    window.setTimeout(function () {
      update();
      stage.classList.remove("is-leaving");
      void stage.offsetWidth;
      stage.classList.add("is-entering");
      if (focusTarget) focusTarget.focus({ preventScroll: true });
    }, 160);
  }

  function renderQuestion(animate, focus) {
    if (animate) transition(fillQuestion, focus ? questionEl : null);
    else {
      fillQuestion();
      if (focus) questionEl.focus({ preventScroll: true });
    }
  }

  function choose(i, btn) {
    if (locked) return;
    locked = true;
    answers[current] = i;
    var all = optionsEl.querySelectorAll(".quiz-option");
    for (var k = 0; k < all.length; k++) {
      all[k].classList.remove("is-selected");
      all[k].removeAttribute("aria-pressed");
    }
    btn.classList.add("is-selected");
    btn.setAttribute("aria-pressed", "true");
    optionsEl.classList.add("is-locked");

    window.setTimeout(function () {
      if (current < total - 1) {
        current += 1;
        renderQuestion(true, true);
      } else {
        showResult();
      }
    }, 300);
  }

  function computeTier() {
    var score = 0;
    var tierMax = 2;
    questions.forEach(function (q, idx) {
      var opt = q.options[answers[idx]];
      if (!opt) return;
      score += opt.score;
      if (typeof opt.tierMax === "number") tierMax = Math.min(tierMax, opt.tierMax);
    });
    var max = total * 2;
    var ratio = score / max;
    var tier = ratio >= 0.8 ? 2 : (ratio >= 0.55 ? 1 : 0);
    return Math.min(tier, tierMax);
  }

  function showResult() {
    var tier = computeTier();
    var r = results[2 - tier];
    result.setAttribute("data-tier", tier === 2 ? "high" : (tier === 1 ? "mid" : "low"));
    resLevel.textContent = r.level;
    resTitle.textContent = r.title;
    resText.textContent = r.text;
    progressTrack.setAttribute("aria-valuenow", String(total));
    progressBar.style.width = "100%";
    var reveal = function () {
      show("result");
      result.classList.remove("is-entering");
      void result.offsetWidth;
      result.classList.add("is-entering");
      resTitle.focus({ preventScroll: true });
      locked = false;
    };
    if (reduceMotion || !stage) { reveal(); return; }
    stage.classList.remove("is-entering");
    stage.classList.add("is-leaving");
    window.setTimeout(function () {
      stage.classList.remove("is-leaving");
      reveal();
    }, 160);
  }

  startBtn.addEventListener("click", function () {
    current = 0;
    answers = [];
    show("play");
    renderQuestion(false, true);
  });

  backBtn.addEventListener("click", function () {
    if (locked) return;
    if (current > 0) {
      current -= 1;
      renderQuestion(true, true);
    }
  });

  restartBtn.addEventListener("click", function () {
    current = 0;
    answers = [];
    show("play");
    renderQuestion(false, true);
  });
})();
