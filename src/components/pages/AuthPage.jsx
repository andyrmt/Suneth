import { useEffect, useRef, useState } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useAuth } from "../../context/useAuth";
import { MIN_PASSWORD_LENGTH } from "../../firebaseAuthService";

import {
  HERO_IMAGE_ENTREPRISES,
  HERO_IMAGE_PARTICULIERS,
  authVisual,
} from "../../data/data";

/* Image du panneau de gauche : une par page.
   Pour une image à vous, ajoutez-la dans data.js (ex. AUTH_IMAGE_SIGNUP)
   et remplacez ici HERO_IMAGE_ENTREPRISES. */
const AUTH_IMAGES = {
  login: HERO_IMAGE_PARTICULIERS,
  signup: HERO_IMAGE_ENTREPRISES,
};

import LogoSvg from "../LogoSvg";
import ProfileUnavailable from "./ProfileUnavailable";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LANGUAGES = [
  { code: "en", label: "EN" },
  { code: "fr", label: "FR" },
  { code: "es", label: "ES" },
];

const LANGUAGE_KEY = "suneth-lang";

const GOOGLE_CANCEL_CODES = new Set([
  "auth/popup-closed-by-user",
  "auth/cancelled-popup-request",
  "auth/user-cancelled",
]);

const REGISTRATION_NOTE = {
  fr: "Ce compte Google n’est pas encore inscrit sur Suneth. Indique ton nom et choisis ton type de compte, puis valide pour terminer ton inscription.",
  en: "This Google account is not registered with Suneth yet. Enter your name and choose your account type, then submit to finish your registration.",
  es: "Esta cuenta de Google aún no está registrada en Suneth. Indica tu nombre y elige tu tipo de cuenta, luego envía para terminar tu registro.",
};

const ANOTHER_ACCOUNT = {
  fr: "Utiliser un autre compte",
  en: "Use another account",
  es: "Usar otra cuenta",
};

function GoogleIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"
      />
      <path
        fill="#FBBC05"
        d="M10.5 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M16.37 12.63c-.03-2.55 2.08-3.78 2.17-3.84-1.18-1.73-3.02-1.97-3.67-2-1.56-.16-3.05.92-3.84.92-.8 0-2.02-.9-3.32-.87-1.7.03-3.28 1-4.16 2.52-1.78 3.08-.46 7.64 1.27 10.14.85 1.22 1.85 2.6 3.17 2.55 1.27-.05 1.75-.82 3.29-.82 1.53 0 1.97.82 3.31.8 1.37-.03 2.23-1.24 3.07-2.47.97-1.41 1.37-2.78 1.39-2.85-.03-.01-2.66-1.02-2.69-4.04zM13.84 5.1c.7-.85 1.17-2.03 1.04-3.2-1 .04-2.23.67-2.95 1.52-.65.75-1.21 1.96-1.06 3.11 1.12.09 2.27-.57 2.97-1.43z" />
    </svg>
  );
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

function getAuthErrorKey(code) {
  switch (code) {
    case "auth/invalid-email":
      return "auth.errors.invalidEmail";

    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
      return "auth.errors.auth/invalid-credential";

    default:
      return code ? `auth.errors.${code}` : "auth.errors.generic";
  }
}

/* Les deux images sont empilées : au changement de page, l'une
   disparaît en fondu pendant que l'autre apparaît (et se pose en douceur) */
function AuthBackground({ active }) {
  return (
    <div className="auth-visual-bg" aria-hidden="true">
      {Object.entries(AUTH_IMAGES).map(([key, url]) => (
        <span
          key={key}
          className={`auth-visual-img${
            active === key ? " is-active" : ""
          }`}
          style={{ backgroundImage: `url("${url}")` }}
        />
      ))}
    </div>
  );
}

function AuthVisual({ isSignup, loading = false }) {
  const { t } = useTranslation();
  const texts = authVisual[isSignup ? "signup" : "login"];
  const mode = isSignup ? "signup" : "login";

  /* Pendant le chargement : des blocs à la place du logo et des textes */
  if (loading) {
    return (
      <aside
        className="auth-visual"
        aria-hidden="true"
      >
        <AuthBackground active={mode} />

        <span
          className="sk-block sk-block-dark"
          style={{ width: 150, height: 34 }}
        />

        <div className="auth-visual-copy">
          <span
            className="sk-block sk-block-dark"
            style={{ width: "92%", height: 42 }}
          />
          <span
            className="sk-block sk-block-dark"
            style={{ width: "66%", height: 42, marginTop: 12 }}
          />
          <span
            className="sk-block sk-block-dark"
            style={{ width: "100%", height: 14, marginTop: 28 }}
          />
          <span
            className="sk-block sk-block-dark"
            style={{ width: "94%", height: 14, marginTop: 10 }}
          />
          <span
            className="sk-block sk-block-dark"
            style={{ width: "58%", height: 14, marginTop: 10 }}
          />
          <span
            className="sk-block sk-block-dark"
            style={{ width: "46%", height: 14, marginTop: 24 }}
          />
        </div>
      </aside>
    );
  }

  return (
    <aside
      className="auth-visual"
    >
      <AuthBackground active={mode} />

      <Link
        className="logo auth-home"
        to="/"
        aria-label={t("nav.logoAria")}
      >
        <span className="logo-icon" aria-hidden="true">
          <LogoSvg />
        </span>

        <span className="logo-text">Suneth</span>
        <span className="logo-dot">.</span>
      </Link>

      <div className="auth-visual-copy auth-visual-copy-in" key={mode}>
        <h2>{texts.title}</h2>
        <p>{texts.text}</p>
        <p>{texts.tagline}</p>
      </div>
    </aside>
  );
}

export default function AuthPage({ mode = "login" }) {
  const isSignup = mode === "signup";

  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || "en";

  const {
    user,
    authUser,
    ready,
    profileError,
    login,
    loginWithGoogle,
    loginWithApple,
    signup,
    completeRegistration,
    resetPassword,
    resendVerification,
    checkSignupVerified,
    logout,
  } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  /* Arrivée depuis le bouton « Continuer » de la page de validation Firebase */
  const justVerified =
    new URLSearchParams(location.search).get("verified") === "1";

  const from = location.state?.from;
  const redirectTo = from
    ? `${from.pathname || "/"}${from.search || ""}${from.hash || ""}`
    : "/";

  const [values, setValues] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
    type: "particuliers",
  });

  const [visible, setVisible] = useState({
    password: false,
    confirm: false,
  });

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [busyProvider, setBusyProvider] = useState("");

  /* « Mot de passe oublié » : formulaire à un seul champ, puis confirmation */
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  /* Inscription terminée : écran « Vérifiez votre e-mail » */
  const [verifySent, setVerifySent] = useState(null);
  /* Connexion refusée parce que l'adresse e-mail n'est pas vérifiée */
  const [needsVerify, setNeedsVerify] = useState(false);
  /* "", "sending", "sent", "already", "tooMany" ou "error" */
  const [resendState, setResendState] = useState("");
  /* Écran de vérification : "", "checking", "verified" ou "notYet" */
  const [verifyCheck, setVerifyCheck] = useState("");

  const submittingRef = useRef(false);
  const checkingRef = useRef(false);

  /* Demande à Firebase si le lien a été ouvert (sans connecter la personne) */
  const runCheck = async (manual = false) => {
    if (checkingRef.current || !verifySent || !values.password) return;

    checkingRef.current = true;

    if (manual) setVerifyCheck("checking");

    try {
      const ok = await checkSignupVerified({
        email: verifySent.email,
        password: values.password,
      });

      if (ok) setVerifyCheck("verified");
      else if (manual) setVerifyCheck("notYet");
    } catch {
      if (manual) setVerifyCheck("notYet");
    } finally {
      checkingRef.current = false;
    }
  };

  /* Au retour sur l'onglet (après avoir ouvert le lien), on revérifie */
  useEffect(() => {
    if (!verifySent || verifyCheck === "verified") return undefined;

    const onFocus = () => runCheck(false);

    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  });

  const visibilityLabels = {
    show: t("auth.visibility.show"),
    hide: t("auth.visibility.hide"),
  };

  const languageCode = language.slice(0, 2).toLowerCase();
  const registrationNote =
    REGISTRATION_NOTE[languageCode] || REGISTRATION_NOTE.fr;
  const anotherAccount =
    ANOTHER_ACCOUNT[languageCode] || ANOTHER_ACCOUNT.fr;

  /*
   * Compte Google déjà connecté (donc déjà présent dans Firebase
   * Auth) mais sans profil Suneth : on termine l'inscription de CE
   * compte au lieu d'en créer un nouveau avec e-mail + mot de passe.
   */
  const completingGoogle =
    isSignup &&
    Boolean(authUser) &&
    !user &&
    profileError === "profile/registration-required";

  if (!ready) {
    return (
      <section className="auth" aria-busy="true">
        <div className="auth-shell">
          <AuthVisual isSignup={isSignup} loading />

          <div className="auth-card" aria-hidden="true">
            <div className="auth-form-wrap">
              <span
                className="sk-block"
                style={{ width: "60%", height: 34 }}
              />

              <span
                className="sk-block"
                style={{ width: "85%", height: 16, marginTop: 14 }}
              />

              {isSignup && (
                <span
                  className="sk-block"
                  style={{ height: 46, marginTop: 34 }}
                />
              )}

              <span
                className="sk-block"
                style={{
                  height: 46,
                  marginTop: isSignup ? 18 : 34,
                }}
              />

              <span
                className="sk-block"
                style={{ height: 46, marginTop: 18 }}
              />

              {isSignup && (
                <span
                  className="sk-block"
                  style={{ height: 46, marginTop: 18 }}
                />
              )}

              {!isSignup && (
                <span
                  className="sk-block"
                  style={{
                    width: 130,
                    height: 14,
                    marginTop: 5,
                    marginLeft: "auto",
                  }}
                />
              )}

              <span
                className="sk-block"
                style={{
                  height: 46,
                  marginTop: isSignup ? 28 : 21,
                }}
              />

              <span
                className="sk-block"
                style={{ height: 46, marginTop: 12 }}
              />

              <span
                className="sk-block"
                style={{ height: 46, marginTop: 12 }}
              />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (
    authUser &&
    !user &&
    profileError &&
    profileError !== "profile/registration-required" &&
    !loading
  ) {
    return (
      <section className="auth">
        <div className="auth-card">
          <ProfileUnavailable />
        </div>
      </section>
    );
  }

  /*
   * Redirige vers l'inscription si le compte Google n'a pas
   * de profil Suneth, sauf si la personne vient de cliquer
   * volontairement sur « Se connecter ».
   */
  if (
    authUser &&
    !user &&
    profileError === "profile/registration-required" &&
    !isSignup &&
    !location.state?.allowLogin &&
    !loading
  ) {
    return (
      <Navigate
        to="/inscription"
        replace
        state={{
          ...location.state,
          registrationRequired: true,
        }}
      />
    );
  }

  if (user && !loading) {
    return (
      <>
        <Navigate to={redirectTo} replace />
        <div aria-busy="true" style={{ minHeight: "100vh" }} />
      </>
    );
  }

  const clearFeedback = () => {
    setErrors({});
    setFormError("");
    setNeedsVerify(false);
    setResendState("");
    setVisible({
      password: false,
      confirm: false,
    });
  };

  const openReset = () => {
    clearFeedback();
    setResetSent(false);
    setResetMode(true);
  };

  const closeReset = () => {
    clearFeedback();
    setResetSent(false);
    setResetMode(false);
  };

  const setField = (field) => (event) => {
    const { value } = event.target;

    setValues((current) => ({
      ...current,
      [field]: value,
    }));

    setErrors((current) => ({
      ...current,
      [field]: undefined,
    }));

    setFormError("");
    setNeedsVerify(false);
    setResendState("");
  };

  const toggleVisibility = (field) => {
    setVisible((current) => ({
      ...current,
      [field]: !current[field],
    }));
  };

  const validate = () => {
    const found = {};

    if (isSignup && !values.name.trim()) {
      found.name = "required";
    }

    if (completingGoogle) return found;

    if (!values.email.trim()) {
      found.email = "required";
    } else if (!EMAIL_PATTERN.test(values.email.trim())) {
      found.email = "invalidEmail";
    }

    /* « Mot de passe oublié » : seule l'adresse e-mail compte */
    if (resetMode) return found;

    if (!values.password) {
      found.password = "required";
    } else if (isSignup && values.password.length < MIN_PASSWORD_LENGTH) {
      found.password = "weakPassword";
    }

    if (isSignup && values.confirm !== values.password) {
      found.confirm = "mismatch";
    }

    return found;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading || submittingRef.current) return;

    const found = validate();
    setErrors(found);

    if (Object.keys(found).length > 0) return;

    submittingRef.current = true;
    setLoading(true);
    setFormError("");
    setNeedsVerify(false);
    setResendState("");

    /* « Mot de passe oublié » : même message que l'adresse existe ou non */
    if (resetMode) {
      try {
        await resetPassword({ email: values.email, language });
        setResetSent(true);
      } catch (error) {
        setFormError(
          error?.code === "auth/too-many-requests"
            ? t("auth.reset.tooMany")
            : t("auth.errors.generic")
        );
      } finally {
        submittingRef.current = false;
        setLoading(false);
      }

      return;
    }

    try {
      if (completingGoogle) {
        await completeRegistration({
          name: values.name,
          type: values.type,
          language,
        });
      } else if (isSignup) {
        const result = await signup({ ...values, language });

        /* Pas de connexion : il faut d'abord ouvrir le lien reçu par e-mail */
        setVerifySent({
          email: result.email,
          emailSent: result.emailSent,
        });
        return;
      } else {
        await login(values);
      }

      navigate(redirectTo, { replace: true });
    } catch (error) {
      const errorKey = getAuthErrorKey(error?.code);

      setNeedsVerify(
        !isSignup && error?.code === "auth/email-not-verified"
      );

      setFormError(
        t(errorKey, {
          defaultValue: t("auth.errors.generic"),
        })
      );
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  /* Renvoie le lien de vérification (le mot de passe prouve que le compte
     est bien celui de la personne) */
  const handleResend = async () => {
    if (resendState === "sending") return;

    const email = (verifySent?.email || values.email).trim();

    if (!email || !values.password) {
      setResendState("error");
      return;
    }

    setResendState("sending");

    try {
      const result = await resendVerification({
        email,
        password: values.password,
        language,
      });

      setResendState(result?.alreadyVerified ? "already" : "sent");
    } catch (error) {
      setResendState(
        error?.code === "auth/too-many-requests"
          ? "tooMany"
          : "error"
      );
    }
  };

  /* Adresse confirmée : on connecte la personne avec ses identifiants */
  const handleEnter = async () => {
    if (loading || submittingRef.current) return;

    submittingRef.current = true;
    setLoading(true);
    setFormError("");

    try {
      await login({
        email: verifySent.email,
        password: values.password,
      });

      navigate(redirectTo, { replace: true });
    } catch (error) {
      setFormError(
        t(getAuthErrorKey(error?.code), {
          defaultValue: t("auth.errors.generic"),
        })
      );
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const leaveVerify = () => {
    clearFeedback();
    setVerifySent(null);
    setVerifyCheck("");
    setValues((current) => ({
      ...current,
      password: "",
      confirm: "",
    }));
  };

  const renderResendFeedback = () => {
    if (resendState === "sent") {
      return (
        <p className="auth-note" role="status">
          {t("auth.verify.resent")}
        </p>
      );
    }

    if (resendState === "already") {
      return (
        <p className="auth-note" role="status">
          {t("auth.verify.already")}
        </p>
      );
    }

    if (resendState === "tooMany") {
      return (
        <p className="auth-alert" role="alert">
          {t("auth.reset.tooMany")}
        </p>
      );
    }

    if (resendState === "error") {
      return (
        <p className="auth-alert" role="alert">
          {t("auth.verify.resendError")}
        </p>
      );
    }

    return null;
  };

  const handleProvider = async (signIn, name) => {
    if (loading || submittingRef.current) return;

    submittingRef.current = true;
    setLoading(true);
    setBusyProvider(name);
    setFormError("");

    try {
      await signIn({
        signup: isSignup,
        type: values.type,
        language,
      });

      navigate(redirectTo, { replace: true });
    } catch (error) {
      const code = error?.code;

      if (code === "profile/registration-required") {
        navigate("/inscription", {
          replace: true,
          state: {
            ...location.state,
            registrationRequired: true,
          },
        });
        return;
      }

      if (GOOGLE_CANCEL_CODES.has(code)) return;

      let message;

      if (code === "auth/popup-blocked") {
        message = t("auth.social.errors.popupBlocked");
      } else if (code === "auth/unauthorized-domain") {
        message = t("auth.social.errors.unauthorizedDomain");
      } else if (code === "auth/operation-not-allowed") {
        message = t("auth.social.errors.notEnabled");
      } else if (
        code === "auth/account-exists-with-different-credential"
      ) {
        message = t("auth.social.errors.exists");
      } else {
        message = t(getAuthErrorKey(code), {
          defaultValue: t("auth.errors.generic"),
        });
      }

      setFormError(message);
    } finally {
      submittingRef.current = false;
      setLoading(false);
      setBusyProvider("");
    }
  };

  const renderField = ({
    field,
    type = "text",
    autoComplete,
    readOnly = false,
    forcedValue,
  }) => {
    const errorKey = errors[field];
    const id = `auth-${field}`;
    const isPassword = type === "password";
    const isVisible = isPassword && visible[field];
    const fieldLabel = t(`auth.fields.${field}`);

    const buttonLabel = isVisible
      ? visibilityLabels.hide
      : visibilityLabels.show;

    const input = (
      <input
        id={id}
        name={field}
        type={isPassword && isVisible ? "text" : type}
        autoComplete={autoComplete}
        value={forcedValue ?? values[field]}
        onChange={readOnly ? undefined : setField(field)}
        readOnly={readOnly}
        placeholder={t(`auth.placeholders.${field}`)}
        className={errorKey ? "is-invalid" : ""}
        aria-invalid={errorKey ? "true" : undefined}
        aria-describedby={errorKey ? `${id}-error` : undefined}
      />
    );

    return (
      <div className="auth-field">
        <label htmlFor={id}>{fieldLabel}</label>

        {isPassword ? (
          <div className="auth-password-wrap">
            {input}

            <button
              className="auth-password-toggle"
              type="button"
              onClick={() => toggleVisibility(field)}
              aria-label={`${buttonLabel} : ${fieldLabel}`}
              aria-controls={id}
              title={buttonLabel}
            >
              <EyeIcon visible={isVisible} />
            </button>
          </div>
        ) : (
          input
        )}

        {errorKey && (
          <span className="auth-error-text" id={`${id}-error`}>
            {t(`auth.errors.${errorKey}`)}
          </span>
        )}
      </div>
    );
  };

  const changeLanguage = (code) => {
    i18n.changeLanguage(code);
    document.documentElement.lang = code;

    try {
      window.localStorage.setItem(LANGUAGE_KEY, code);
    } catch {
      // Le choix reste valable pendant la session.
    }
  };

  return (
    <section className="auth">
      <div className="auth-shell">
        <AuthVisual isSignup={isSignup} />

        <div className="auth-card">
          <div
            className="profile-lang auth-lang"
            role="group"
            aria-label={t("profile.languageAria")}
            style={{
              "--lang-index": Math.max(
                0,
                LANGUAGES.findIndex(
                  (item) => item.code === language
                )
              ),
            }}
          >
            <span
              className="profile-lang-thumb"
              aria-hidden="true"
            />

            {LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                className={language === item.code ? "active" : ""}
                aria-pressed={language === item.code}
                aria-label={t(`profile.languages.${item.code}`)}
                onClick={() => changeLanguage(item.code)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div
            className="auth-form-wrap auth-form-in"
            key={
              verifySent
                ? "verify"
                : isSignup
                  ? "signup"
                  : resetMode
                    ? "reset"
                    : "login"
            }
          >
            <h1>
              {verifySent
                ? t("auth.verify.title")
                : resetMode
                ? t("auth.reset.title")
                : t(isSignup ? "auth.signupTitle" : "auth.loginTitle")}
            </h1>

            <p className="auth-lead">
              {verifySent
                ? t("auth.verify.text", { email: verifySent.email })
                : resetMode
                ? t("auth.reset.text")
                : t(isSignup ? "auth.signupText" : "auth.loginText")}
            </p>

            {verifySent ? (
              <div className="auth-verify">
                {formError && (
                  <p className="auth-alert" role="alert">
                    {formError}
                  </p>
                )}

                {verifyCheck === "verified" ? (
                  <>
                    <p
                      className="contact-status is-sent"
                      style={{ margin: "0 0 16px" }}
                      role="status"
                    >
                      {t("auth.verify.checked")}
                    </p>

                    <button
                      className="auth-submit"
                      type="button"
                      onClick={handleEnter}
                      disabled={loading}
                    >
                      {loading
                        ? t("auth.loading")
                        : t("auth.verify.enter")}
                    </button>
                  </>
                ) : (
                  <>
                    {!verifySent.emailSent && (
                      <p className="auth-alert" role="alert">
                        {t("auth.verify.notSent")}
                      </p>
                    )}

                    <p className="auth-note" role="status">
                      {t("auth.verify.hint")}
                    </p>

                    {verifyCheck === "notYet" && (
                      <p className="auth-note" role="status">
                        {t("auth.verify.notYet")}
                      </p>
                    )}

                    {renderResendFeedback()}

                    <button
                      className="auth-submit"
                      type="button"
                      onClick={() => runCheck(true)}
                      disabled={verifyCheck === "checking"}
                    >
                      {verifyCheck === "checking"
                        ? t("auth.loading")
                        : t("auth.verify.checkNow")}
                    </button>

                    <button
                      className="auth-forgot is-center"
                      type="button"
                      onClick={handleResend}
                      disabled={resendState === "sending"}
                    >
                      {resendState === "sending"
                        ? t("auth.loading")
                        : t("auth.verify.resend")}
                    </button>
                  </>
                )}

                <Link
                  className="auth-forgot is-center"
                  to="/connexion"
                  state={location.state}
                  onClick={leaveVerify}
                >
                  {t("auth.verify.toLogin")}
                </Link>
              </div>
            ) : (
            <form onSubmit={handleSubmit} noValidate>
              {isSignup &&
                (completingGoogle ||
                  location.state?.registrationRequired) && (
                  <p className="auth-note" role="status">
                    {registrationNote}
                  </p>
                )}

              {justVerified && !isSignup && !resetMode && !formError && (
                <p
                  className="contact-status is-sent"
                  style={{ margin: "0 0 16px" }}
                  role="status"
                >
                  {t("auth.verify.confirmed")}
                </p>
              )}

              {formError && (
                <p className="auth-alert" role="alert">
                  {formError}
                </p>
              )}

              {needsVerify && !resetMode && (
                <>
                  {renderResendFeedback()}

                  <button
                    className="auth-forgot is-center"
                    style={{ margin: "-4px auto 14px" }}
                    type="button"
                    onClick={handleResend}
                    disabled={loading || resendState === "sending"}
                  >
                    {resendState === "sending"
                      ? t("auth.loading")
                      : t("auth.verify.resend")}
                  </button>
                </>
              )}

              {resetMode ? (
                resetSent ? (
                  <>
                    <p className="auth-note" role="status">
                      {t("auth.reset.sent", {
                        email: values.email.trim(),
                      })}
                    </p>

                    <button
                      className="auth-forgot is-center"
                      type="button"
                      onClick={closeReset}
                    >
                      {t("auth.reset.back")}
                    </button>
                  </>
                ) : (
                  <>
                    {renderField({
                      field: "email",
                      type: "email",
                      autoComplete: "email",
                    })}

                    <button
                      className="auth-submit"
                      type="submit"
                      disabled={loading}
                    >
                      {loading
                        ? t("auth.loading")
                        : t("auth.reset.submit")}
                    </button>

                    <button
                      className="auth-forgot is-center"
                      type="button"
                      onClick={closeReset}
                      disabled={loading}
                    >
                      {t("auth.reset.back")}
                    </button>
                  </>
                )
              ) : (
              <>
              {isSignup &&
                renderField({
                  field: "name",
                  autoComplete: "name",
                })}

              {renderField({
                field: "email",
                type: "email",
                autoComplete: "email",
                readOnly: completingGoogle,
                forcedValue: completingGoogle
                  ? authUser.email
                  : undefined,
              })}

              {isSignup && (
                <fieldset className="auth-type">
                  <legend>{t("auth.accountType")}</legend>

                  {["particuliers", "entreprises"].map((type) => (
                    <label className="auth-type-option" key={type}>
                      <input
                        type="radio"
                        name="type"
                        value={type}
                        checked={values.type === type}
                        onChange={setField("type")}
                      />

                      <span>{t(`audiences.${type}`)}</span>
                    </label>
                  ))}
                </fieldset>
              )}

              {!completingGoogle &&
                renderField({
                field: "password",
                type: "password",
                autoComplete: isSignup
                  ? "new-password"
                  : "current-password",
              })}

              {!isSignup && !completingGoogle && (
                <button
                  className="auth-forgot"
                  type="button"
                  onClick={openReset}
                >
                  {t("auth.reset.link")}
                </button>
              )}

              {isSignup &&
                !completingGoogle &&
                renderField({
                  field: "confirm",
                  type: "password",
                  autoComplete: "new-password",
                })}

              <button
                className="auth-submit"
                type="submit"
                disabled={loading}
              >
                {loading
                  ? t("auth.loading")
                  : t(
                      isSignup
                        ? "auth.signupSubmit"
                        : "auth.loginSubmit"
                    )}
              </button>

              {!completingGoogle && (
              <>
              <button
                className="auth-google"
                type="button"
                onClick={() =>
                  handleProvider(loginWithGoogle, "google")
                }
                disabled={loading}
                aria-busy={busyProvider === "google"}
              >
                <GoogleIcon />

                {busyProvider === "google"
                  ? t("auth.loading")
                  : t(
                      isSignup
                        ? "auth.google.signup"
                        : "auth.google.login"
                    )}
              </button>

              <button
                className="auth-google"
                type="button"
                onClick={() =>
                  handleProvider(loginWithApple, "apple")
                }
                disabled={loading}
                aria-busy={busyProvider === "apple"}
              >
                <AppleIcon />

                {busyProvider === "apple"
                  ? t("auth.loading")
                  : t(
                      isSignup
                        ? "auth.apple.signup"
                        : "auth.apple.login"
                    )}
              </button>
              </>
              )}

              {completingGoogle && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => logout().catch(() => {})}
                  style={{
                    display: "block",
                    margin: "14px auto 0",
                    background: "none",
                    border: 0,
                    padding: 0,
                    font: "inherit",
                    color: "var(--primary)",
                    textDecoration: "underline",
                    cursor: "pointer",
                  }}
                >
                  {anotherAccount}
                </button>
              )}
              </>
              )}
            </form>
            )}

            {!resetMode && !verifySent && (
            <p className="auth-switch">
              {t(isSignup ? "auth.haveAccount" : "auth.noAccount")}{" "}

              <Link
                to={isSignup ? "/connexion" : "/inscription"}
                state={{
                  ...location.state,
                  allowLogin:
                    isSignup &&
                    Boolean(authUser) &&
                    !user &&
                    profileError === "profile/registration-required",
                }}
                onClick={clearFeedback}
              >
                {t(isSignup ? "auth.tabLogin" : "auth.tabSignup")}
              </Link>
            </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}