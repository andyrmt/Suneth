import { addDoc, collection, serverTimestamp } from "firebase/firestore";

import { auth, db } from "./firebase";

/*
 * Formulaire de contact de l'accueil : collection Firestore "contactMessages".
 * Un message = un document. Le site ne peut que CRÉER un message (même sans
 * compte) : personne ne peut les relire depuis le site. Tu les lis dans la
 * console Firebase (Firestore Database > contactMessages).
 */

const TIMEOUT_MS = 15000;

function withTimeout(promise) {
  let timer;

  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error("Délai dépassé.");
      error.code = "contact/timeout";
      reject(error);
    }, TIMEOUT_MS);
  });

  return Promise.race([promise, timeout]).finally(() =>
    clearTimeout(timer)
  );
}

export function sendContactMessage({
  name,
  email,
  message,
  audience,
  language,
  cart = "",
}) {
  return withTimeout(
    addDoc(collection(db, "contactMessages"), {
      name,
      email,
      message,
      audience,
      language,
      cart,
      /* Compte connecté (facultatif) : aide à retrouver la personne */
      uid: auth.currentUser?.uid ?? null,
      createdAt: serverTimestamp(),
    })
  );
}
