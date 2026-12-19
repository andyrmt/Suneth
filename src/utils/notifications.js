import { DEFAULT_NOTIFICATIONS } from "../components/profile/profileUtils";

/* =========================================
   NOTIFICATIONS DE LA CLOCHE (navbar)
   Elles sont enregistrées dans le profil, champ « inbox ».
   (« notifications » est déjà pris : ce sont les préférences.)
   On ne garde que le type et quelques valeurs : le texte vient
   des fichiers de langue (notif.types.<type>), donc il suit la langue.
========================================= */

export const MAX_INBOX = 30;

/* Types connus, et la préférence du profil qui peut les couper.
   null = toujours envoyée (ex. : confirmation de commande),
   sauf si l'interrupteur général « Notifications » du menu profil est coupé. */
export const NOTIFICATION_TYPES = {
  orderCreated: null,
  quoteCreated: "quotes",
};

function makeId() {
  return (
    window.crypto?.randomUUID?.() ??
    `n-${Date.now()}-${Math.random().toString(16).slice(2)}`
  );
}

function isValid(item) {
  return Boolean(
    item &&
      typeof item.id === "string" &&
      typeof item.at === "string" &&
      Object.hasOwn(NOTIFICATION_TYPES, item.type)
  );
}

/* Interrupteur général de la cloche (menu du profil dans la navbar).
   Actif par défaut : seul « false » le coupe. */
export function notificationsEnabled(user) {
  return user?.notifications?.inapp !== false;
}

/* Liste lue dans le profil (données abîmées ignorées) */
export function readInbox(user) {
  return Array.isArray(user?.inbox)
    ? user.inbox.filter(isValid).slice(0, MAX_INBOX)
    : [];
}

/* Nouvelle liste avec la notification en tête
   (null si la personne a coupé les notifications ou ce type) */
export function addToInbox(user, type, params = {}, to = "") {
  if (!user || !Object.hasOwn(NOTIFICATION_TYPES, type)) return null;

  /* Interrupteur général coupé : aucune nouvelle notification */
  if (!notificationsEnabled(user)) return null;

  const preference = NOTIFICATION_TYPES[type];
  const settings = { ...DEFAULT_NOTIFICATIONS, ...user.notifications };

  if (preference && settings[preference] === false) return null;

  const item = {
    id: makeId(),
    type,
    at: new Date().toISOString(),
    read: false,
    params,
    to,
  };

  return [item, ...readInbox(user)].slice(0, MAX_INBOX);
}

/* Nouvelle liste sans les notifications d'un type pour les références données
   (ex. : devis supprimé, commande annulée). Retourne null s'il n'y a rien à retirer. */
export function removeFromInbox(user, type, refs) {
  const list = Array.isArray(refs) ? refs : [refs];
  const inbox = readInbox(user);
  const next = inbox.filter(
    (item) => !(item.type === type && list.includes(item.params?.ref))
  );

  return next.length === inbox.length ? null : next;
}

/*
 * Envoie une notification. Facultatif : si l'enregistrement échoue,
 * rien ne casse (la commande ou le devis restent valables).
 */
export async function sendNotification(
  user,
  updateProfile,
  type,
  params,
  to
) {
  try {
    const next = addToInbox(user, type, params, to);

    if (!next || !updateProfile) return;

    await updateProfile({ inbox: next });
  } catch (error) {
    console.warn("Notification non enregistrée :", error);
  }
}

/* « il y a 5 min », « hier »… dans la langue du site */
export function timeAgo(value, lang) {
  const time = new Date(value).getTime();

  if (!Number.isFinite(time)) return "";

  const seconds = Math.round((time - Date.now()) / 1000);
  const abs = Math.abs(seconds);

  try {
    const format = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });

    if (abs < 60) return format.format(0, "second");
    if (abs < 3600) return format.format(Math.round(seconds / 60), "minute");
    if (abs < 86400) return format.format(Math.round(seconds / 3600), "hour");
    if (abs < 2592000) return format.format(Math.round(seconds / 86400), "day");

    return format.format(Math.round(seconds / 2592000), "month");
  } catch {
    return "";
  }
}