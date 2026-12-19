import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { onAuthStateChanged, reload } from "firebase/auth";

import { auth } from "../../firebase";
import { addPasswordToGoogleAccount } from "../../firebaseAuthService";
import { useAuth } from "../../context/useAuth";
import { Field } from "./Field";
import {
  detectBrowser,
  detectSystem,
  formatDate,
  passwordStrength,
  useSaved,
  withActivity,
} from "./profileUtils";

const EMPTY = { current: "", next: "", confirm: "" };
const HIDDEN = { current: false, next: false, confirm: false };
const STRENGTH = ["", "weak", "medium", "strong"];

const TEXTS = {
  fr: {
    checking: "Vérification des méthodes de connexion…",
    checkError: "Impossible de vérifier les méthodes de connexion.",
    retry: "Réessayer",
    addTitle: "Ajouter un mot de passe Suneth",
    addHelp:
      "Choisis un nouveau mot de passe Suneth. Une fenêtre Google te demandera de confirmer ton identité. N’utilise pas nécessairement ton mot de passe Google.",
    addButton: "Ajouter le mot de passe",
    added: "Mot de passe Suneth ajouté.",
    unsupported:
      "L’ajout d’un mot de passe n’est actuellement disponible que pour les comptes Google.",
    cancelled: "La confirmation Google a été annulée.",
    popupBlocked: "La fenêtre Google a été bloquée. Autorise les fenêtres pop-up et réessaie.",
    alreadyLinked: "Ce compte possède déjà un mot de passe. Actualise la page.",
    emailNotVerified: "L’adresse e-mail du compte doit être vérifiée.",
    credentialInUse:
      "Cette méthode de connexion est déjà associée à un autre compte. Ne crée pas de nouveau compte : contacte l’assistance.",
    generic:
      "Impossible de terminer l’opération. Vérifie ta connexion et réessaie.",
    show: "Afficher le mot de passe",
    hide: "Masquer le mot de passe",
  },
  en: {
    checking: "Checking sign-in methods…",
    checkError: "Unable to check sign-in methods.",
    retry: "Try again",
    addTitle: "Add a Suneth password",
    addHelp:
      "Choose a new Suneth password. A Google window will ask you to confirm your identity. It does not have to be your Google password.",
    addButton: "Add password",
    added: "Suneth password added.",
    unsupported:
      "Adding a password is currently available only for Google accounts.",
    cancelled: "Google confirmation was cancelled.",
    popupBlocked: "The Google window was blocked. Allow pop-ups and try again.",
    alreadyLinked: "This account already has a password. Refresh the page.",
    emailNotVerified: "The account email address must be verified.",
    credentialInUse:
      "This sign-in method is already linked to another account. Do not create a new account; contact support.",
    generic: "Unable to complete the operation. Check your connection and try again.",
    show: "Show password",
    hide: "Hide password",
  },
  es: {
    checking: "Comprobando los métodos de acceso…",
    checkError: "No se pueden comprobar los métodos de acceso.",
    retry: "Reintentar",
    addTitle: "Añadir una contraseña Suneth",
    addHelp:
      "Elige una nueva contraseña de Suneth. Una ventana de Google te pedirá confirmar tu identidad. No tiene que ser tu contraseña de Google.",
    addButton: "Añadir contraseña",
    added: "Contraseña Suneth añadida.",
    unsupported:
      "Actualmente solo se puede añadir una contraseña a las cuentas de Google.",
    cancelled: "Se canceló la confirmación de Google.",
    popupBlocked: "La ventana de Google fue bloqueada. Permite las ventanas emergentes e inténtalo de nuevo.",
    alreadyLinked: "Esta cuenta ya tiene una contraseña. Actualiza la página.",
    emailNotVerified: "La dirección de correo de la cuenta debe estar verificada.",
    credentialInUse:
      "Este método de acceso ya está vinculado a otra cuenta. No crees una cuenta nueva; contacta con soporte.",
    generic: "No se pudo completar la operación. Comprueba tu conexión e inténtalo de nuevo.",
    show: "Mostrar contraseña",
    hide: "Ocultar contraseña",
  },
};

function passwordErrors(error, t, text) {
  switch (error?.code) {
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return {
        current: t("profilePage.security.password.errors.wrong"),
      };

    case "auth/same-password":
      return {
        next: t("profilePage.security.password.errors.same"),
      };

    case "auth/weak-password":
      return { next: t("auth.errors.weakPassword") };

    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return { form: text.cancelled };

    case "auth/popup-blocked":
      return { form: text.popupBlocked };

    case "auth/password-already-linked":
    case "auth/provider-already-linked":
      return { form: text.alreadyLinked };

    case "auth/email-not-verified":
      return { form: text.emailNotVerified };

    case "auth/credential-already-in-use":
    case "auth/email-already-in-use":
    case "auth/account-exists-with-different-credential":
      return { form: text.credentialInUse };

    default:
      return {
        form: t(`auth.errors.${error?.code}`, {
          defaultValue: text.generic,
        }),
      };
  }
}

function EyeIcon({ visible }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {visible && <path d="M4 4l16 16" />}
    </svg>
  );
}

export default function SecurityTab({ user, updateProfile }) {
  const { t, i18n } = useTranslation();
  const { changePassword } = useAuth();
  const lang = i18n.resolvedLanguage || "fr";
  const text = TEXTS[lang.slice(0, 2).toLowerCase()] || TEXTS.fr;

  const [form, setForm] = useState(EMPTY);
  const [visible, setVisible] = useState(HIDDEN);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saved, flashSaved, clearSaved] = useSaved();

  /*
   * null = vérification en cours
   * error = impossible de vérifier
   * password = méthode e-mail/mot de passe présente
   * google = Google présent, sans mot de passe
   * unsupported = autre méthode
   */
  const [method, setMethod] = useState(null);
  const [checkAttempt, setCheckAttempt] = useState(0);
  const submittingRef = useRef(false);

  const strength = passwordStrength(form.next);
  const browser = detectBrowser();
  const system = detectSystem();
  const tips = t("profilePage.security.tips.items", {
    returnObjects: true,
  });

  /*
   * Recharge les méthodes depuis Firebase.
   * On ne les déduit pas du document Firestore.
   */
  useEffect(() => {
    let active = true;
    let request = 0;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      const currentRequest = ++request;

      if (!firebaseUser || firebaseUser.uid !== user.id) {
        if (active) setMethod("error");
        return;
      }

      setMethod(null);

      try {
        await reload(firebaseUser);

        if (
          !active ||
          currentRequest !== request ||
          auth.currentUser?.uid !== firebaseUser.uid
        ) {
          return;
        }

        const providers = firebaseUser.providerData.map(
          (provider) => provider.providerId
        );

        if (providers.includes("password")) {
          setMethod("password");
        } else if (providers.includes("google.com")) {
          setMethod("google");
        } else {
          setMethod("unsupported");
        }
      } catch {
        if (active && currentRequest === request) {
          setMethod("error");
        }
      }
    });

    return () => {
      active = false;
      request += 1;
      unsubscribe();
    };
  }, [user.id, checkAttempt]);

  const setField = (name) => (event) => {
    setForm((current) => ({
      ...current,
      [name]: event.target.value,
    }));

    setErrors((current) => ({
      ...current,
      [name]: "",
      form: "",
    }));

    clearSaved();
  };

  const toggleVisibility = (name) => {
    setVisible((current) => ({
      ...current,
      [name]: !current[name],
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      submittingRef.current ||
      (method !== "password" && method !== "google")
    ) {
      return;
    }

    const found = {};

    if (method === "password" && !form.current) {
      found.current = t("auth.errors.required");
    }

    if (!form.next) {
      found.next = t("auth.errors.required");
    } else if (form.next.length < 6) {
      found.next = t("auth.errors.weakPassword");
    } else if (
      method === "password" &&
      form.next === form.current
    ) {
      found.next = t("profilePage.security.password.errors.same");
    }

    if (form.confirm !== form.next) {
      found.confirm = t("auth.errors.mismatch");
    }

    setErrors(found);

    if (Object.keys(found).length > 0) return;

    submittingRef.current = true;
    setSaving(true);
    clearSaved();

    const isAdding = method === "google";

    try {
      if (isAdding) {
        /*
         * Ouvre Google pour confirmer l'identité, puis associe
         * le nouveau mot de passe au compte Firebase existant.
         */
        await addPasswordToGoogleAccount(form.next);
        setMethod("password");
      } else {
        await changePassword({
          current: form.current,
          next: form.next,
        });
      }
    } catch (error) {
      setErrors(passwordErrors(error, t, text));
      submittingRef.current = false;
      setSaving(false);
      return;
    }

    /*
     * L'opération Firebase a réussi. Une éventuelle erreur du
     * journal Firestore ne doit pas annuler ce message de succès.
     */
    setForm(EMPTY);
    setVisible(HIDDEN);
    flashSaved();

    try {
      await updateProfile(withActivity(user, "passwordChanged"));
    } catch {
      /* Le journal est secondaire. */
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  };

  const password = (name, autoComplete) => {
    const fieldId = `sc-${name}`;
    const fieldLabel = t(`profilePage.security.password.${name}`);
    const buttonLabel = visible[name] ? text.hide : text.show;

    return (
      <Field id={fieldId} label={fieldLabel} error={errors[name]}>
        <div className="pf-password-wrap">
          <input
            id={fieldId}
            type={visible[name] ? "text" : "password"}
            autoComplete={autoComplete}
            value={form[name]}
            onChange={setField(name)}
            className={errors[name] ? "is-invalid" : ""}
            aria-invalid={errors[name] ? "true" : undefined}
          />

          <button
            className="pf-password-toggle"
            type="button"
            onClick={() => toggleVisibility(name)}
            aria-label={`${buttonLabel} : ${fieldLabel}`}
            aria-controls={fieldId}
            title={buttonLabel}
          >
            <EyeIcon visible={visible[name]} />
          </button>
        </div>
      </Field>
    );
  };

  return (
    <>
      <section className="pf-card" id="securite">
        <h2>{t("profilePage.security.title")}</h2>
        <p className="pf-lead">
          {t("profilePage.security.text")}
        </p>

        {method === null && <p role="status">{text.checking}</p>}

        {method === "error" && (
          <div>
            <p role="alert">{text.checkError}</p>
            <button
              className="pf-button"
              type="button"
              onClick={() => setCheckAttempt((value) => value + 1)}
            >
              {text.retry}
            </button>
          </div>
        )}

        {method === "unsupported" && (
          <p className="pf-note">{text.unsupported}</p>
        )}

        {(method === "password" || method === "google") && (
          <>
            <h3 className="pf-subtitle pf-subtitle-first">
              {method === "google"
                ? text.addTitle
                : t("profilePage.security.password.title")}
            </h3>

            {method === "google" && (
              <p className="pf-note">{text.addHelp}</p>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="pf-grid">
                {method === "password" && (
                  <>
                    {password("current", "current-password")}
                    <div className="pf-spacer" aria-hidden="true" />
                  </>
                )}

                {password("next", "new-password")}
                {password("confirm", "new-password")}
              </div>

              {form.next && (
                <div className="pf-strength" data-level={strength}>
                  <span
                    className="pf-strength-bars"
                    aria-hidden="true"
                  >
                    <i />
                    <i />
                    <i />
                  </span>

                  <span>
                    {t("profilePage.security.password.strength.label")} :{" "}
                    <strong>
                      {t(
                        `profilePage.security.password.strength.${STRENGTH[strength]}`
                      )}
                    </strong>
                  </span>
                </div>
              )}

              {errors.form && (
                <p className="auth-error-text" role="alert">
                  {errors.form}
                </p>
              )}

              <div className="pf-actions">
                <button
                  className="pf-button"
                  type="submit"
                  disabled={saving}
                >
                  {saving
                    ? t("profilePage.security.password.saving")
                    : method === "google"
                      ? text.addButton
                      : t("profilePage.security.password.submit")}
                </button>

                {saved && (
                  <span className="pf-saved" role="status">
                    {t("profilePage.security.password.saved")}
                  </span>
                )}
              </div>
            </form>
          </>
        )}
      </section>

      <div className="pf-two">
        <section className="pf-card">
          <h2>{t("profilePage.security.device.title")}</h2>

          <dl className="pf-facts">
            <div>
              <dt>{t("profilePage.security.device.browser")}</dt>
              <dd>
                {browser || t("profilePage.security.device.unknown")}
              </dd>
            </div>

            <div>
              <dt>{t("profilePage.security.device.system")}</dt>
              <dd>
                {system || t("profilePage.security.device.unknown")}
              </dd>
            </div>

            <div>
              <dt>{t("profilePage.security.device.created")}</dt>
              <dd>{formatDate(user.createdAt, lang)}</dd>
            </div>

            {user.passwordChangedAt && (
              <div>
                <dt>{t("profilePage.security.device.changed")}</dt>
                <dd>{formatDate(user.passwordChangedAt, lang)}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="pf-card">
          <h2>{t("profilePage.security.tips.title")}</h2>

          <ul className="pf-tips">
            {Array.isArray(tips) &&
              tips.map((tip) => <li key={tip}>{tip}</li>)}
          </ul>
        </section>
      </div>
    </>
  );
}