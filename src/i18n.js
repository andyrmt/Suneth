import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import { getConsent, subscribe } from "./utils/cookieConsent";

const STORAGE_KEY = "suneth-lang";

/* Les fichiers de langue sont chargés à la demande : le site ne télécharge
   que la langue utilisée (et non les trois d'un coup). */
const loaders = {
    en: () => import("./locales/en.json"),
    fr: () => import("./locales/fr.json"),
    es: () => import("./locales/es.json"),
};

/* Ajoute une langue à i18next si elle n'y est pas encore */
async function ensureLanguage(language) {
    if (!loaders[language]) return;
    if (i18n.hasResourceBundle(language, "translation")) return;

    const messages = (await loaders[language]()).default;

    i18n.addResourceBundle(language, "translation", messages, true, true);
}

/* Langue par défaut : anglais.
   La langue n'est relue / mémorisée que si les cookies « fonctionnels »
   ont été acceptés (voir la page /cookies). */
function savedLanguage() {
    if (!getConsent().functional) return "en";

    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);

        return ["en", "fr", "es"].includes(saved) ? saved : "en";
    } catch {
        return "en";
    }
}

function rememberLanguage(language) {
    if (!getConsent().functional) return;

    try {
        window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
        /* stockage indisponible : on ignore */
    }
}

const initialLanguage = savedLanguage();
const initialMessages = (await loaders[initialLanguage]()).default;

await i18n.use(initReactI18next).init({
    resources: {
        [initialLanguage]: { translation: initialMessages },
    },

    lng: initialLanguage,

    /* L'anglais est la langue de secours */
    fallbackLng: "en",

    supportedLngs: ["en", "fr", "es"],

    interpolation: {
        escapeValue: false,
    },
});

/* L'anglais (langue de secours) est chargé ensuite, sans bloquer l'affichage */
if (initialLanguage !== "en") {
    ensureLanguage("en").catch(() => {
        /* sans gravité : seule la langue de secours manque */
    });
}

document.documentElement.lang = i18n.resolvedLanguage || "en";

/* À chaque changement de langue :
   - on retient le choix pour la prochaine visite (si les cookies fonctionnels sont acceptés)
   - on met à jour <html lang> */
i18n.on("languageChanged", (language) => {
    document.documentElement.lang = language;
    rememberLanguage(language);
});

/* Quand la personne accepte les cookies fonctionnels, on mémorise
   tout de suite la langue en cours */
subscribe(() => {
    if (i18n.resolvedLanguage) rememberLanguage(i18n.resolvedLanguage);
});


/* =========================================
   ANIMATION DU CHANGEMENT DE LANGUE
========================================= */

const originalChangeLanguage = i18n.changeLanguage.bind(i18n);

/* Attend que React ait affiché les nouveaux textes */
function waitForRender() {
    const twoFrames = new Promise((resolve) =>
        requestAnimationFrame(() =>
            requestAnimationFrame(resolve)
        )
    );

    const safety = new Promise((resolve) =>
        setTimeout(resolve, 150)
    );

    return Promise.race([twoFrames, safety]);
}

i18n.changeLanguage = async (language, callback) => {
    /* La langue demandée est téléchargée AVANT le changement */
    try {
        await ensureLanguage(language);
    } catch (error) {
        console.warn("Langue non chargée :", error);
        return originalChangeLanguage(i18n.language, callback);
    }

    const canAnimate =
        typeof document.startViewTransition === "function" &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
        language &&
        language !== i18n.language;

    if (!canAnimate) {
        return originalChangeLanguage(language, callback);
    }

    return new Promise((resolve, reject) => {
        document.startViewTransition(async () => {
            try {
                resolve(
                    await originalChangeLanguage(language, callback)
                );
            } catch (error) {
                reject(error);
                return;
            }

            await waitForRender();
        });
    });
};

export default i18n;