import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useAuth } from "../../context/useAuth";

/*
 * Affiché quand la session Firebase est active mais que le profil
 * Firestore ne peut pas être lu (réseau, règles, délai dépassé...).
 * L'utilisateur peut réessayer ou se déconnecter, sans rester bloqué.
 */
export default function ProfileUnavailable() {
  const { t } = useTranslation();
  const { profileError, retryProfile, logout } = useAuth();

  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleRetry = async () => {
    if (busy) return;

    setBusy(true);
    setFailed(false);

    try {
      await retryProfile();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    if (busy) return;

    setBusy(true);

    try {
      await logout();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  const reason = t(`auth.errors.${profileError}`, {
    defaultValue: t("auth.errors.generic"),
  });

  return (
    <div className="auth-unavailable" aria-busy={busy}>
      <h1>
        {t("auth.profileUnavailable.title", {
          defaultValue: "Profil momentanément indisponible",
        })}
      </h1>

      <p className="auth-lead">
        {t("auth.profileUnavailable.text", {
          defaultValue:
            "Vous êtes connecté, mais votre profil n'a pas pu être chargé.",
        })}
      </p>

      <p className="auth-alert" role="alert">
        {failed
          ? t("auth.profileUnavailable.stillFailing", {
              defaultValue:
                "Le chargement a de nouveau échoué. Vérifiez votre connexion puis réessayez.",
            })
          : reason}
      </p>

      <button
        type="button"
        className="auth-submit"
        onClick={handleRetry}
        disabled={busy}
      >
        {busy
          ? t("auth.loading")
          : t("auth.profileUnavailable.retry", {
              defaultValue: "Réessayer",
            })}
      </button>

      <p className="auth-switch">
        <button
          type="button"
          className="auth-link-button"
          onClick={handleLogout}
          disabled={busy}
        >
          {t("auth.profileUnavailable.logout", {
            defaultValue: "Se déconnecter",
          })}
        </button>
      </p>
    </div>
  );
}
