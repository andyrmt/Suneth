import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { contactInfo } from "../../data/data";
import {
  PRIVACY_EMAIL,
  PRIVACY_SECTIONS,
  PRIVACY_SUMMARY,
  PRIVACY_UPDATED,
} from "../../data/privacyData";
import { formatDate } from "../profile/profileUtils";

/* Petites icônes des cartes « en un coup d'œil » */
const ICONS = {
  shield: <path d="M12 3 5 6v5c0 4.5 3 8.2 7 10 4-1.8 7-5.5 7-10V6l-7-3Zm-1.2 12.2-3-3 1.4-1.4 1.6 1.6 3.6-3.6 1.4 1.4-5 5Z" />,
  lock: <path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1Zm2 0h6V8a3 3 0 0 0-6 0v2Zm3 4a1.6 1.6 0 0 0-.8 3v2h1.6v-2a1.6 1.6 0 0 0-.8-3Z" />,
  user: <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.4 0-8 2.2-8 5v2h10.2a6 6 0 0 1 .8-8.6A9 9 0 0 0 12 14Zm6 8-3-3 1.4-1.4 1.6 1.6 3.6-3.6L23 17l-5 5Z" />,
  cookie: <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-4-4 4 4 0 0 1-4-4 2 2 0 0 1-2-2Zm-4 9a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm4 5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm4-3a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z" />,
};

/* Page « Politique de confidentialité » */
export default function PrivacyPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || "fr";

  const [active, setActive] = useState(PRIVACY_SECTIONS[0]);

  /* Met en avant dans le sommaire la rubrique en cours de lecture */
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible[0]) {
          setActive(visible[0].target.id.replace("pv-", ""));
        }
      },
      { rootMargin: "-25% 0px -65% 0px" }
    );

    PRIVACY_SECTIONS.forEach((id) => {
      const element = document.getElementById(`pv-${id}`);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="tm pv">
      {/* 01 — En-tête */}
      <header className="tm-hero">
        <div className="container">
          <p className="tm-eyebrow">{t("privacy.eyebrow")}</p>
          <h1 className="tm-title">{t("privacy.title")}</h1>
          <p className="tm-subtitle">{t("privacy.subtitle")}</p>
          <p className="tm-lead">{t("privacy.lead")}</p>

          <p className="tm-updated">
            {t("privacy.updated", {
              date: formatDate(PRIVACY_UPDATED, lang),
            })}
          </p>
        </div>
      </header>

      {/* 02 — En un coup d'œil */}
      <section className="pv-summary" aria-labelledby="pv-summary-title">
        <div className="container">
          <h2 id="pv-summary-title" className="pv-summary-title">
            {t("privacy.summaryTitle")}
          </h2>

          <ul className="pv-cards">
            {PRIVACY_SUMMARY.map(({ id, section, icon }) => (
              <li key={id}>
                <a className="pv-card" href={`#pv-${section}`}>
                  <span className="pv-card-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      {ICONS[icon]}
                    </svg>
                  </span>

                  <h3>{t(`privacy.summary.${id}.title`)}</h3>
                  <p>{t(`privacy.summary.${id}.text`)}</p>

                  <span className="pv-card-more">
                    {t("privacy.learnMore")}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 03 — Contenu */}
      <div className="tm-body pv-body">
        <div className="container tm-layout">
          <nav className="tm-toc" aria-label={t("privacy.tocAria")}>
            <p className="tm-toc-title">{t("privacy.tocTitle")}</p>

            <ol>
              {PRIVACY_SECTIONS.map((id, index) => (
                <li key={id}>
                  <a
                    href={`#pv-${id}`}
                    className={active === id ? "is-active" : undefined}
                    aria-current={active === id ? "true" : undefined}
                  >
                    <span aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {t(`privacy.sections.${id}.title`)}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="tm-content">
            {PRIVACY_SECTIONS.map((id, index) => {
              const body = t(`privacy.sections.${id}.body`, {
                returnObjects: true,
              });

              return (
                <section
                  className="tm-section"
                  id={`pv-${id}`}
                  key={id}
                  aria-labelledby={`pv-${id}-title`}
                >
                  <div className="tm-section-head">
                    <span className="tm-num" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <div>
                      <h2 id={`pv-${id}-title`}>
                        {t(`privacy.sections.${id}.title`)}
                      </h2>
                      <p className="tm-summary">
                        {t(`privacy.sections.${id}.summary`)}
                      </p>
                    </div>
                  </div>

                  {Array.isArray(body) &&
                    body.map((paragraph, i) => (
                      <p className="tm-text" key={i}>
                        {paragraph}
                      </p>
                    ))}
                </section>
              );
            })}
          </div>
        </div>
      </div>

      {/* 04 — Contact */}
      <section className="pv-contact" aria-labelledby="pv-contact-title">
        <div className="container pv-contact-inner">
          <div>
            <h2 id="pv-contact-title">{t("privacy.contact.title")}</h2>
            <p>{t("privacy.contact.text")}</p>

            <a className="pv-email" href={`mailto:${PRIVACY_EMAIL}`}>
              {PRIVACY_EMAIL}
            </a>

            <p className="pv-address">{contactInfo.address}</p>
          </div>

          <a className="pv-contact-button" href={`mailto:${PRIVACY_EMAIL}`}>
            {t("privacy.contact.button")}
          </a>
        </div>
      </section>
    </div>
  );
}
