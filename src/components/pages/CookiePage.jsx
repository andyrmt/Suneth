import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  COOKIE_ROWS,
  COOKIE_TYPES,
  COOKIE_UPDATED,
} from "../../data/cookieData";
import { PRIVACY_EMAIL } from "../../data/privacyData";
import { formatDate } from "../profile/profileUtils";
import { saveConsent, useCookieConsent } from "../../utils/cookieConsent";

const OPTIONAL = ["functional", "analytics", "marketing"];

/* Page « Politique des cookies » */
export default function CookiePage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || "fr";
  const consent = useCookieConsent();

  /* Choix en cours de modification (enregistrés avec le bouton) */
  const [choice, setChoice] = useState({
    functional: consent.functional,
    analytics: consent.analytics,
    marketing: consent.marketing,
  });
  const [saved, setSaved] = useState(false);

  const thirdParty = t("cookiePolicy.thirdparty.items", {
    returnObjects: true,
  });

  function change(id) {
    setChoice((current) => ({ ...current, [id]: !current[id] }));
    setSaved(false);
  }

  function apply(next) {
    setChoice(next);
    saveConsent(next);
    setSaved(true);
  }

  return (
    <div className="tm ck">
      {/* 01 — En-tête */}
      <header className="tm-hero">
        <div className="container">
          <p className="tm-eyebrow">{t("cookiePolicy.eyebrow")}</p>
          <h1 className="tm-title">{t("cookiePolicy.title")}</h1>
          <p className="tm-subtitle">{t("cookiePolicy.subtitle")}</p>
          <p className="tm-lead">{t("cookiePolicy.lead")}</p>

          <p className="tm-updated">
            {t("cookiePolicy.updated", {
              date: formatDate(COOKIE_UPDATED, lang),
            })}
          </p>
        </div>
      </header>

      {/* 02 — Comprendre les cookies */}
      <section className="ck-section">
        <div className="container ck-narrow">
          <h2>{t("cookiePolicy.overview.title")}</h2>

          {t("cookiePolicy.overview.body", { returnObjects: true }).map(
            (paragraph, i) => (
              <p className="ck-text" key={i}>
                {paragraph}
              </p>
            )
          )}
        </div>
      </section>

      {/* 03 — Types de cookies */}
      <section className="ck-section ck-alt">
        <div className="container">
          <h2>{t("cookiePolicy.types.title")}</h2>

          <ul className="ck-types">
            {COOKIE_TYPES.map(({ id, used }) => (
              <li className="ck-type" key={id}>
                <span className={`ck-badge ${used ? "is-used" : ""}`}>
                  {t(
                    used
                      ? "cookiePolicy.types.used"
                      : "cookiePolicy.types.unused"
                  )}
                </span>

                <h3>{t(`cookiePolicy.types.items.${id}.title`)}</h3>
                <p>{t(`cookiePolicy.types.items.${id}.text`)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 04 — Tableau des cookies */}
      <section className="ck-section">
        <div className="container">
          <h2>{t("cookiePolicy.table.title")}</h2>
          <p className="ck-text ck-narrow">{t("cookiePolicy.table.text")}</p>

          <div className="ck-table-wrap">
            <table className="ck-table">
              <thead>
                <tr>
                  <th scope="col">{t("cookiePolicy.table.name")}</th>
                  <th scope="col">{t("cookiePolicy.table.category")}</th>
                  <th scope="col">{t("cookiePolicy.table.purpose")}</th>
                  <th scope="col">{t("cookiePolicy.table.duration")}</th>
                </tr>
              </thead>

              <tbody>
                {COOKIE_ROWS.map((row) => (
                  <tr key={row.id}>
                    <td data-label={t("cookiePolicy.table.name")}>
                      <code>{row.name}</code>
                    </td>
                    <td data-label={t("cookiePolicy.table.category")}>
                      {t(`cookiePolicy.types.items.${row.type}.title`)}
                    </td>
                    <td data-label={t("cookiePolicy.table.purpose")}>
                      {t(`cookiePolicy.table.rows.${row.id}`)}
                    </td>
                    <td data-label={t("cookiePolicy.table.duration")}>
                      {t(`cookiePolicy.table.durations.${row.duration}`)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="ck-note">{t("cookiePolicy.table.note")}</p>
        </div>
      </section>

      {/* 05 — Services tiers */}
      <section className="ck-section ck-alt">
        <div className="container">
          <h2>{t("cookiePolicy.thirdparty.title")}</h2>
          <p className="ck-text ck-narrow">
            {t("cookiePolicy.thirdparty.text")}
          </p>

          <ul className="ck-third">
            {Array.isArray(thirdParty) &&
              thirdParty.map((item) => (
                <li key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </li>
              ))}
          </ul>
        </div>
      </section>

      {/* 06 — Gérer ses préférences */}
      <section className="ck-section" id="cookie-gestion">
        <div className="container ck-narrow">
          <h2>{t("cookiePolicy.manage.title")}</h2>
          <p className="ck-text">{t("cookiePolicy.manage.text")}</p>

          <ul className="ck-prefs">
            <li className="ck-pref">
              <div>
                <h3>{t("cookiePolicy.manage.necessary.title")}</h3>
                <p>{t("cookiePolicy.manage.necessary.text")}</p>
              </div>

              <span className="ck-always">
                {t("cookiePolicy.manage.always")}
              </span>
            </li>

            {OPTIONAL.map((id) => (
              <li className="ck-pref" key={id}>
                <div>
                  <h3 id={`ck-${id}`}>
                    {t(`cookiePolicy.manage.${id}.title`)}
                  </h3>
                  <p>{t(`cookiePolicy.manage.${id}.text`)}</p>
                </div>

                <label className="ck-switch">
                  <input
                    type="checkbox"
                    role="switch"
                    checked={choice[id]}
                    aria-labelledby={`ck-${id}`}
                    onChange={() => change(id)}
                  />
                  <span aria-hidden="true" />
                </label>
              </li>
            ))}
          </ul>

          <div className="ck-actions">
            <button
              type="button"
              className="ck-btn ck-btn-primary"
              onClick={() => apply(choice)}
            >
              {t("cookiePolicy.manage.save")}
            </button>

            <button
              type="button"
              className="ck-btn ck-btn-outline"
              onClick={() =>
                apply({ functional: true, analytics: true, marketing: true })
              }
            >
              {t("cookiePolicy.manage.acceptAll")}
            </button>

            <button
              type="button"
              className="ck-btn ck-btn-outline"
              onClick={() => apply({ functional: false, analytics: false, marketing: false })}
            >
              {t("cookiePolicy.manage.refuseAll")}
            </button>
          </div>

          <p className="ck-saved" role="status">
            {saved ? t("cookiePolicy.manage.saved") : ""}
          </p>
        </div>
      </section>

      {/* 07 — Informations complémentaires */}
      <section className="ck-section ck-alt">
        <div className="container ck-narrow">
          <h2>{t("cookiePolicy.more.title")}</h2>

          {["browser", "withdraw", "changes"].map((id) => (
            <details className="ck-more" key={id}>
              <summary>{t(`cookiePolicy.more.${id}.title`)}</summary>

              {t(`cookiePolicy.more.${id}.body`, {
                returnObjects: true,
              }).map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </details>
          ))}

          <p className="ck-text">
            {t("cookiePolicy.more.privacy")}{" "}
            <Link className="ck-inline" to="/confidentialite">
              {t("cookiePolicy.more.privacyLink")}
            </Link>
          </p>
        </div>
      </section>

      {/* 08 — Contact */}
      <section className="pv-contact" aria-labelledby="ck-contact-title">
        <div className="container pv-contact-inner">
          <div>
            <h2 id="ck-contact-title">{t("cookiePolicy.contact.title")}</h2>
            <p>{t("cookiePolicy.contact.text")}</p>

            <a className="pv-email" href={`mailto:${PRIVACY_EMAIL}`}>
              {PRIVACY_EMAIL}
            </a>
          </div>

          <a className="pv-contact-button" href={`mailto:${PRIVACY_EMAIL}`}>
            {t("cookiePolicy.contact.button")}
          </a>
        </div>
      </section>
    </div>
  );
}
