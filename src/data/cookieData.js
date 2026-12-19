/* Page « Politique des cookies » (/cookies)
   Les textes sont dans les fichiers de langue (clés "cookiePolicy.*").
   Ici : date et liste des cookies réellement utilisés par le site.
   Si vous ajoutez un cookie ou un outil (statistiques, publicité…),
   ajoutez-le ici ET sa description dans les trois fichiers de langue
   (cookiePolicy.table.rows.<id>). */

/* Date de dernière mise à jour (AAAA-MM-JJ) */
export const COOKIE_UPDATED = "2026-12-11";

/* Les 4 catégories : "used" = false si le site n'utilise encore rien dans cette catégorie */
export const COOKIE_TYPES = [
    { id: "necessary", used: true },
    { id: "functional", used: true },
    { id: "analytics", used: false },
    { id: "marketing", used: false }
];

/* Tableau : id = clé dans "cookiePolicy.table.rows.<id>",
   duration = clé dans "cookiePolicy.table.durations" */
export const COOKIE_ROWS = [
    { id: "cart", name: "suneth-cart", type: "necessary", duration: "untilCleared" },
    { id: "auth", name: "firebase:authUser… (Firebase)", type: "necessary", duration: "untilSignOut" },
    { id: "consent", name: "suneth-cookie-consent", type: "necessary", duration: "untilCleared" },
    { id: "audience", name: "suneth-audience", type: "functional", duration: "untilCleared" },
    { id: "lang", name: "suneth-lang", type: "functional", duration: "untilCleared" }
];
