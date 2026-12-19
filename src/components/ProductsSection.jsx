import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { audienceContent, formatPrice } from "../data/data";
import { shopItems } from "../data/shopData";
import useReveal from "../utils/useReveal";
import SkeletonImage from "./SkeletonImage";

/* Petites icônes des caractéristiques (même jeu que la page Produits) */
function Svg({ children }) {
    return (
        <svg
            viewBox="0 0 24 24"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {children}
        </svg>
    );
}

const SPEC_ICON = {
    power: <Svg><path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" /></Svg>,
    compat: <Svg><path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" /></Svg>,
    current: <Svg><path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" /></Svg>,
    capacity: <Svg><rect x="3" y="7" width="16" height="10" rx="2" /><path d="M22 10.5v3M7 10.5v3M11 10.5v3" /></Svg>,
    length: <Svg><path d="m4 15 11-11 5 5L9 20l-5-5Z" /><path d="m8 11 2 2M11 8l2 2M14 5l1.5 1.5" /></Svg>,
    weight: <Svg><path d="M7 8h10l2.5 11h-15L7 8Z" /><circle cx="12" cy="5.5" r="2" /></Svg>,
    area: <Svg><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 12h16M12 4v16" /></Svg>,
    support: <Svg><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.8" /></Svg>
};

/* Réduction en % entre l'ancien et le nouveau prix */
function discountOf(item) {
    if (!item?.price || !item?.oldPrice) return 0;

    return Math.round((1 - item.price / item.oldPrice) * 100);
}

export default function ProductsSection({
    audience = "particuliers",
    addToCart
}) {
    const { products, sellOnline } = audienceContent[audience];
    const { t, i18n } = useTranslation();

    /* Titre de la section : traduit si la clé existe */
    const th = (field) =>
        t(`products.${audience}.${field}`);

    /* Un produit : traduit si la clé existe, sinon texte de data.js */
    const tp = (product, field) =>
        t(`products.items.${product.id}.${field}`, {
            defaultValue: product[field]
        });
    const revealRef = useReveal(audience);

    /* Virgule décimale selon la langue (3,2 kg / 3.2 kg) */
    const language = (i18n.resolvedLanguage || "fr").slice(0, 2);
    const local = (value) =>
        language === "en"
            ? String(value).replace(/(\d),(\d)/g, "$1.$2")
            : String(value);

    return (
        <section
            ref={revealRef}
            className="products section"
            id="produits"
        >
            {/* key : les animations se rejouent
                quand le profil change */}
            <div className="container" key={audience}>

                {/* En-tête de la section */}
                <div className="section-heading heading-row">
                    <div data-reveal="left">
                        <span className="section-label">
                            {th("label")}
                        </span>

                        <h2>
                            {th("title")}
                        </h2>

                        <p>
                            {th("text")}
                        </p>
                    </div>

                    {/* Lien vers la page Produits */}
                    <Link
                        className="text-link"
                        to="/produits"
                        data-reveal="right"
                    >
                        {th("link")}
                        <span className="text-link-arrow" aria-hidden="true">
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <path
                                d="M13.2328 16.4569C12.9328 16.7426 12.9212 17.2173 13.2069 17.5172C13.4926 17.8172 13.9673 17.8288 14.2672 17.5431L13.2328 16.4569ZM19.5172 12.5431C19.8172 12.2574 19.8288 11.7827 19.5431 11.4828C19.2574 11.1828 18.7827 11.1712 18.4828 11.4569L19.5172 12.5431ZM18.4828 12.5431C18.7827 12.8288 19.2574 12.8172 19.5431 12.5172C19.8288 12.2173 19.8172 11.7426 19.5172 11.4569L18.4828 12.5431ZM14.2672 6.4569C13.9673 6.17123 13.4926 6.18281 13.2069 6.48276C12.9212 6.78271 12.9328 7.25744 13.2328 7.5431L14.2672 6.4569ZM19 12.75C19.4142 12.75 19.75 12.4142 19.75 12C19.75 11.5858 19.4142 11.25 19 11.25V12.75ZM5 11.25C4.58579 11.25 4.25 11.5858 4.25 12C4.25 12.4142 4.58579 12.75 5 12.75V11.25ZM14.2672 17.5431L19.5172 12.5431L18.4828 11.4569L13.2328 16.4569L14.2672 17.5431ZM19.5172 11.4569L14.2672 6.4569L13.2328 7.5431L18.4828 12.5431L19.5172 11.4569ZM19 11.25L5 11.25V12.75L19 12.75V11.25Z"
                                fill="currentColor"
                            />
                        </svg>
                        </span>
                    </Link>
                </div>

                {/* Grille des produits */}
                <div className="product-grid">
                    {products.map((product, index) => {
                        const name = tp(product, "name");

                        /* Fiche complète (description, note, caractéristiques)
                           trouvée dans shopData.js grâce à l'identifiant */
                        const item = shopItems.find(
                            (entry) => entry.id === product.id
                        );

                        const off = discountOf(item);
                        const badge = off
                            ? { text: t("shop.badges.off", { percent: off }), kind: "off" }
                            : item?.badge === "best"
                                ? { text: t("shop.badges.best"), kind: "best" }
                                : item?.badge === "new"
                                    ? { text: t("shop.badges.new"), kind: "new" }
                                    : null;

                        return (
                        <article
                            className="product-card"
                            key={product.id}
                            data-reveal="up"
                            style={{ "--reveal-delay": `${index * 0.12}s` }}
                        >
                            <div className="product-image">
                                <SkeletonImage
                                    src={product.image}
                                    alt={name}
                                    loading="lazy"
                                />

                                {badge ? (
                                    <span className={`product-tag is-${badge.kind}`}>
                                        {badge.text}
                                    </span>
                                ) : (
                                    <span className="product-tag">
                                        {tp(product, "power")}
                                    </span>
                                )}
                            </div>

                            <div className="product-info">
                                <span className="product-category">
                                    {tp(product, "category")}
                                </span>

                                {/* Le lien couvre toute la carte (voir le CSS) */}
                                <h3>
                                    <Link
                                        className="product-title-link"
                                        to={`/produit/${product.id}`}
                                    >
                                        {name}
                                    </Link>
                                </h3>

                                {item && (
                                    <>
                                        <p className="product-rating">
                                            <svg
                                                viewBox="0 0 24 24"
                                                width="15"
                                                height="15"
                                                fill="currentColor"
                                                aria-hidden="true"
                                            >
                                                <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8L12 3.5Z" />
                                            </svg>
                                            <b>{item.rating}</b>
                                            <small>({item.reviews})</small>
                                        </p>

                                        <p className="product-desc">
                                            {t(item.descKey)}
                                        </p>

                                        <ul className="product-specs">
                                            {[item.spec1, item.spec2].map((spec) => (
                                                <li key={spec.type}>
                                                    {SPEC_ICON[spec.type]}
                                                    {local(spec.value)}
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                )}

                                {sellOnline && product.price != null ? (
                                    /* Achat en ligne : prix et panier */
                                    <div className="product-bottom">
                                        <div>
                                            <small>{t("products.from")}</small>

                                            <strong>
                                                {formatPrice(product.price)}
                                            </strong>

                                            {item?.oldPrice && (
                                                <s className="product-old">
                                                    {formatPrice(item.oldPrice)}
                                                </s>
                                            )}
                                        </div>

                                        <button
                                            type="button"
                                            className="add-button"
                                            onClick={() => addToCart(product)}
                                            aria-label={t("cart.addAria", { name })}
                                        >
                                            <svg
                                                viewBox="0 0 24 24"
                                                width="22"
                                                height="22"
                                                fill="none"
                                                xmlns="http://www.w3.org/2000/svg"
                                                aria-hidden="true"
                                            >
                                                <path
                                                    fillRule="evenodd"
                                                    clipRule="evenodd"
                                                    d="M12 4C12.5523 4 13 4.44772 13 5V11H19C19.5523 11 20 11.4477 20 12C20 12.5523 19.5523 13 19 13H13V19C13 19.5523 12.5523 20 12 20C11.4477 20 11 19.5523 11 19V13H5C4.44772 13 4 12.5523 4 12C4 11.4477 4.44772 11 5 11H11V5C11 4.44772 11.4477 4 12 4Z"
                                                    fill="currentColor"
                                                />
                                            </svg>
                                        </button>
                                    </div>
                                ) : (
                                    /* Sur devis : pas de panier */
                                    <div className="product-bottom is-quote">
                                        <div>
                                            <small>{t("products.rate")}</small>
                                            <strong>{t("products.onQuote")}</strong>
                                        </div>

                                        {/* Entreprises : « Voir les détails »
                                            mène directement à la demande de devis */}
                                        <Link
                                            className="button button-dark quote-button"
                                            to="/devis"
                                            aria-label={`${t("shop.viewDetails")} : ${name}`}
                                        >
                                            {t("shop.viewDetails")}
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </article>
                        );
                    })}
                </div>

            </div>
        </section>
    );
}