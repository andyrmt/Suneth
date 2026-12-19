import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { useAuth } from "../context/useAuth";

const DISMISS_KEY = "suneth-verify-dismissed";

/* On garde l'identifiant du compte pour qui la carte a été fermée */
function readDismissed() {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) || "";
  } catch {
    return "";
  }
}

function writeDismissed(accountId) {
  try {
    if (accountId) {
      window.sessionStorage.setItem(DISMISS_KEY, accountId);
    } else {
      window.sessionStorage.removeItem(DISMISS_KEY);
    }
  } catch {
    // Le stockage est facultatif.
  }
}

/*
 * Petite carte en bas à gauche : rappelle de vérifier l'adresse e-mail.
 * Elle n'apparaît que pour un compte connecté dont l'e-mail n'est pas
 * encore vérifié (les comptes Google le sont d'office).
 */
export default function VerifyEmailBanner() {
  const { t } = useTranslation();
  const { authUser, resendVerification, checkEmailVerified } = useAuth();

  const [dismissedId, setDismissedId] = useState(readDismissed);
  const [status, setStatus] = useState("");

  const signedIn = Boolean(authUser);

  /* Déconnexion : la fermeture est oubliée, la carte reviendra à la
     prochaine connexion (tant que l'e-mail n'est pas vérifié) */
  useEffect(() => {
    if (signedIn) return;

    setDismissedId("");
    setStatus("");
    writeDismissed("");
  }, [signedIn]);

  if (
    !authUser ||
    authUser.emailVerified !== false ||
    dismissedId === authUser.id
  ) {
    return null;
  }

  const v = (key, options) => t(`verifyEmail.${key}`, options);
  const busy = status === "sending" || status === "checking";

  const handleResend = async () => {
    setStatus("sending");

    try {
      await resendVerification();
      setStatus("sent");
    } catch (error) {
      setStatus(
        error?.code === "auth/too-many-requests" ? "tooMany" : "error"
      );
    }
  };

  const handleCheck = async () => {
    setStatus("checking");

    try {
      const verified = await checkEmailVerified();

      /* Vérifié : authUser change et la carte disparaît toute seule */
      if (!verified) setStatus("notYet");
    } catch {
      setStatus("error");
    }
  };

  const handleDismiss = () => {
    writeDismissed(authUser.id);
    setDismissedId(authUser.id);
  };

  return (
    <aside className="vm-banner" role="status" aria-live="polite">
      <button
        className="vm-close"
        type="button"
        onClick={handleDismiss}
        aria-label={v("dismiss")}
      >
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>

      <strong>{v("title")}</strong>
      <p>{v("text", { email: authUser.email })}</p>

      {status && status !== "sending" && status !== "checking" && (
        <p className={`vm-note${status === "sent" ? " is-ok" : ""}`}>
          {v(`status.${status}`)}
        </p>
      )}

      <div className="vm-actions">
        <button type="button" onClick={handleCheck} disabled={busy}>
          {v("check")}
        </button>

        <button
          className="is-light"
          type="button"
          onClick={handleResend}
          disabled={busy}
        >
          {v("resend")}
        </button>
      </div>
    </aside>
  );
}