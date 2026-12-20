/* Site de collecte de traductions amazigh–français
   Code sans dépendance, pour GitHub Pages. */
(function () {
  "use strict";
  var C = window.CONFIG || {};
  var CLE = "tasuqqilt_v1";

  // ---------- Stockage local ----------
  function charger() {
    try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { return {}; }
  }
  function sauver() { localStorage.setItem(CLE, JSON.stringify(etat)); }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16);
    });
  }

  var etat = charger();
  if (!etat.id) { etat.id = uuid(); sauver(); }
  etat.faites = etat.faites || [];      // id des phrases déjà traitées par ce navigateur
  etat.compteur = etat.compteur || 0;

  var $ = function (id) { return document.getElementById(id); };
  var phrases = [], stats = {}, file = [], courante = null, debut = 0, envoiEnCours = false;

  document.querySelectorAll(".contact").forEach(function (e) { e.textContent = C.CONTACT || ""; });
  $("aff-id").textContent = etat.id;
  $("compteur").textContent = etat.compteur;

  // ---------- Appels au script ----------
  // text/plain évite la requête préalable CORS, que Apps Script ne gère pas.
  function appel(donnees) {
    donnees.jeton = C.JETON;
    return fetch(C.APPS_SCRIPT_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(donnees) })
      .then(function (r) { return r.json(); });
  }

  // ---------- Compte facultatif ----------
  function majCompte() {
    var v = !!etat.cle;
    $("compte-anonyme").hidden = v;
    $("compte-verifie").hidden = !v;
    $("aff-courriel").textContent = etat.courriel_masque || "";
    $("aff-id").textContent = etat.id;
  }
  function msgCompte(m, ok) {
    $("err-compte").hidden = !!ok || !m; $("ok-compte").hidden = !ok;
    $(ok ? "ok-compte" : "err-compte").textContent = m || "";
  }
  $("btn-code").addEventListener("click", function () {
    var c = $("c-courriel").value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(c)) { msgCompte("Adresse électronique invalide."); return; }
    if (!urlOk()) { msgCompte("Le site n'est pas encore relié au script."); return; }
    var b = $("btn-code"); b.disabled = true;
    appel({ action: "demanderCode", courriel: c, id_contributeur: etat.id }).then(function (r) {
      if (!r.ok) { msgCompte(r.message || "Envoi du code impossible."); return; }
      $("bloc-code").hidden = false; $("c-code").focus();
      msgCompte("Code envoyé. Regardez votre boîte de réception (et les courriers indésirables).", true);
    }).catch(function () { msgCompte("Échec de l'envoi. Vérifiez votre connexion."); })
      .then(function () { b.disabled = false; });
  });
  $("btn-valider-code").addEventListener("click", function () {
    var b = $("btn-valider-code"); b.disabled = true;
    appel({ action: "verifierCode", courriel: $("c-courriel").value.trim(), code: $("c-code").value.trim(), id_contributeur: etat.id })
      .then(function (r) {
        if (!r.ok) { msgCompte(r.message || "Code refusé."); return; }
        etat.id = r.id_contributeur; etat.cle = r.cle; etat.courriel_masque = r.courriel_masque;
        sauver(); majCompte(); $("c-code").value = ""; $("bloc-code").hidden = true;
        msgCompte("Compte vérifié. Vos traductions sont liées à votre compte.", true);
      }).catch(function () { msgCompte("Échec de la vérification. Vérifiez votre connexion."); })
      .then(function () { b.disabled = false; });
  });
  $("btn-deconnexion").addEventListener("click", function () {
    delete etat.cle; delete etat.courriel_masque; etat.id = uuid(); etat.compteur = 0;
    $("compteur").textContent = 0;
    sauver(); majCompte(); msgCompte("Vous êtes déconnecté de cet appareil.", true);
  });

  // ---------- Navigation entre écrans ----------
  function montrer(nom) {
    ["consentement", "profil", "travail"].forEach(function (n) { $("ecran-" + n).hidden = n !== nom; });
    $("btn-profil").hidden = nom === "consentement";
    window.scrollTo(0, 0);
  }

  // ---------- 1. Consentement ----------
  function majBoutonConsent() { $("btn-accepter").disabled = !($("cb-age").checked && $("cb-consent").checked); }
  $("cb-age").addEventListener("change", majBoutonConsent);
  $("cb-consent").addEventListener("change", majBoutonConsent);
  $("btn-accepter").addEventListener("click", function () {
    etat.consentement = { version: C.VERSION_CONSENTEMENT, date: new Date().toISOString() };
    sauver(); remplirProfil(); montrer("profil");
  });

  // ---------- 2. Profil et tâche ----------
  function remplirProfil() {
    majCompte(); msgCompte("");
    var p = etat.profil || {};
    ["variete", "ecriture", "niveau", "region", "pseudo", "formation"].forEach(function (k) { if (p[k]) $("p-" + k).value = p[k]; });
    var t = document.querySelector('input[name=tache][value="' + (etat.tache || "fr2ber") + '"]');
    if (t) t.checked = true;
  }
  $("form-profil").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var p = {};
    ["variete", "ecriture", "niveau", "region", "pseudo", "formation"].forEach(function (k) { p[k] = $("p-" + k).value.trim(); });
    if (!p.variete || !p.ecriture || !p.niveau) {
      $("err-profil").textContent = "Choisissez la variété, l'écriture et votre niveau.";
      $("err-profil").hidden = false; return;
    }
    $("err-profil").hidden = true;
    etat.profil = p;
    etat.tache = document.querySelector("input[name=tache]:checked").value;
    sauver(); demarrerTravail();
  });
  $("btn-profil").addEventListener("click", function () { remplirProfil(); montrer("profil"); });
  $("btn-changer").addEventListener("click", function () { remplirProfil(); montrer("profil"); });

  // ---------- Clavier virtuel ----------
  var TIF = ["ⴰ","ⴱ","ⴳ","ⴳⵯ","ⴷ","ⴹ","ⴻ","ⴼ","ⴽ","ⴽⵯ","ⵀ","ⵃ","ⵄ","ⵅ","ⵇ","ⵉ","ⵊ","ⵍ","ⵎ","ⵏ","ⵓ","ⵔ","ⵕ","ⵖ","ⵙ","ⵚ","ⵛ","ⵜ","ⵟ","ⵡ","ⵢ","ⵣ","ⵥ","ⵯ"];
  var LAT = ["ɣ","ɛ","ḥ","ṛ","ṣ","ṭ","ḍ","ẓ","č","ǧ","ʷ","ɣ".toUpperCase(),"Ɛ","Ḥ","Ṛ","Ṣ","Ṭ","Ḍ","Ẓ","Č","Ǧ"];
  function construireClavier() {
    var k = $("clavier"); k.innerHTML = "";
    var lettres = (etat.profil && etat.profil.ecriture === "latn") ? LAT : TIF;
    lettres.forEach(function (l) { k.appendChild(touche(l, l)); });
    k.appendChild(touche("espace", " ", true));
    k.appendChild(touche("⌫ effacer", null, true));
  }
  function touche(lib, val, large) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "touche" + (large ? " large" : ""); b.textContent = lib;
    b.addEventListener("mousedown", function (e) { e.preventDefault(); }); // garder le curseur
    b.addEventListener("click", function () { inserer(val); });
    return b;
  }
  function inserer(val) {
    var t = $("saisie-ber"), d = t.selectionStart, f = t.selectionEnd;
    if (val === null) { // effacer
      if (d === f && d > 0) d = d - Array.from(t.value.slice(0, d)).slice(-1)[0].length;
      t.value = t.value.slice(0, d) + t.value.slice(f); t.setSelectionRange(d, d);
    } else {
      t.value = t.value.slice(0, d) + val + t.value.slice(f); t.setSelectionRange(d + val.length, d + val.length);
    }
    t.focus();
  }
  $("btn-clavier").addEventListener("click", function () {
    var k = $("clavier"); k.hidden = !k.hidden;
    $("btn-clavier").textContent = k.hidden ? "Afficher le clavier" : "Masquer le clavier";
  });

  // ---------- Données ----------
  function chargerPhrases() {
    if (phrases.length) return Promise.resolve();
    return fetch("data/phrases.json").then(function (r) { return r.json(); }).then(function (d) { phrases = d; });
  }
  function chargerStats() {
    if (!urlOk()) return Promise.resolve();
    return fetch(C.APPS_SCRIPT_URL + "?action=stats&jeton=" + encodeURIComponent(C.JETON))
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.ok) stats = d.comptes || {}; })
      .catch(function () { /* hors ligne : on continue sans statistiques */ });
  }
  function urlOk() { return C.APPS_SCRIPT_URL && /^https:\/\/script\.google\.com\//.test(C.APPS_SCRIPT_URL); }
  function melanger(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  // Priorité : phrases « doubles » pas encore assez traduites, puis phrases jamais traduites,
  // puis le reste. Les phrases déjà faites par ce navigateur sont exclues.
  function construireFile() {
    var faites = new Set(etat.faites), cible = C.CIBLE_DOUBLE || 3;
    var doubles = [], neuves = [], autres = [];
    phrases.forEach(function (p) {
      if (faites.has(p.id)) return;
      var n = stats[p.id] || 0;
      if (p.double && n < cible) doubles.push(p);
      else if (n === 0) neuves.push(p);
      else if (!p.double) autres.push(p);
    });
    melanger(doubles); melanger(neuves); melanger(autres);
    // On intercale environ une phrase double toutes les quatre phrases.
    var res = [], i = 0;
    while (doubles.length || neuves.length) {
      if (doubles.length && (i % 4 === 0 || !neuves.length)) res.push(doubles.shift());
      else res.push(neuves.shift());
      i++;
    }
    file = res.concat(autres);
  }

  // ---------- 3. Travail ----------
  var NOMS_VARIETE = { zgh: "Tamazight standard", shi: "Tachelhit", tzm: "Tamazight Atlas central", rif: "Tarifit", kab: "Taqbaylit", shy: "Tachawit", taq: "Touareg", autre: "Autre variété" };
  function demarrerTravail() {
    var p = etat.profil;
    $("aff-tache").textContent = etat.tache === "fr2ber" ? "Français → Amazigh" : "Amazigh → Français";
    $("aff-variete").textContent = NOMS_VARIETE[p.variete] + " · " + (p.ecriture === "tfng" ? "Tifinagh" : "Latin");
    var fr2ber = etat.tache === "fr2ber";
    $("bloc-source-fr").hidden = !fr2ber;
    $("bloc-cible-fr").hidden = fr2ber;
    $("btn-passer").hidden = !fr2ber;
    $("btn-signaler").hidden = !fr2ber;
    $("lab-ber").textContent = fr2ber ? "Votre traduction en amazigh" : "Votre phrase en amazigh (écrite par vous)";
    $("saisie-ber").placeholder = p.ecriture === "tfng" ? "ⴰⵔⴰ ⵙ ⵜⴼⵉⵏⴰⵖ…" : "Aru s tlatinit…";
    $("saisie-ber").dir = "ltr";
    construireClavier();
    $("clavier").hidden = p.ecriture !== "tfng";
    $("btn-clavier").textContent = $("clavier").hidden ? "Afficher le clavier" : "Masquer le clavier";
    montrer("travail");
    if (fr2ber) {
      $("phrase-fr").textContent = "Chargement…";
      Promise.all([chargerPhrases(), chargerStats()]).then(function () { construireFile(); suivante(); })
        .catch(function () { erreur("Impossible de charger les phrases. Rechargez la page."); });
    } else { nouvelleSaisie(); }
  }

  function suivante() {
    courante = file.shift() || null;
    if (!courante) {
      $("phrase-fr").textContent = "Merci ! Vous avez traité toutes les phrases disponibles.";
      $("btn-envoyer").disabled = true; return;
    }
    $("phrase-fr").textContent = courante.fr;
    $("lien-source").href = "https://tatoeba.org/fr/sentences/show/" + courante.id.replace("tat-", "");
    $("auteur-source").textContent = courante.auteur;
    $("badge-double").hidden = !courante.double;
    nouvelleSaisie();
  }
  function nouvelleSaisie() {
    $("saisie-ber").value = ""; $("saisie-fr").value = ""; $("remarque").value = "";
    $("btn-envoyer").disabled = false;
    debut = Date.now();
    $("saisie-ber").focus();
  }
  function erreur(m) { $("err-travail").textContent = m; $("err-travail").hidden = false; $("ok-travail").hidden = true; }
  function succes(m) { $("ok-travail").textContent = m; $("ok-travail").hidden = false; $("err-travail").hidden = true; }

  function ecritureDetectee(s) {
    var tif = (s.match(/[\u2D30-\u2D7F]/g) || []).length;
    var lat = (s.match(/[A-Za-zÀ-ɏḀ-ỿɛɣƐƔ]/g) || []).length;
    if (tif && !lat) return "tfng";
    if (lat && !tif) return "latn";
    return tif || lat ? "mixte" : "aucune";
  }

  function verifier(ber, fr) {
    if (ber.length < 2) return "Écrivez la phrase en amazigh.";
    var ec = ecritureDetectee(ber), voulu = etat.profil.ecriture;
    if (ec !== voulu) return voulu === "tfng"
      ? "Votre profil indique le Tifinagh, mais le texte contient des lettres latines. Utilisez le clavier Tifinagh ou changez d'écriture dans votre profil."
      : "Votre profil indique l'écriture latine, mais le texte contient du Tifinagh. Changez d'écriture dans votre profil si besoin.";
    if (etat.tache === "fr2ber" && courante && ber.toLowerCase() === courante.fr.toLowerCase()) return "La traduction est identique à la phrase française.";
    if (etat.tache === "ber2fr") {
      if (fr.length < 2) return "Écrivez la traduction en français.";
      if (fr.toLowerCase() === ber.toLowerCase()) return "La traduction est identique à la phrase amazighe.";
    }
    return null;
  }

  function envoyer(type) {
    if (envoiEnCours) return;
    if (!urlOk()) { erreur("Le site n'est pas encore relié à Google Sheets (APPS_SCRIPT_URL dans config.js)."); return; }
    var ber = $("saisie-ber").value.trim().replace(/\s+/g, " ");
    var fr = $("saisie-fr").value.trim().replace(/\s+/g, " ");
    if (type === "traduction") { var m = verifier(ber, fr); if (m) { erreur(m); return; } }
    var p = etat.profil;
    var donnees = {
      cle: etat.cle || "",
      piege: $("site-web").value,
      type: type,                                   // traduction | signalement
      tache: etat.tache,                            // fr2ber | ber2fr
      id_contributeur: etat.id,
      pseudo: p.pseudo, variete: p.variete, ecriture: p.ecriture, niveau: p.niveau,
      region: p.region, formation: p.formation,
      id_phrase: etat.tache === "fr2ber" && courante ? courante.id : "",
      double: !!(etat.tache === "fr2ber" && courante && courante.double),
      francais: etat.tache === "fr2ber" && courante ? courante.fr : fr,
      amazigh: ber,
      ecriture_detectee: ber ? ecritureDetectee(ber) : "",
      theme: etat.tache === "ber2fr" ? $("theme").value : "",
      remarque: $("remarque").value.trim(),
      duree_s: Math.round((Date.now() - debut) / 1000),
      consentement: etat.consentement ? etat.consentement.version : ""
    };
    envoiEnCours = true; $("btn-envoyer").disabled = true;
    appel(donnees)
      .then(function (rep) {
        if (!rep.ok) {
          if (rep.code === "cle") { delete etat.cle; delete etat.courriel_masque; sauver(); }
          erreur(rep.message || "Envoi refusé."); $("btn-envoyer").disabled = false; return;
        }
        if (courante && etat.tache === "fr2ber") etat.faites.push(courante.id);
        if (type === "traduction") { etat.compteur++; $("compteur").textContent = etat.compteur; }
        sauver();
        succes(type === "traduction" ? "Merci, traduction enregistrée." : "Merci, phrase signalée.");
        if (etat.tache === "fr2ber") suivante(); else nouvelleSaisie();
      })
      .catch(function () { erreur("Échec de l'envoi. Vérifiez votre connexion et réessayez."); $("btn-envoyer").disabled = false; })
      .then(function () { envoiEnCours = false; });
  }

  $("btn-envoyer").addEventListener("click", function () { envoyer("traduction"); });
  $("btn-signaler").addEventListener("click", function () { envoyer("signalement"); });
  $("btn-passer").addEventListener("click", function () {
    if (courante) { file.push(courante); } // la phrase revient plus tard
    $("ok-travail").hidden = true; $("err-travail").hidden = true; suivante();
  });
  $("saisie-ber").addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) envoyer("traduction"); });

  // ---------- Démarrage ----------
  if (etat.consentement && etat.consentement.version === C.VERSION_CONSENTEMENT) {
    if (etat.profil && etat.tache) demarrerTravail(); else { remplirProfil(); montrer("profil"); }
  } else { montrer("consentement"); }
})();
