import { deleteDoc, doc, setDoc, updateDoc } from "firebase/firestore";

import { db } from "./firebase";

/*
 * Commandes : collection Firestore "orders" (une commande = un document,
 * dont l'identifiant est celui de la commande).
 *
 * - sendOrder : crée la commande à son nom. Un réessai réécrit le même
 *   document à l'identique (les règles l'autorisent) : pas de doublon.
 * - cancelRemoteOrder : passe la commande à « cancelled » (seul changement permis).
 * - deleteRemoteOrder : supprime une commande, uniquement si elle est annulée.
 */

const TIMEOUT_MS = 15000;

function withTimeout(promise) {
  let timer;

  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error("Délai dépassé.");
      error.code = "order/timeout";
      reject(error);
    }, TIMEOUT_MS);
  });

  return Promise.race([promise, timeout]).finally(() =>
    clearTimeout(timer)
  );
}

export function sendOrder(uid, order) {
  if (!uid || !order?.id) {
    return Promise.reject(new Error("Commande invalide."));
  }

  return withTimeout(
    setDoc(doc(db, "orders", order.id), { ...order, uid })
  );
}

export function cancelRemoteOrder(orderId) {
  return withTimeout(
    updateDoc(doc(db, "orders", orderId), { status: "cancelled" })
  );
}

export function deleteRemoteOrder(orderId) {
  return withTimeout(deleteDoc(doc(db, "orders", orderId)));
}