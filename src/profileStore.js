import {
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocFromServer,
  runTransaction,
  updateDoc,
} from "firebase/firestore";

import { db } from "./firebase";

/*
 * Champs modifiables par l'application.
 * Cette liste côté client ne remplace pas les règles Firestore.
 */
const EDITABLE_FIELDS = new Set([
  "name",
  "type",
  "phone",
  "company",
  "sector",
  "country",
  "photo",
  "solar",
  "address",
  "addresses",
  "quotes",
  "orders",
  "cart",
  "notifications",
  "inbox",
  "preferences",
  "activity",
  "passwordChangedAt",
]);

function profileRef(userId) {
  if (!userId) {
    throw new Error("Identifiant utilisateur manquant.");
  }

  return doc(db, "users", userId);
}

/* Lecture habituelle du profil */
export async function readProfile(userId) {
  const snapshot = await getDoc(profileRef(userId));

  return snapshot.exists() ? snapshot.data() : null;
}

/*
 * Vérifie directement auprès du serveur si le profil existe.
 *
 * Si le serveur est inaccessible, cette fonction renvoie une
 * erreur. On ne doit pas considérer cette erreur comme un profil
 * inexistant.
 */
export async function readProfileFromServer(userId) {
  const snapshot = await getDocFromServer(profileRef(userId));

  return snapshot.exists() ? snapshot.data() : null;
}

/*
 * Crée un profil uniquement s'il n'existe pas déjà.
 * Si le document existe, il est retourné sans être remplacé.
 *
 * Cette transaction nécessite une connexion réseau.
 */
export async function createProfile(
  userId,
  { name, type, language } = {}
) {
  const ref = profileRef(userId);

  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(ref);

    if (snapshot.exists()) {
      return snapshot.data();
    }

    const profile = {
      name: String(name || "").trim(),
      type:
        type === "entreprises"
          ? "entreprises"
          : "particuliers",
      createdAt: new Date().toISOString(),
      preferences: language
        ? { language: String(language) }
        : {},
    };

    transaction.set(ref, profile);

    return profile;
  });
}

/* Enregistre les modifications du profil */
export async function saveProfileChanges(userId, fields = {}) {
  const changes = {};

  for (const [key, value] of Object.entries(fields)) {
    if (!EDITABLE_FIELDS.has(key)) {
      throw new Error(`Champ de profil non autorisé : ${key}`);
    }

    changes[key] = value === undefined ? deleteField() : value;
  }

  if (Object.keys(changes).length === 0) {
    return;
  }

  await updateDoc(profileRef(userId), changes);
}

/*
 * Supprime uniquement le document Firestore.
 * La suppression complète du compte reste désactivée.
 */
export async function deleteProfile(userId) {
  await deleteDoc(profileRef(userId));
}