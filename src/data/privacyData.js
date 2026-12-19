/* Page « Politique de confidentialité » (/confidentialite)
   Les textes sont dans les fichiers de langue (clés "privacy.*").
   Ici : date, adresse e-mail et ordre des rubriques. */

/* Date de dernière mise à jour (AAAA-MM-JJ) */
export const PRIVACY_UPDATED = "2026-12-11";

/* Adresse e-mail de contact pour les données personnelles.
   À créer chez votre hébergeur de messagerie si elle n'existe pas encore. */
export const PRIVACY_EMAIL = "privacy@suneth-energy.com";

/* Chaque identifiant correspond à "privacy.sections.<id>" dans les fichiers de langue */
export const PRIVACY_SECTIONS = [
    "intro",
    "collect",
    "use",
    "legal",
    "share",
    "retention",
    "security",
    "cookies",
    "rights",
    "thirdparty",
    "transfers",
    "children",
    "changes",
    "contact"
];

/* Les 4 cartes « en un coup d'œil » : "section" = rubrique vers laquelle elles renvoient */
export const PRIVACY_SUMMARY = [
    { id: "protection", section: "use", icon: "shield" },
    { id: "security", section: "security", icon: "lock" },
    { id: "rights", section: "rights", icon: "user" },
    { id: "cookies", section: "cookies", icon: "cookie" }
];
