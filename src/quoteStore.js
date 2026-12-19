import { doc, setDoc } from "firebase/firestore";

import { db } from "./firebase";

/*
 * Envoi d'une demande de devis vers la collection Firestore "quoteRequests".
 *
 * - L'identifiant du document est choisi par la page : si la personne
 *   réessaie après une coupure, le même document est réécrit à l'identique
 *   (les règles Firestore l'autorisent) au lieu de créer un doublon.
 * - Aucune lecture n'est faite ici : les demandes sont lues par l'équipe
 *   depuis la console Firebase, jamais par les visiteurs.
 */

const SEND_TIMEOUT_MS = 15000;

export async function sendQuoteRequest(requestId, payload) {
  if (!requestId) {
    throw new Error("Identifiant de demande manquant.");
  }

  let timer;

  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error("Délai dépassé.");
      error.code = "quote/timeout";
      reject(error);
    }, SEND_TIMEOUT_MS);
  });

  try {
    await Promise.race([
      setDoc(doc(db, "quoteRequests", requestId), payload),
      timeout,
    ]);
  } finally {
    clearTimeout(timer);
  }
}
