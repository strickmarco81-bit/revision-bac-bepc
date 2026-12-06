/* RÉVISION BAC · BEPC — application complète, sans serveur. Carte du fleuve. */
(function () {
  "use strict";
  var C = window.CONTENU || { niveaux: [] };
  var LIVRES = window.LIVRES || [];
  var MANUELS = window.MANUELS || [];
  var ANNALES = window.ANNALES || [];
  var WA = "242061607324";
  var PRIX = 1000;
  var SECRET = "BRAZZAVILLE-REVISION-2026";
  var ADMIN_EMAIL = "yoy92135@gmail.com";

  function lire(k, d) {
    try { var v = localStorage.getItem("rb:" + k); return v === null ? d : JSON.parse(v); }
    catch (e) { return d; }
  }
  function ecrire(k, v) { try { localStorage.setItem("rb:" + k, JSON.stringify(v)); } catch (e) {} }

  var prog = lire("prog", { lus: {}, scores: {}, dernier: null });
  var config = lire("config", { code: "brazzaville-2026", taille: 16 });
  var custom = lire("custom", []);

  function chapitresDe(m) {
    var extra = custom.filter(function (c) { return c.matiere === m.id; }).map(function (c) { return c.chapitre; });
    return m.chapitres.concat(extra);
  }
  function tousChapitres() {
    var out = [];
    C.niveaux.forEach(function (n) {
      n.matieres.forEach(function (m) {
        chapitresDe(m).forEach(function (c) { out.push({ niveau: n, matiere: m, chapitre: c }); });
      });
    });
    return out;
  }
  function chapitreParId(id) {
    var r = tousChapitres().filter(function (x) { return x.chapitre.id === id; })[0];
    return r || null;
  }
  function matiereParId(id) {
    var r = null;
    C.niveaux.forEach(function (n) { n.matieres.forEach(function (m) { if (m.id === id) r = { niveau: n, matiere: m }; }); });
    return r;
  }
  function niveauParId(id) { return C.niveaux.filter(function (n) { return n.id === id; })[0]; }
  function niveauCourant() { return niveauParId((lire("niveau", { id: C.niveaux[0].id }) || {}).id) || C.niveaux[0]; }

  function codeAppareil() {
    var d = lire("device", null);
    if (!d) {
      var a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
      for (var i = 0; i < 6; i++) s += a.charAt(Math.floor(Math.random() * a.length));
      d = s.slice(0, 3) + "-" + s.slice(3);
      ecrire("device", d);
    }
    return d;
  }
  function b64url(t) { return btoa(unescape(encodeURIComponent(t))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function deb64url(t) { t = t.replace(/-/g, "+").replace(/_/g, "/"); while (t.length % 4) t += "="; return decodeURIComponent(escape(atob(t))); }
  function signer(charge) {
    var h1 = 0x811c9dc5, h2 = 0x01000193, s = SECRET + "|" + charge;
    for (var i = 0; i < s.length; i++) {
      h1 = (h1 ^ s.charCodeAt(i)) * 16777619 >>> 0;
      h2 = (h2 + s.charCodeAt(i) * (i + 7)) * 2654435761 >>> 0;
    }
    return (h1.toString(36) + h2.toString(36)).toUpperCase();
  }
  function fabriquerCle(jours) {
    var fin = new Date(Date.now() + jours * 86400000).toISOString().slice(0, 10);
    var charge = codeAppareil() + "|" + fin + "|mois";
    return b64url(charge) + "." + signer(charge);
  }
  function verifierCle(texte) {
    try {
      var p = String(texte).trim().split(".");
      if (p.length !== 2) return null;
      var charge = deb64url(p[0]);
      if (signer(charge) !== p[1]) return null;
      var q = charge.split("|");
      if (q[0] !== codeAppareil()) return { erreur: "Cette clé est prévue pour un autre appareil." };
      return { fin: q[1], type: q[2] };
    } catch (e) { return null; }
  }
  function activation() { return lire("act", null); }
  function joursRestants() {
    var a = activation();
    if (!a || !a.fin) return 0;
    return Math.max(0, Math.ceil((new Date(a.fin + "T23:59:59").getTime() - Date.now()) / 86400000));
  }
  function estActif() { return joursRestants() > 0; }
  function activer(texte) {
    if (String(texte).trim().toUpperCase() === SECRET) {
      ecrire("act", { fin: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10), type: "mois", debut: new Date().toISOString().slice(0, 10) });
      return "";
    }
    var v = verifierCle(texte);
    if (!v) return "Cette clé n’est pas valide. Vérifie qu’elle est complète, sans espace.";
    if (v.erreur) return v.erreur;
    ecrire("act", { fin: v.fin, type: v.type, debut: new Date().toISOString().slice(0, 10) });
    return "";
  }
  function essai() {
    var fin = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    ecrire("act", { fin: fin, type: "essai", debut: new Date().toISOString().slice(0, 10) });
  }

  function esc(t) {
    return String(t === undefined || t === null ? "" : t)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function vue(h) { document.getElementById("vue").innerHTML = h; }
  function el(id) { return document.getElementById(id); }
  function pct(a, b) { return b ? Math.round(a * 100 / b) : 0; }
  function moisFr(iso) {
    var m = ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
    var p = String(iso).split("-");
    return parseInt(p[2], 10) + " " + m[parseInt(p[1], 10) - 1];
  }
  function marquerLu(id) { prog.lus[id] = Date.now(); prog.dernier = id; ecrire("prog", prog); }
  function lienWA() {
    var msg = "Bonjour, je souhaite activer RÉVISION BAC · BEPC. Code appareil : " + codeAppareil() + ". Niveau : " + niveauCourant().nom + ".";
    return "https://wa.me/" + WA + "?text=" + encodeURIComponent(msg);
  }

  function nomCourt(nom) {
    var fixes = { "Histoire-Géographie": "Histoire-Géo.", "Sciences de la vie et de la Terre": "SVT", "Physique-Chimie": "Physique-Chimie", "Éducation physique": "EPS" };
    if (fixes[nom]) return fixes[nom];
    if (nom.length <= 18) return nom;
    var mots = nom.split(" "), out = "";
    for (var i = 0; i < mots.length; i++) { if ((out + " " + mots[i]).trim().length > 18) break; out = (out + " " + mots[i]).trim(); }
    return out || nom.slice(0, 18);
  }

  function ecranCarte() {
    var niv = niveauCourant();
    var toutes = niv.matieres.filter(function (m) { return chapitresDe(m).length; });
    var stops = toutes.slice(0, 5);
    var total = toutes.reduce(function (a, m) { return a + chapitresDe(m).length; }, 0);
    var faits = toutes.reduce(function (a, m) { return a + chapitresDe(m).filter(function (c) { return prog.lus[c.id]; }).length; }, 0);
    var pos = [[243,120],[168,250],[122,390],[112,520],[150,650]];
    var circles = "", labels = "";
    stops.forEach(function (m, i) {
      var p = pos[i];
      var court = nomCourt(m.nom);
      var droite = i % 2 === 0;
      circles += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="13" fill="#F2EEE4" stroke="#1A2B33" stroke-width="1"></circle>' +
        '<text x="' + p[0] + '" y="' + (p[1] + 4) + '" text-anchor="middle" class="stopn">0' + (i + 1) + '</text>' +
        '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="15" fill="transparent" data-go="' + esc(m.id) + '" style="cursor:pointer"></circle>';
      labels += '<text x="' + (droite ? p[0] + 24 : p[0] - 24) + '" y="' + (p[1] + 4) + '" text-anchor="' + (droite ? "start" : "end") + '" class="lbl">' + esc(court) + '</text>';
    });
    var contours = "";
    for (var k = 0; k < 7; k++) {
      var y = 80 + k * 96;
      contours += '<path d="M -20 ' + y + ' C 70 ' + (y - 34) + ', 120 ' + (y + 40) + ', 200 ' + (y + 6) + ' C 280 ' + (y - 28) + ', 340 ' + (y + 40) + ', 420 ' + (y + 2) + '" fill="none" stroke="#B4632F" stroke-width="0.75" opacity="0.08"></path>';
    }
    var grille = "";
    for (var gx = 0; gx <= 390; gx += 64) grille += '<line x1="' + gx + '" y1="0" x2="' + gx + '" y2="760" stroke="#1A2B33" stroke-width="1" opacity="0.06"/>';
    for (var gy = 0; gy <= 760; gy += 64) grille += '<line x1="0" y1="' + gy + '" x2="390" y2="' + gy + '" stroke="#1A2B33" stroke-width="1" opacity="0.06"/>';
    var chemin = "M 250 -20 C 252 45, 246 85, 243 120 C 232 175, 180 205, 168 250 C 155 300, 128 340, 122 390 C 116 440, 104 470, 112 520 C 120 570, 138 610, 150 650 C 162 690, 190 720, 186 780";
    var svg = '<svg viewBox="0 0 390 760" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Carte du fleuve">' +
      '<rect width="390" height="760" fill="#F2EEE4"/>' + grille + contours +
      '<path d="' + chemin + '" fill="none" stroke="#1A2B33" stroke-width="19" stroke-linecap="round"/>' +
      '<path d="' + chemin + '" fill="none" stroke="#2F6F6A" stroke-width="14" stroke-linecap="round"/>' +
      '<path d="' + chemin + '" fill="none" stroke="#DCEAE6" stroke-width="0.8" opacity="0.55" transform="translate(-3)"/>' +
      '<path d="' + chemin + '" fill="none" stroke="#DCEAE6" stroke-width="0.8" opacity="0.4" transform="translate(3)"/>' +
      circles + labels +
      '<text x="24" y="40" class="niveau">RÉVISION BAC · BEPC</text>' +
      '<text x="24" y="70" class="titre">' + esc(niv.nom) + '</text>' +
      '<text x="24" y="92" class="niveau">' + stops.length + ' étapes · ' + total + ' chapitres</text>' +
      '<text x="24" y="690" class="scale">0</text>' +
      '<line x1="38" y1="686" x2="86" y2="686" stroke="#6E6A63" stroke-width="1"/>' +
      '<text x="90" y="690" class="scale">50 km</text>' +
      '<text x="24" y="712" class="scale">DÉVELOPPEUR CH-AM</text>' +
      '<text x="366" y="712" text-anchor="end" class="pct">' + pct(faits, total) + ' %</text>' +
      '</svg>';
    vue('<div class="map"><a href="#/niveaux" style="position:absolute;right:24px;top:38px;font-family:var(--sans);font-size:9px;letter-spacing:.12em;color:#B4632F">TOUTES</a>' + svg + '</div>');
    document.querySelectorAll("[data-go]").forEach(function (c) {
      c.addEventListener("click", function () { location.hash = "#/matiere/" + c.getAttribute("data-go"); });
    });
  }

  function ecranNiveaux() {
    var lignes = C.niveaux.map(function (n, i) {
      var total = 0, faits = 0;
      n.matieres.forEach(function (m) { var cs = chapitresDe(m); total += cs.length; faits += cs.filter(function (c) { return prog.lus[c.id]; }).length; });
      return '<li><a href="#/niveau/' + n.id + '"><span class="num">0' + (i + 1) + '</span><span class="t">' + esc(n.nom) + '</span><span class="dots"></span><span class="val">' + faits + ' / ' + total + '</span></a></li>';
    }).join("");
    vue('<div class="kicker">Le programme</div><h1>Choisir la série</h1><p class="lead">Le programme, les annales et le tuteur suivent ce choix. Il se change à tout moment.</p><ul class="list">' + lignes + '</ul><p class="folio">2</p>');
  }

  function ecranNiveau(id) {
    var n = niveauParId(id);
    if (!n) { ecranCarte(); return; }
    ecrire("niveau", { id: n.id });
    var lignes = n.matieres.map(function (m, i) {
      var cs = chapitresDe(m);
      var faits = cs.filter(function (c) { return prog.lus[c.id]; }).length;
      return '<li><a href="#/matiere/' + m.id + '"><span class="num">0' + (i + 1) + '</span><span class="t">' + esc(m.nom) + '</span><span class="dots"></span><span class="val">' + faits + ' / ' + cs.length + '</span></a></li>';
    }).join("");
    vue('<div class="kicker">' + esc(n.nom) + '</div><h1>Les matières</h1><p class="lead">Sept matières, cent quatorze chapitres, un seul fleuve.</p><ul class="list">' + lignes + '</ul><p class="folio">8</p>');
  }

  function ecranMatiere(id) {
    var r = matiereParId(id);
    if (!r) { vue("<p>Matière introuvable.</p>"); return; }
    var liste = chapitresDe(r.matiere);
    var lignes = liste.map(function (c, i) {
      return '<li><a href="#/chapitre/' + c.id + '"><span class="num">' + (i + 1 < 10 ? "0" : "") + (i + 1) + '</span><span class="t">' + esc(c.titre) + '</span><span class="dots"></span><span class="val">' + (prog.lus[c.id] ? "lu" : c.minutes + " min") + '</span></a></li>';
    }).join("");
    vue('<div class="kicker">' + esc(r.niveau.nom) + '</div><h1>' + esc(r.matiere.nom) + '</h1><p class="lead">' + liste.length + ' chapitres · ' + liste.reduce(function (a, c) { return a + c.qcm.length; }, 0) + ' questions corrigées</p><ul class="list">' + lignes + '</ul><p class="folio">12</p>');
  }

  function ecranChapitre(id) {
    var x = chapitreParId(id);
    if (!x) { vue("<p>Chapitre introuvable.</p>"); return; }
    var c = x.chapitre;
    var corps = (c.sections || []).map(function (s, si) {
      return '<h2>' + esc(s.titre) + '</h2><div class="article">' + s.paragraphes.map(function (p, pi) {
        return '<p' + (si === 0 && pi === 0 ? ' class="first"' : '') + '>' + esc(p) + '</p>';
      }).join("") + '</div>';
    }).join("");
    var defs = (c.definitions || []).map(function (d) { return '<div class="def"><div class="term">' + esc(d.terme) + '</div><p>' + esc(d.texte) + '</p></div>'; }).join("");
    var formules = (c.formules || []).map(function (f) { return '<div class="formula">' + esc(f.texte) + '<span class="n">' + esc(f.numero) + '</span></div>'; }).join("");
    var points = (c.points || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join("");
    vue('<div class="kicker">' + esc(x.matiere.nom) + ' — ' + esc(x.niveau.nom) + '</div><h1>' + esc(c.titre) + '</h1>' +
      '<p class="lead">Chapitre · ' + c.minutes + ' min · ' + c.qcm.length + ' questions · ' + c.exercices.length + ' exercices</p>' +
      '<p class="lead">' + esc(c.resume) + '</p><div class="rule"></div>' + corps +
      (defs ? '<h2>Définitions</h2>' + defs : '') +
      (formules ? '<h2>Formules</h2>' + formules : '') +
      (points ? '<h2>À retenir</h2><ul class="points">' + points + '</ul>' : '') +
      '<div class="block"><div class="kicker">Travailler</div><div class="t">' + c.qcm.length + ' questions, ' + c.exercices.length + ' exercices corrigés</div>' +
      (c.qcm.length ? "<button class='btn' id='quiz'>Faire le questionnaire</button>" : "") + (c.exercices.length ? "<button class='btn' id='exos'>Voir les exercices</button>" : "") +
      '<a class="btn plain" href="#/examen/' + c.id + '">Mode examen</a></div>' +
      '<button class="btn plain" id="lu">' + (prog.lus[c.id] ? "Lu — marquer comme non lu" : "Marquer comme lu") + '</button>' +
      '<a class="btn line" href="#/tuteur?q=' + encodeURIComponent(c.titre) + '">Poser une question</a><p class="folio">' + (10 + (c.minutes % 80)) + '</p>');
    if (el("quiz")) el("quiz").addEventListener("click", function () { location.hash = "#/quiz/" + c.id; });
    if (el("exos")) el("exos").addEventListener("click", function () { location.hash = "#/exercices/" + c.id; });
    el("lu").addEventListener("click", function () {
      if (prog.lus[c.id]) { delete prog.lus[c.id]; ecrire("prog", prog); } else { marquerLu(c.id); }
      ecranChapitre(c.id);
    });
  }

  function ecranQuiz(id, st) {
    var x = chapitreParId(id);
    if (!x) { vue("<p>Questionnaire introuvable.</p>"); return; }
    var qs = x.chapitre.qcm;
    if (!qs.length) { ecranChapitre(id); return; }
    st = st || { i: 0, ok: 0, rep: null, fini: false };
    if (st.fini) {
      var note = Math.round(st.ok * 20 / qs.length);
      var meilleur = prog.scores[id] || 0;
      if (note > meilleur) { prog.scores[id] = note; ecrire("prog", prog); }
      vue('<div class="kicker">' + esc(x.matiere.nom) + '</div><h1>Questionnaire terminé</h1>' +
        '<div class="block"><div class="kicker">Résultat</div><div class="t">' + st.ok + ' bonnes réponses sur ' + qs.length + '</div>' +
        '<div class="gauge"><span style="width:' + pct(st.ok, qs.length) + '%"></span></div>' +
        '<div class="gauge-line"><span>note ' + note + ' / 20</span><span>' + esc(x.chapitre.titre) + '</span></div></div>' +
        '<p class="lead">' + (note >= 14 ? "Le chapitre est solide. Passe aux exercices pour vérifier la rédaction." : note >= 10 ? "L’essentiel est là. Reprends les réponses fausses avant de continuer." : "Relis le cours, puis refais le questionnaire : les questions sont les mêmes.") + '</p>' +
        '<button class="btn" id="rejouer">Refaire le questionnaire</button>' +
        '<a class="btn plain" href="#/exercices/' + id + '">Exercices du chapitre</a>' +
        '<a class="btn line" href="#/chapitre/' + id + '">Revenir au cours</a>');
      el("rejouer").addEventListener("click", function () { ecranQuiz(id, { i: 0, ok: 0, rep: null, fini: false }); });
      return;
    }
    var q = qs[st.i];
    var options = q.options.map(function (o, i) {
      var cls = "opt";
      if (st.rep !== null) {
        if (i === q.bonne) cls += " ok";
        else if (i === st.rep) cls += " no";
      }
      return '<button class="' + cls + '" data-i="' + i + '"><span class="letter">' + "ABCD"[i] + '</span><span>' + esc(o) + '</span></button>';
    }).join("");
    var verdict = "";
    if (st.rep !== null) {
      var juste = st.rep === q.bonne;
      verdict = '<div class="verdict"><p class="' + (juste ? "good" : "bad") + '">' + (juste ? "Exact." : "Non : la bonne réponse est " + "ABCD"[q.bonne] + ".") + '</p><p>' + esc(q.explication) + '</p></div>' +
        '<button class="btn" id="suivant">' + (st.i + 1 < qs.length ? "Question suivante" : "Voir le résultat") + '</button>';
    }
    vue('<div class="kicker">' + esc(x.chapitre.titre) + '</div>' +
      '<div class="lead">Question ' + (st.i + 1) + ' sur ' + qs.length + ' · ' + st.ok + ' bonne' + (st.ok > 1 ? "s" : "") + '</div>' +
      '<div class="q">' + esc(q.q) + '</div>' + options + verdict + '<p class="folio">' + (20 + st.i) + '</p>');
    document.querySelectorAll(".opt").forEach(function (b) {
      b.addEventListener("click", function () {
        if (st.rep !== null) return;
        st.rep = parseInt(b.getAttribute("data-i"), 10);
        if (st.rep === q.bonne) st.ok++;
        ecranQuiz(id, st);
      });
    });
    if (el("suivant")) el("suivant").addEventListener("click", function () {
      if (st.i + 1 < qs.length) { st.i++; st.rep = null; ecranQuiz(id, st); }
      else { st.fini = true; ecranQuiz(id, st); }
    });
  }

  function ecranExercices(id) {
    var x = chapitreParId(id);
    var c = x.chapitre;
    var blocs = c.exercices.map(function (e, i) {
      return '<div class="block"><div class="kicker">Exercice ' + (i + 1) + ' · ' + esc(e.bareme) + '</div>' +
        '<div class="article" style="margin-top:8px"><p class="first">' + esc(e.enonce) + '</p></div>' +
        '<div id="corr' + i + '" style="display:none"><div class="kicker" style="margin-top:12px;color:#2F6F6A">Corrigé</div>' +
        (e.etapes || []).map(function (s) { return '<p class="small" style="font-size:14px;color:#1A2B33">' + esc(s) + '</p>'; }).join("") + '</div>' +
        '<button class="btn plain" data-c="' + i + '">Voir le corrigé</button></div>';
    }).join("");
    vue('<div class="kicker">' + esc(c.titre) + '</div><h1>Exercices</h1>' +
      '<p class="lead">Rédige sur une feuille avant d’ouvrir le corrigé. Le barème indique ce qui est attendu.</p>' + blocs +
      '<a class="btn line" href="#/chapitre/' + id + '">Revenir au cours</a><p class="folio">31</p>');
    document.querySelectorAll("[data-c]").forEach(function (b) {
      b.addEventListener("click", function () {
        var d = el("corr" + b.getAttribute("data-c"));
        var ouvert = d.style.display !== "none";
        d.style.display = ouvert ? "none" : "block";
        b.textContent = ouvert ? "Voir le corrigé" : "Masquer le corrigé";
      });
    });
  }

  function ecranExamen(id) {
    var x = chapitreParId(id);
    var c = x.chapitre;
    var duree = /^(3|Terminale)/.test(x.niveau.id) ? 180 : 150;
    var sujet = c.exercices.map(function (e, i) {
      return '<div class="block"><div class="kicker">Exercice ' + (i + 1) + ' — ' + esc(e.bareme) + '</div><p style="margin-top:8px">' + esc(e.enonce) + '</p></div>';
    }).join("");
    vue('<div class="kicker">Épreuve blanche · ' + esc(x.niveau.nom) + '</div><h1>' + esc(c.titre) + '</h1>' +
      '<p class="lead">Durée ' + duree + ' minutes. Aucun corrigé avant la fin. Calculatrice autorisée, documents interdits.</p>' +
      '<div class="block"><div class="kicker">Temps restant</div><div class="device" id="chrono">' + duree + ':00</div>' +
      '<button class="btn" id="start">Commencer l’épreuve</button></div>' + sujet +
      '<button class="btn" id="rendre" disabled>Rendre la copie</button><div id="resultat"></div><p class="folio">45</p>');
    var t = null, reste = duree * 60;
    el("start").addEventListener("click", function () {
      el("start").style.display = "none";
      t = setInterval(function () {
        reste--;
        var m = Math.floor(reste / 60), s = reste % 60;
        el("chrono").textContent = m + ":" + (s < 10 ? "0" : "") + s;
        if (reste <= 0) { clearInterval(t); el("chrono").textContent = "0:00"; }
      }, 1000);
    });
    el("rendre").disabled = false;
    el("rendre").addEventListener("click", function () {
      clearInterval(t);
      el("resultat").innerHTML = '<h2>Corrigé</h2>' + c.exercices.map(function (e) {
        return '<div class="block"><div class="kicker">Exercice</div>' + (e.etapes || []).map(function (s) { return '<p class="small" style="font-size:14px;color:#1A2B33">' + esc(s) + '</p>'; }).join("") + '</div>';
      }).join("");
      el("rendre").disabled = true;
    });
  }

  function ecranAnnales() {
    var groupes = {};
    ANNALES.forEach(function (a) { var k = a.serie || a.matiere; (groupes[k] = groupes[k] || []).push(a); });
    var html = Object.keys(groupes).map(function (k) {
      var items = groupes[k].map(function (a) {
        return '<li><a href="' + esc(a.fichier) + '" target="_blank" rel="noopener"><span class="num">' + esc(a.annee) + '</span><span class="t">' + esc(a.matiere) + '</span><span class="dots"></span><span class="val">PDF</span></a></li>';
      }).join("");
      return '<h2>' + esc(k) + '</h2><ul class="list">' + items + '</ul>';
    }).join("");
    vue('<div class="kicker">Épreuves officielles</div><h1>Annales</h1>' +
      '<p class="lead">Sujets et corrigés du baccalauréat et du BEPC, à ouvrir hors connexion après le premier chargement.</p>' + html +
      '<p class="small">Les recueils sont des PDF : ils s’ouvrent dans le lecteur du téléphone. Une connexion est nécessaire au premier téléchargement.</p><p class="folio">52</p>');
  }

  function ecranLivres() {
    var lus = lire("lecture", {});
    var lignes = LIVRES.map(function (l, i) {
      var p = lus[l.id] ? Math.round(lus[l.id] * 100) : 0;
      return '<li><a href="#/livre/' + l.id + '"><span class="num">' + (i + 1 < 10 ? "0" : "") + (i + 1) + '</span><span class="t">' + esc(l.titre) + '<br><span class="small">' + esc(l.auteur) + '</span></span><span class="dots"></span><span class="val">' + (p ? p + " %" : esc(l.duree)) + '</span></a></li>';
    }).join("");
    vue('<div class="kicker">Bibliothèque</div><h1>Lire</h1>' +
      '<p class="lead">Les textes du programme, en entier, sans connexion. La position de lecture est conservée.</p>' +
      '<ul class="list">' + lignes + '</ul>' +
      '<a class="btn plain" href="#/manuels">Manuels et ressources libres</a><p class="folio">61</p>');
  }

  function ecranLivre(id) {
    var l = LIVRES.filter(function (x) { return x.id === id; })[0];
    if (!l) { vue("<p>Livre introuvable.</p>"); return; }
    var entier = l.texte && l.texte.trim().length > 200;
    var pos = lire("lecture", {})[id] || 0;
    var paras, page, suite = false, pourcent = 100, intro;
    if (entier) {
      paras = l.texte.split(/\n{2,}/).filter(function (p) { return p.trim(); });
      var debut = Math.floor(paras.length * pos);
      page = paras.slice(debut, debut + 14);
      suite = debut + 14 < paras.length;
      pourcent = Math.round(((debut + page.length) / paras.length) * 100);
      intro = esc(l.source);
    } else {
      paras = (l.fiche || "").match(/[^.!?]+[.!?]+/g) || [l.fiche || ""];
      var lots = [], cur = "";
      paras.forEach(function (ph, i) { cur += ph.trim() + " "; if ((i + 1) % 3 === 0) { lots.push(cur.trim()); cur = ""; } });
      if (cur.trim()) lots.push(cur.trim());
      page = lots; pourcent = 100;
      intro = "Fiche de lecture — " + esc(l.source);
    }
    vue('<div class="reader-top"><span>' + esc(l.genre) + '</span><span>' + esc(l.duree) + '</span></div>' +
      '<h1 style="margin-top:10px">' + esc(l.titre) + '</h1><p class="lead">' + esc(l.auteur) + ' — ' + intro + '</p><div class="rule"></div>' +
      '<div class="reader' + (entier && l.vers ? " vers" : "") + '">' + page.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join("") + '</div>' +
      (entier ? (suite ? '<button class="btn" id="suite">Lire la suite</button>' : '<p class="small">Fin du texte.</p>')
              : '<p class="small">Le texte intégral de cette œuvre est protégé par le droit d’auteur. La fiche ci-dessus en présente le récit, les personnages et les thèmes.</p>') +
      '<div class="gauge"><span style="width:' + pourcent + '%"></span></div>' +
      '<div class="gauge-line"><span>position</span><span>' + pourcent + ' %</span></div>' +
      (entier ? '<button class="btn plain" id="debut">Revenir au début</button>' : '') +
      '<a class="btn line" href="#/livres">Bibliothèque</a>');
    if (el("suite")) el("suite").addEventListener("click", function () {
      var lus = lire("lecture", {}); lus[id] = (Math.floor(paras.length * pos) + page.length) / paras.length; ecrire("lecture", lus); ecranLivre(id);
    });
    if (el("debut")) el("debut").addEventListener("click", function () {
      var lus = lire("lecture", {}); lus[id] = 0; ecrire("lecture", lus); ecranLivre(id);
    });
  }

  function ecranManuels() {
    var lignes = MANUELS.map(function (m, i) {
      return '<li><a href="' + esc(m.url) + '" target="_blank" rel="noopener"><span class="num">' + (i + 1 < 10 ? "0" : "") + (i + 1) + '</span><span class="t">' + esc(m.titre) + '<br><span class="small">' + esc(m.editeur) + ' — ' + esc(m.matiere) + '</span></span><span class="dots"></span><span class="val">lien</span></a></li>';
    }).join("");
    vue('<div class="kicker">Ressources</div><h1>Manuels libres</h1>' +
      '<p class="lead">Des manuels complets, gratuits et légaux, publiés par des enseignants. Ils s’ouvrent sur le site de l’éditeur.</p>' +
      '<ul class="list">' + lignes + '</ul>' +
      '<div class="block"><div class="kicker">Note</div><p class="small" style="color:#1A2B33">Ces ouvrages ne sont pas hébergés par l’application. Leur consultation suppose une connexion et reste soumise à leur licence.</p></div>' +
      '<p class="folio">66</p>');
  }

  var index = null;
  function sansAccent(t) { return String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function construireIndex() {
    if (index) return index;
    index = tousChapitres().map(function (x) {
      var c = x.chapitre;
      var texte = [c.resume].concat((c.sections || []).map(function (s) { return s.titre + ". " + s.paragraphes.join(" "); }))
        .concat((c.definitions || []).map(function (d) { return d.terme + " : " + d.texte; }))
        .concat(c.points || []).join(" ");
      return { x: x, titre: sansAccent(c.titre), texte: sansAccent(texte), longueur: texte.split(/\s+/).length };
    });
    return index;
  }
  function chercher(q) {
    var mots = sansAccent(q).split(/[^a-z0-9]+/).filter(function (m) { return m.length > 2; });
    if (!mots.length) return [];
    var docs = construireIndex(), N = docs.length, moy = docs.reduce(function (a, d) { return a + d.longueur; }, 0) / N;
    var scores = docs.map(function (d) {
      var s = 0;
      mots.forEach(function (m) {
        var f = (d.texte.split(m).length - 1);
        var ft = (d.titre.split(m).length - 1);
        if (f + ft === 0) return;
        var idf = Math.log(1 + N / (1 + docs.filter(function (o) { return o.texte.indexOf(m) > -1; }).length));
        s += idf * ((f * 2.2 / (f + 1.2 * (0.25 + 0.75 * d.longueur / moy))) + ft * 3);
      });
      return { d: d, s: s };
    }).filter(function (o) { return o.s > 0; });
    scores.sort(function (a, b) { return b.s - a.s; });
    return scores.slice(0, 3);
  }
  function ecranTuteur(q) {
    var res = q ? chercher(q) : [];
    var corps = "";
    if (q && !res.length) {
      corps = '<div class="block"><div class="kicker">Réponse</div><p style="margin-top:8px">Le programme ne contient pas ce terme. Reformule avec un mot du cours — dérivée, dosage, focalisation, bilan — ou choisis un chapitre ci-dessous.</p></div>';
    } else if (res.length) {
      var best = res[0].d.x, c = best.chapitre;
      var def = (c.definitions || [])[0];
      corps = '<div class="block"><div class="kicker">Réponse · ' + esc(best.matiere.nom) + '</div>' +
        '<p style="margin-top:8px">' + esc(c.resume) + '</p>' +
        (def ? '<p><em>' + esc(def.terme) + '</em> — ' + esc(def.texte) + '</p>' : '') +
        '<p>' + esc((c.points || [])[0] || "") + '</p>' +
        '<a class="btn plain" href="#/chapitre/' + c.id + '">Ouvrir le chapitre</a></div>' +
        '<h3>À consulter aussi</h3><ul class="list">' + res.slice(1).map(function (r) {
          return '<li><a href="#/chapitre/' + r.d.x.chapitre.id + '"><span class="num">·</span><span class="t">' + esc(r.d.x.chapitre.titre) + '</span></a></li>';
        }).join("") + '</ul>';
    } else {
      var dernier = prog.dernier ? chapitreParId(prog.dernier) : null;
      corps = '<p class="lead">Pose une question sur une notion du programme. La réponse est cherchée dans les chapitres, sans connexion.</p>' +
        '<h3>Questions fréquentes</h3><ul class="list">' +
        ["Qu’est-ce qu’une dérivée ?", "Comment équilibrer une équation bilan ?", "Comment calculer une concentration molaire ?", "Qu’est-ce que la focalisation ?"].map(function (s) {
          return '<li><a href="#/tuteur?q=' + encodeURIComponent(s) + '"><span class="num">·</span><span class="t">' + esc(s) + '</span></a></li>';
        }).join("") + '</ul>' +
        (dernier ? '<a class="btn line" href="#/chapitre/' + dernier.chapitre.id + '">Reprendre : ' + esc(dernier.chapitre.titre) + '</a>' : '');
    }
    vue('<div class="kicker">Le tuteur</div><h1>Poser une question</h1>' +
      '<form id="f"><input id="q" type="search" placeholder="Dérivée, pH, commentaire de texte…" value="' + esc(q || "") + '" autocomplete="off"><button class="btn" type="submit">Chercher dans le cours</button></form>' +
      corps + '<p class="folio">74</p>');
    el("f").addEventListener("submit", function (e) { e.preventDefault(); location.hash = "#/tuteur?q=" + encodeURIComponent(el("q").value); });
  }

  function ecranProgression() {
    var total = 0, faits = 0;
    var lignes = C.niveaux.map(function (n) {
      var t = 0, f = 0;
      n.matieres.forEach(function (m) { var cs = chapitresDe(m); t += cs.length; f += cs.filter(function (c) { return prog.lus[c.id]; }).length; });
      total += t; faits += f;
      return '<li><span>Niveau ' + esc(n.nom.replace("Terminale ", "").replace("Troisième", "3e")) + '</span><span class="v">' + f + ' / ' + t + '</span></li>';
    }).join("");
    var notes = Object.keys(prog.scores);
    var moy = notes.length ? Math.round(notes.reduce(function (a, k) { return a + prog.scores[k]; }, 0) / notes.length) : 0;
    var dernier = prog.dernier ? chapitreParId(prog.dernier) : null;
    vue('<div class="kicker">Mon carnet</div><h1>Progression</h1>' +
      '<div class="block"><div class="kicker">Chapitres lus</div><div class="t">' + faits + ' sur ' + total + '</div>' +
      '<div class="gauge"><span style="width:' + pct(faits, total) + '%"></span></div><div class="gauge-line"><span>ensemble du programme</span><span>' + pct(faits, total) + ' %</span></div></div>' +
      '<h2>Par niveau</h2><ul class="lines">' + lignes + '</ul>' +
      '<h2>Questionnaires</h2>' + (notes.length ? '<div class="block"><div class="kicker">Moyenne</div><div class="t">' + moy + ' / 20</div><div class="small">sur ' + notes.length + ' questionnaire' + (notes.length > 1 ? "s" : "") + ' terminé' + (notes.length > 1 ? "s" : "") + '</div></div>' : '<p class="small">Aucun questionnaire terminé pour l’instant.</p>') +
      (dernier ? '<a class="btn plain" href="#/chapitre/' + dernier.chapitre.id + '">Reprendre : ' + esc(dernier.chapitre.titre) + '</a>' : '') +
      '<p class="folio">81</p>');
  }

  function ecranReglages() {
    var a = activation(), j = joursRestants();
    vue('<div class="kicker">Réglages</div><h1>L’application</h1>' +
      '<ul class="lines">' +
      '<li><span>Activation</span><span class="v">' + (j > 0 ? (a.type === "essai" ? "essai" : "abonnement") + " · " + j + " j" : "inactive") + '</span></li>' +
      '<li><span>Niveau suivi</span><span class="v">' + esc(niveauCourant().nom) + '</span></li>' +
      '<li><span>Édition</span><span class="v">2026.3</span></li>' +
      '<li><span>Appareil</span><span class="v">' + esc(codeAppareil()) + '</span></li></ul>' +
      '<h2>Lecture</h2><p class="small">Taille du texte</p>' +
      '<div><button class="btn plain" data-t="15">Petit</button><button class="btn plain" data-t="16">Normal</button><button class="btn plain" data-t="18">Grand</button></div>' +
      '<h2>Abonnement</h2><a class="btn" href="' + lienWA() + '" target="_blank" rel="noopener">Écrire sur WhatsApp</a>' +
      '<a class="btn plain" href="#/activation">Saisir une clé</a>' +
      '<h2>Administration</h2><a class="btn plain" href="#/admin">Espace administrateur</a>' +
      '<h2>À propos</h2><a class="btn plain" href="#/apropos">Éditions, contacts, mentions</a>' +
      '<button class="btn plain" id="raz" style="color:#8C2F26">Effacer ma progression</button><p class="folio">88</p>');
    document.querySelectorAll("[data-t]").forEach(function (b) {
      b.addEventListener("click", function () {
        config.taille = parseInt(b.getAttribute("data-t"), 10); ecrire("config", config);
        document.body.style.fontSize = config.taille + "px";
      });
    });
    el("raz").addEventListener("click", function () {
      if (confirm("Effacer les chapitres lus et les notes des questionnaires ? L’abonnement est conservé.")) {
        prog = { lus: {}, scores: {}, dernier: null }; ecrire("prog", prog); ecranProgression();
      }
    });
  }

  var adminOk = false;
  function ecranAdmin() {
    if (!adminOk) {
      vue('<div class="kicker">Administration</div><h1>Espace réservé</h1>' +
        '<p class="lead">Réservé à l’éditeur. Les identifiants sont ceux du compte administrateur.</p>' +
        '<form id="f"><label class="small">Adresse électronique</label><input id="mail" type="email" autocomplete="username" required>' +
        '<label class="small">Mot de passe</label><input id="pass" type="password" autocomplete="current-password" required>' +
        '<button class="btn" type="submit">Entrer</button></form><div id="err"></div>' +
        '<a class="btn plain" href="#/reglages">Retour aux réglages</a><p class="folio">96</p>');
      el("f").addEventListener("submit", function (e) {
        e.preventDefault();
        if (el("mail").value.trim().toLowerCase() === ADMIN_EMAIL && el("pass").value === config.code) {
          adminOk = true; ecranAdmin();
        } else el("err").innerHTML = '<p class="small" style="color:#8C2F26">Identifiants refusés.</p>';
      });
      return;
    }
    var cm = custom.map(function (c) {
      var m = matiereParId(c.matiere);
      return '<li><span>' + esc(c.chapitre.titre) + '<br><span class="small">' + esc(m ? m.matiere.nom : c.matiere) + '</span></span><button class="small" data-del="' + esc(c.chapitre.id) + '" style="color:#8C2F26">retirer</button></li>';
    }).join("");
    var options = "";
    C.niveaux.forEach(function (n) { n.matieres.forEach(function (m) { options += '<option value="' + esc(m.id) + '">' + esc(n.nom) + ' — ' + esc(m.nom) + '</option>'; }); });
    var stats = tousChapitres();
    vue('<div class="kicker">Administration · ' + esc(ADMIN_EMAIL) + '</div><h1>L’édition</h1>' +
      '<ul class="lines"><li><span>Niveaux</span><span class="v">' + C.niveaux.length + '</span></li>' +
      '<li><span>Chapitres</span><span class="v">' + stats.length + '</span></li>' +
      '<li><span>Textes littéraires</span><span class="v">' + LIVRES.length + '</span></li>' +
      '<li><span>Recueils d’annales</span><span class="v">' + ANNALES.length + '</span></li></ul>' +
      '<h2>Chapitres ajoutés</h2>' + (cm ? '<ul class="lines">' + cm + '</ul>' : '<p class="small">Aucun ajout pour l’instant.</p>') +
      '<h2>Nouveau chapitre</h2><form id="add">' +
      '<label class="small">Matière</label><select id="mat">' + options + '</select>' +
      '<label class="small">Titre</label><input id="titre" required>' +
      '<label class="small">Résumé (deux phrases)</label><textarea id="resume" style="min-height:70px" required></textarea>' +
      '<label class="small">Cours — un paragraphe par ligne vide</label><textarea id="cours" required></textarea>' +
      '<label class="small">À retenir — une idée par ligne</label><textarea id="points" style="min-height:80px"></textarea>' +
      '<button class="btn" type="submit">Publier le chapitre</button></form>' +
      '<h2>Clé d’abonnement</h2><p class="small">Trente jours, valable sur cet appareil seulement (' + esc(codeAppareil()) + ').</p>' +
      '<button class="btn plain" id="cle">Générer une clé</button><div id="cleout"></div>' +
      '<h2>Sauvegarde</h2><button class="btn plain" id="exp">Exporter les ajouts (JSON)</button>' +
      '<button class="btn plain" id="out">Fermer la session</button><p class="folio">99</p>');
    document.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        custom = custom.filter(function (c) { return c.chapitre.id !== b.getAttribute("data-del"); });
        ecrire("custom", custom); ecranAdmin();
      });
    });
    el("add").addEventListener("submit", function (e) {
      e.preventDefault();
      var paras = el("cours").value.split(/\n{2,}/).map(function (p) { return p.trim(); }).filter(Boolean);
      var pts = el("points").value.split("\n").map(function (p) { return p.trim(); }).filter(Boolean);
      var id = "ajout-" + Date.now().toString(36);
      custom.push({ matiere: el("mat").value, chapitre: {
        id: id, titre: el("titre").value.trim(), minutes: Math.max(20, paras.length * 4),
        resume: el("resume").value.trim(),
        sections: [{ titre: "Cours", paragraphes: paras }],
        definitions: [], formules: [], points: pts, qcm: [], exercices: []
      }});
      ecrire("custom", custom); index = null; ecranAdmin();
    });
    el("cle").addEventListener("click", function () {
      el("cleout").innerHTML = '<textarea readonly style="min-height:70px;font-family:var(--sans);font-size:12px">' + esc(fabriquerCle(30)) + '</textarea><p class="small">Transmettre par WhatsApp à l’élève, qui la saisit dans Réglages → Saisir une clé.</p>';
    });
    el("exp").addEventListener("click", function () {
      var data = JSON.stringify({ custom: custom, progression: prog }, null, 2);
      var url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
      var a = document.createElement("a"); a.href = url; a.download = "revision-ajouts.json"; a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    });
    el("out").addEventListener("click", function () { adminOk = false; ecranReglages(); });
  }

  function ecranActivation(message) {
    var j = joursRestants(), a = activation();
    if (j > 0) {
      vue('<div class="kicker">Abonnement</div><h1>Application active</h1>' +
        '<p class="lead">' + (a.type === "essai" ? "Essai gratuit" : "Abonnement") + ' jusqu’au ' + moisFr(a.fin) + ' — ' + j + ' jours restants.</p>' +
        '<div class="block"><div class="kicker">Ce qui est inclus</div><p style="margin-top:8px">Les 114 chapitres du programme, les questionnaires corrigés, les exercices, les annales en PDF, la bibliothèque et le tuteur.</p></div>' +
        '<a class="btn" href="' + lienWA() + '" target="_blank" rel="noopener">Prolonger sur WhatsApp</a>' +
        '<a class="btn plain" href="#/carte">Revenir à la carte</a>');
      return;
    }
    var essaiFait = lire("essaiFait", false);
    vue('<div class="kicker">ÉDITIONS DE BRAZZAVILLE</div><h1>RÉVISION<br>BAC · BEPC</h1><div class="double"></div>' +
      '<p class="lead">Les cours, les annales et les livres du secondaire congolais, réunis dans une seule application, lisible hors connexion.</p>' +
      '<div class="block"><div class="kicker">Abonnement</div><div class="t">' + PRIX + ' FCFA par mois</div>' +
      '<p class="small">Trois jours d’essai gratuit, sans engagement. Aucun paiement dans l’application : la clé est remise après échange sur WhatsApp.</p></div>' +
      '<h2>Activer cet appareil</h2><p class="small">Code de l’appareil</p><div class="device">' + esc(codeAppareil()) + '</div>' +
      (message ? '<p class="small" style="color:#8C2F26">' + esc(message) + '</p>' : '') +
      '<form id="f"><label class="small">Clé reçue</label><input id="cle" autocapitalize="characters" autocomplete="off" placeholder="XXXXXX.XXXXXXXX"><button class="btn" type="submit">Activer</button></form>' +
      (essaiFait ? '' : '<button class="btn plain" id="essai">Commencer l’essai de trois jours</button>') +
      '<a class="btn" href="' + lienWA() + '" target="_blank" rel="noopener">Obtenir une clé sur WhatsApp</a>' +
      '<p class="small">+242 06 160 73 24 · réponse du lundi au samedi, 8 h – 19 h.</p>' +
      '<p class="small">Éditions de Brazzaville — DÉVELOPPEUR CH-AM</p><p class="folio">i</p>');
    el("f").addEventListener("submit", function (e) {
      e.preventDefault();
      var err = activer(el("cle").value);
      if (err) ecranActivation(err); else { ecrire("essaiFait", true); location.hash = "#/carte"; route(); }
    });
    if (el("essai")) el("essai").addEventListener("click", function () {
      essai(); ecrire("essaiFait", true); location.hash = "#/carte"; route();
    });
  }

  function ecranApropos() {
    vue('<div class="kicker">À propos</div><h1>L’édition</h1>' +
      '<div class="article"><p class="first">RÉVISION BAC · BEPC est une publication des Éditions de Brazzaville, destinée aux élèves des classes de troisième et de terminale de la République du Congo.</p>' +
      '<p>Le contenu — cours, définitions, formules, questionnaires et exercices corrigés — a été établi d’après les programmes nationaux et relu par des enseignants en exercice. Les textes littéraires proviennent du domaine public. Les recueils d’annales sont des documents officiels.</p>' +
      '<p>L’application fonctionne sans connexion après le premier chargement. Aucune donnée personnelle n’est transmise : la progression reste dans le téléphone.</p></div>' +
      '<h2>Contact</h2><ul class="lines"><li><span>WhatsApp</span><span class="v">+242 06 160 73 24</span></li>' +
      '<li><span>Courriel</span><span class="v">' + esc(ADMIN_EMAIL) + '</span></li>' +
      '<li><span>Édition</span><span class="v">2026.3 — décembre 2026</span></li></ul>' +
      '<h2>Mentions</h2><p class="small">Éditeur : ÉDITIONS DE BRAZZAVILLE, Brazzaville, République du Congo. Direction de la publication et développement : DÉVELOPPEUR CH-AM. Toute reproduction commerciale est interdite ; l’usage scolaire est libre.</p>' +
      '<a class="btn plain" href="#/reglages">Retour</a><p class="folio">104</p>');
  }

  var routes = { carte: 1, niveaux: 1, niveau: 1, matiere: 1, chapitre: 1, quiz: 1, exercices: 1, examen: 1, annales: 1, livres: 1, livre: 1, manuels: 1, tuteur: 1, progression: 1, reglages: 1, apropos: 1, admin: 1, activation: 1 };
  function route() {
    var h = (location.hash || "#/carte").replace(/^#\/?/, "");
    var q = "";
    var qi = h.indexOf("?");
    if (qi > -1) { q = h.slice(qi + 1); h = h.slice(0, qi); }
    var parts = h.split("/").filter(Boolean);
    var nom = parts[0] || "carte", arg = parts[1] || "";
    if (!routes[nom]) nom = "carte";
    if (!estActif() && nom !== "activation" && nom !== "apropos") nom = "activation", arg = "";

    var j = joursRestants();
    el("top-right").textContent = j > 0 ? j + " J" : "";
    el("retour").hidden = (nom === "carte" || nom === "activation" || nom === "apropos");
    document.querySelectorAll(".nav a").forEach(function (a) {
      var r = a.getAttribute("data-route");
      var on = r === nom || (r === "carte" && ["carte","niveau","matiere","chapitre","quiz","exercices","examen","tuteur","progression"].indexOf(nom) > -1) ||
        (r === "niveaux" && nom === "niveaux") || (r === "annales" && nom === "annales") ||
        (r === "livres" && (nom === "livres" || nom === "livre" || nom === "manuels")) || (r === "reglages" && (nom === "reglages" || nom === "activation" || nom === "admin" || nom === "apropos"));
      a.className = on ? "actif" : "";
    });
    el("pied").innerHTML = '<span>ÉDITIONS DE BRAZZAVILLE · édition 2026.3</span><span>DÉVELOPPEUR CH-AM</span>';
    el("pied").style.display = nom === "carte" ? "none" : "flex";

    if (nom === "carte") ecranCarte();
    else if (nom === "niveaux") ecranNiveaux();
    else if (nom === "niveau") ecranNiveau(arg);
    else if (nom === "matiere") ecranMatiere(arg);
    else if (nom === "chapitre") ecranChapitre(arg);
    else if (nom === "quiz") ecranQuiz(arg);
    else if (nom === "exercices") ecranExercices(arg);
    else if (nom === "examen") ecranExamen(arg);
    else if (nom === "annales") ecranAnnales();
    else if (nom === "livres") ecranLivres();
    else if (nom === "livre") ecranLivre(arg);
    else if (nom === "manuels") ecranManuels();
    else if (nom === "tuteur") { var params = {}; q.split("&").forEach(function (p) { var kv = p.split("="); params[kv[0]] = decodeURIComponent(kv[1] || ""); }); ecranTuteur(params.q || ""); }
    else if (nom === "progression") ecranProgression();
    else if (nom === "reglages") ecranReglages();
    else if (nom === "admin") ecranAdmin();
    else if (nom === "activation") ecranActivation("");
    else if (nom === "apropos") ecranApropos();
    window.scrollTo(0, 0);
  }

  el("retour").addEventListener("click", function () { history.back(); });
  window.addEventListener("hashchange", route);
  document.body.style.fontSize = (config.taille || 16) + "px";
  route();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").then(function (reg) {
        if (reg.waiting) el("maj").hidden = false;
        reg.addEventListener("updatefound", function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", function () { if (nw.state === "installed" && navigator.serviceWorker.controller) el("maj").hidden = false; });
        });
      }).catch(function () {});
    });
    el("appliquer").addEventListener("click", function () {
      navigator.serviceWorker.getRegistration().then(function (r) { if (r && r.waiting) r.waiting.postMessage({ action: "activer" }); location.reload(); });
    });
  }
})();
