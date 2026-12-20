// ============================================================
//  Configuration du site de collecte (à modifier au déploiement)
// ============================================================
window.CONFIG = {
  // URL de l'application Web Apps Script (se termine par /exec).
  // Voir GUIDE_DEPLOIEMENT.md, étape 3.
  APPS_SCRIPT_URL: "https://script.googleusercontent.com/macros/echo?user_content_key=AYwcFuqmAPcQv8Q2TbqP6gtnYDAMEuvyLKVJUa0fnuTfXB-j_LYiSs8HyNmOOiQ2UiBcQ1mJM3ARODcbcjiGr9FDgMYWsAGz0ZSzSwLFwL8pDF4AcmOGCtouPSEWlG8jGIAISOlrYW8leJDPSyk7yxicQJbWv_wIW9DrhbrccIFrXeWvMpD3kcbcpmLQpCuzT5Jsx6-NCGMMM2Qux-VZiyWjcMCa4-oMiPmtmmsAdsOdc_cne4IQgNau6WhZBFJdO4_LpArQeZ3zATmkEyqF8F8&lib=MCoNjuMGGlzFr4iB6Fwu48GpAIjyZx7EE",

  // Jeton partagé : doit être identique à JETON dans Code.gs.
  // Il bloque les robots génériques, pas un attaquant motivé.
  JETON: "ait-amerubassu",

  // Nombre de traductions visées pour les phrases « doubles »
  // (servent à mesurer l'accord entre contributeurs).
  CIBLE_DOUBLE: 3,

  // Version du texte de consentement (enregistrée avec chaque envoi).
  VERSION_CONSENTEMENT: "v1-2026-12",

  // Contact affiché sur le site.
  CONTACT: "jbrane.abrouch@uit.ac.ma"
};
