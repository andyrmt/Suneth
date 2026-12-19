import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  reload,
  sendPasswordResetEmail,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
} from "firebase/auth";

import { auth } from "./firebase";

/* Longueur minimale d'un mot de passe Suneth (à garder identique dans les formulaires) */
export const MIN_PASSWORD_LENGTH = 8;

function serviceError(code, message) {
  const error = new Error(message || code);
  error.code = code;
  return error;
}

function normalizeEmail(email) {
  return String(email ?? "").trim().toLowerCase();
}

function hasProvider(firebaseUser, providerId) {
  return Boolean(
    firebaseUser?.providerData?.some(
      (provider) => provider.providerId === providerId
    )
  );
}

/* Crée un compte avec Firebase Authentication.
   L'e-mail de vérification est envoyé ensuite par AuthContext. */
export async function createFirebaseAccount(email, password) {
  const credential = await createUserWithEmailAndPassword(
    auth,
    String(email).trim(),
    password
  );

  return credential.user;
}

/* Connecte un compte avec son e-mail et son mot de passe Suneth */
export async function signInFirebase(email, password) {
  const credential = await signInWithEmailAndPassword(
    auth,
    String(email).trim(),
    password
  );

  return credential.user;
}

/* Déconnecte le compte Firebase */
export async function signOutFirebase() {
  await signOut(auth);
}

/*
 * Lie un mot de passe Suneth au compte Google actuellement connecté.
 * expectedEmail est l'adresse saisie dans le formulaire d'inscription :
 * elle doit correspondre à celle du compte Google.
 */
export async function linkPasswordToCurrentUser(
  password,
  expectedEmail
) {
  const firebaseUser = auth.currentUser;

  if (!firebaseUser?.email) {
    throw serviceError(
      "auth/no-user",
      "Aucun compte n'est connecté."
    );
  }

  const cleanPassword = String(password ?? "");

  if (cleanPassword.length < MIN_PASSWORD_LENGTH) {
    throw serviceError(
      "auth/weak-password",
      `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`
    );
  }

  if (
    expectedEmail &&
    normalizeEmail(expectedEmail) !==
      normalizeEmail(firebaseUser.email)
  ) {
    throw serviceError(
      "auth/email-mismatch",
      "L'adresse saisie ne correspond pas au compte Google connecté."
    );
  }

  if (!hasProvider(firebaseUser, "google.com")) {
    throw serviceError(
      "auth/google-not-linked",
      "Le compte connecté n'est pas un compte Google."
    );
  }

  if (hasProvider(firebaseUser, "password")) {
    throw serviceError(
      "auth/password-already-linked",
      "Ce compte possède déjà un mot de passe."
    );
  }

  const uid = firebaseUser.uid;

  if (auth.currentUser?.uid !== uid) {
    throw serviceError(
      "auth/session-changed",
      "La session a changé. Recommence l'opération."
    );
  }

  const credential = EmailAuthProvider.credential(
    firebaseUser.email,
    cleanPassword
  );

  const result = await linkWithCredential(firebaseUser, credential);

  if (auth.currentUser?.uid !== uid) {
    throw serviceError(
      "auth/session-changed",
      "La session a changé pendant l'opération."
    );
  }

  return result.user;
}

/* Change un mot de passe Suneth déjà existant */
export async function changeFirebasePassword(current, next) {
  const firebaseUser = auth.currentUser;

  if (!firebaseUser?.email) {
    throw serviceError(
      "auth/no-user",
      "Aucun utilisateur n'est connecté."
    );
  }

  if (current === next) {
    throw serviceError(
      "auth/same-password",
      "Le nouveau mot de passe est identique à l'ancien."
    );
  }

  const credential = EmailAuthProvider.credential(
    firebaseUser.email,
    current
  );

  await reauthenticateWithCredential(firebaseUser, credential);
  await updatePassword(firebaseUser, next);
}

/*
 * Ajoute un mot de passe depuis Profil → Sécurité.
 * Cette opération demande une nouvelle confirmation Google.
 */
export async function addPasswordToGoogleAccount(password) {
  const firebaseUser = auth.currentUser;

  if (!firebaseUser?.email) {
    throw serviceError(
      "auth/no-user",
      "Aucun utilisateur n'est connecté."
    );
  }

  if (String(password ?? "").length < MIN_PASSWORD_LENGTH) {
    throw serviceError(
      "auth/weak-password",
      `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`
    );
  }

  if (!hasProvider(firebaseUser, "google.com")) {
    throw serviceError(
      "auth/google-not-linked",
      "Ce compte n'est pas associé à Google."
    );
  }

  if (hasProvider(firebaseUser, "password")) {
    throw serviceError(
      "auth/password-already-linked",
      "Ce compte possède déjà un mot de passe."
    );
  }

  if (!firebaseUser.emailVerified) {
    throw serviceError(
      "auth/email-not-verified",
      "L'adresse e-mail doit être vérifiée."
    );
  }

  const uid = firebaseUser.uid;
  const googleProvider = new GoogleAuthProvider();

  googleProvider.setCustomParameters({
    prompt: "select_account",
    login_hint: firebaseUser.email,
  });

  await reauthenticateWithPopup(firebaseUser, googleProvider);

  if (auth.currentUser?.uid !== uid) {
    throw serviceError(
      "auth/session-changed",
      "La session a changé. Recommence l'opération."
    );
  }

  return linkPasswordToCurrentUser(password, firebaseUser.email);
}

/* Envoie l'e-mail de vérification (dans la langue choisie : fr, en ou es) */
export async function sendVerificationTo(firebaseUser, language) {
  if (["fr", "en", "es"].includes(language)) {
    auth.languageCode = language;
  }

  /* Après validation, la page Firebase propose « Continuer » vers
     /connexion?verified=1 (le domaine doit être autorisé dans Firebase :
     localhost l'est d'office, un vrai domaine sera à ajouter plus tard). */
  const continueUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/connexion?verified=1`
      : null;

  if (continueUrl) {
    try {
      await sendEmailVerification(firebaseUser, { url: continueUrl });
      return;
    } catch (err) {
      /* Domaine non autorisé : on envoie quand même le lien simple. */
      if (
        err?.code !== "auth/unauthorized-continue-uri" &&
        err?.code !== "auth/invalid-continue-uri"
      ) {
        throw err;
      }
    }
  }

  await sendEmailVerification(firebaseUser);
}

/* Renvoie l'e-mail de vérification du compte connecté */
export async function resendVerificationEmail(language) {
  const firebaseUser = auth.currentUser;

  if (!firebaseUser) {
    throw serviceError(
      "auth/no-user",
      "Aucun utilisateur n'est connecté."
    );
  }

  if (firebaseUser.emailVerified) return;

  await sendVerificationTo(firebaseUser, language);
}

/*
 * Relit le compte auprès de Firebase (le navigateur ne sait pas tout seul
 * que le lien de vérification a été ouvert) et dit si l'e-mail est vérifié.
 */
export async function refreshEmailVerified() {
  const firebaseUser = auth.currentUser;

  if (!firebaseUser) return false;

  await reload(firebaseUser);

  return auth.currentUser?.emailVerified === true;
}

/*
 * Envoie l'e-mail « mot de passe oublié ». La langue du compte sert à
 * choisir la langue du message (fr, en ou es).
 */
export async function sendResetEmail(email, language) {
  if (["fr", "en", "es"].includes(language)) {
    auth.languageCode = language;
  }

  await sendPasswordResetEmail(auth, String(email).trim());
}