import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { contactInfo } from "../../data/data";
import { TERMS_SECTIONS, TERMS_UPDATED } from "../../data/termsData";
import { formatDate } from "../profile/profileUtils";

/* Page « Conditions générales d'utilisation et de vente » */
export default function TermsPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || "fr";

  const [active, setActive] = useState(TERMS_SECTIONS[0]);

  /* Met en avant dans le sommaire la rubrique en cours de lecture */
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible[0]) {
          setActive(visible[0].target.id.replace("cgv-", ""));
        }
      },
      { rootMargin: "-25% 0px -65% 0px" }
    );

    TERMS_SECTIONS.forEach((id) => {
      const element = document.getElementById(`cgv-${id}`);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="tm">
      <header className="tm-hero">
        <div className="container">
          <p className="tm-eyebrow">{t("terms.eyebrow")}</p>
          <h1 className="tm-title">{t("terms.title")}</h1>
          <p className="tm-subtitle">{t("terms.subtitle")}</p>

          <p className="tm-updated">
            {t("terms.updated", {
              date: formatDate(TERMS_UPDATED, lang),
            })}
          </p>
        </div>
      </header>

      <div className="tm-body">
        <div className="container tm-layout">
          <nav className="tm-toc" aria-label={t("terms.tocAria")}>
            <p className="tm-toc-title">{t("terms.tocTitle")}</p>

            <ol>
              {TERMS_SECTIONS.map((id, index) => (
                <li key={id}>
                  <a
                    href={`#cgv-${id}`}
                    className={active === id ? "is-active" : undefined}
                    aria-current={active === id ? "true" : undefined}
                  >
                    <span aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {t(`terms.sections.${id}.title`)}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="tm-content">
            {TERMS_SECTIONS.map((id, index) => {
              const body = t(`terms.sections.${id}.body`, {
                returnObjects: true,
              });

              return (
                <section
                  className="tm-section"
                  id={`cgv-${id}`}
                  key={id}
                  aria-labelledby={`cgv-${id}-title`}
                >
                  <div className="tm-section-head">
                    <span className="tm-num" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <div>
                      <h2 id={`cgv-${id}-title`}>
                        {t(`terms.sections.${id}.title`)}
                      </h2>
                      <p className="tm-summary">
                        {t(`terms.sections.${id}.summary`)}
                      </p>
                    </div>
                  </div>

                  {Array.isArray(body) &&
                    body.map((paragraph, i) => (
                      <p className="tm-text" key={i}>
                        {paragraph}
                      </p>
                    ))}

                  {id === "contact" && (
                    <div className="tm-contact">
                      <dl>
                        <div>
                          <dt>{t("footer.address")}</dt>
                          <dd>{contactInfo.address}</dd>
                        </div>

                        <div>
                          <dt>{t("profilePage.profile.fields.phone")}</dt>
                          <dd>{contactInfo.phone}</dd>
                        </div>
                      </dl>

                      <Link className="tm-link" to="/#contact">
                        {t("terms.contactCta")}
                      </Link>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
