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
  var stats = {}, file = [], courante = null, debut = 0, envoiEnCours = false;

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
    ["consentement", "profil", "travail", "mes"].forEach(function (n) { $("ecran-" + n).hidden = n !== nom; });
    $("btn-profil").hidden = nom === "consentement";
    $("btn-mes").hidden = nom === "consentement";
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
  // Construit un clavier (Tifinagh ou latin) qui écrit dans le champ « cible ».
  function remplirClavier(k, ecriture, cible) {
    k.innerHTML = "";
    (ecriture === "latn" ? LAT : TIF).forEach(function (l) { k.appendChild(touche(l, l, false, cible)); });
    k.appendChild(touche("espace", " ", true, cible));
    k.appendChild(touche("⌫ effacer", null, true, cible));
  }
  function construireClavier() { remplirClavier($("clavier"), etat.profil && etat.profil.ecriture, $("saisie-ber")); }
  function touche(lib, val, large, cible) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "touche" + (large ? " large" : ""); b.textContent = lib;
    b.addEventListener("mousedown", function (e) { e.preventDefault(); }); // garder le curseur
    b.addEventListener("click", function () { inserer(cible, val); });
    return b;
  }
  function inserer(t, val) {
    var d = t.selectionStart, f = t.selectionEnd;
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
  var SOURCES = { fr2ber: "data/phrases.json", mot: "data/mots.json" };
  var listes = {};
  function chargerListe(tache) {
    if (listes[tache]) return Promise.resolve();
    return fetch(SOURCES[tache]).then(function (r) { return r.json(); }).then(function (d) { listes[tache] = d; });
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

  // Priorité : éléments « doubles » pas encore assez traduits, puis éléments jamais traduits,
  // puis le reste. Les éléments déjà faits par ce navigateur sont exclus.
  function construireFile(liste) {
    var faites = new Set(etat.faites), cible = C.CIBLE_DOUBLE || 3;
    var doubles = [], neuves = [], autres = [];
    liste.forEach(function (p) {
      if (faites.has(p.id)) return;
      var n = stats[p.id] || 0;
      if (p.double && n < cible) doubles.push(p);
      else if (n === 0) neuves.push(p);
      else if (!p.double) autres.push(p);
    });
    melanger(doubles); melanger(neuves); melanger(autres);
    // On intercale environ un élément double sur quatre.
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
  var NOMS_TACHE = { fr2ber: "Phrases proposées", mot: "Mots proposés", fr_libre: "Ma phrase française → amazigh", ber2fr: "Ma phrase amazighe → français" };
  function proposee() { return etat.tache === "fr2ber" || etat.tache === "mot"; }

  function demarrerTravail() {
    var p = etat.profil, t = etat.tache, prop = proposee();
    $("aff-tache").textContent = NOMS_TACHE[t];
    $("aff-variete").textContent = NOMS_VARIETE[p.variete] + " · " + (p.ecriture === "tfng" ? "Tifinagh" : "Latin");
    $("bloc-source-fr").hidden = !prop;
    $("bloc-cible-fr").hidden = prop;
    // Phrase française libre : le champ français passe avant le champ amazigh.
    var carte = $("lab-ber").parentNode;
    if (t === "fr_libre") carte.insertBefore($("bloc-cible-fr"), $("lab-ber"));
    else carte.insertBefore($("bloc-cible-fr"), $("remarque").previousElementSibling.previousElementSibling);
    $("lab-fr").textContent = t === "fr_libre" ? "Votre phrase en français (écrite par vous)" : "Traduction en français";
    $("btn-passer").hidden = !prop;
    $("btn-signaler").hidden = !prop;
    $("btn-passer").textContent = t === "mot" ? "Autre mot" : "Autre phrase";
    $("btn-signaler").textContent = t === "mot" ? "Mot à signaler" : "Phrase à signaler";
    $("lab-source").textContent = t === "mot" ? "Mot français" : "Phrase française";
    $("credit-source").hidden = t === "mot";
    $("lab-ber").textContent = t === "mot" ? "Le mot en amazigh" : (t === "ber2fr" ? "Votre phrase en amazigh (écrite par vous)" : "Votre traduction en amazigh");
    $("saisie-ber").rows = t === "mot" ? 1 : 3;
    $("saisie-ber").placeholder = p.ecriture === "tfng" ? "ⴰⵔⴰ ⵙ ⵜⴼⵉⵏⴰⵖ…" : "Aru s tlatinit…";
    construireClavier();
    $("clavier").hidden = p.ecriture !== "tfng";
    $("btn-clavier").textContent = $("clavier").hidden ? "Afficher le clavier" : "Masquer le clavier";
    $("ok-travail").hidden = true; $("err-travail").hidden = true;
    montrer("travail");
    if (prop) {
      $("phrase-fr").textContent = "Chargement…"; $("btn-envoyer").disabled = true;
      Promise.all([chargerListe(t), chargerStats()]).then(function () { construireFile(listes[t]); suivante(); })
        .catch(function () { erreur("Impossible de charger la liste. Rechargez la page."); });
    } else { courante = null; nouvelleSaisie(); }
  }

  function suivante() {
    courante = file.shift() || null;
    if (!courante) {
      $("phrase-fr").textContent = "Merci ! Vous avez traité tous les éléments disponibles.";
      $("btn-envoyer").disabled = true; return;
    }
    $("phrase-fr").textContent = courante.fr;
    if (etat.tache === "fr2ber") {
      $("lien-source").href = "https://tatoeba.org/fr/sentences/show/" + courante.id.replace("tat-", "");
      $("auteur-source").textContent = courante.auteur;
    }
    $("badge-cat").hidden = !courante.categorie;
    $("badge-cat").textContent = courante.categorie || "";
    $("badge-double").hidden = !courante.double;
    nouvelleSaisie();
  }
  function nouvelleSaisie() {
    $("saisie-ber").value = ""; $("saisie-fr").value = ""; $("remarque").value = "";
    $("btn-envoyer").disabled = false;
    debut = Date.now();
    (etat.tache === "fr_libre" ? $("saisie-fr") : $("saisie-ber")).focus();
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

  // Contrôles communs à l'envoi et à la modification.
  function verifierCouple(tache, ber, fr, ecriture) {
    var min = tache === "mot" ? 1 : 2;
    if (ber.length < min) return tache === "mot" ? "Écrivez le mot en amazigh." : "Écrivez la phrase en amazigh.";
    if (ecritureDetectee(ber) !== ecriture) return ecriture === "tfng"
      ? "L'écriture choisie est le Tifinagh, mais le texte contient des lettres latines. Utilisez le clavier Tifinagh ou changez d'écriture dans votre profil."
      : "L'écriture choisie est l'écriture latine, mais le texte contient du Tifinagh. Changez d'écriture dans votre profil si besoin.";
    if (fr.length < min) return "Écrivez le texte en français.";
    if (/[\u2D30-\u2D7F]/.test(fr)) return "Le texte français contient des lettres Tifinagh.";
    if (fr.toLowerCase() === ber.toLowerCase()) return "Le texte amazigh est identique au texte français.";
    return null;
  }

  function envoyer(type) {
    if (envoiEnCours) return;
    if (!urlOk()) { erreur("Le site n'est pas encore relié à Google Sheets (APPS_SCRIPT_URL dans config.js)."); return; }
    var prop = proposee();
    var ber = $("saisie-ber").value.trim().replace(/\s+/g, " ");
    var fr = prop && courante ? courante.fr : $("saisie-fr").value.trim().replace(/\s+/g, " ");
    if (type === "traduction") { var m = verifierCouple(etat.tache, ber, fr, etat.profil.ecriture); if (m) { erreur(m); return; } }
    var p = etat.profil;
    var donnees = {
      cle: etat.cle || "",
      piege: $("site-web").value,
      type: type,                                   // traduction | signalement
      tache: etat.tache,                            // fr2ber | mot | fr_libre | ber2fr
      id_contributeur: etat.id,
      pseudo: p.pseudo, variete: p.variete, ecriture: p.ecriture, niveau: p.niveau,
      region: p.region, formation: p.formation,
      id_phrase: prop && courante ? courante.id : "",
      double: !!(prop && courante && courante.double),
      francais: fr,
      amazigh: ber,
      theme: prop ? "" : $("theme").value,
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
        if (courante && prop) etat.faites.push(courante.id);
        if (type === "traduction") { etat.compteur++; $("compteur").textContent = etat.compteur; }
        sauver();
        succes(type === "traduction" ? "Merci, traduction enregistrée." : "Merci, c'est signalé.");
        if (prop) suivante(); else nouvelleSaisie();
      })
      .catch(function () { erreur("Échec de l'envoi. Vérifiez votre connexion et réessayez."); $("btn-envoyer").disabled = false; })
      .then(function () { envoiEnCours = false; });
  }

  $("btn-envoyer").addEventListener("click", function () { envoyer("traduction"); });
  $("btn-signaler").addEventListener("click", function () { envoyer("signalement"); });
  $("btn-passer").addEventListener("click", function () {
    if (courante) { file.push(courante); } // l'élément revient plus tard
    $("ok-travail").hidden = true; $("err-travail").hidden = true; suivante();
  });
  $("saisie-ber").addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) envoyer("traduction"); });

  // ---------- 4. Mes contributions ----------
  function msgMes(m, ok) {
    $("err-mes").hidden = !!ok || !m; $("ok-mes").hidden = !ok;
    $(ok ? "ok-mes" : "err-mes").textContent = m || "";
  }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }

  function ouvrirMes() {
    montrer("mes"); msgMes("");
    var liste = $("liste-mes"); liste.innerHTML = "";
    if (!urlOk()) { msgMes("Le site n'est pas encore relié à Google Sheets."); return; }
    liste.appendChild(el("p", "petit", "Chargement…"));
    appel({ action: "mesEnvois", id_contributeur: etat.id, cle: etat.cle || "" }).then(function (r) {
      liste.innerHTML = "";
      if (!r.ok) {
        if (r.code === "cle") { delete etat.cle; delete etat.courriel_masque; sauver(); }
        msgMes(r.message || "Impossible de charger vos contributions."); return;
      }
      if (!r.envois.length) { liste.appendChild(el("p", "petit", "Vous n'avez encore rien envoyé depuis cet identifiant.")); return; }
      r.envois.forEach(function (e) { liste.appendChild(carteEnvoi(e)); });
    }).catch(function () { liste.innerHTML = ""; msgMes("Échec du chargement. Vérifiez votre connexion."); });
  }

  function carteEnvoi(e) {
    var c = el("div", "envoi");
    var date = new Date(e.date);
    c.appendChild(el("div", "meta", (NOMS_TACHE[e.tache] || e.tache) + " · " + (NOMS_VARIETE[e.variete] || e.variete) + " · " +
      (isNaN(date) ? "" : date.toLocaleDateString("fr-FR")) + (e.modifie ? " · modifié" : "")));
    var vue = el("div");
    vue.appendChild(el("p", "fr", e.francais));
    vue.appendChild(el("p", "ber", e.amazigh));
    if (e.remarque) vue.appendChild(el("p", "petit", "Remarque : " + e.remarque));
    var act = el("div", "actions");
    var bMod = el("button", "secondaire", "Modifier"), bSup = el("button", "secondaire discret", "Supprimer");
    act.appendChild(bMod); act.appendChild(bSup); vue.appendChild(act);
    c.appendChild(vue);

    var edition = el("div"); edition.hidden = true;
    var libre = e.tache === "fr_libre" || e.tache === "ber2fr";
    var tFr = el("textarea"); tFr.rows = 2; tFr.maxLength = 400; tFr.value = e.francais;
    var tBer = el("textarea"); tBer.rows = 2; tBer.maxLength = 400; tBer.value = e.amazigh; tBer.spellcheck = false;
    var tRem = el("input"); tRem.maxLength = 200; tRem.value = e.remarque || ""; tRem.placeholder = "Remarque (facultatif)";
    if (libre) { edition.appendChild(el("label", "etiquette", "Français")); edition.appendChild(tFr); }
    else edition.appendChild(el("p", "fr", e.francais));
    edition.appendChild(el("label", "etiquette", "Amazigh")); edition.appendChild(tBer);
    var kb = el("div", "clavier"); remplirClavier(kb, e.ecriture, tBer); edition.appendChild(kb);
    edition.appendChild(el("label", "etiquette", "Remarque")); edition.appendChild(tRem);
    var act2 = el("div", "actions");
    var bOk = el("button", "principal", "Enregistrer"), bAnn = el("button", "secondaire", "Annuler");
    act2.appendChild(bOk); act2.appendChild(bAnn); edition.appendChild(act2);
    c.appendChild(edition);

    bMod.addEventListener("click", function () { vue.hidden = true; edition.hidden = false; tBer.focus(); });
    bAnn.addEventListener("click", function () { vue.hidden = false; edition.hidden = true; });
    bOk.addEventListener("click", function () {
      var ber = tBer.value.trim().replace(/\s+/g, " "), fr = libre ? tFr.value.trim().replace(/\s+/g, " ") : e.francais;
      var m = verifierCouple(e.tache, ber, fr, e.ecriture); if (m) { msgMes(m); return; }
      bOk.disabled = true;
      appel({ action: "modifier", id_contributeur: etat.id, cle: etat.cle || "", id_envoi: e.id_envoi, amazigh: ber, francais: fr, remarque: tRem.value.trim() })
        .then(function (r) {
          if (!r.ok) { msgMes(r.message || "Modification refusée."); return; }
          msgMes("Modification enregistrée.", true); ouvrirMes();
        }).catch(function () { msgMes("Échec de l'envoi. Vérifiez votre connexion."); })
        .then(function () { bOk.disabled = false; });
    });
    // Suppression en deux temps, sans fenêtre de confirmation du navigateur.
    bSup.addEventListener("click", function () {
      if (bSup.dataset.confirme !== "1") { bSup.dataset.confirme = "1"; bSup.textContent = "Confirmer la suppression"; return; }
      bSup.disabled = true;
      appel({ action: "supprimer", id_contributeur: etat.id, cle: etat.cle || "", id_envoi: e.id_envoi })
        .then(function (r) {
          if (!r.ok) { msgMes(r.message || "Suppression refusée."); bSup.disabled = false; return; }
          msgMes("Envoi supprimé.", true); c.remove();
          if (etat.compteur > 0) { etat.compteur--; sauver(); $("compteur").textContent = etat.compteur; }
        }).catch(function () { msgMes("Échec de l'envoi. Vérifiez votre connexion."); bSup.disabled = false; });
    });
    return c;
  }
  $("btn-mes").addEventListener("click", ouvrirMes);
  $("btn-retour").addEventListener("click", function () {
    if (etat.profil && etat.tache) demarrerTravail(); else { remplirProfil(); montrer("profil"); }
  });

  // ---------- Démarrage ----------
  if (etat.consentement && etat.consentement.version === C.VERSION_CONSENTEMENT) {
    if (etat.profil && etat.tache) demarrerTravail(); else { remplirProfil(); montrer("profil"); }
  } else { montrer("consentement"); }
})();
