import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

/* Illustration : une maison solaire « fermée » (dessin original, couleurs Suneth) */
function NotFoundArt() {
    return (
        <svg
            className="nf-svg"
            viewBox="0 0 520 440"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            {/* Grande forme douce en arrière-plan */}
            <path
                className="nf-blob"
                d="M96 392C34 330 22 220 78 150C112 108 176 112 214 78C262 34 346 28 406 70C470 114 498 206 470 288C448 354 400 392 330 400C250 410 150 440 96 392Z"
            />

            {/* Soleil */}
            <g className="nf-sun">
                <circle cx="404" cy="104" r="34" />
                <circle cx="404" cy="104" r="50" fill="none" />
            </g>

            {/* Nuages */}
            <path
                className="nf-cloud nf-cloud-a"
                d="M170 120h96a24 24 0 0 0-8-46 34 34 0 0 0-64-8 28 28 0 0 0-24 54Z"
            />
            <path
                className="nf-cloud nf-cloud-b"
                d="M64 214h64a17 17 0 0 0-6-32 24 24 0 0 0-44-6 20 20 0 0 0-14 38Z"
            />

            {/* Maison */}
            <rect className="nf-wall" x="150" y="212" width="226" height="170" />

            {/* Toit : panneaux solaires */}
            <path className="nf-roof" d="M126 214 158 150H368L400 214Z" />
            <g className="nf-cells">
                <path d="M148 178H378M138 196H388" />
                <path d="M200 150 190 214M262 150V214M324 150 334 214" />
            </g>

            {/* Porte */}
            <rect className="nf-door" x="172" y="262" width="72" height="120" rx="3" />
            <path className="nf-door-lines" d="M208 262V382M172 322H244" />
            <circle className="nf-knob" cx="234" cy="326" r="4" />

            {/* Fenêtre barrée */}
            <rect className="nf-window" x="266" y="262" width="88" height="72" rx="3" />
            <path className="nf-cross" d="M272 268 348 328M348 268 272 328" />

            {/* Sol de la maison */}
            <rect className="nf-base" x="150" y="372" width="226" height="14" />

            {/* Plante en pot */}
            <rect className="nf-stem" x="418" y="316" width="5" height="40" />
            <circle className="nf-bush" cx="420" cy="302" r="22" />
            <path className="nf-pot" d="M400 354H442L436 388H406Z" />

            {/* Herbes */}
            <g className="nf-grass">
                <path d="M92 388c-4-18 2-34 12-44M106 388c0-18 8-32 20-40M120 388c4-14 12-24 24-30" />
                <path d="M452 388c4-18 12-30 24-38M466 388c0-16 6-28 16-36" />
            </g>

            {/* Sol */}
            <ellipse className="nf-ground" cx="262" cy="396" rx="234" ry="14" />
        </svg>
    );
}

export default function NotFoundPage() {
    const { t } = useTranslation();

    return (
        <section className="nf" aria-labelledby="nf-title">
            <div className="container nf-inner">
                <div className="nf-content">
                    <p className="nf-code" aria-hidden="true">
                        {t("notFound.code")}
                    </p>

                    <h1 className="nf-title" id="nf-title">
                        <span className="nf-sr-only">
                            {t("notFound.code")} –{" "}
                        </span>
                        {t("notFound.title")}
                    </h1>

                    <p className="nf-text">{t("notFound.text")}</p>

                    <div className="nf-actions">
                        <Link className="nf-button" to="/">
                            {t("notFound.home")}
                        </Link>

                        <Link className="nf-link" to="/produits">
                            {t("notFound.products")}
                        </Link>
                    </div>
                </div>

                <div className="nf-art" role="img" aria-label={t("notFound.art")}>
                    <NotFoundArt />
                </div>
            </div>
        </section>
    );
}
