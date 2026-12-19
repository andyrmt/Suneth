import { useState } from "react";
import { useTranslation } from "react-i18next";

import { faqContent } from "../data/data";
import useReveal from "../utils/useReveal";
import SkeletonImage from "./SkeletonImage";

export default function Faq({ audience = "particuliers" }) {
  const { t, i18n } = useTranslation();
  const content = faqContent[audience];
  
  /* La clé change aussi avec la langue : les éléments recréés
     lors d'un changement de langue sont ré-observés et réapparaissent */
  const revealRef = useReveal(`${audience}|${i18n.resolvedLanguage}`);

  /* Une seule question ouverte à la fois, par profil */
  const [opened, setOpened] = useState({ audience, index: null });
  const openIndex = opened.audience === audience ? opened.index : null;

  function toggle(index) {
    setOpened({ audience, index: openIndex === index ? null : index });
  }

  return (
    <section
      ref={revealRef}
      className="faq section"
      id="faq"
      aria-labelledby="faq-titre"
    >
      <div className="container faq-grid" key={audience}>
        {/* Image à gauche */}
        <div className="faq-media" data-reveal="left">
          <SkeletonImage
            src={content.image}
            alt={t(`faq.${audience}.imageAlt`, {
              defaultValue: content.imageAlt,
            })}
            loading="lazy"
          />
        </div>

        {/* Questions à droite */}
        <div className="faq-content">
          <h2 id="faq-titre" data-reveal="up">
            {t("faq.title")}
          </h2>

          <div className="faq-list">
            {content.questions.map((item, index) => {
              const isOpen = openIndex === index;

              /* Question et réponse : traduites si la clé existe,
                 sinon texte de data.js (français) */
              const key = `faq.${audience}.items.${index}`;
              const question = t(`${key}.question`, {
                defaultValue: item.question,
              });
              const answer = t(`${key}.answer`, {
                defaultValue: item.answer,
              });

              return (
                <div
                  className="faq-item"
                  key={index}
                  data-reveal="up"
                  style={{ "--reveal-delay": `${index * 0.08}s` }}
                >
                  <h3>
                    <button
                      type="button"
                      className="faq-question"
                      id={`faq-question-${index}`}
                      aria-expanded={isOpen}
                      aria-controls={`faq-reponse-${index}`}
                      onClick={() => toggle(index)}
                    >
                      <span>{question}</span>
                      <span className="faq-icon" aria-hidden="true" />
                    </button>
                  </h3>

                  <div
                    className={`faq-answer ${isOpen ? "is-open" : ""}`}
                    id={`faq-reponse-${index}`}
                    role="region"
                    aria-labelledby={`faq-question-${index}`}
                  >
                    <div>
                      <p>{answer}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}