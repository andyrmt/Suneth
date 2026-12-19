/* Estimation faite sur /demarrer : gardée le temps de passer par la
   connexion, puis lue par la page de devis pour pré-remplir le formulaire. */

const KEY = "suneth-start-estimate";

export function saveEstimate(estimate) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(estimate));
  } catch {
    /* stockage bloqué : l'estimation passe quand même par la navigation */
  }
}

export function clearEstimate() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* rien à effacer */
  }
}

function isValid(estimate, audience) {
  return (
    estimate &&
    typeof estimate === "object" &&
    estimate.audience === audience &&
    typeof estimate.housing === "string" &&
    ["monthlyBill", "roofArea", "kwp", "panels", "production", "savings"].every(
      (name) => Number.isFinite(estimate[name])
    )
  );
}

/* La navigation est prioritaire ; sinon on relit la mémoire de l'onglet */
export function readEstimate(audience, fromState) {
  if (isValid(fromState, audience)) return fromState;

  try {
    const saved = JSON.parse(window.sessionStorage.getItem(KEY));

    return isValid(saved, audience) ? saved : null;
  } catch {
    return null;
  }
}
