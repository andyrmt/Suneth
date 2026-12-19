/* =========================================
   PAGE « ÉOLIEN & IA »
   Textes dans les fichiers de langue (windAi).
   Ici : images, adresses, chiffres et identifiants.
========================================= */

const unsplash = (id, width = 1600) =>
    `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;

/* Wikimedia Commons */
const commons = (file, width = 1600) =>
    `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;

/* Portraits génériques pour les petites pastilles */
const portrait = (sex, number) =>
    `https://randomuser.me/api/portraits/${sex}/${number}.jpg`;


/* =========================================
   IMAGES PRINCIPALES WIND & AI
========================================= */

export const windImages = {

    /* 1. Hero : éolienne centrale, ciel bleu intense */
    hero:
        "https://images.pexels.com/photos/36772463/pexels-photo-36772463.jpeg?cs=srgb&dl=pexels-jan-van-der-wolf-11680885-36772463.jpg&fm=jpg",
    /* 2. About : équipe technique (conservée) */
    about:
        "https://images.pexels.com/photos/12956302/pexels-photo-12956302.jpeg?auto=compress&cs=tinysrgb&w=1600",

    /* 3. Weather : parc éolien (conservé) */
    weather: unsplash(
        "photo-1548337138-e87d889cc369",
        1000
    ),

    /* 4. VAWT : véritable éolienne à axe vertical */
    /* Wikimedia Commons — CC BY 4.0 */
    vawt: commons(
        "Vertical axis wind generator.jpg",
        1200
    ),

    /* 5. Maintenance : technicien spécialisé (conservé) */
    maintenance:
        "https://images.pexels.com/photos/12956303/pexels-photo-12956303.jpeg?auto=compress&cs=tinysrgb&w=1600",

    /* 6. Hidden cost of AI : centre de données */
    /* 6. Hidden cost of AI : centre de données */
    cost: "https://upload.wikimedia.org/wikipedia/commons/7/72/Wind_turbines_%2854091067773%29.jpg",

    /* 7. Empowering Sustainability : grand parc éolien */
    empower: unsplash(
        "photo-1466611653911-95081537e5b7",
        1200
    )
};


/* =========================================
   LISTE NUMÉROTÉE (01, 02, 03)
   Une image différente pour chaque accordéon.
========================================= */

export const windInsightImages = [

    /* 01 — L'IA qui lit le vent */
    /* Station météorologique et prévisions */
    "https://images.pexels.com/photos/29436201/pexels-photo-29436201/free-photo-of-weather-radar-station-in-field-under-clear-sky.jpeg?auto=compress&cs=tinysrgb&w=2400&h=1429&dpr=2",

    /* 02 — Énergie éolienne : électrifier le monde */
    /* Grand parc éolien */
    "https://images.pexels.com/photos/15268778/pexels-photo-15268778/free-photo-of-landscape-of-a-wind-farm.jpeg?auto=compress&cs=tinysrgb&w=2400&h=1429&dpr=2",

    /* 03 — Des parcs qui se surveillent eux-mêmes */
    /* Drone inspectant une pale d'éolienne */
    "https://images.squarespace-cdn.com/content/v1/57486c0a22482ed117399b4a/1473414309019-LPT4MYIRAYO02UGC3U0H/Drohne%2BRotorblatt%2BInspektion%2BHELJO%2BWindkraftwerk%2BInspektion.jpeg?format=2500w"
];


/* =========================================
   AVATARS DU TABLEAU DE BORD
========================================= */

/* [0] = personne connectée
   [1] à [3] = groupe « +5 »
*/

export const windAvatars = [
    portrait("men", 32),
    portrait("women", 44),
    portrait("men", 12),
    portrait("women", 21)
];


/* =========================================
   AVATARS SECTION « MISSION »
========================================= */

export const windMissionAvatars = [
    portrait("men", 52),
    portrait("women", 68),
    portrait("men", 75)
];


/* Carte « personne » de la section IA */
export const windPersonAvatar =
    portrait("men", 46);


/* =========================================
   AVATARS BLOC FINAL
========================================= */

export const windFinalAvatars = [
    portrait("women", 33),
    portrait("men", 18),
    portrait("women", 57)
];


/* =========================================
   SLIDER DES AVIS EN BAS DE PAGE

   01 : Responsable de site
   02 : Chef de projet
   03 : Ingénieur
   04 : Directrice technique

   Portraits professionnels en costume,
   blazer ou chemise.
========================================= */

export const windReviewImages = [

    /* 01 — Responsable de site */
    "https://images.pexels.com/photos/29995581/pexels-photo-29995581/free-photo-of-professional-businessman-in-a-formal-suit-portrait.jpeg?auto=compress&dpr=1&h=750&w=1260",

    /* 02 — Chef de projet */
    "https://images.pexels.com/photos/17577102/pexels-photo-17577102/free-photo-of-elegant-businesswoman-in-blue-blazer.jpeg?auto=compress&dpr=1&h=750&w=1260",

    /* 03 — Ingénieur */
    "https://images.pexels.com/photos/33844626/pexels-photo-33844626/free-photo-of-professional-portrait-of-a-young-man-in-suit.jpeg?auto=compress&dpr=1&h=750&w=1260",

    /* 04 — Directrice technique */
    "https://images.pexels.com/photos/37079370/pexels-photo-37079370/free-photo-of-confident-businesswoman-in-dark-blazer-portrait.jpeg?auto=compress&dpr=1&h=750&w=1260"
];

/* Notes des avis */
export const windReviewRatings = [
    4.5,
    5,
    4.5,
    5
];


/* =========================================
   CLIENTS
========================================= */

export const WIND_CUSTOMERS = "12M+";


/* =========================================
   ADRESSES DES BOUTONS
========================================= */

export const WIND_LINKS = {
    start: "/devis?type=eolien-ia",
    stories: "/blog",
    learn: "/services",
    reel: "/demarrer",
    demo: "/#contact",
    discover: "/eolien-ia/decouvrir"
};


/* =========================================
   PARTENAIRES
========================================= */

export const windPartners = [
    { name: "Circooles", icon: "circles" },
    { name: "Quotient", icon: "search" },
    { name: "Hourglass", icon: "hourglass" },
    { name: "Command+R", icon: "command" },
    { name: "Catalog", icon: "catalog" },
    { name: "Layers", icon: "layers" },
    { name: "Circooles", icon: "circles" },
    { name: "Quotient", icon: "search" }
];


/* =========================================
   TABLEAU DE BORD ÉNERGÉTIQUE
========================================= */

export const windChart = {

    daily: [
        { up: 38, down: 20 },
        { up: 52, down: 34 },
        { up: 44, down: 28 },
        { up: 62, down: 40 },
        { up: 70, down: 46 },
        { up: 58, down: 30 },
        { up: 76, down: 52 },
        { up: 64, down: 36 },
        { up: 48, down: 26 },
        { up: 56, down: 38 }
    ],

    weekly: [
        { up: 46, down: 30 },
        { up: 58, down: 38 },
        { up: 66, down: 44 },
        { up: 54, down: 36 },
        { up: 72, down: 50 },
        { up: 60, down: 34 },
        { up: 80, down: 56 },
        { up: 68, down: 40 },
        { up: 52, down: 30 },
        { up: 62, down: 42 }
    ],

    monthly: [
        { up: 34, down: 56 },
        { up: 52, down: 30 },
        { up: 40, down: 66 },
        { up: 70, down: 38 },
        { up: 58, down: 72 },
        { up: 80, down: 44 },
        { up: 46, down: 60 },
        { up: 66, down: 34 },
        { up: 54, down: 48 },
        { up: 74, down: 40 }
    ]
};


/* Valeurs affichées dans l'infobulle (kWh) */

export const WIND_CHART_VALUES = [
    8420,
    9815,
    7960,
    11230,
    12342,
    10480,
    13190,
    11870,
    9340,
    10950
];


/* =========================================
   BILAN ÉNERGÉTIQUE
========================================= */

export const windBalance = {
    produced: 4.5,
    consumed: 2.8,
    estimate: 6.7,
    net: 3.2
};


/* =========================================
   PANNEAUX / CAPACITÉ
========================================= */

export const windPanels = [
    { id: "xavier", capacity: 600 },
    { id: "dayo", capacity: 600 },
    { id: "garden", capacity: 600 },
    { id: "total", capacity: 600 }
];

export const WIND_SOLAR_TOTAL = "64";


/* =========================================
   SECTIONS « IA »
========================================= */

/* Icônes des 6 cartes de fonctionnalités */

export const windAiFeatureIcons = [
    "gear",
    "chart",
    "calendar",
    "wind",
    "doc",
    "bell"
];


/* =========================================
   SCHÉMA « COLLABORATION »
========================================= */

export const windAiOrbit = [
    { icon: "wind", x: 50, y: 6 },
    { icon: "cloud", x: 86, y: 26 },
    { icon: "bolt", x: 86, y: 74 },
    { icon: "users", x: 50, y: 94 },
    { icon: "gear", x: 14, y: 74 },
    { icon: "chart", x: 14, y: 26 }
];


/* =========================================
   MINI GRAPHIQUE DE PRÉVISION
========================================= */

export const windAiForecast = {
    bars: [34, 18, 100, 52, 66],
    highlight: 2,
    badge: "+9",
    progress: 35
};


/* =========================================
   OUTILS CONNECTÉS
========================================= */

export const windAiTools = [
    "monitor",
    "cloud",
    "calendar",
    "mail",
    "phone",
    "folder",
    "table",
    "signal",
    "code"
];


/* =========================================
   OFFRES ET TARIFS
========================================= */

export const windAiPlans = [
    { id: "starter", price: 29, popular: false },
    { id: "growth", price: 99, popular: true },
    { id: "enterprise", price: 180, popular: false }
];


/* =========================================
   EN-TÊTE « SOLEIL »
   Arc, repères horaires et courbe.
========================================= */

export const windSunMarks = [
    { time: "06:00", x: 9, y: 65 },
    { time: "09:00", x: 21, y: 24 },
    { time: "12:00", x: 50, y: 10 },
    { time: "15:00", x: 78, y: 22 },
    { time: "18:00", x: 91, y: 65 }
];


/* Position du soleil et heure affichée */

export const windSun = {
    x: 38.6,
    y: 11.4,
    time: "11:42"
};


/* Petite courbe de la carte « en direct » */

export const windSparkline =
    "0,22 10,17 20,20 30,11 40,15 50,7 60,13 70,5 80,10 90,3 100,6";


/* =========================================
   GRAPHIQUE « COÛT CACHÉ DE L'IA »
   Courbes illustratives, pas des mesures réelles.
========================================= */

/* Demande d'énergie de l'IA */

export const windCostAi = [
    [75, 256],
    [97, 249],
    [130, 247],
    [154, 245],
    [190, 232],
    [222, 227],
    [254, 210],
    [279, 192],
    [306, 175],
    [337, 138],
    [368, 117]
];


/* Prolongement en pointillés */

export const windCostAiForecast = [
    [368, 117],
    [390, 103],
    [431, 103],
    [454, 90],
    [474, 87],
    [499, 70]
];


/* Infrastructure alimentée par les énergies renouvelables */

export const windCostRenewable = [
    [75, 302],
    [104, 296],
    [142, 295],
    [176, 287],
    [201, 285],
    [219, 270],
    [239, 263],
    [274, 266],
    [306, 243],
    [334, 247],
    [359, 238],
    [382, 239],
    [412, 225],
    [439, 221],
    [456, 207],
    [474, 190],
    [499, 162]
];


/* Repères des années */

export const windCostYears = [
    { label: "2021", x: 99 },
    { label: "2022", x: 162 },
    { label: "2023", x: 225 },
    { label: "2024", x: 288 },
    { label: "2025", x: 351 },
    { label: "2026", x: 414 },
    { label: "2027", x: 476 }
];

export const windCostTicks = [
    "100K",
    "80K",
    "60K",
    "40K",
    "20K",
    "0"
];


/* =========================================
   GRAPHIQUE « COÛT CACHÉ DE L'IA »
   Chiffres illustratifs, pas des mesures réelles.
========================================= */

export const windCost = {

    xStart: 2021,
    xEnd: 2027.5,
    start: 2021,
    step: 0.5,
    max: 100,

    ticks: [
        0,
        20,
        40,
        60,
        80,
        100
    ],

    years: [
        2021,
        2022,
        2023,
        2024,
        2025,
        2026,
        2027
    ],

    ai: [
        30, 31, 32, 33, 36, 38, 42,
        50, 58, 67, 72, 78, 79, 86
    ],

    renewable: [
        16, 17, 17, 19, 20, 20, 27,
        26, 25, 34, 33, 39, 41, 46
    ],

    dot: 9
};


/* =========================================
   CHIFFRES CLÉS — SECTION MISSION
========================================= */

export const windStats = [
    {
        icon: "bolt",
        to: 12.4,
        decimals: 1,
        suffix: "",
        unit: "TWh",
        dark: false
    },
    {
        icon: "wind",
        to: 1250,
        decimals: 0,
        suffix: "+",
        unit: "",
        dark: true
    },
    {
        icon: "target",
        to: 92,
        decimals: 0,
        suffix: "%",
        unit: "",
        dark: false
    },
    {
        icon: "leaf",
        to: 480,
        decimals: 0,
        suffix: "K",
        unit: "t",
        dark: false
    }
];


/* =========================================
   SOLUTIONS
   Cartes « L'IA au service de chaque éolienne »
========================================= */

export const windSolutions = [
    { icon: "gear", dark: false },
    { icon: "chart", dark: true },
    { icon: "wind", dark: false },
    { icon: "target", dark: false }
];


/* =========================================
   PAGE « DÉCOUVRIR SUNETH AI »
   Textes dans les fichiers de langue (windAi.discover).
   Ici : images, icônes et identifiants.
========================================= */

/* Petites photos des avis (aucune n'est utilisée ailleurs sur la page) */
export const discoverAvatars = [
    portrait("women", 15),
    portrait("men", 22),
    portrait("women", 29),
    portrait("men", 41),
    portrait("women", 63)
];

/* Grande carte image au centre des avis */
export const discoverImage = windImages.empower;

/* Icônes des 3 cartes de chiffres de la fenêtre d'application */
export const discoverStatIcons = ["bolt", "leaf", "wind"];

/* Icônes des 3 colonnes sous la grille de fonctions */
export const discoverStripIcons = ["panel", "bolt", "monitor"];

/* « Conçu pour » : petites pastilles */
export const discoverDesignedIcons = ["panel", "wind", "bolt"];