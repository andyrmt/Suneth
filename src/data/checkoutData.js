/*
 * Modes de livraison de la boutique.
 * Les textes (nom, délai) sont dans les fichiers de langue : checkout.modes.<id>.*
 * fee = tarif en euros ; freeFrom = montant du panier à partir duquel la livraison est offerte.
 * needsAddress = false pour le retrait (aucune adresse à saisir).
 */
export const DELIVERY_MODES = [
  { id: "standard", fee: 29, freeFrom: 500, needsAddress: true },
  { id: "express", fee: 59, freeFrom: null, needsAddress: true },
  { id: "pickup", fee: 0, freeFrom: null, needsAddress: false },
];

export const DEFAULT_DELIVERY_MODE = "standard";

export function getDeliveryMode(id) {
  return DELIVERY_MODES.find((mode) => mode.id === id) || null;
}

/* Frais de livraison pour un mode et un sous-total donnés */
export function deliveryFee(id, subtotal) {
  const mode = getDeliveryMode(id);

  if (!mode) return 0;
  if (mode.freeFrom !== null && subtotal >= mode.freeFrom) return 0;

  return mode.fee;
}

/*
 * Moyens de paiement proposés.
 * Les textes sont dans les fichiers de langue : payment.methods.<id>.*
 * « card » est pour l'instant une DÉMONSTRATION : aucun paiement réel n'est fait
 * et aucune donnée de carte n'est envoyée ni enregistrée. Un vrai prestataire
 * (Stripe, etc.) remplacera ce formulaire plus tard.
 */
export const PAYMENT_METHODS = [{ id: "card" }, { id: "transfer" }, { id: "cod" }];

export const DEFAULT_PAYMENT_METHOD = "card";

export function isPaymentMethod(id) {
  return PAYMENT_METHODS.some((method) => method.id === id);
}