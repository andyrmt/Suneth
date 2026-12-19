import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
    FaArrowDown,
    FaArrowRight,
    FaBatteryFull,
    FaBuilding,
    FaChartColumn,
    FaCheck,
    FaIndustry,
    FaScrewdriverWrench,
    FaSolarPanel,
    FaStore,
} from "react-icons/fa6";

import {
    servicesPageData,
    HERO_IMAGE_ENTREPRISES,
    HERO_IMAGE_PARTICULIERS,
} from "../../data/data";

import useReveal from "../../utils/useReveal";
import SkeletonImage from "../SkeletonImage";


/* =========================================
   TEXTES TRADUITS
   Chaque texte cherche d'abord sa clé dans les fichiers locales ;
   s'il n'existe pas, il garde le texte français de data.js
========================================= */

function useServiceTexts(audience, content) {
    const { t } = useTranslation();
    const base = `servicesPage.${audience}`;

    /* Liste de textes : tableau traduit, ou tableau d'origine */
    const tlist = (key, fallback) => {
        const value = t(key, { returnObjects: true, defaultValue: fallback });

        return Array.isArray(value) ? value : fallback;
    };

    return {
        t,
        tlist,
        /* textes de la page : fichiers de langue */
        tp: (field) => t(`${base}.${field}`),
        /* textes de la section (data.js) */
        tc: (field) => t(`${base}.${field}`, { defaultValue: content[field] }),
        /* un service */
        ts: (service, field) =>
            t(`${base}.services.${service.id}.${field}`, {
                defaultValue: service[field],
            }),
        tpoints: (service) =>
            tlist(`${base}.services.${service.id}.points`, service.points),
        /* une étape */
        tstep: (step, index, field) =>
            t(`${base}.steps.${index}.${field}`, {
                defaultValue: step[field],
            }),
    };
}


/* =========================================
   DÉFILEMENT VERS UNE PARTIE DE LA PAGE
========================================= */

function goTo(elementId) {
    document.getElementById(elementId)?.scrollIntoView({
        block: "start",
    });
}


/* =========================================
   MODE PARTICULIERS
========================================= */

/* Icônes SVG personnalisées */

const icons = {
    installation: (
        <svg
            fill="currentColor"
            viewBox="0 -64 640 640"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
        >
            <path d="M431.98 448.01l-47.97.05V416h-128v32.21l-47.98.05c-8.82.01-15.97 7.16-15.98 15.99l-.05 31.73c-.01 8.85 7.17 16.03 16.02 16.02l223.96-.26c8.82-.01 15.97-7.16 15.98-15.98l.04-31.73c.01-8.85-7.17-16.03-16.02-16.02zM585.2 26.74C582.58 11.31 568.99 0 553.06 0H86.93C71 0 57.41 11.31 54.79 26.74-3.32 369.16.04 348.08.03 352c-.03 17.32 14.29 32 32.6 32h574.74c18.23 0 32.51-14.56 32.59-31.79.02-4.08 3.35 16.95-54.76-325.47zM259.83 64h120.33l9.77 96H250.06l9.77-96zm-75.17 256H71.09L90.1 208h105.97l-11.41 112zm16.29-160H98.24l16.29-96h96.19l-9.77 96zm32.82 160l11.4-112h149.65l11.4 112H233.77zm195.5-256h96.19l16.29 96H439.04l-9.77-96zm26.06 256l-11.4-112H549.9l19.01 112H455.33z" />
        </svg>
    ),

    maintenance: (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 1024 1024"
            fill="currentColor"
            aria-hidden="true"
        >
            <g>
                <path d="M628.992 47.36a298.752 298.752 0 0 1 176.64 21.76 42.666667 42.666667 0 0 1 12.629333 68.992l-160.469333 160.426667-0.128 0.085333L725.333333 366.293333l160.597334-160.554666 3.84-3.413334a42.752 42.752 0 0 1 65.194666 16 298.709333 298.709333 0 0 1-367.232 406.186667l-275.114666 275.2a133.205333 133.205333 0 0 1-188.330667-188.330667l275.114667-275.2a298.666667 298.666667 0 0 1 229.589333-388.864z m77.44 81.834667a213.418667 213.418667 0 0 0-174.762667 61.141333 213.333333 213.333333 0 0 0-43.52 238.805333 42.666667 42.666667 0 0 1-8.704 47.744l-294.826666 294.826667a47.872 47.872 0 0 0 67.669333 67.669333l294.826667-294.826666 4.992-4.266667c12.288-8.96 28.586667-10.837333 42.752-4.437333a213.461333 213.461333 0 0 0 238.805333-43.52 213.504 213.504 0 0 0 61.098667-174.762667l-109.653334 109.653333a85.333333 85.333333 0 0 1-119.466666 0l-0.341334-0.256-68.266666-68.266666-0.298667-0.298667a85.333333 85.333333 0 0 1 0-119.466667l0.725333-0.725333 108.970667-109.013333z" />
            </g>
        </svg>
    ),

    etudes: (
        <svg
            viewBox="-0.5 0 32 32"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            preserveAspectRatio="xMidYMid"
        >
            <path d="M30.000,32.000 L23.000,32.000 C22.447,32.000 22.000,31.552 22.000,31.000 L22.000,1.000 C22.000,0.448 22.447,-0.000 23.000,-0.000 L30.000,-0.000 C30.553,-0.000 31.000,0.448 31.000,1.000 L31.000,31.000 C31.000,31.552 30.553,32.000 30.000,32.000 ZM29.000,2.000 L24.000,2.000 L24.000,30.000 L29.000,30.000 L29.000,2.000 ZM19.000,32.000 L12.000,32.000 C11.448,32.000 11.000,31.552 11.000,31.000 L11.000,17.000 C11.000,16.448 11.448,16.000 12.000,16.000 L19.000,16.000 C19.553,16.000 20.000,16.448 20.000,17.000 L20.000,31.000 C20.000,31.552 19.553,32.000 19.000,32.000 ZM18.000,18.000 L13.000,18.000 L13.000,30.000 L18.000,30.000 L18.000,18.000 ZM8.000,32.000 L1.000,32.000 C0.448,32.000 0.000,31.552 0.000,31.000 L0.000,11.000 C0.000,10.448 0.448,10.000 1.000,10.000 L8.000,10.000 C8.552,10.000 9.000,10.448 9.000,11.000 L9.000,31.000 C9.000,31.552 8.552,32.000 8.000,32.000 ZM7.000,12.000 L2.000,12.000 L2.000,30.000 L7.000,30.000 L7.000,12.000 Z" />
        </svg>
    ),

    pro: (
        <svg
            viewBox="0 0 512 512"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
        >
            <path d="M459.26,96,328,225.7V96H293.475L168,223.267V16H16V496H496V96ZM464,464H48V48h88V264h36.778L296,139.018V264h38.764L464,136.3Z" />

            <polygon points="136 328 136 336 168 336 168 328 168 304 136 304 136 328" />
            <rect width="32" height="32" x="136" y="376" />

            <polygon points="216 328 216 336 248 336 248 328 248 304 216 304 216 328" />
            <rect width="32" height="32" x="216" y="376" />

            <polygon points="296 328 296 336 328 336 328 328 328 304 296 304 296 328" />
            <rect width="32" height="32" x="296" y="376" />

            <rect width="32" height="32" x="376" y="304" />
            <rect width="32" height="32" x="376" y="376" />
        </svg>
    ),
};


/* Composant Icon */

function Icon({ name }) {
    return icons[name] ?? null;
}


/* =========================================
   PAGE SERVICES PARTICULIERS
========================================= */

function ServicesParticuliers() {
    const audience = "particuliers";
    const content = servicesPageData[audience];
    const services = content.services;

    const { t, tp, tc, ts, tpoints, tstep } = useServiceTexts(
        audience,
        content
    );

    const revealRef = useReveal(audience);

    return (
        <div className="srv" ref={revealRef}>

            {/* Hero avec photo de fond */}

            <section
                className="srv-hero srv-hero-photo"
                style={{
                    "--srv-image": `url("${HERO_IMAGE_PARTICULIERS}")`,
                }}
            >
                <div className="container">

                    <span className="srv-eyebrow" data-reveal="up">
                        {tp("eyebrow")}
                    </span>

                    <h1
                        data-reveal="up"
                        style={{ "--reveal-delay": "0.1s" }}
                    >
                        {tp("title")} <em>{tp("highlight")}</em>
                    </h1>

                    <p
                        data-reveal="up"
                        style={{ "--reveal-delay": "0.2s" }}
                    >
                        {tp("text")}
                    </p>

                    <div
                        className="srv-hero-actions"
                        data-reveal="up"
                        style={{ "--reveal-delay": "0.3s" }}
                    >

                        <Link
                            className="srv-button srv-button-light"
                            to="/devis"
                        >
                            {tp("button")}
                            <FaArrowRight aria-hidden="true" />
                        </Link>

                        <button
                            type="button"
                            className="srv-button srv-button-ghost"
                            onClick={() => goTo(`service-${services[0].id}`)}
                        >
                            {tc("listButton")}
                            <FaArrowDown aria-hidden="true" />
                        </button>

                    </div>


                    {/* Raccourcis vers les services */}

                    <ul className="srv-shortcuts">

                        {services.map((service, index) => (
                            <li
                                key={service.id}
                                data-reveal="up"
                                style={{
                                    "--reveal-delay": `${0.4 + index * 0.1}s`,
                                }}
                            >

                                <button
                                    type="button"
                                    onClick={() => goTo(`service-${service.id}`)}
                                >
                                    <span className="srv-shortcut-icon">
                                        <Icon name={service.id} />
                                    </span>

                                    {ts(service, "shortTitle")}
                                </button>

                            </li>
                        ))}

                    </ul>

                </div>
            </section>


            {/* Détail des services */}

            <section
                className="srv-list"
                aria-label={t("servicesPage.ui.detailAria")}
            >
                <div className="container">

                    <div className="srv-cards">

                        {services.map((service, index) => (
                            <article
                                className="srv-card"
                                id={`service-${service.id}`}
                                key={service.id}
                                data-reveal="up"
                                style={{
                                    "--reveal-delay": `${(index % 4) * 0.1}s`,
                                }}
                            >

                                <div className="srv-media">

                                    <SkeletonImage
                                        src={service.image}
                                        alt={ts(service, "title")}
                                        loading="lazy"
                                    />

                                    <span className="srv-number">
                                        {String(index + 1).padStart(2, "0")}
                                    </span>

                                    <span className="srv-media-icon">
                                        <Icon name={service.id} />
                                    </span>

                                </div>


                                <div className="srv-content">

                                    <h2>{ts(service, "title")}</h2>

                                    <p>{ts(service, "text")}</p>

                                    <ul>
                                        {tpoints(service).map((point) => (
                                            <li key={point}>
                                                {point}
                                            </li>
                                        ))}
                                    </ul>

                                    <Link className="srv-link" to="/devis">
                                        {tp("button")}

                                        <span className="srv-link-icon">
                                            <FaArrowRight aria-hidden="true" />
                                        </span>
                                    </Link>

                                </div>

                            </article>
                        ))}

                    </div>

                </div>
            </section>


            {/* Étapes */}

            <section className="srv-process">
                <div className="container">

                    <span className="srv-eyebrow" data-reveal="up">
                        {tc("stepsLabel")}
                    </span>

                    <h2 data-reveal="up">
                        {tc("stepsTitle")}
                    </h2>

                    <ol>

                        {content.steps.map((step, index) => (
                            <li
                                key={step.title}
                                data-reveal="up"
                                style={{
                                    "--reveal-delay": `${index * 0.15}s`,
                                }}
                            >

                                <span aria-hidden="true">
                                    {index + 1}
                                </span>

                                <h3>{tstep(step, index, "title")}</h3>

                                <p>{tstep(step, index, "text")}</p>

                            </li>
                        ))}

                    </ol>

                </div>
            </section>


            {/* Appel à l'action */}

            <section className="srv-cta-section">
                <div className="container">

                    <div
                        className="srv-cta"
                        data-reveal="zoom"
                        style={{
                            "--cta-image": `url("https://images.unsplash.com/photo-1756913454165-246d96a20b67?auto=format&fit=crop&w=2000&q=85")`,
                        }}
                    >

                        <div>
                            <h2>{tp("ctaTitle")}</h2>
                            <p>{tp("ctaText")}</p>
                        </div>

                        <Link
                            className="srv-button srv-button-light"
                            to="/devis"
                        >
                            {tp("button")}
                            <FaArrowRight aria-hidden="true" />
                        </Link>

                    </div>

                </div>
            </section>

        </div>
    );
}


/* =========================================
   MODE ENTREPRISES
========================================= */

const serviceIcons = {
    etudes: FaChartColumn,
    installation: FaSolarPanel,
    maintenance: FaScrewdriverWrench,
    pro: FaBatteryFull,
};


/* =========================================
   SECTEURS D'ACTIVITÉ
========================================= */

const sectors = [
    {
        id: "commerces",
        label: "Commerces",
        Icon: FaStore,
        title: "Magasins et surfaces de vente",
        text: "Éclairage, climatisation, froid : une partie de vos besoins a lieu en journée, quand les panneaux produisent.",
        points: [
            "Toiture ou parking à étudier",
            "Consommation pendant les heures d’ouverture",
            "Travaux préparés selon l’accueil du public",
        ],
        image: "https://prcdn.freetls.fastly.net/release_image/143674/34/143674-34-c494ac6dc9873bb671492a21ea44b3d4-3900x2194.jpg?auto=webp&bg-color=fff&fit=bounds&format=jpeg&height=1350&quality=85%2C65&width=1950",
    },

    {
        id: "bureaux",
        label: "Bureaux",
        Icon: FaBuilding,
        title: "Immeubles et espaces de travail",
        text: "Informatique, éclairage et confort thermique : l’étude part des habitudes de vos bâtiments.",
        points: [
            "Analyse des consommations en semaine",
            "Surface disponible en toiture",
            "Explications à vos équipes",
        ],
        image: "https://assets.zyrosite.com/cdn-cgi/image/format%3Dauto%2Cw%3D1920%2Cfit%3Dcrop/LKQnEonRf3itn9Ts/generated-image-1-TjpyaG8a2QL7IJ6L.png",
    },

    {
        id: "industrie",
        label: "Industrie",
        Icon: FaIndustry,
        title: "Ateliers, entrepôts et usines",
        text: "Grandes toitures et besoins importants : la puissance est étudiée selon votre production et vos horaires.",
        points: [
            "Structure de la toiture à vérifier",
            "Étude du raccordement électrique",
            "Planning adapté à la production",
        ],
        image: "https://image.makewebeasy.net/makeweb/r_1920x618/zExDZmdGh/ppj/S__18096133.jpg?v=202405291424",
    },
];


/* Documents nécessaires au devis */

const checklist = [
    "Vos factures d’électricité des 12 derniers mois",
    "L’adresse et le type de bâtiment",
    "La surface de toiture ou de parking",
    "Vos horaires d’activité",
];


/* =========================================
   PAGE SERVICES ENTREPRISES
========================================= */

function ServicesEntreprises() {
    const audience = "entreprises";
    const content = servicesPageData.entreprises;
    const { services, steps } = content;

    const { t, tp, ts, tpoints, tstep, tlist } = useServiceTexts(
        audience,
        content
    );

    const revealRef = useReveal("entreprises");

    const [sectorId, setSectorId] = useState(sectors[0].id);

    const sector = sectors.find((item) => item.id === sectorId);

    /* Textes du secteur choisi : traduits si la clé existe */
    const sectorKey = `servicesPage.entreprises.sectors.${sector.id}`;
    const sectorTitle = t(`${sectorKey}.title`, {
        defaultValue: sector.title,
    });
    const sectorText = t(`${sectorKey}.text`, {
        defaultValue: sector.text,
    });
    const sectorPoints = tlist(`${sectorKey}.points`, sector.points);

    const figures = [
        {
            value: services.length,
            label: t("servicesPage.ui.figureServices"),
        },
        {
            value: sectors.length,
            label: t("servicesPage.ui.figureSectors"),
        },
        {
            value: steps.length,
            label: t("servicesPage.ui.figureSteps"),
        },
    ];

    /* Documents du devis : traduits si la clé existe */
    const checklistItems = tlist(
        "servicesPage.entreprises.checklist",
        checklist
    );


    return (
        <div className="pro" ref={revealRef}>

            {/* Hero avec photo */}

            <section
                className="pro-hero"
                style={{
                    "--pro-image": `url("${HERO_IMAGE_ENTREPRISES}")`,
                }}
            >
                <div className="container">

                    <div className="pro-hero-text">

                        <span className="srv-eyebrow" data-reveal="up">
                            {tp("eyebrow")}
                        </span>

                        <h1
                            data-reveal="up"
                            style={{ "--reveal-delay": "0.1s" }}
                        >
                            {tp("title")} <em>{tp("highlight")}</em>
                        </h1>

                        <p
                            data-reveal="up"
                            style={{ "--reveal-delay": "0.2s" }}
                        >
                            {tp("text")}
                        </p>

                        <div
                            className="pro-actions"
                            data-reveal="up"
                            style={{ "--reveal-delay": "0.3s" }}
                        >

                            <Link
                                className="srv-button srv-button-light"
                                to="/devis"
                            >
                                {tp("button")}
                                <FaArrowRight aria-hidden="true" />
                            </Link>

                            <button
                                type="button"
                                className="srv-button srv-button-ghost"
                                onClick={() => goTo("pro-services")}
                            >
                                {t("servicesPage.ui.seeServices")}
                                <FaArrowDown aria-hidden="true" />
                            </button>

                        </div>

                    </div>


                    {/* Chiffres clés */}

                    <ul className="pro-figures">

                        {figures.map((figure, index) => (
                            <li
                                key={figure.label}
                                data-reveal="up"
                                style={{
                                    "--reveal-delay": `${0.4 + index * 0.1}s`,
                                }}
                            >
                                <strong>{figure.value}</strong>
                                <span>{figure.label}</span>
                            </li>
                        ))}

                    </ul>

                </div>
            </section>


            {/* Services en grille de cartes */}

            <section className="pro-section" id="pro-services">
                <div className="container">

                    <header className="pro-heading" data-reveal="up">
                        <span className="srv-eyebrow">
                            {t("servicesPage.ui.ourServices")}
                        </span>

                        <h2>
                            {t("servicesPage.ui.ourServicesTitle")}
                        </h2>
                    </header>


                    <div className="pro-grid">

                        {services.map((service, index) => {
                            const ServiceIcon =
                                serviceIcons[service.id] ?? FaSolarPanel;

                            return (
                                <article
                                    className="pro-card"
                                    key={service.id}
                                    data-reveal="up"
                                    style={{
                                        "--reveal-delay": `${index * 0.1}s`,
                                    }}
                                >

                                    <div className="pro-card-media">
                                        <SkeletonImage
                                            src={service.image}
                                            alt={ts(service, "title")}
                                            loading="lazy"
                                        />
                                    </div>

                                    <div className="pro-card-body">

                                        <span className="pro-icon">
                                            <ServiceIcon aria-hidden="true" />
                                        </span>

                                        <h3>{ts(service, "title")}</h3>

                                        <p>{ts(service, "text")}</p>

                                        <ul>
                                            {tpoints(service).map((point) => (
                                                <li key={point}>
                                                    <FaCheck aria-hidden="true" />
                                                    {point}
                                                </li>
                                            ))}
                                        </ul>

                                    </div>

                                </article>
                            );
                        })}

                    </div>

                </div>
            </section>


            {/* Secteurs : un clic change le contenu */}

            <section className="pro-section pro-sectors">
                <div className="container">

                    <header className="pro-heading" data-reveal="up">
                        <span className="srv-eyebrow">
                            {t("servicesPage.ui.yourSector")}
                        </span>

                        <h2>
                            {t("servicesPage.ui.sectorTitle")}
                        </h2>
                    </header>


                    <div data-reveal="up">

                        {/* Boutons des secteurs */}

                        <div
                            className="pro-tabs"
                            role="group"
                            aria-label={t("servicesPage.ui.sectorAria")}
                        >

                            {sectors.map(({ id, label, Icon: SectorIcon }) => (
                                <button
                                    key={id}
                                    type="button"
                                    className={id === sectorId ? "active" : ""}
                                    aria-pressed={id === sectorId}
                                    onClick={() => setSectorId(id)}
                                >
                                    <SectorIcon aria-hidden="true" />
                                    {t(`servicesPage.entreprises.sectors.${id}.label`, {
                                        defaultValue: label,
                                    })}
                                </button>
                            ))}

                        </div>


                        {/* Contenu du secteur sélectionné */}

                        <div className="pro-panel" key={sector.id}>

                            <div className="pro-panel-media">
                                <SkeletonImage
                                    src={sector.image}
                                    alt={sectorTitle}
                                    loading="lazy"
                                />
                            </div>

                            <div className="pro-panel-text">

                                <h3>{sectorTitle}</h3>

                                <p>{sectorText}</p>

                                <ul>
                                    {sectorPoints.map((point) => (
                                        <li key={point}>
                                            <FaCheck aria-hidden="true" />
                                            {point}
                                        </li>
                                    ))}
                                </ul>

                            </div>

                        </div>

                    </div>

                </div>
            </section>


            {/* Démarche en frise */}

            <section className="pro-section pro-process">
                <div className="container">

                    <header className="pro-heading" data-reveal="up">
                        <span className="srv-eyebrow">
                            {t("servicesPage.ui.approach")}
                        </span>

                        <h2>
                            {t("servicesPage.ui.stepsTitle")}
                        </h2>
                    </header>


                    <ol>

                        {steps.map((step, index) => (
                            <li
                                key={step.title}
                                data-reveal="up"
                                style={{
                                    "--reveal-delay": `${index * 0.12}s`,
                                }}
                            >

                                <span aria-hidden="true">
                                    {index + 1}
                                </span>

                                <div>
                                    <h3>{tstep(step, index, "title")}</h3>
                                    <p>{tstep(step, index, "text")}</p>
                                </div>

                            </li>
                        ))}

                    </ol>

                </div>
            </section>


            {/* Appel à l'action */}

            <section className="pro-section">
                <div className="container">

                    <div className="pro-cta" data-reveal="zoom">

                        <div>
                            <h2>{tp("ctaTitle")}</h2>

                            <p>{tp("ctaText")}</p>

                            <Link
                                className="srv-button pro-button"
                                to="/devis"
                            >
                                {tp("button")}
                                <FaArrowRight aria-hidden="true" />
                            </Link>
                        </div>


                        {/* Liste des documents pour le devis */}

                        <div className="pro-checklist">

                            <h3>
                                {t("servicesPage.ui.prepare")}
                            </h3>

                            <ul>
                                {checklistItems.map((item) => (
                                    <li key={item}>
                                        <FaCheck aria-hidden="true" />
                                        {item}
                                    </li>
                                ))}
                            </ul>

                        </div>

                    </div>

                </div>
            </section>

        </div>
    );
}


/* =========================================
   CHOIX DU DESIGN SELON LE MENU DE LA NAVBAR
========================================= */

export default function ServicesPage({
    audience = "particuliers",
}) {
    if (audience === "entreprises") {
        return <ServicesEntreprises />;
    }

    return <ServicesParticuliers />;
}