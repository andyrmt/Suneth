import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as data from "../data/data";
import SkeletonImage from "./SkeletonImage";

const benefitIcons = {
    leaf: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
            aria-hidden="true">
            <path d="M20 4c-8 0-14 4-15 10a5 5 0 0 0 5 5c6-1 10-7 10-15Z" />
            <path d="M4 20c3-5 7-9 12-12" />
        </svg>
    ),

    house: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
            aria-hidden="true">
            <path d="m3 10 9-7 9 7" />
            <path d="M5 9v11h14V9" />
            <path d="M9 20v-6h6v6" />
        </svg>
    ),

    handshake: (
        <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <path d="M2.284 22.158c.001.95.679 1.752 1.62 1.792 1.31.055 2.623.022 3.935.022.954 0 1.786-.865 1.76-1.954-.029-1.221.018-2.445.029-3.667l.045-4.988c.003-.305.046-.362.335-.44a4.242 4.242 0 0 1 2.013-.067c1.23.262 2.129 1.21 2.261 2.46.066.62.07 1.249.078 1.874.025 1.64.038 3.28.054 4.921.01 1.087.796 1.877 1.883 1.882 1.171.006 2.342.008 3.513.007 1.106-.002 1.895-.778 1.898-1.883.007-3.371.007-6.742.01-10.113 0-.052 0-.105-.005-.156-.03-.355-.169-.658-.483-.838a2.638 2.638 0 0 0-.695-.291 7.484 7.484 0 0 0-2.887-.123c-.743.113-1.476.293-2.213.442-.97.196-1.946.28-2.934.178-1.268-.129-2.37-.666-3.402-1.38a32.36 32.36 0 0 0-1.494-.984c-.62-.38-1.314-.505-2.03-.544-.77-.043-1.536-.063-2.293.111-.59.136-.899.479-.966 1.077a3.438 3.438 0 0 0-.021.379m7.337-6.184a3.675 3.675 0 1 0-7.35-.031 3.675 3.675 0 0 0 7.35.03zm8.335-1.81a3.673 3.673 0 0 0-3.69 3.652 3.672 3.672 0 0 0 3.67 3.697 3.678 3.678 0 0 0 3.68-3.665 3.677 3.677 0 0 0-3.66-3.685z" />
        </svg>
    ),
};


/* Icônes des chiffres clés */
const statIcons = {
    building: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
            aria-hidden="true">
            <path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />
            <path d="M16 9h2a2 2 0 0 1 2 2v10M3 21h18" />
            <path d="M8 7h4M8 11h4M8 15h4" />
        </svg>
    ),

    people: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
            aria-hidden="true">
            <circle cx="9" cy="8" r="4" />
            <path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1" />
            <path d="M16 4.5a4 4 0 0 1 0 7M18 14.5a6 6 0 0 1 4 5.5v1" />
        </svg>
    ),
};


/* Si une donnée manque dans data.js,
   la page s'affiche quand même */
function getContent(audience) {
    const content = data.audienceContent?.[audience];

    return {
        services: content?.services ?? data.services ?? [],
        benefitDetails:
            content?.benefitDetails ?? data.benefitDetails ?? [],
        trust: content?.trust ?? data.trust
    };
}


/* Devient true quand l'élément apparaît à l'écran */
function useInView() {
    const ref = useRef(null);
    const [inView, setInView] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setInView(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.2 }
        );

        observer.observe(ref.current);

        return () => observer.disconnect();
    }, []);

    return [ref, inView];
}


/* Compteur qui monte de 0 jusqu'à la valeur */
function Counter({ value, start, suffix = "" }) {
    const [current, setCurrent] = useState(0);

    useEffect(() => {
        if (!start) return;

        const reduceMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        const duration = reduceMotion ? 0 : 1600;
        let frame;
        let startTime;

        function animate(time) {
            startTime ??= time;

            const progress = duration
                ? Math.min((time - startTime) / duration, 1)
                : 1;

            /* Ralentit à la fin */
            setCurrent(
                Math.round(value * (1 - Math.pow(1 - progress, 3)))
            );

            if (progress < 1) {
                frame = requestAnimationFrame(animate);
            }
        }

        frame = requestAnimationFrame(animate);

        return () => cancelAnimationFrame(frame);
    }, [start, value]);

    return (
        <>
            <span aria-hidden="true">{current}{suffix}</span>

            {/* Les lecteurs d'écran lisent la valeur finale */}
            <span className="bnf-sr-only">{value}{suffix}</span>
        </>
    );
}


/* Pourcentage en forme de cercle */
function ProgressRing({ value, start }) {
    const gradientId = useId();

    return (
        <div className="bnf-ring">
            <svg viewBox="0 0 120 120" aria-hidden="true">
                <defs>
                    <linearGradient id={gradientId}
                        x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#004e89" />
                        <stop offset="100%" stopColor="#5bb8f0" />
                    </linearGradient>
                </defs>

                <circle className="bnf-ring-track"
                    cx="60" cy="60" r="52" />

                {/* pathLength="100" : la longueur se compte en % */}
                <circle
                    className="bnf-ring-value"
                    cx="60"
                    cy="60"
                    r="52"
                    pathLength="100"
                    stroke={`url(#${gradientId})`}
                    style={{
                        strokeDashoffset: start ? 100 - value : 100,
                        opacity: start && value > 0 ? 1 : 0
                    }}
                />
            </svg>

            <strong>
                <Counter value={value} start={start} suffix="%" />
            </strong>
        </div>
    );
}


/* Texte du bouton de l'en-tête (3 langues) */
const PROJECTS_LABEL = {
    fr: "Voir nos projets",
    en: "See our projects",
    es: "Ver nuestros proyectos"
};

/* Petite flèche des cartes en verre */
const ArrowUpRight = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
        aria-hidden="true">
        <path d="M7 17 17 7M8 7h9v9" />
    </svg>
);

/* Flèche droite du bouton « Voir nos projets » */
const ArrowRight = () => (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M16.3153 16.6681C15.9247 17.0587 15.9247 17.6918 16.3153 18.0824C16.7058 18.4729 17.339 18.4729 17.7295 18.0824L22.3951 13.4168C23.1761 12.6357 23.1761 11.3694 22.3951 10.5883L17.7266 5.9199C17.3361 5.52938 16.703 5.52938 16.3124 5.91991C15.9219 6.31043 15.9219 6.9436 16.3124 7.33412L19.9785 11.0002L2 11.0002C1.44772 11.0002 1 11.4479 1 12.0002C1 12.5524 1.44772 13.0002 2 13.0002L19.9832 13.0002L16.3153 16.6681Z" />
    </svg>
);

/* Textes d'un avantage (traduits, sinon ceux de data.js) */
function useBenefitText(audience, index) {
    const { t } = useTranslation();
    const key = `benefits.${audience}.items.${index}`;

    return (field, fallback) =>
        t(`${key}.${field}`, { defaultValue: fallback });
}


/* Tuile photo : image + carte en verre (étiquette) */
function BenefitPhoto({ detail, index, audience, area }) {
    const [ref, inView] = useInView();
    const tr = useBenefitText(audience, index);

    return (
        <div
            ref={ref}
            className={`bnf-tile bnf-photo-tile bnf-area-${area} ${
                inView ? "is-visible" : ""
            }`}
        >
            {detail.image && (
                <SkeletonImage
                    src={detail.image}
                    alt={tr("imageAlt", detail.imageAlt)}
                    loading="lazy"
                />
            )}

            <Link className="bnf-glass" to="/services">
                <span>
                    <strong>{tr("tag", detail.tag)}</strong>
                    <small>{tr("percentLabel", detail.percentLabel)}</small>
                </span>

                <ArrowUpRight />
            </Link>
        </div>
    );
}


/* Tuile texte : icône, titre, texte et pourcentage animé */
function BenefitCard({ service, detail, index, audience, area }) {
    const [ref, inView] = useInView();
    const tr = useBenefitText(audience, index);

    const icon =
        benefitIcons[service.icon] ?? benefitIcons[detail.icon];

    return (
        <article
            ref={ref}
            className={`bnf-tile bnf-card bnf-area-${area} ${
                inView ? "is-visible" : ""
            }`}
        >
            <span className="bnf-icon">{icon}</span>

            <span className="bnf-eyebrow">
                <b>0{index + 1}</b>
                {tr("tag", detail.tag)}
            </span>

            <h3>{tr("title", service.title)}</h3>

            <div className="bnf-card-foot">
                <p>{tr("text", service.text)}</p>

                {/* Pourcentage + petite carte à côté */}
                {detail.percent !== undefined && (
                    <div className="bnf-pair">
                        <div className="bnf-stat">
                            <ProgressRing
                                value={detail.percent}
                                start={inView}
                            />

                            <div>
                                <h4>{tr("percentTitle", detail.percentTitle)}</h4>
                                <p>{tr("percentLabel", detail.percentLabel)}</p>
                            </div>
                        </div>

                        {detail.extraTitle && (
                            <aside className="bnf-extra">
                                <h4>{tr("extraTitle", detail.extraTitle)}</h4>
                                <p>{tr("extraText", detail.extraText)}</p>
                            </aside>
                        )}
                    </div>
                )}
            </div>
        </article>
    );
}


/* Bloc "Ils nous ont fait confiance" */
function TrustPanel({ trust, audience }) {
    const { t } = useTranslation();
    const [ref, inView] = useInView();

    const key = `benefits.${audience}.trust`;
    const tr = (field, fallback) =>
        t(`${key}.${field}`, { defaultValue: fallback });


    return (
        <div
            ref={ref}
            className={`bnf-trust ${inView ? "is-visible" : ""}`}
        >
            {/* Chiffres clés alignés : grand nombre + petit texte */}
            <ul className="bnf-numbers">
                {trust.stats?.map((stat, statIndex) => (
                    <li key={stat.label}>
                        <strong>
                            <Counter
                                value={stat.count}
                                start={inView}
                                suffix={stat.suffix ?? "+"}
                            />
                        </strong>

                        <span>
                            {tr(`stats.${statIndex}.label`, stat.label)}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default function Benefits({ audience = "particuliers" }) {
    const { t, i18n } = useTranslation();
    const { services, benefitDetails, trust } = getContent(audience);
    const projectsLabel =
        PROJECTS_LABEL[i18n.resolvedLanguage] ?? PROJECTS_LABEL.en;

    /* Titre de la section : traduit si la clé existe */
    const tr = (field) =>
        t(`benefits.${audience}.heading.${field}`);

    const detail = (index) => benefitDetails[index] ?? {};

    return (
        <section className="benefits section" id="solutions">
            <div className="container">

                {/* « Ils nous ont fait confiance » : en haut de la section */}
                {trust && <TrustPanel trust={trust} audience={audience} />}

                {/* En-tête : titre à gauche, texte et bouton à droite */}
                <div className="bnf-head">
                    <div className="bnf-head-main">
                        <span className="bnf-pill">
                            <i aria-hidden="true" />
                            {tr("label")}
                        </span>

                        <h2>{tr("title")}</h2>
                    </div>

                    <div className="bnf-head-side">
                        <p>{tr("text")}</p>

                        <button type="button" className="bnf-cta">
                            {projectsLabel}
                            <span className="bnf-cta-icon" aria-hidden="true">
                                <ArrowRight />
                            </span>
                        </button>
                    </div>
                </div>

                {/* Mosaïque : photo + carte, puis deux cartes + photo */}
                <div className="bnf-bento">
                    {services[0] && (
                        <>
                            <BenefitPhoto
                                detail={detail(0)}
                                index={0}
                                audience={audience}
                                area="a"
                            />
                            <BenefitCard
                                service={services[0]}
                                detail={detail(0)}
                                index={0}
                                audience={audience}
                                area="b"
                            />
                        </>
                    )}

                    {services[1] && (
                        <BenefitCard
                            service={services[1]}
                            detail={detail(1)}
                            index={1}
                            audience={audience}
                            area="c"
                        />
                    )}

                    {services[2] && (
                        <>
                            <BenefitCard
                                service={services[2]}
                                detail={detail(2)}
                                index={2}
                                audience={audience}
                                area="d"
                            />
                            <BenefitPhoto
                                detail={detail(2)}
                                index={2}
                                audience={audience}
                                area="e"
                            />
                        </>
                    )}
                </div>

            </div>
        </section>
    );
}