// Mini quiz « Est-ce que je corresponds à ce que vous cherchez ? »
// Tout se passe dans le navigateur : rien n'est envoyé ni enregistré.
(function () {
  var quiz = document.getElementById("quiz");
  if (!quiz) return;

  // score : 2 = correspond bien, 1 = à discuter, 0 = s'éloigne du profil
  // weight : poids de la question dans le score (1,5 pour profil, personnalité, initiative, ambiance ; 1 sinon)
  // cap : true = empêche le palier "Très bon match"
  // attention : texte du point "À clarifier ensemble" (décalage formulé positivement)
  var questions = [
    {
      key: "profil",
      text: "Quel profil commercial recherchez-vous ?",
      weight: 1.5,
      options: [
        { label: "Un chasseur, qui va chercher de nouveaux clients", score: 2,
          link: "Vous cherchez un chasseur. Je fais de la vente depuis 2004, avec un parcours terrain varié, et la prospection B2B fait partie de mon quotidien." },
        { label: "Un éleveur, qui développe les grands comptes dans la durée", score: 2,
          link: "Vous cherchez un profil qui développe les grands comptes dans la durée. Chez Creditsafe, j'ai été Key Account Manager, avec le suivi de clients sur le long terme." },
        { label: "Un manager, qui fait grandir une équipe commerciale", score: 2,
          link: "Vous cherchez un manager. Pendant environ cinq ans chez Creditsafe, j'ai encadré une dizaine d'Account Managers : recrutement, formation, briefs du matin et suivi au quotidien." },
        { label: "Un peu les trois à la fois", score: 2,
          link: "Vous cherchez un peu les trois à la fois. C'est assez proche de mon parcours : la prospection, le suivi des grands comptes et le management d'équipe." },
        { label: "Un profil plutôt support ou administratif", score: 0,
          attention: "Vous cherchez plutôt un profil support ou administratif. Mon parcours est celui d'un commercial et d'un manager commercial." }
      ]
    },
    {
      key: "experience",
      text: "Quel niveau d'expérience attendez-vous ?",
      weight: 1,
      options: [
        { label: "Un profil junior, que l'on formera", score: 0,
          attention: "Vous pensez à un profil junior. J'ai plus d'expérience, et j'aime transmettre : chez Creditsafe, j'ai formé les nouveaux commerciaux de mon équipe." },
        { label: "Un profil confirmé, autonome sur son portefeuille", score: 2,
          link: "Vous attendez un profil confirmé et autonome. Je travaille dans la vente depuis 2004, avec un parcours commercial B2B varié." },
        { label: "Un senior, qui a déjà managé une équipe", score: 2,
          link: "Vous cherchez un senior qui a déjà managé. J'ai été Team Leader d'une dizaine d'Account Managers chez Creditsafe, puis j'ai encadré une équipe chez BRZ." },
        { label: "Peu importe, c'est surtout l'état d'esprit qui compte", score: 1 }
      ]
    },
    {
      key: "personnalite",
      text: "Quelle personnalité verriez-vous bien dans votre équipe ?",
      weight: 1.5,
      options: [
        { label: "Discrète et très cadrée", score: 1 },
        { label: "Engageante, qui donne envie d'avancer", score: 2,
          link: "Vous aimeriez une personnalité engageante. Mon test de personnalité fait ressortir un profil « Promoteur » : proactif, déterminé et engageant." },
        { label: "Une force de proposition, qui bouscule un peu les habitudes", score: 2,
          link: "Vous cherchez une force de proposition. J'aime proposer des idées et essayer de nouvelles façons de faire. Je veille aussi à ne pas tout bouleverser d'un coup." },
        { label: "Calme sous pression, même quand le trimestre se corse", score: 2,
          link: "Vous cherchez quelqu'un de calme sous pression. C'est un trait que mon test de personnalité fait ressortir, avec le côté déterminé." }
      ]
    },
    {
      key: "initiative",
      text: "Quelle place laissez-vous à l'initiative et aux idées nouvelles ?",
      weight: 1.5,
      options: [
        { label: "On suit surtout un cadre bien défini", score: 0,
          attention: "Vous travaillez surtout dans un cadre bien défini. Je suis plutôt force de proposition, et j'aurai besoin de savoir quelle marge d'initiative le poste laisse." },
        { label: "Les idées sont bienvenues, sans tout bouleverser", score: 2,
          link: "Vous accueillez les idées, sans tout bouleverser. C'est une approche qui me parle : j'aime proposer, tout en gardant ce qui fonctionne." },
        { label: "On aime quand quelqu'un propose et fait avancer les choses", score: 2,
          link: "Vous aimez quand quelqu'un propose et fait avancer les choses. J'ai ce côté proactif, que mon test de personnalité relève aussi." },
        { label: "On cherche quelqu'un qui crée, pas seulement qui exécute", score: 2,
          link: "Vous cherchez quelqu'un qui crée. Avec ForMyFlow, depuis 2025, j'ai structuré une entreprise depuis le départ. Revenir au salariat est un choix réfléchi." }
      ]
    },
    {
      key: "ambition",
      text: "Et côté ambition, que recherchez-vous chez la personne recrutée ?",
      weight: 1,
      options: [
        { label: "Devenir expert de ses comptes et de ses clients", score: 2,
          link: "Vous recherchez quelqu'un qui veut être expert de ses comptes. C'est le cœur du métier de Key Account Manager, que j'ai exercé chez Creditsafe." },
        { label: "Évoluer vers le management d'une équipe", score: 2,
          link: "Vous voyez une évolution vers le management. J'ai déjà encadré une équipe commerciale, et j'aime accompagner les personnes pour les faire progresser." },
        { label: "Piloter l'activité commerciale plus largement", score: 2,
          link: "Vous imaginez un rôle de pilotage commercial. C'est ce que je recherche : un poste de responsable commercial, au service d'une entreprise et d'une équipe." },
        { label: "Pas de perspective particulière", score: 1 }
      ]
    },
    {
      key: "ia",
      text: "Quelle est votre culture de l'IA ?",
      weight: 1,
      options: [
        { label: "Elle nous intrigue, on commence à s'y intéresser", score: 2,
          link: "L'IA vous intrigue. Depuis ForMyFlow, je l'utilise concrètement dans la vente, et je peux aider une équipe à s'y mettre simplement." },
        { label: "On l'utilise déjà, en appui du travail commercial", score: 2,
          link: "Vous utilisez déjà l'IA en appui de la vente. C'est aussi mon cas depuis ForMyFlow, avec un usage concret de l'IA dans la vente et la formation des commerciaux à ces outils." },
        { label: "On cherche surtout un expert technique de l'automatisation", score: 0, cap: true,
          attention: "Vous cherchez un expert technique de l'automatisation. Je ne me présente pas comme tel : je suis d'abord commercial et manager, avec un usage concret de l'IA dans la vente." },
        { label: "Ce n'est pas vraiment un sujet pour nous", score: 1 }
      ]
    },
    {
      key: "domaine",
      text: "Dans quel domaine évolue votre entreprise ?",
      weight: 1,
      options: [
        { label: "Services B2B", score: 2 },
        { label: "Information financière, juridique ou risque client", score: 2,
          link: "Vous travaillez dans l'information financière, juridique ou le risque client. J'ai passé environ neuf ans chez Creditsafe, dans ce secteur." },
        { label: "SaaS ou logiciels", score: 2,
          link: "Vous êtes dans le SaaS ou les logiciels. Chez BRZ, j'ai été commercial B2B et manager dans les solutions de gestion et de paie." },
        { label: "Un autre secteur B2B", score: 1 },
        { label: "Plutôt le B2C", score: 0,
          attention: "Vous êtes plutôt sur le B2C. Mon parcours est surtout B2B, mais la relation client et la négociation restent au centre dans les deux cas." }
      ]
    },
    {
      key: "ambiance",
      text: "Comment décririez-vous l'ambiance dans votre équipe ?",
      weight: 1.5,
      options: [
        { label: "Collective et relationnelle, on avance ensemble", score: 2,
          link: "Vous décrivez une ambiance collective et relationnelle. Je suis un manager plutôt participatif, et je préfère avancer en équipe." },
        { label: "Un équilibre entre la relation et les résultats", score: 1 },
        { label: "Surtout une culture du chiffre", score: 0, cap: true,
          attention: "Votre culture est surtout tournée vers le chiffre. Les résultats comptent pour moi aussi, mais je m'épanouis davantage dans une culture relationnelle et collective." }
      ]
    }
  ];

  // Paliers selon le score pondéré (en % du maximum) et les plafonds.
  var HIGH_MIN = 0.75;
  var MID_MIN = 0.45;

  var results = [
    {
      level: "Très bon match",
      title: "On dirait que ça colle",
      intro: "D'après vos réponses, le profil que vous décrivez ressemble beaucoup à ma façon de travailler.",
      cta: "Le plus simple : un appel de 20 minutes pour en parler."
    },
    {
      level: "Bon match à discuter",
      title: "Il y a de bonnes bases, à vérifier ensemble",
      intro: "Vos réponses rejoignent une bonne partie de mon profil, avec quelques points à regarder ensemble.",
      cta: "Un échange de 20 minutes permettrait de voir ce qui correspond vraiment, de votre côté comme du mien."
    },
    {
      level: "Peut-être pas le bon profil",
      title: "Peut-être pas cette fois",
      intro: "Vos réponses décrivent un profil assez différent du mien, et je préfère vous le dire franchement.",
      cta: "Si vous pensez que ce quiz passe à côté de quelque chose, je reste ouvert à un échange."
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

  function answerOf(qIndex) {
    var q = questions[qIndex];
    var i = answers[qIndex];
    return (typeof i === "number") ? q.options[i] : null;
  }

  function qIndexByKey(key) {
    for (var i = 0; i < questions.length; i++) if (questions[i].key === key) return i;
    return -1;
  }

  // Score pondéré : somme (points x poids) / somme (2 x poids).
  function computeScore() {
    var score = 0;
    var max = 0;
    var capped = false;
    questions.forEach(function (q, idx) {
      var w = q.weight || 1;
      var opt = answerOf(idx);
      max += 2 * w;
      if (!opt) return;
      score += opt.score * w;
      if (opt.cap) capped = true;
    });
    var ratio = max ? score / max : 0;
    var tier = ratio >= HIGH_MIN ? 2 : (ratio >= MID_MIN ? 1 : 0);
    if (capped && tier === 2) tier = 1;
    return { score: score, max: max, ratio: ratio, tier: tier, capped: capped };
  }

  // Choix des 3 ou 4 réponses les plus parlantes.
  // Priorité des thèmes : profil, puis personnalité ou initiative (un seul paragraphe pour les deux),
  // puis ambition, puis IA. On complète ensuite avec expérience, domaine, ambiance.
  function pickLinks(maxLinks) {
    var byKey = {};
    ["profil", "personnalite", "initiative", "ambition", "experience", "ia", "domaine", "ambiance"].forEach(function (key) {
      var opt = answerOf(qIndexByKey(key));
      if (opt && opt.link) byKey[key] = opt.link;
    });

    // Management en double (profil manager + expérience "senior qui a déjà managé").
    var profil = answerOf(qIndexByKey("profil"));
    var exp = answerOf(qIndexByKey("experience"));
    if (profil && /manager/.test(profil.label) && !/trois/.test(profil.label) && exp && /senior/.test(exp.label)) {
      delete byKey.experience;
    }

    // Personnalité ou initiative : on garde la personnalité si elle a une phrase, sinon l'initiative.
    // Exception : initiative "créer" (ForMyFlow) si la personnalité n'a pas de phrase.
    var persoInit = null;
    if (byKey.personnalite) persoInit = { key: "personnalite", text: byKey.personnalite };
    else if (byKey.initiative) persoInit = { key: "initiative", text: byKey.initiative };

    var slots = [];
    if (byKey.profil) slots.push({ key: "profil", text: byKey.profil });
    if (persoInit) slots.push(persoInit);
    ["ambition", "ia", "experience", "domaine", "ambiance"].forEach(function (key) {
      if (byKey[key]) slots.push({ key: key, text: byKey[key] });
    });

    var chosen = slots.slice(0, maxLinks || 4);
    var order = ["profil", "personnalite", "initiative", "ambition", "experience", "ia", "domaine", "ambiance"];
    chosen.sort(function (x, y) { return order.indexOf(x.key) - order.indexOf(y.key); });
    return chosen;
  }

  function pickAttentions() {
    var list = [];
    // Ordre d'importance des points à clarifier.
    var order = ["ambiance", "ia", "domaine", "experience", "profil", "initiative", "personnalite", "ambition"];
    order.forEach(function (key) {
      var opt = answerOf(qIndexByKey(key));
      if (opt && opt.attention) list.push(opt.attention);
    });
    return list.slice(0, 2);
  }

  function renderResultBody() {
    var sc = computeScore();
    var r = results[2 - sc.tier];
    result.setAttribute("data-tier", sc.tier === 2 ? "high" : (sc.tier === 1 ? "mid" : "low"));
    resLevel.textContent = r.level;
    resTitle.textContent = r.title;

    var body = document.getElementById("quiz-result-body");
    body.innerHTML = "";

    var intro = document.createElement("p");
    intro.className = "quiz-result-intro";
    intro.textContent = r.intro;
    body.appendChild(intro);

    var attentions = pickAttentions();
    var links = pickLinks(attentions.length >= 2 ? 3 : 4);
    if (!links.length) {
      links = [{ key: "fallback", text: "Pour situer mon profil : je suis commercial B2B depuis 2004, j'ai été Key Account Manager puis Team Leader chez Creditsafe, et j'ai aussi encadré une équipe chez BRZ." }];
    }
    if (links.length) {
      var list = document.createElement("ul");
      list.className = "quiz-result-links";
      links.forEach(function (l) {
        var li = document.createElement("li");
        li.textContent = l.text;
        list.appendChild(li);
      });
      body.appendChild(list);
    }

    if (attentions.length) {
      var box = document.createElement("div");
      box.className = "quiz-result-clarify";
      var h = document.createElement("p");
      h.className = "quiz-result-clarify-title";
      h.textContent = "À clarifier ensemble";
      box.appendChild(h);
      attentions.forEach(function (t) {
        var p = document.createElement("p");
        p.textContent = t;
        box.appendChild(p);
      });
      body.appendChild(box);
    }

    var cta = document.createElement("p");
    cta.className = "quiz-result-cta";
    cta.textContent = r.cta;
    body.appendChild(cta);
    return sc;
  }

  function showResult() {
    renderResultBody();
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
