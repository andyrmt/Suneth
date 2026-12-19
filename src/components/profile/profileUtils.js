import { useCallback, useEffect, useRef, useState } from "react";

/* Sections du profil : l'identifiant sert aussi d'ancre (/profil#projet) */
export const TABS = [
    "apercu",
    "profil",
    "projet",
    "commandes",
    "adresses",
    "notifications",
    "securite",
    "parametres",
];

/* Clé de traduction du libellé de chaque section */
export const TAB_LABELS = {
    apercu: "overview",
    profil: "profile",
    projet: "project",
    commandes: "orders",
    adresses: "addresses",
    notifications: "notifications",
    securite: "security",
    parametres: "settings",
};

export const MAX_ADDRESSES = 5;
export const MAX_QUOTES = 20;
const MAX_ACTIVITY = 10;

/* Réglages par défaut */
export const DEFAULT_NOTIFICATIONS = {
    quotes: true,
    maintenance: true,
    news: false,
    offers: false,
    email: true,
    sms: false,
    frequency: "weekly",
};

export const DEFAULT_PREFERENCES = {
    contactMethod: "email",
    contactTime: "anytime",
    shareProject: true,
};

export const EMPTY_PROJECT = {
    housing: "",
    ownership: "",
    roofType: "",
    roofArea: "",
    orientation: "",
    monthlyBill: "",
    consumption: "",
    goals: [],
    budget: "",
    timeline: "",
};

/* ----- Outils généraux ----- */

export function makeId() {
    return (
        window.crypto?.randomUUID?.() ??
        `id-${Date.now()}-${Math.random().toString(16).slice(2)}`
    );
}

export function getInitials(name, email) {
    const source = (name || email || "?").trim();

    return source
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")
        .toUpperCase();
}

export function formatDate(value, lang, options) {
    if (!value) return "";

    try {
        return new Intl.DateTimeFormat(
            lang,
            options || { day: "numeric", month: "long", year: "numeric" }
        ).format(new Date(value));
    } catch {
        return "";
    }
}

export function formatNumber(value, lang) {
    return new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(value);
}

export function formatPrice(value, lang) {
    return new Intl.NumberFormat(lang, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value);
}

export function formatMoney(value, lang) {
    return new Intl.NumberFormat(lang, {
        style: "currency",
        currency: "EUR",
        maximumFractionDigits: 0,
    }).format(value);
}

/* Message « enregistré » qui disparaît tout seul */
export function useSaved(delay = 3500) {
    const [saved, setSaved] = useState(false);
    const timer = useRef(null);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    const flash = useCallback(() => {
        setSaved(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setSaved(false), delay);
    }, [delay]);

    const clear = useCallback(() => {
        window.clearTimeout(timer.current);
        setSaved(false);
    }, []);

    return [saved, flash, clear];
}

/* Ajoute une ligne à l'activité récente (les 10 dernières sont gardées) */
export function withActivity(user, type, patch = {}) {
    const entry = { id: makeId(), type, at: new Date().toISOString() };

    return {
        ...patch,
        activity: [entry, ...(user.activity || [])].slice(0, MAX_ACTIVITY),
    };
}

export function formatAddress(address) {
    if (!address) return "";

    const city = [address.zip, address.city].filter(Boolean).join(" ");

    return [address.street, city, address.country].filter(Boolean).join(", ");
}

/* ----- Pays ----- */

/* Pays proposés, regroupés par zone cible.
   Pour ajouter ou retirer un pays (ou une zone, ex. l'Afrique),
   modifiez simplement ces listes de codes ISO 3166-1.
   Seul le code est enregistré dans le profil ; le nom est traduit
   par le navigateur selon la langue du site. */
export const COUNTRY_REGIONS = [
    {
        id: "europe",
        codes: [
            "AD", "AL", "AT", "BA", "BE", "BG", "BY", "CH", "CY", "CZ", "DE", "DK",
            "EE", "ES", "FI", "FR", "GB", "GR", "HR", "HU", "IE", "IS", "IT", "LI",
            "LT", "LU", "LV", "MC", "MD", "ME", "MK", "MT", "NL", "NO", "PL", "PT",
            "RO", "RS", "RU", "SE", "SI", "SK", "SM", "UA", "VA", "XK",
        ],
    },
    {
        id: "northAmerica",
        codes: ["CA", "US"],
    },
    {
        id: "latinAmerica",
        codes: [
            "AR", "BO", "BR", "CL", "CO", "CR", "CU", "DO", "EC", "GT", "HN", "HT",
            "MX", "NI", "PA", "PE", "PR", "PY", "SV", "UY", "VE",
        ],
    },
    {
        id: "asia",
        codes: [
            "AE", "AM", "AZ", "BD", "BH", "BN", "BT", "CN", "GE", "HK", "ID", "IL",
            "IN", "IQ", "IR", "JO", "JP", "KG", "KH", "KR", "KW", "KZ", "LA", "LB",
            "LK", "MM", "MN", "MO", "MV", "MY", "NP", "OM", "PH", "PK", "PS", "QA",
            "SA", "SG", "SY", "TH", "TJ", "TM", "TR", "TW", "UZ", "VN", "YE",
        ],
    },
];

function regionNames(lang) {
    try {
        return new Intl.DisplayNames([lang], { type: "region" });
    } catch {
        return null; /* navigateur ancien : on affiche le code */
    }
}

/* Zones et pays, chaque liste triée par ordre alphabétique de la langue */
export function getCountryGroups(lang) {
    const names = regionNames(lang);
    const collator = new Intl.Collator(lang);

    return COUNTRY_REGIONS.map((region) => ({
        id: region.id,
        items: region.codes
            .map((code) => ({ code, name: names?.of(code) || code }))
            .sort((a, b) => collator.compare(a.name, b.name)),
    }));
}

/* Nom d'un pays à partir de son code (vide si le code est inconnu) */
export function getCountryName(code, lang) {
    if (!code) return "";

    return regionNames(lang)?.of(code) || code;
}

/* ----- Projet solaire ----- */

export function isProjectFilled(solar) {
    return Boolean(
        solar &&
            solar.housing &&
            (Number(solar.monthlyBill) > 0 || Number(solar.consumption) > 0)
    );
}

/* Hypothèses de l'estimation (modifiables ici) */
export const ESTIMATE = {
    yieldKwhPerKwp: 1200, // production annuelle d'un kWc bien orienté
    panelWatts: 400, // puissance d'un panneau
    panelArea: 2, // m² par panneau
    coverage: 0.7, // part de la consommation visée
    selfUse: 0.7, // part de la production consommée sur place
    price: { particuliers: 0.25, entreprises: 0.18 }, // prix du kWh (€)
};

const ORIENTATION_FACTOR = {
    south: 1,
    eastwest: 0.85,
    north: 0.6,
    unknown: 0.9,
};

/* Estimation indicative : ne remplace pas une vraie étude */
export function estimateSolar(solar, type) {
    if (!solar) return null;

    const price = ESTIMATE.price[type] ?? ESTIMATE.price.particuliers;
    const bill = Number(solar.monthlyBill) || 0;
    const consumption = Number(solar.consumption) || 0;
    const annual =
        consumption > 0 ? consumption : bill > 0 ? Math.round((bill * 12) / price) : 0;

    if (annual <= 0) return null;

    const factor = ORIENTATION_FACTOR[solar.orientation] ?? ORIENTATION_FACTOR.unknown;
    const yieldPerKwp = ESTIMATE.yieldKwhPerKwp * factor;

    let panels = Math.max(
        3,
        Math.ceil(((annual * ESTIMATE.coverage) / yieldPerKwp) * 1000 / ESTIMATE.panelWatts)
    );

    /* La surface disponible limite le nombre de panneaux */
    const area = Number(solar.roofArea) || 0;
    let limited = false;

    if (area > 0) {
        const maxPanels = Math.floor(area / ESTIMATE.panelArea);

        if (maxPanels < panels) {
            panels = Math.max(maxPanels, 0);
            limited = true;
        }
    }

    const kwp = (panels * ESTIMATE.panelWatts) / 1000;
    const production = Math.round(kwp * yieldPerKwp);
    const savings = Math.round(Math.min(production * ESTIMATE.selfUse, annual) * price);
    const coverage = Math.min(100, Math.round((production / annual) * 100));

    return {
        annual,
        panels,
        kwp,
        production,
        savings,
        coverage,
        area: panels * ESTIMATE.panelArea,
        limited,
        price,
    };
}

/* ----- Complétion du profil ----- */

export function getCompletion(user) {
    const items = [
        { id: "phone", done: Boolean(user.phone), tab: "profil" },
        { id: "photo", done: Boolean(user.photo), tab: "profil" },
        { id: "country", done: Boolean(user.country), tab: "profil" },
        {
            id: "address",
            done: (user.addresses?.length || 0) > 0 || Boolean(user.address),
            tab: "adresses",
        },
        { id: "project", done: isProjectFilled(user.solar), tab: "projet" },
    ];

    if (user.type === "entreprises") {
        items.push({
            id: "company",
            done: Boolean(user.company && user.sector),
            tab: "profil",
        });
    }

    /* Le nom est obligatoire à l'inscription : toujours compté */
    const done = items.filter((item) => item.done).length + 1;

    return { items, percent: Math.round((done / (items.length + 1)) * 100) };
}

/* ----- Sécurité ----- */

/* 0 = vide, 1 = faible, 2 = moyenne, 3 = forte */
export function passwordStrength(password) {
    if (!password) return 0;

    const points =
        Number(password.length >= 8) +
        Number(password.length >= 12) +
        Number(/[a-z]/.test(password) && /[A-Z]/.test(password)) +
        Number(/\d/.test(password)) +
        Number(/[^A-Za-z0-9]/.test(password));

    if (points <= 1) return 1;

    return points <= 3 ? 2 : 3;
}

export function detectBrowser() {
    const ua = window.navigator.userAgent;

    if (/Edg\//.test(ua)) return "Edge";
    if (/OPR\/|Opera/.test(ua)) return "Opera";
    if (/Firefox\//.test(ua)) return "Firefox";
    if (/Chrome\//.test(ua)) return "Chrome";
    if (/Safari\//.test(ua)) return "Safari";

    return "";
}

export function detectSystem() {
    const ua = window.navigator.userAgent;

    if (/Android/.test(ua)) return "Android";
    if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
    if (/Windows/.test(ua)) return "Windows";
    if (/Mac OS X/.test(ua)) return "macOS";
    if (/Linux/.test(ua)) return "Linux";

    return "";
}