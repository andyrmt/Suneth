import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { formatPrice } from "../data/data";

/* Petites icônes (SVG) */
function CloseIcon() {
    return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
            <path
                d="M6 6l12 12M18 6 6 18"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
        </svg>
    );
}

function TrashIcon() {
    return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
            <path
                d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function CheckIcon() {
    return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
            <path
                d="m5 12.5 4.5 4.5L19 7.5"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function PlusIcon() {
    return (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
            <path
                d="M12 5v14M5 12h14"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
        </svg>
    );
}

function ArrowIcon({ direction }) {
    return (
        <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            aria-hidden="true"
            style={direction === "left" ? { transform: "scaleX(-1)" } : undefined}
        >
            <path
                d="m9 5 7 7-7 7"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}


/* Illustration du panier vide : soleil, nuage et panneau solaire */
function EmptyArt() {
    return (
        <svg
            className="cart-empty-art"
            viewBox="0 0 440 420"
            preserveAspectRatio="xMaxYMid slice"
            aria-hidden="true"
        >
            {/* Soleil */}
            <circle cx="410" cy="18" r="58" fill="#ffd91a" />
            <g stroke="#ffd91a" strokeWidth="9" strokeLinecap="round">
                <line x1="397" y1="91" x2="393" y2="115" />
                <line x1="371" y1="81" x2="358" y2="101" />
                <line x1="350" y1="61" x2="331" y2="76" />
                <line x1="338" y1="36" x2="315" y2="42" />
                <line x1="337" y1="8" x2="313" y2="4" />
            </g>

            {/* Nuage */}
            <g fill="#fff">
                <circle cx="22" cy="132" r="34" />
                <circle cx="78" cy="112" r="42" />
                <circle cx="128" cy="138" r="32" />
                <rect x="-12" y="136" width="170" height="34" rx="17" />
            </g>

            {/* Petits traits autour du panneau */}
            <g stroke="#021f38" strokeWidth="6" strokeLinecap="round">
                <line x1="318" y1="78" x2="334" y2="100" />
                <line x1="350" y1="62" x2="352" y2="92" />
                <line x1="296" y1="112" x2="326" y2="120" />
            </g>

            {/* Panneau solaire sur son pied */}
            <rect x="372" y="352" width="16" height="80" rx="4" fill="#021f38" />
            <g transform="rotate(-9 392 260)">
                <rect x="318" y="150" width="160" height="210" rx="12" fill="#0b5fa5" />
                <rect x="328" y="160" width="140" height="190" rx="7" fill="#1f95de" />
                <g stroke="#fff" strokeWidth="3" opacity=".65">
                    <line x1="375" y1="160" x2="375" y2="350" />
                    <line x1="422" y1="160" x2="422" y2="350" />
                    <line x1="328" y1="223" x2="468" y2="223" />
                    <line x1="328" y1="287" x2="468" y2="287" />
                </g>
                <path d="M328 160h58l-46 190h-12z" fill="#fff" opacity=".13" />
            </g>
        </svg>
    );
}


export default function CartDrawer({
    cartOpen,
    setCartOpen,
    cart,
    itemCount,
    total,
    suggestions,
    changeQuantity,
    removeFromCart,
    clearCart,
    addToCart,
    sellOnline = true,
    loggedIn = false,
    onCheckout,
    checkoutBusy = false,
    checkoutError = false,
    switchToParticuliers
}) {
    const { t } = useTranslation();

    // Un produit sans prix ("Sur devis") n'est pas proposé
    const pricedSuggestions = suggestions.filter(
        (product) => product.price != null
    );

    // Repasser en Particuliers pour pouvoir commander
    const handleSwitch = () => {
        switchToParticuliers();

        // Le bouton cliqué disparaît : on garde le focus ici
        document.querySelector(".cart-close")?.focus();
    };

    /* ========== Carrousel « Vous aimerez aussi » ========== */

    const sliderRef = useRef(null);
    const [edges, setEdges] = useState({ start: true, end: true });

    /* Active ou désactive les flèches selon la position */
    const updateEdges = useCallback(() => {
        const slider = sliderRef.current;

        if (!slider) return;

        const start = slider.scrollLeft <= 2;
        const end =
            slider.scrollLeft + slider.clientWidth >=
            slider.scrollWidth - 2;

        /* Même valeur : on garde l'ancien objet, React ne refait pas le rendu */
        setEdges((previous) =>
            previous.start === start && previous.end === end
                ? previous
                : { start, end }
        );
    }, []);

    useEffect(() => {
        const slider = sliderRef.current;

        if (!slider) return;

        updateEdges();

        slider.addEventListener("scroll", updateEdges, { passive: true });

        const observer =
            typeof ResizeObserver === "function"
                ? new ResizeObserver(updateEdges)
                : null;

        observer?.observe(slider);

        return () => {
            slider.removeEventListener("scroll", updateEdges);
            observer?.disconnect();
        };
    }, [pricedSuggestions.length, cartOpen, updateEdges]);

    /* Fait glisser le carrousel d'une « page » */
    const slide = (direction) => {
        const slider = sliderRef.current;

        if (!slider) return;

        slider.scrollBy({
            left: direction * slider.clientWidth * 0.85,
            behavior: "smooth"
        });
    };

    return (
        <>
            {/* Fond sombre derrière le panier */}
            <div
                className={`cart-overlay ${
                    cartOpen ? "is-visible" : ""
                }`}
                onClick={() => setCartOpen(false)}
                aria-hidden="true"
            />

            {/* Panneau du panier */}
            <aside
                id="panier"
                className={`cart-drawer ${
                    cartOpen ? "is-visible" : ""
                }`}
                role="dialog"
                aria-modal="true"
                aria-labelledby="titre-panier"
            >
                {/* En-tête du panier */}
                <div className="cart-header">
                    <h2 id="titre-panier">
                        {t("cart.title")}{" "}
                        {itemCount > 0 && (
                            <span className="cart-count" aria-hidden="true">
                                ({itemCount})
                            </span>
                        )}
                        <span className="bnf-sr-only" aria-live="polite">
                            {t("cart.items", { count: itemCount })}
                        </span>
                    </h2>

                    <button
                        type="button"
                        className="cart-close"
                        onClick={() => setCartOpen(false)}
                        aria-label={t("cart.close")}
                    >
                        <CloseIcon />
                    </button>
                </div>

                {/* Contenu du panier : seule cette zone défile */}
                <div className={`cart-body ${cart.length === 0 ? "is-empty" : ""}`}>

                    <div className="cart-lines">

                        {cart.length === 0 ? (
                            <div className="cart-empty">
                                <EmptyArt />

                                <div className="cart-empty-copy">
                                    <h3>{t("cart.emptyHeading")}</h3>

                                    <p>
                                        {sellOnline
                                            ? t("cart.emptySub")
                                            : t("cart.emptyQuote")}
                                    </p>

                                    {sellOnline ? (
                                        /* Ouvre la page Produits */
                                        <Link
                                            className="cart-cta"
                                            to="/produits"
                                            onClick={() => setCartOpen(false)}
                                        >
                                            {t("cart.explore")}
                                        </Link>
                                    ) : (
                                        <a
                                            className="cart-cta"
                                            href="#contact"
                                            onClick={() => setCartOpen(false)}
                                        >
                                            {t("cart.askQuote")}
                                        </a>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <>
                                {/* Bandeau d'information */}
                                <p className="cart-banner cart-rise">
                                    <span
                                        className="cart-banner-icon"
                                        aria-hidden="true"
                                    >
                                        <CheckIcon />
                                    </span>

                                    <span>
                                        {sellOnline
                                            ? t("cart.noteOnline")
                                            : t("cart.noteQuote")}
                                    </span>
                                </p>

                                {/* Articles ajoutés */}
                                <ul className="cart-items">
                                    {cart.map((item) => (
                                        <li
                                            className="cart-item"
                                            key={item.id}
                                        >
                                            <img
                                                src={item.image}
                                                alt=""
                                                decoding="async"
                                            />

                                            <div className="cart-item-info">
                                                <div className="cart-item-top">
                                                    <h3>{item.name}</h3>

                                                    {/* Retirer un article */}
                                                    <button
                                                        type="button"
                                                        className="cart-remove"
                                                        onClick={() =>
                                                            removeFromCart(item.id)
                                                        }
                                                        aria-label={t("cart.removeAria", { name: item.name })}
                                                    >
                                                        <TrashIcon />
                                                    </button>
                                                </div>

                                                <small>
                                                    {item.power} ·{" "}
                                                    {formatPrice(item.price)}
                                                    {" "}{t("cart.perUnit")}
                                                </small>

                                                <div className="cart-item-bottom">

                                                    {/* Quantité */}
                                                    <div className="quantity">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                changeQuantity(
                                                                    item.id,
                                                                    -1
                                                                )
                                                            }
                                                            disabled={
                                                                item.quantity === 1
                                                            }
                                                            aria-label={t("cart.decrease", { name: item.name })}
                                                        >
                                                            −
                                                        </button>

                                                        <span aria-live="polite">
                                                            {item.quantity}
                                                        </span>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                changeQuantity(
                                                                    item.id,
                                                                    1
                                                                )
                                                            }
                                                            aria-label={t("cart.increase", { name: item.name })}
                                                        >
                                                            +
                                                        </button>
                                                    </div>

                                                    <strong>
                                                        {formatPrice(
                                                            item.price *
                                                            item.quantity
                                                        )}
                                                    </strong>
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ul>

                                <button
                                    type="button"
                                    className="cart-clear"
                                    onClick={clearCart}
                                >
                                    {t("cart.clear")}
                                </button>
                            </>
                        )}
                    </div>

                    {/* Suggestions de produits : carrousel */}
                    {pricedSuggestions.length > 0 && (
                        <section
                            className="cart-suggestions cart-rise"
                            aria-labelledby="titre-suggestions"
                        >
                            <div className="cart-suggestions-head">
                                <h3 id="titre-suggestions">
                                    {cart.length
                                        ? t("cart.alsoLike")
                                        : t("cart.ourSolutions")}
                                </h3>

                                <div className="cart-slider-nav">
                                    <button
                                        type="button"
                                        className="cart-slider-btn"
                                        onClick={() => slide(-1)}
                                        disabled={edges.start}
                                        aria-label={t("cart.prevAria")}
                                    >
                                        <ArrowIcon direction="left" />
                                    </button>

                                    <button
                                        type="button"
                                        className="cart-slider-btn"
                                        onClick={() => slide(1)}
                                        disabled={edges.end}
                                        aria-label={t("cart.nextAria")}
                                    >
                                        <ArrowIcon direction="right" />
                                    </button>
                                </div>
                            </div>

                            <ul className="cart-slider" ref={sliderRef}>
                                {pricedSuggestions.map((product) => (
                                    <li
                                        className="cart-sugg-card"
                                        key={product.id}
                                    >
                                        <div className="cart-sugg-media">
                                            <img
                                                src={product.image}
                                                alt=""
                                                loading="lazy"
                                                decoding="async"
                                            />
                                        </div>

                                        <strong>{product.name}</strong>
                                        <small>{product.power}</small>

                                        <div className="cart-sugg-bottom">
                                            <span>
                                                {formatPrice(product.price)}
                                            </span>

                                            <button
                                                type="button"
                                                className="cart-sugg-add"
                                                onClick={() => {
                                                    addToCart(product);

                                                    document
                                                        .querySelector(".cart-close")
                                                        ?.focus();
                                                }}
                                                aria-label={t("cart.addAria", { name: product.name })}
                                            >
                                                <PlusIcon />
                                                <span className="cart-sugg-add-text">
                                                    {t("cart.add")}
                                                </span>
                                            </button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>

                {/* Pied du panier : total et actions (rien si le panier est vide) */}
                {cart.length > 0 && (
                    <div className="cart-footer cart-rise">
                        <div className="cart-total">
                            <span>
                                {t("cart.total")}
                            </span>

                            <strong>
                                {formatPrice(total)}
                            </strong>
                        </div>

                        {checkoutError && (
                            <p className="auth-error-text" role="alert">
                                {t("cart.orderError")}
                            </p>
                        )}

                        {sellOnline ? (
                            <button
                                type="button"
                                className="cart-checkout"
                                onClick={onCheckout}
                                disabled={checkoutBusy}
                                aria-busy={checkoutBusy}
                            >
                                {checkoutBusy
                                    ? t("cart.orderSaving")
                                    : loggedIn
                                      ? t("cart.checkout")
                                      : t("cart.checkoutLogin")}
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="cart-checkout"
                                onClick={handleSwitch}
                            >
                                {t("cart.backToIndividuals")}
                            </button>
                        )}

                        {/* Mène directement à la page Produits */}
                        <Link
                            className="cart-continue"
                            to="/produits"
                            onClick={() => setCartOpen(false)}
                        >
                            {t("cart.continue")}
                        </Link>
                    </div>
                )}

            </aside>
        </>
    );
}