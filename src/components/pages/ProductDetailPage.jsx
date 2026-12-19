import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useParams } from "react-router-dom";

import { useAuth } from "../../context/useAuth";
import { formatPrice } from "../../data/data";
import { shopItems } from "../../data/shopData";

/* =========================================
   PETITES ICÔNES (SVG)
========================================= */

function Svg({ children, size = 20, fill = "none" }) {
    return (
        <svg
            viewBox="0 0 24 24"
            width={size}
            height={size}
            fill={fill}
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

const icons = {
    heart: (filled) => (
        <Svg fill={filled ? "currentColor" : "none"}>
            <path d="M12 20.5s-7.5-4.6-9.2-9.3C1.7 8 3.5 4.8 6.8 4.8c2 0 3.5 1.1 5.2 3.1 1.7-2 3.2-3.1 5.2-3.1 3.3 0 5.1 3.2 4 6.4-1.7 4.7-9.2 9.3-9.2 9.3Z" />
        </Svg>
    ),
    star: () => (
        <Svg size={18} fill="currentColor"><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8L12 3.5Z" /></Svg>
    ),
    cart: () => (
        <Svg size={20}><path d="M3 4h2.5l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.2a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.4" /><circle cx="9.5" cy="19.5" r="1.3" /><circle cx="17" cy="19.5" r="1.3" /></Svg>
    ),
    plus: () => (
        <Svg size={18}><path d="M12 5v14M5 12h14" /></Svg>
    ),
    minus: () => (
        <Svg size={18}><path d="M5 12h14" /></Svg>
    ),
    chevron: () => (
        <Svg size={14}><path d="m9 6 6 6-6 6" /></Svg>
    ),
    arrow: () => (
        <Svg size={18}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>
    ),
    truck: () => (
        <Svg size={24}><path d="M3 6.5h11v9H3zM14 9.5h4l3 3v3h-7" /><circle cx="7.5" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></Svg>
    ),
    shield: () => (
        <Svg size={24}><path d="M12 3 5 6v5.5c0 4.3 2.9 7.6 7 9.5 4.1-1.9 7-5.2 7-9.5V6l-7-3Z" /><path d="m9 12 2.2 2.2L15.5 10" /></Svg>
    ),
    bolt: () => (
        <Svg size={22}><path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" /></Svg>
    ),
    battery: () => (
        <Svg size={22}><rect x="3" y="7" width="16" height="10" rx="2" /><path d="M22 10.5v3M7 10.5v3M11 10.5v3" /></Svg>
    ),
    ruler: () => (
        <Svg size={22}><path d="m4 15 11-11 5 5L9 20l-5-5Z" /><path d="m8 11 2 2M11 8l2 2M14 5l1.5 1.5" /></Svg>
    ),
    weight: () => (
        <Svg size={22}><path d="M7 8h10l2.5 11h-15L7 8Z" /><circle cx="12" cy="5.5" r="2" /></Svg>
    ),
    area: () => (
        <Svg size={22}><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 12h16M12 4v16" /></Svg>
    ),
    eye: () => (
        <Svg size={22}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.8" /></Svg>
    ),
};

/* Icône de chaque caractéristique */
const SPEC_ICON = {
    power: "bolt",
    capacity: "battery",
    compat: "bolt",
    current: "bolt",
    length: "ruler",
    weight: "weight",
    area: "area",
    support: "eye",
};

/* =========================================
   OUTILS
========================================= */

const FAVORITES_KEY = "suneth-favorites";
const MAX_QUANTITY = 20;

const productPath = (id) => `/produit/${id}`;

function readFavorites() {
    try {
        const parsed = JSON.parse(window.localStorage.getItem(FAVORITES_KEY));

        return Array.isArray(parsed)
            ? parsed.filter((id) => Number.isInteger(id))
            : [];
    } catch {
        return [];
    }
}

function discountOf(item) {
    if (!item.price || !item.oldPrice) return 0;

    return Math.round((1 - item.price / item.oldPrice) * 100);
}

/*
 * Vues de la galerie.
 * - Si le produit a une liste `images: [...]` dans shopData.js, on l'utilise.
 * - Sinon : 4 vues (ensemble + 3 zooms) de l'unique photo.
 */
function galleryOf(item) {
    if (Array.isArray(item.images) && item.images.length > 0) {
        return item.images.map((src) => ({ src, zoom: 1, x: 50, y: 50 }));
    }

    return [
        { zoom: 1, x: 50, y: 50 },
        { zoom: 1.7, x: 22, y: 30 },
        { zoom: 1.7, x: 78, y: 45 },
        { zoom: 2.2, x: 50, y: 78 },
    ].map((view) => ({ src: item.image, ...view }));
}

/* =========================================
   PAGE DE DÉTAIL
========================================= */

function Detail({ item, addToCart }) {
    const { t, i18n } = useTranslation();

    const s = (key, options) => t(`shop.${key}`, options);
    const isOnline = item.price != null;

    const language = (i18n.resolvedLanguage || "fr").slice(0, 2);

    /* Achat en ligne : réservé aux comptes particuliers (et aux visiteurs).
       Un compte entreprise passe par une demande de devis. */
    const { user } = useAuth();
    const canBuy = isOnline && (user?.type ? user.type === "particuliers" : true);

    /* Produit « sur devis » (entreprise) vu depuis un compte particulier :
       ni devis ni favoris, seul un compte entreprise peut le demander */
    const businessOnly = !isOnline && user?.type === "particuliers";

    const name = t(item.nameKey);
    const discount = discountOf(item);

    const views = useMemo(() => galleryOf(item), [item]);

    const [viewIndex, setViewIndex] = useState(0);
    const [quantity, setQuantity] = useState(1);
    const [favorites, setFavorites] = useState(readFavorites);

    const view = views[viewIndex] ?? views[0];
    const isFavorite = favorites.includes(item.id);

    /* Produits similaires : même catégorie d'abord, puis les mieux notés */
    const related = useMemo(() => {
        const others = shopItems.filter(
            (other) =>
                other.audience === item.audience && other.id !== item.id
        );

        return [...others]
            .sort(
                (a, b) =>
                    Number(b.category === item.category) -
                        Number(a.category === item.category) ||
                    b.rating - a.rating
            )
            .slice(0, 4);
    }, [item]);

    /* ----- Mémoriser les favoris ----- */
    useEffect(() => {
        try {
            window.localStorage.setItem(
                FAVORITES_KEY,
                JSON.stringify(favorites)
            );
        } catch {
            /* stockage bloqué : les favoris restent jusqu'au rechargement */
        }
    }, [favorites]);

    function toggleFavorite() {
        setFavorites((current) =>
            current.includes(item.id)
                ? current.filter((id) => id !== item.id)
                : [...current, item.id]
        );
    }

    function handleAdd() {
        if (!canBuy) return;

        /* Même forme que dans le reste du site : id, name, power, price, image */
        addToCart?.(
            {
                id: item.id,
                name,
                power: item.spec1.value,
                price: item.price,
                image: item.image,
            },
            quantity
        );
    }

    /* Valeur avec la bonne virgule selon la langue */
    const local = (value) =>
        language === "en"
            ? String(value).replace(/(\d),(\d)/g, "$1.$2")
            : String(value);

    const specLabel = (type) => s(`specs.${type}`);

    const keySpecs = [item.spec1, item.spec2];

    const tableRows = [
        [s("category"), s(`categories.${item.category}`)],
        [s("range"), s(`ranges.${item.range}`)],
        [s("usage"), s(`usages.${item.usage}`)],
        [specLabel(item.spec1.type), local(item.spec1.value)],
        [specLabel(item.spec2.type), local(item.spec2.value)],
        [specLabel("warranty"), s("years", { count: item.warranty })],
    ];

    return (
        <div className="shop pd">
            <div className="pd-wrap">

                {/* ========== Fil d'Ariane ========== */}
                <nav className="pd-crumbs" aria-label={s("detail.crumbsAria")}>
                    <Link to="/">{s("detail.home")}</Link>
                    {icons.chevron()}
                    <Link to="/produits">{s("detail.shop")}</Link>
                    {icons.chevron()}
                    <span>{s(`categories.${item.category}`)}</span>
                    {icons.chevron()}
                    <b aria-current="page">{name}</b>
                </nav>

                <div className="pd-card">

                    {/* ========== Galerie ========== */}
                    <div className="pd-gallery">
                        <div className="pd-image">
                            <img
                                key={viewIndex}
                                src={view.src}
                                alt={name}
                                style={{
                                    "--zoom": view.zoom,
                                    "--x": `${view.x}%`,
                                    "--y": `${view.y}%`,
                                }}
                            />
                        </div>

                        <div className="pd-thumbs">
                            {views.map((thumb, index) => (
                                <button
                                    key={index}
                                    type="button"
                                    className={index === viewIndex ? "is-active" : ""}
                                    aria-label={s("detail.view", { number: index + 1 })}
                                    aria-pressed={index === viewIndex}
                                    onClick={() => setViewIndex(index)}
                                >
                                    <img
                                        src={thumb.src}
                                        alt=""
                                        loading="lazy"
                                        style={{
                                            "--zoom": thumb.zoom,
                                            "--x": `${thumb.x}%`,
                                            "--y": `${thumb.y}%`,
                                        }}
                                    />
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* ========== Informations ========== */}
                    <div className="pd-info">
                        <h1>{name}</h1>

                        <p className="pd-desc">{t(item.descKey)}</p>

                        <p className="pd-rating">
                            <span
                                className="pd-stars"
                                role="img"
                                aria-label={`${item.rating}/5`}
                            >
                                {[1, 2, 3, 4, 5].map((n) => (
                                    <span
                                        key={n}
                                        className={n <= Math.round(item.rating) ? "is-on" : ""}
                                    >
                                        {icons.star()}
                                    </span>
                                ))}
                            </span>

                            <b>{item.rating}</b>
                            <small>{s("reviewsFull", { count: item.reviews })}</small>
                        </p>

                        <div className="pd-block pd-price">
                            {isOnline ? (
                                <>
                                    <p className="pd-price-line">
                                        <strong>{formatPrice(item.price)}</strong>

                                        {item.oldPrice && <s>{formatPrice(item.oldPrice)}</s>}

                                        {discount > 0 && (
                                            <span className="pd-off">
                                                {s("badges.off", { percent: discount })}
                                            </span>
                                        )}
                                    </p>

                                    <small>{s("detail.vat")}</small>
                                </>
                            ) : (
                                <>
                                    <p className="pd-price-line">
                                        <strong>{s("onQuote")}</strong>
                                    </p>

                                    <small>{s("deliveryQuote")}</small>
                                </>
                            )}
                        </div>

                        <div className="pd-block">
                            <h2>{s("detail.keySpecs")}</h2>

                            <ul className="pd-keys">
                                {keySpecs.map((spec) => (
                                    <li key={spec.type}>
                                        <span className="pd-key-icon">
                                            {icons[SPEC_ICON[spec.type]]()}
                                        </span>
                                        <b>{local(spec.value)}</b>
                                        <small>{specLabel(spec.type)}</small>
                                    </li>
                                ))}

                                <li>
                                    <span className="pd-key-icon">{icons.shield()}</span>
                                    <b>{s("years", { count: item.warranty })}</b>
                                    <small>{specLabel("warranty")}</small>
                                </li>
                            </ul>
                        </div>

                        <div className="pd-block pd-buy-row">
                            {canBuy && (
                                <div
                                    className="pd-qty"
                                    role="group"
                                    aria-label={s("quantity")}
                                >
                                    <button
                                        type="button"
                                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                        disabled={quantity <= 1}
                                        aria-label={s("less")}
                                    >
                                        {icons.minus()}
                                    </button>

                                    <output aria-live="polite">{quantity}</output>

                                    <button
                                        type="button"
                                        onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
                                        disabled={quantity >= MAX_QUANTITY}
                                        aria-label={s("more")}
                                    >
                                        {icons.plus()}
                                    </button>
                                </div>
                            )}

                            <p className="pd-stock">
                                <span className="pd-stock-dot" />
                                <b>{s("inStock")}</b>
                                <small>{canBuy ? s("delivery") : s("deliveryQuote")}</small>
                            </p>
                        </div>

                        {businessOnly ? (
                            <p
                                role="note"
                                style={{
                                    margin: "0 0 20px",
                                    padding: "14px 16px",
                                    borderRadius: 12,
                                    background: "#eef3f8",
                                    color: "#33475b",
                                    fontSize: 14,
                                    lineHeight: 1.55,
                                }}
                            >
                                {s("detail.businessOnly")}
                            </p>
                        ) : (
                            <div className="pd-actions">
                                {canBuy ? (
                                    <button
                                        type="button"
                                        className="pd-btn is-primary"
                                        onClick={handleAdd}
                                    >
                                        {icons.cart()}
                                        {s("addToCart")}
                                    </button>
                                ) : (
                                    <Link className="pd-btn is-primary" to="/devis">
                                        {s("askQuote")}
                                        {icons.arrow()}
                                    </Link>
                                )}

                                <button
                                    type="button"
                                    className={`pd-btn is-outline ${isFavorite ? "is-on" : ""}`}
                                    aria-pressed={isFavorite}
                                    onClick={toggleFavorite}
                                >
                                    {icons.heart(isFavorite)}
                                    {isFavorite ? s("favoriteRemove") : s("favoriteAdd")}
                                </button>
                            </div>
                        )}

                        <ul className="pd-perks">
                            <li>
                                <span className="pd-perk-icon">{icons.truck()}</span>

                                <div>
                                    <strong>{s("detail.deliveryTitle")}</strong>
                                    <p>{canBuy ? s("delivery") : s("deliveryQuote")}</p>
                                </div>
                            </li>

                            <li>
                                <span className="pd-perk-icon">{icons.shield()}</span>

                                <div>
                                    <strong>{s("detail.warrantyTitle")}</strong>
                                    <p>
                                        {s("detail.warrantyText", {
                                            years: s("years", { count: item.warranty }),
                                        })}
                                    </p>
                                </div>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* ========== Fiche technique ========== */}
                <section className="pd-section" aria-labelledby="pd-specs-title">
                    <h2 id="pd-specs-title">{s("detail.specsTitle")}</h2>

                    <dl className="pd-table">
                        {tableRows.map(([label, value]) => (
                            <div key={label}>
                                <dt>{label}</dt>
                                <dd>{value}</dd>
                            </div>
                        ))}
                    </dl>
                </section>

                {/* ========== Produits similaires ========== */}
                {related.length > 0 && (
                    <section className="pd-section" aria-labelledby="pd-related-title">
                        <h2 id="pd-related-title">{s("detail.related")}</h2>

                        <div className="pd-related">
                            {related.map((other) => (
                                <Link
                                    key={other.id}
                                    className="pd-related-card"
                                    to={productPath(other.id)}
                                >
                                    <span className="pd-related-media">
                                        <img src={other.image} alt="" loading="lazy" />
                                    </span>

                                    <strong>{t(other.nameKey)}</strong>

                                    <span className="pd-related-bottom">
                                        <b>
                                            {other.price != null
                                                ? formatPrice(other.price)
                                                : s("onQuote")}
                                        </b>

                                        <small>
                                            {icons.star()}
                                            {other.rating}
                                        </small>
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}


/* Produit introuvable */
function NotFound() {
    const { t } = useTranslation();

    return (
        <div className="shop pd">
            <div className="pd-wrap">
                <div className="pd-missing">
                    <h1>{t("shop.detail.notFoundTitle")}</h1>
                    <p>{t("shop.detail.notFoundText")}</p>

                    <Link className="pd-btn is-primary" to="/produits">
                        {t("shop.detail.back")}
                    </Link>
                </div>
            </div>
        </div>
    );
}


export default function ProductDetailPage({ audience = "particuliers", addToCart }) {
    const { id } = useParams();

    const item = shopItems.find((product) => String(product.id) === id);

    if (!item) return <NotFound />;

    /* Le profil a changé (Particuliers / Entreprises) : on revient à la liste */
    if (item.audience !== audience) {
        return <Navigate to="/produits" replace />;
    }

    /* key : tout repart de zéro quand on passe à un autre produit */
    return <Detail key={item.id} item={item} addToCart={addToCart} />;
}