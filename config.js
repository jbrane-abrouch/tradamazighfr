// ============================================================
//  Configuration du site de collecte (à modifier au déploiement)
// ============================================================
window.CONFIG = {
  // URL de l'application Web Apps Script (se termine par /exec).
  // Voir GUIDE_DEPLOIEMENT.md, étape 3.
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbyEI3RKpmKDEJk3ajnkMWA9MgIBkA-X4A_1r48-QXoSeUOHl7NVWJAtw_7jaOyKgQ/exec",

  // Jeton partagé : doit être identique à JETON dans Code.gs.
  // Il bloque les robots génériques, pas un attaquant motivé.
  JETON: "ait-amerubassu",

  // Nombre de traductions visées pour les phrases « doubles »
  // (servent à mesurer l'accord entre contributeurs).
  CIBLE_DOUBLE: 3,

  // Version du texte de consentement (enregistrée avec chaque envoi).
  VERSION_CONSENTEMENT: "v2-2026-12",

  // Contact affiché sur le site.
  CONTACT: "jbrane.abrouch@uit.ac.ma"
};
