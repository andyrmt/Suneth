import { useTranslation } from "react-i18next";

import { audienceMedia } from "../data/data";
import useReveal from "../utils/useReveal";
import SkeletonImage from "./SkeletonImage";

export default function About({ audience = "particuliers" }) {
    const { t } = useTranslation();
    const aboutImage = audienceMedia[audience].aboutImage;
    const revealRef = useReveal(audience);

    /* Textes du profil : ils viennent des fichiers de langue */
    const tr = (field) => t(`about.${audience}.${field}`);

    /* Listes de textes : tableau traduit (vide si la clé manque) */
    const tlist = (key) => {
        const value = t(key, { returnObjects: true });

        return Array.isArray(value) ? value : [];
    };

    const paragraphs = tlist(`about.${audience}.paragraphs`);
    const points = tlist(`about.points.${audience}`);

    return (
        <section
            ref={revealRef}
            className="about section"
            id="a-propos"
        >
            <div className="container about-grid" key={audience}>

                {/* Image de présentation */}
                <div className="about-image" data-reveal="left">
                    <SkeletonImage
                        src={aboutImage}
                        alt={tr("imageAlt")}
                        loading="lazy"
                    />

                    <div className="about-image-label">
                        {tr("imageLabel")}
                    </div>
                </div>

                {/* Texte de présentation */}
                <div className="about-content">
                    <div data-reveal="right">
                        <span className="section-label">
                            {t("about.vision")}
                        </span>

                        <h2>
                            {tr("title")}
                        </h2>

                        {paragraphs.map((paragraph, index) => (
                            <p key={index}>
                                {paragraph}
                            </p>
                        ))}
                    </div>

                    {/* Points clés : ils arrivent un par un */}
                    <ul className="about-points">
                        {points.map((point, index) => (
                            <li
                                key={index}
                                data-reveal="up"
                                style={{ "--reveal-delay": `${index * 0.12}s` }}
                            >
                                <span className="about-check" aria-hidden="true">
                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="m5 12 5 5 9-10" />
                                    </svg>
                                </span>
                                <span>{point}</span>
                            </li>
                        ))}
                    </ul>

                    <div data-reveal="up">
                        <a className="button about-button" href="#contact">
                            {tr("button")}
                            <span className="about-button-icon" aria-hidden="true">
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M4 12H6.5M20 12L14 6M20 12L14 18M20 12H9.5" />
                                </svg>
                            </span>
                        </a>
                    </div>
                </div>

            </div>
        </section>
    );
}