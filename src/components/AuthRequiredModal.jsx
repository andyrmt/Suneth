import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

/* Fenêtre « Connectez-vous » pour les visiteurs.
   prompt = { reason: "quote" | "checkout" | "profile" | "contact", to: "/devis" } ou null
   (to : un chemin, ou l'objet « location » du routeur) */
const KNOWN_REASONS = ["quote", "checkout", "profile", "contact"];

export default function AuthRequiredModal({ prompt, onClose }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const dialogRef = useRef(null);
  const loginRef = useRef(null);
  const open = Boolean(prompt);

  /* Verrouille le défilement, gère Échap et le focus clavier */
  useEffect(() => {
    if (!open) return undefined;

    const previous = document.activeElement;
    const html = document.documentElement;
    const overflow = html.style.overflow;

    html.style.overflow = "hidden";
    loginRef.current?.focus();

    function handleKeys(event) {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;

      const items = dialogRef.current.querySelectorAll(
        "button, a[href]"
      );

      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeys);

    return () => {
      document.removeEventListener("keydown", handleKeys);
      html.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const reason = KNOWN_REASONS.includes(prompt.reason)
    ? prompt.reason
    : "quote";

  /* On garde la page voulue : la connexion peut y ramener la personne.
     « from » a la même forme que dans ProtectedRoute : un objet location */
  function goTo(path) {
    const from =
      typeof prompt.to === "string" ? { pathname: prompt.to } : prompt.to;

    navigate(path, { state: { from } });
    onClose({ navigated: true });
  }

  return createPortal(
    <div
      className="auth-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="auth-modal"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        aria-describedby="auth-modal-text"
      >
        <button
          type="button"
          className="auth-modal-close"
          aria-label={t("authPrompt.close")}
          onClick={onClose}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <line
              x1="16.9999"
              y1="7"
              x2="7.00001"
              y2="16.9999"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="7.00006"
              y1="7"
              x2="17"
              y2="16.9999"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <span className="auth-modal-icon" aria-hidden="true">
          <i className="auth-modal-ring" />
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="4.5" y="10.5" width="15" height="10" rx="3" />
            <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
            <circle cx="12" cy="15.5" r="1.3" />
          </svg>
        </span>

        <h2 id="auth-modal-title">
          {t(`authPrompt.reasons.${reason}.title`)}
        </h2>
        <p id="auth-modal-text">
          {t(`authPrompt.reasons.${reason}.text`)}
        </p>

        <div className="auth-modal-actions">
          <button
            ref={loginRef}
            type="button"
            className="nav-auth-button"
            onClick={() => goTo("/connexion")}
          >
            {t("authPrompt.login")}
          </button>

          <button
            type="button"
            className="nav-auth-button nav-auth-light"
            onClick={() => goTo("/inscription")}
          >
            {t("authPrompt.signup")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}