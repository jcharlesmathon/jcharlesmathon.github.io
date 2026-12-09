// Mini quiz « Est-ce que je corresponds à ce que vous cherchez ? »
// Tout se passe dans le navigateur : rien n'est envoyé ni enregistré.
(function () {
  var quiz = document.getElementById("quiz");
  if (!quiz) return;

  // score : 2 = correspond bien, 1 = à discuter, 0 = s'éloigne du profil
  // tierMax : palier maximal possible avec cette réponse (2 = très bon match, 1 = bon match à discuter)
  var questions = [
    {
      text: "Quel type de poste proposez-vous ?",
      options: [
        { label: "Responsable commercial, avec une équipe à manager", score: 2 },
        { label: "Account Manager ou Key Account Manager, sur des grands comptes", score: 2 },
        { label: "Commercial B2B senior, terrain ou sédentaire", score: 2 },
        { label: "Formateur ou coach commercial", score: 1 },
        { label: "Un autre type de poste", score: 0 }
      ]
    },
    {
      text: "Y a-t-il une équipe à manager ?",
      options: [
        { label: "Pas d'équipe, c'est un poste individuel", score: 2 },
        { label: "Une petite équipe, de 2 à 5 personnes", score: 2 },
        { label: "Une équipe d'une dizaine de commerciaux", score: 2 },
        { label: "Une grande équipe, ou plusieurs équipes", score: 1 }
      ]
    },
    {
      text: "Dans quel univers évolue votre entreprise ?",
      options: [
        { label: "Information financière, juridique ou risque client", score: 2 },
        { label: "Logiciels, SaaS ou solutions de gestion", score: 2 },
        { label: "Services aux entreprises", score: 2 },
        { label: "Un autre secteur B2B", score: 1 },
        { label: "Plutôt le B2C", score: 1 }
      ]
    },
    {
      text: "Où se trouve le poste ?",
      options: [
        { label: "À Lille, Wasquehal ou dans la métropole lilloise", score: 2 },
        { label: "Ailleurs dans les Hauts-de-France", score: 2 },
        { label: "Ailleurs en France", score: 1 },
        { label: "À l'étranger", score: 0 }
      ]
    },
    {
      text: "Comment décririez-vous la culture de votre entreprise ?",
      options: [
        { label: "Relationnelle et collective, on avance ensemble", score: 2 },
        { label: "Un équilibre entre la relation et les résultats", score: 1 },
        { label: "Surtout tournée vers le chiffre", score: 0, tierMax: 1 }
      ]
    },
    {
      text: "Quelle place ont l'IA et les outils dans la vente chez vous ?",
      options: [
        { label: "Un appui utile, sans être le cœur du poste", score: 2 },
        { label: "Une place importante, mais la relation client reste au centre", score: 2 },
        { label: "C'est le cœur du poste", score: 1 },
        { label: "On s'en passe volontiers", score: 1 }
      ]
    },
    {
      text: "Quel type de contrat proposez-vous ?",
      options: [
        { label: "Un CDI", score: 2 },
        { label: "Un CDD", score: 1, tierMax: 1 },
        { label: "Une mission en freelance", score: 0, tierMax: 1 },
        { label: "Ce n'est pas encore défini", score: 1 }
      ]
    }
  ];

  var results = [
    {
      level: "Très bon match",
      title: "On dirait que ça colle",
      text: "D'après vos réponses, ce que vous cherchez ressemble beaucoup à ce que je fais et à ce que je recherche. Je serais heureux d'en parler avec vous, tranquillement, pour voir si cela se confirme."
    },
    {
      level: "Bon match à discuter",
      title: "Il y a de bonnes bases, à vérifier ensemble",
      text: "Vos réponses rejoignent une bonne partie de mon parcours, avec quelques points à éclaircir. Un échange permettrait de voir ce qui correspond vraiment, de votre côté comme du mien."
    },
    {
      level: "Peut-être pas le bon profil",
      title: "Peut-être pas cette fois",
      text: "Vos réponses s'éloignent de ce que je recherche ou de ce que j'ai fait jusqu'ici. Je préfère vous le dire franchement. Si vous pensez que ce quiz passe à côté de quelque chose, je reste ouvert à un échange."
    }
  ];

  var intro = document.getElementById("quiz-intro");
  var play = document.getElementById("quiz-play");
  var result = document.getElementById("quiz-result");
  var startBtn = quiz.querySelector("[data-quiz-start]");
  var progressLabel = document.getElementById("quiz-progress-label");
  var progressTrack = play.querySelector(".quiz-progress-track");
  var progressBar = document.getElementById("quiz-progress-bar");
  var questionEl = document.getElementById("quiz-question");
  var optionsEl = document.getElementById("quiz-options");
  var backBtn = document.getElementById("quiz-back");
  var restartBtn = document.getElementById("quiz-restart");
  var resLevel = document.getElementById("quiz-result-level");
  var resTitle = document.getElementById("quiz-result-title");
  var resText = document.getElementById("quiz-result-text");

  var total = questions.length;
  var current = 0;
  var answers = [];

  function show(screen) {
    intro.hidden = screen !== "intro";
    play.hidden = screen !== "play";
    result.hidden = screen !== "result";
  }

  function renderQuestion(focus) {
    var q = questions[current];
    var n = current + 1;
    progressLabel.textContent = "Question " + n + " sur " + total;
    progressTrack.setAttribute("aria-valuenow", String(n));
    progressBar.style.width = (n / total * 100) + "%";
    questionEl.textContent = q.text;
    optionsEl.innerHTML = "";
    q.options.forEach(function (opt, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "quiz-option";
      b.textContent = opt.label;
      if (answers[current] === i) {
        b.classList.add("is-selected");
        b.setAttribute("aria-pressed", "true");
      }
      b.addEventListener("click", function () { choose(i); });
      optionsEl.appendChild(b);
    });
    backBtn.hidden = current === 0;
    if (focus) questionEl.focus({ preventScroll: false });
  }

  function choose(i) {
    answers[current] = i;
    if (current < total - 1) {
      current += 1;
      renderQuestion(true);
    } else {
      showResult();
    }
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
    var r = results[2 - computeTier()];
    resLevel.textContent = r.level;
    resTitle.textContent = r.title;
    resText.textContent = r.text;
    progressTrack.setAttribute("aria-valuenow", String(total));
    progressBar.style.width = "100%";
    show("result");
    resTitle.focus();
  }

  startBtn.addEventListener("click", function () {
    current = 0;
    answers = [];
    show("play");
    renderQuestion(true);
  });

  backBtn.addEventListener("click", function () {
    if (current > 0) {
      current -= 1;
      renderQuestion(true);
    }
  });

  restartBtn.addEventListener("click", function () {
    current = 0;
    answers = [];
    show("play");
    renderQuestion(true);
  });
})();
