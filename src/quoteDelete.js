import { deleteDoc, doc } from "firebase/firestore";

import { db } from "./firebase";

/*
 * Supprime une demande de devis de la collection "quoteRequests".
 * Les règles Firestore ne l'autorisent qu'au propriétaire, et seulement
 * tant que la demande est encore au statut « received ».
 */

const TIMEOUT_MS = 15000;

export async function deleteQuoteRequest(requestId) {
  if (!requestId) return;

  let timer;

  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error("Délai dépassé.");
      error.code = "quote/timeout";
      reject(error);
    }, TIMEOUT_MS);
  });

  try {
    await Promise.race([
      deleteDoc(doc(db, "quoteRequests", requestId)),
      timeout,
    ]);
  } finally {
    clearTimeout(timer);
  }
}
