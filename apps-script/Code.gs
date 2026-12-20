/**
 * Apps Script du site de collecte amazigh–français.
 * Reçoit les envois du site (doPost), les écrit dans le Google Sheet,
 * renvoie le nombre de traductions par phrase (doGet ?action=stats),
 * et sauvegarde chaque jour une copie CSV dans Google Drive.
 *
 * Installation : voir GUIDE_DEPLOIEMENT.md.
 */

// Doit être identique à CONFIG.JETON dans config.js.
var JETON = "changez-moi-amazigh-2027";

// Limites anti-spam.
var MAX_PAR_MINUTE = 12;     // envois par contributeur et par minute
var MAX_PAR_JOUR = 400;      // envois par contributeur et par jour
var MAX_GLOBAL_MINUTE = 120; // envois de tous les contributeurs par minute
var DUREE_MIN_S = 2;         // en dessous, l'envoi est jugé automatique
var LONGUEUR_MAX = 400;

var DOSSIER_SAUVEGARDE = "Sauvegardes collecte amazigh";

var ENTETES = {
  "Traductions": ["horodatage", "id_contributeur", "pseudo", "tache", "variete", "ecriture",
    "ecriture_detectee", "niveau", "region", "formation", "id_phrase", "double", "francais",
    "amazigh", "theme", "remarque", "duree_s", "consentement", "licence", "statut"],
  "Signalements": ["horodatage", "id_contributeur", "id_phrase", "francais", "remarque"],
  "Rejets": ["horodatage", "id_contributeur", "motif", "extrait"]
};

/** À exécuter une fois à la main : crée les onglets et le déclencheur de sauvegarde. */
function installer() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(ENTETES).forEach(function (nom) {
    var f = ss.getSheetByName(nom) || ss.insertSheet(nom);
    if (f.getLastRow() === 0) {
      f.appendRow(ENTETES[nom]);
      f.setFrozenRows(1);
      f.getRange(1, 1, 1, ENTETES[nom].length).setFontWeight("bold");
    }
  });
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === "sauvegarderDansDrive") ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger("sauvegarderDansDrive").timeBased().everyDays(1).atHour(3).create();
  Logger.log("Installation terminée.");
}

function repondre(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function nettoyer(v, max) {
  v = (v === undefined || v === null) ? "" : String(v);
  v = v.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  // Empêche Sheets d'interpréter le texte comme une formule.
  if (/^[=+\-@]/.test(v)) v = "'" + v;
  return v.slice(0, max || 200);
}

function rejeter(id, motif, extrait) {
  try {
    SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Rejets")
      .appendRow([new Date(), nettoyer(id, 60), motif, nettoyer(extrait, 80)]);
  } catch (e) {}
  return repondre({ ok: false, message: messageRejet(motif) });
}

function messageRejet(motif) {
  return {
    jeton: "Envoi refusé.",
    debit: "Trop d'envois en peu de temps. Patientez une minute.",
    jour: "Limite quotidienne atteinte. Merci beaucoup, revenez demain !",
    vide: "Texte manquant.",
    ecriture: "L'écriture du texte ne correspond pas à votre profil.",
    format: "Envoi invalide."
  }[motif] || "Envoi refusé.";
}

/** Compte les envois avec le cache (fenêtre glissante approximative). */
function depasse(cle, max, secondes) {
  var cache = CacheService.getScriptCache();
  var n = Number(cache.get(cle) || 0) + 1;
  cache.put(cle, String(n), secondes);
  return n > max;
}

function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return repondre({ ok: false, message: "Envoi invalide." }); }

  var id = nettoyer(d.id_contributeur, 60);
  if (d.jeton !== JETON) return rejeter(id, "jeton", "");
  // Piège à robots : champ invisible rempli => on fait semblant d'accepter.
  if (d.piege) { rejeter(id, "piege", d.piege); return repondre({ ok: true }); }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return rejeter(id, "format", "id");
  if (["fr2ber", "ber2fr"].indexOf(d.tache) < 0) return rejeter(id, "format", "tache");
  if (["traduction", "signalement"].indexOf(d.type) < 0) return rejeter(id, "format", "type");

  if (depasse("g", MAX_GLOBAL_MINUTE, 60)) return repondre({ ok: false, message: messageRejet("debit") });
  if (depasse("m_" + id, MAX_PAR_MINUTE, 60)) return rejeter(id, "debit", "");
  if (depasse("j_" + id, MAX_PAR_JOUR, 21600)) return rejeter(id, "jour", "");

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (d.type === "signalement") {
      ss.getSheetByName("Signalements").appendRow([new Date(), id, nettoyer(d.id_phrase, 40),
        nettoyer(d.francais, LONGUEUR_MAX), nettoyer(d.remarque, 200)]);
      return repondre({ ok: true });
    }

    var amazigh = nettoyer(d.amazigh, LONGUEUR_MAX);
    var francais = nettoyer(d.francais, LONGUEUR_MAX);
    if (amazigh.length < 2 || francais.length < 2) return rejeter(id, "vide", amazigh);
    if (!d.variete || !d.niveau || ["tfng", "latn"].indexOf(d.ecriture) < 0) return rejeter(id, "format", "profil");

    var tif = (amazigh.match(/[\u2D30-\u2D7F]/g) || []).length;
    var lat = (amazigh.match(/[A-Za-z\u00C0-\u024F\u1E00-\u1EFF\u025B\u0263]/g) || []).length;
    var detectee = tif && !lat ? "tfng" : (lat && !tif ? "latn" : "mixte");
    if (detectee !== d.ecriture) return rejeter(id, "ecriture", amazigh);

    var duree = Number(d.duree_s) || 0;
    var statut = duree < DUREE_MIN_S ? "a_verifier_rapide" : "nouveau";

    ss.getSheetByName("Traductions").appendRow([
      new Date(), id, nettoyer(d.pseudo, 40), d.tache, nettoyer(d.variete, 10), nettoyer(d.ecriture, 6),
      detectee, nettoyer(d.niveau, 20), nettoyer(d.region, 60), nettoyer(d.formation, 20),
      nettoyer(d.id_phrase, 40), d.double ? "oui" : "non", francais, amazigh,
      nettoyer(d.theme, 40), nettoyer(d.remarque, 200), duree, nettoyer(d.consentement, 20),
      "CC BY 4.0", statut
    ]);

    if (d.tache === "fr2ber" && d.id_phrase) CacheService.getScriptCache().remove("stats");
    return repondre({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === "stats") {
    if (p.jeton !== JETON) return repondre({ ok: false });
    var cache = CacheService.getScriptCache();
    var enCache = cache.get("stats");
    if (enCache) return ContentService.createTextOutput(enCache).setMimeType(ContentService.MimeType.JSON);
    var comptes = compterTraductions();
    var txt = JSON.stringify({ ok: true, comptes: comptes });
    if (txt.length < 90000) cache.put("stats", txt, 120);
    return ContentService.createTextOutput(txt).setMimeType(ContentService.MimeType.JSON);
  }
  return repondre({ ok: true, service: "collecte amazigh-français" });
}

/** Compte les traductions fr→amazigh par phrase, à partir de l'onglet « Traductions ». */
function compterTraductions() {
  var f = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Traductions");
  var comptes = {}, n = f.getLastRow() - 1;
  if (n < 1) return comptes;
  var h = f.getRange(1, 1, 1, f.getLastColumn()).getValues()[0];
  var iTache = h.indexOf("tache") + 1, iPhrase = h.indexOf("id_phrase") + 1;
  var taches = f.getRange(2, iTache, n, 1).getValues();
  var ids = f.getRange(2, iPhrase, n, 1).getValues();
  for (var r = 0; r < n; r++) {
    var id = ids[r][0];
    if (taches[r][0] === "fr2ber" && id) comptes[id] = (comptes[id] || 0) + 1;
  }
  return comptes;
}

/** Copie chaque onglet en CSV dans un dossier Drive (déclencheur quotidien). */
function sauvegarderDansDrive() {
  var dossiers = DriveApp.getFoldersByName(DOSSIER_SAUVEGARDE);
  var dossier = dossiers.hasNext() ? dossiers.next() : DriveApp.createFolder(DOSSIER_SAUVEGARDE);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var date = Utilities.formatDate(new Date(), "Africa/Casablanca", "yyyy-MM-dd");
  ["Traductions", "Signalements"].forEach(function (nom) {
    var f = ss.getSheetByName(nom);
    if (!f) return;
    var csv = f.getDataRange().getDisplayValues().map(function (ligne) {
      return ligne.map(function (c) {
        c = String(c);
        return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c;
      }).join(",");
    }).join("\n");
    dossier.createFile(nom + "_" + date + ".csv", "\uFEFF" + csv, MimeType.CSV);
  });
}
