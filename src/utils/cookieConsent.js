import { useSyncExternalStore } from "react";

/*
 * Choix des cookies (page /cookies et bandeau).
 * - « nécessaires » : toujours actifs, ils ne dépendent d'aucun choix.
 * - functional / analytics / marketing : désactivés tant que la personne
 *   n'a pas accepté. Le choix est gardé dans le navigateur.
 * Pour vérifier un choix dans le code : getConsent().functional
 */

const KEY = "suneth-cookie-consent";

/* Éléments du site qui dépendent du choix « fonctionnels » */
const FUNCTIONAL_KEYS = ["suneth-audience", "suneth-lang"];

const NONE = {
  decided: false,
  functional: false,
  analytics: false,
  marketing: false,
};

let cache = null;
const listeners = new Set();

function read() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY));

    if (saved && typeof saved === "object") {
      return {
        decided: true,
        functional: saved.functional === true,
        analytics: saved.analytics === true,
        marketing: saved.marketing === true,
      };
    }
  } catch {
    /* stockage bloqué ou valeur abîmée : on considère qu'aucun choix n'a été fait */
  }

  return NONE;
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function getConsent() {
  if (!cache) cache = read();
  return cache;
}

export function saveConsent({
  functional = false,
  analytics = false,
  marketing = false,
}) {
  try {
    window.localStorage.setItem(
      KEY,
      JSON.stringify({
        v: 1,
        functional,
        analytics,
        marketing,
        at: new Date().toISOString(),
      })
    );

    /* Choix refusé : on efface ce qui avait déjà été mémorisé */
    if (!functional) {
      FUNCTIONAL_KEYS.forEach((key) =>
        window.localStorage.removeItem(key)
      );
    }
  } catch {
    /* stockage bloqué : le choix reste valable jusqu'au rechargement */
  }

  cache = { decided: true, functional, analytics, marketing };
  notify();
}

export function subscribe(listener) {
  listeners.add(listener);

  /* Autre onglet : on relit le choix */
  function onStorage(event) {
    if (event.key === KEY || event.key === null) {
      cache = read();
      listener();
    }
  }

  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCookieConsent() {
  return useSyncExternalStore(subscribe, getConsent, () => NONE);
}
