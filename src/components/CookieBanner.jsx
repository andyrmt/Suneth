import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { saveConsent, useCookieConsent } from "../utils/cookieConsent";

/* Bandeau affiché tant que la personne n'a pas fait son choix */
export default function CookieBanner() {
  const { t } = useTranslation();
  const consent = useCookieConsent();

  if (consent.decided) return null;

  return (
    <section
      className="ck-banner"
      aria-label={t("cookieBanner.title")}
    >
      <h2>{t("cookieBanner.title")}</h2>
      <p>{t("cookieBanner.text")}</p>

      <div className="ck-banner-actions">
        <button
          type="button"
          className="ck-btn ck-btn-primary"
          onClick={() =>
            saveConsent({ functional: true, analytics: true, marketing: true })
          }
        >
          {t("cookieBanner.accept")}
        </button>

        <button
          type="button"
          className="ck-btn ck-btn-light"
          onClick={() => saveConsent({})}
        >
          {t("cookieBanner.refuse")}
        </button>

        <Link className="ck-banner-link" to="/cookies#cookie-gestion">
          {t("cookieBanner.customize")}
        </Link>
      </div>
    </section>
  );
}
