import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { FaChevronRight } from "react-icons/fa6";

import { knowledgeContent } from "../data/data";
import useReveal from "../utils/useReveal";
import SkeletonImage from "./SkeletonImage";

/* Format de date selon la langue du site */
const DATE_LOCALES = { fr: "fr-FR", en: "en-US", es: "es-ES" };

export default function KnowledgeSection({ audience = "particuliers" }) {
    const { t, i18n } = useTranslation();
    const language = (i18n.resolvedLanguage || "en").slice(0, 2);
    const content = knowledgeContent[audience];
    const articles = content.articles;

    /* La clé change avec le profil ET la langue : les animations
       se rejouent et rien ne reste invisible après un changement */
    const revealRef = useReveal(`${audience}|${language}`);

    /* Créé une seule fois par langue (Intl.DateTimeFormat coûte cher
       à construire : inutile de le refaire à chaque affichage) */
    const dateFormat = useMemo(
        () =>
            new Intl.DateTimeFormat(DATE_LOCALES[language] || "en-US", {
                day: "numeric",
                month: "short",
                year: "numeric",
            }),
        [language]
    );

    return (
        <section
            ref={revealRef}
            className="kn section"
            id="blog"
            aria-labelledby="kn-titre"
        >
            <div className="container" key={audience}>
                <div className="kn-heading" data-reveal="up">
                    <h2 id="kn-titre">{content.title}</h2>
                    <p>{content.text}</p>
                </div>

                <ul className="kn-grid">
                    {articles.map((article, index) => {
                        const title = article.title;
                        const date = new Date(`${article.date}T12:00:00`);

                        return (
                            <li
                                key={article.id}
                                className="kn-card"
                                data-reveal="up"
                                style={{ "--reveal-delay": `${index * 0.12}s` }}
                            >
                                <a
                                    className="kn-link"
                                    href={article.href}
                                    aria-label={t("data.knowledge.readAria", { title })}
                                >
                                    <div className="kn-media">
                                        <SkeletonImage
                                            src={article.image}
                                            alt=""
                                            loading="lazy"
                                        />
                                    </div>

                                    <div className="kn-info">
                                        <h3>{title}</h3>

                                        <div className="kn-meta">
                                            <span>{t("data.knowledge.news")}</span>
                                            <i className="kn-line" aria-hidden="true" />
                                            <time dateTime={article.date}>
                                                {dateFormat.format(date)}
                                            </time>
                                            <span className="kn-arrow" aria-hidden="true">
                                                <FaChevronRight />
                                            </span>
                                        </div>
                                    </div>
                                </a>
                            </li>
                        );
                    })}
                </ul>

                <div className="kn-more" data-reveal="up">
                    {/* Page Blog du site (route /blog) : navigation interne, sans rechargement */}
                    <Link className="kn-button" to="/blog">
                        {t("data.knowledge.button")}
                    </Link>
                </div>
            </div>
        </section>
    );
}