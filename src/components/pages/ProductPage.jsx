import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { formatPrice } from "../../data/data";
import { shopItems, SHOP_CUSTOMERS } from "../../data/shopData";

/* =========================================
   PETITES ICÔNES (SVG)
========================================= */

function Svg({ children, size = 20, fill = "none", className }) {
    return (
        <svg
            className={className}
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
    close: () => (
        <Svg><path d="M6 6l12 12M18 6 6 18" /></Svg>
    ),
    chevron: () => (
        <Svg size={16}><path d="m9 6 6 6-6 6" /></Svg>
    ),
    chevronDown: () => (
        <Svg size={16}><path d="m6 9 6 6 6-6" /></Svg>
    ),
    arrow: () => (
        <Svg size={18}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>
    ),
    grid: () => (
        <Svg><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></Svg>
    ),
    list: () => (
        <Svg><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></Svg>
    ),
    star: () => (
        <Svg size={15} fill="currentColor"><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8L12 3.5Z" /></Svg>
    ),
    starLine: () => (
        <Svg size={22}><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8L12 3.5Z" /></Svg>
    ),
    bag: () => (
        <Svg size={22}><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></Svg>
    ),
    people: () => (
        <Svg size={22}><circle cx="9" cy="8.5" r="3.2" /><path d="M3 20c.4-3.4 2.9-5.5 6-5.5s5.6 2.1 6 5.5" /><path d="M16 5.5a3 3 0 0 1 0 6M18.5 14.8c1.4.7 2.3 2.2 2.5 4.2" /></Svg>
    ),
    cart: () => (
        <Svg size={20}><path d="M3 4h2.5l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.2a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.4" /><circle cx="9.5" cy="19.5" r="1.3" /><circle cx="17" cy="19.5" r="1.3" /></Svg>
    ),
    filter: () => (
        <Svg size={18}><path d="M4 6h16M7 12h10M10 18h4" /></Svg>
    ),
    check: () => (
        <Svg size={14}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>
    ),
    bolt: () => (
        <Svg size={17}><path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" /></Svg>
    ),
    battery: () => (
        <Svg size={17}><rect x="3" y="7" width="16" height="10" rx="2" /><path d="M22 10.5v3M7 10.5v3M11 10.5v3" /></Svg>
    ),
    ruler: () => (
        <Svg size={17}><path d="m4 15 11-11 5 5L9 20l-5-5Z" /><path d="m8 11 2 2M11 8l2 2M14 5l1.5 1.5" /></Svg>
    ),
    weight: () => (
        <Svg size={17}><path d="M7 8h10l2.5 11h-15L7 8Z" /><circle cx="12" cy="5.5" r="2" /></Svg>
    ),
    area: () => (
        <Svg size={17}><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 12h16M12 4v16" /></Svg>
    ),
    eye: () => (
        <Svg size={17}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.8" /></Svg>
    ),
    shield: () => (
        <Svg size={17}><path d="M12 3 5 6v5.5c0 4.3 2.9 7.6 7 9.5 4.1-1.9 7-5.2 7-9.5V6l-7-3Z" /><path d="m9 12 2.2 2.2L15.5 10" /></Svg>
    ),
    plus: () => (
        <Svg size={16}><path d="M12 5v14M5 12h14" /></Svg>
    ),
    minus: () => (
        <Svg size={16}><path d="M5 12h14" /></Svg>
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
    warranty: "shield",
};

/* =========================================
   OUTILS
========================================= */

const FAVORITES_KEY = "suneth-favorites";

/* Page de détail d'un produit (pas encore créée) : /produit/3 */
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

function Stars() {
    return (
        <span className="shop-star" aria-hidden="true">
            {icons.star()}
        </span>
    );
}

/* Case à cocher */
function Check({ label, checked, onChange }) {
    return (
        <label className="shop-check">
            <input type="checkbox" checked={checked} onChange={onChange} />
            <span className="shop-check-box" aria-hidden="true">
                {icons.check()}
            </span>
            <span>{label}</span>
        </label>
    );
}


/* =========================================
   PAGE
========================================= */

function Shop({ audience }) {
    const { t, i18n } = useTranslation();

    const s = (key, options) => t(`shop.${key}`, options);
    const isOnline = audience === "particuliers";
    const language = (i18n.resolvedLanguage || "fr").slice(0, 2);

    /* Les produits du profil choisi */
    const items = useMemo(
        () => shopItems.filter((item) => item.audience === audience),
        [audience]
    );

    /* Bornes du prix */
    const priceMax = useMemo(() => {
        const prices = items.map((item) => item.price ?? 0);

        return Math.max(100, Math.ceil(Math.max(...prices) / 100) * 100);
    }, [items]);

    /* Catégories / gammes / usages présents dans ce profil */
    const categories = useMemo(
        () => [...new Set(items.map((item) => item.category))],
        [items]
    );
    const ranges = useMemo(
        () => [...new Set(items.map((item) => item.range))],
        [items]
    );
    const usages = useMemo(
        () => [...new Set(items.map((item) => item.usage))],
        [items]
    );

    /* ----- États ----- */
    const [category, setCategory] = useState("all");
    const [priceRange, setPriceRange] = useState([0, priceMax]);
    const [rangeFilter, setRangeFilter] = useState([]);
    const [usageFilter, setUsageFilter] = useState([]);
    const [sort, setSort] = useState("popularity");
    const [view, setView] = useState("grid");
    const [selectedId, setSelectedId] = useState(null);
    const [detailOpen, setDetailOpen] = useState(false);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [favorites, setFavorites] = useState(readFavorites);
    const [slide, setSlide] = useState(0);

    /* ----- Produits filtrés et triés ----- */
    const list = useMemo(() => {
        const [low, high] = priceRange;

        const result = items.filter((item) => {
            if (category !== "all" && item.category !== category) return false;

            if (item.price != null && (item.price < low || item.price > high)) {
                return false;
            }

            if (rangeFilter.length && !rangeFilter.includes(item.range)) {
                return false;
            }

            if (usageFilter.length && !usageFilter.includes(item.usage)) {
                return false;
            }

            return true;
        });

        const byPrice = (a, b) =>
            (a.price ?? Infinity) - (b.price ?? Infinity);

        return [...result].sort((a, b) => {
            if (sort === "priceAsc") return byPrice(a, b);
            if (sort === "priceDesc") return -byPrice(a, b);
            if (sort === "rating") return b.rating - a.rating || b.reviews - a.reviews;

            return b.reviews - a.reviews;
        });
    }, [items, category, priceRange, rangeFilter, usageFilter, sort]);

    const selected =
        list.find((item) => item.id === selectedId) ?? list[0] ?? null;

    const filtersActive =
        category !== "all" ||
        priceRange[0] > 0 ||
        priceRange[1] < priceMax ||
        rangeFilter.length > 0 ||
        usageFilter.length > 0;

    /* ----- Bannière : 3 diapositives ----- */
    const slides = useMemo(
        () =>
            [...items]
                .sort((a, b) => b.reviews - a.reviews)
                .slice(0, 3),
        [items]
    );

    useEffect(() => {
        const reduce = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        if (reduce) return undefined;

        const timer = setInterval(
            () => setSlide((current) => (current + 1) % 3),
            5000
        );

        return () => clearInterval(timer);
    }, []);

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

    /* ----- Échap ferme les panneaux ----- */
    useEffect(() => {
        function handleKey(event) {
            if (event.key !== "Escape") return;

            setDetailOpen(false);
            setFiltersOpen(false);
        }

        window.addEventListener("keydown", handleKey);

        return () => window.removeEventListener("keydown", handleKey);
    }, []);

    /* ----- Actions ----- */

    function toggleIn(list, setList, value) {
        setList(
            list.includes(value)
                ? list.filter((item) => item !== value)
                : [...list, value]
        );
    }

    function resetFilters() {
        setCategory("all");
        setPriceRange([0, priceMax]);
        setRangeFilter([]);
        setUsageFilter([]);
    }

    function chooseProduct(id) {
        setSelectedId(id);
        setDetailOpen(true);
    }

    function toggleFavorite(id) {
        setFavorites((current) =>
            current.includes(id)
                ? current.filter((item) => item !== id)
                : [...current, id]
        );
    }

    function goToList() {
        document
            .getElementById("shop-list")
            ?.scrollIntoView({ block: "start" });
    }

    /* Prix minimum / maximum : les deux poignées ne se croisent pas */
    function changeMin(value) {
        setPriceRange(([, high]) => [Math.min(value, high - 10), high]);
    }

    function changeMax(value) {
        setPriceRange(([low]) => [low, Math.max(value, low + 10)]);
    }

    /* Valeur avec la bonne virgule selon la langue */
    const local = (value) =>
        language === "en"
            ? String(value).replace(/(\d),(\d)/g, "$1.$2")
            : String(value);

    const specLabel = (type) => s(`specs.${type}`);

    /* ----- Chiffres de la bannière ----- */
    const average =
        items.reduce((sum, item) => sum + item.rating, 0) / items.length;

    const stats = [
        { icon: "bag", label: s("stats.products"), value: `${items.length}` },
        { icon: "starLine", label: s("stats.rating"), value: `${average.toFixed(1)}/5` },
        { icon: "people", label: s("stats.customers"), value: SHOP_CUSTOMERS },
    ];

    const hero = {
        eyebrow: s(`hero.${audience}.eyebrow`),
        l1: s(`hero.${audience}.l1`),
        l2: s(`hero.${audience}.l2`),
        l3: s(`hero.${audience}.l3`),
        sub: s(`hero.${audience}.sub`),
        script: s(`hero.${audience}.script`),
        button: s(`hero.${audience}.button`),
    };

    const discount = selected ? discountOf(selected) : 0;

    /* Badge d'une carte */
    function badgeOf(item) {
        const off = discountOf(item);

        if (off) return { text: s("badges.off", { percent: off }), kind: "off" };
        if (item.badge === "best") return { text: s("badges.best"), kind: "best" };
        if (item.badge === "new") return { text: s("badges.new"), kind: "new" };

        return null;
    }

    const lowPercent = (priceRange[0] / priceMax) * 100;
    const highPercent = (priceRange[1] / priceMax) * 100;

    return (
        <div className="shop">
            <div className="shop-layout">

                {/* ========== Filtres ========== */}
                <div
                    className={`shop-backdrop ${filtersOpen || detailOpen ? "is-visible" : ""}`}
                    onClick={() => {
                        setFiltersOpen(false);
                        setDetailOpen(false);
                    }}
                />

                <aside
                    className={`shop-side ${filtersOpen ? "is-open" : ""}`}
                    aria-label={s("filtersAria")}
                >
                    <div className="shop-side-head">
                        <h2>{s("filterBy")}</h2>

                        <button
                            type="button"
                            className="shop-reset"
                            onClick={resetFilters}
                            disabled={!filtersActive}
                        >
                            {s("resetAll")}
                        </button>

                        <button
                            type="button"
                            className="shop-icon-button shop-side-close"
                            onClick={() => setFiltersOpen(false)}
                            aria-label={s("close")}
                        >
                            {icons.close()}
                        </button>
                    </div>

                    {/* Catégories */}
                    <div className="shop-filter">
                        <h3>{s("category")}</h3>

                        <ul className="shop-categories">
                            {["all", ...categories].map((key) => (
                                <li key={key}>
                                    <button
                                        type="button"
                                        className={category === key ? "is-active" : ""}
                                        aria-pressed={category === key}
                                        onClick={() => setCategory(key)}
                                    >
                                        <span>
                                            {key === "all"
                                                ? s("allCategories")
                                                : s(`categories.${key}`)}
                                        </span>
                                        {icons.chevron()}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Prix : seulement quand les produits ont un prix */}
                    {isOnline && (
                        <div className="shop-filter">
                            <h3>{s("priceRange")}</h3>

                            <p className="shop-price-text">
                                {formatPrice(priceRange[0])} - {formatPrice(priceRange[1])}
                            </p>

                            <div
                                className="shop-slider"
                                style={{
                                    "--low": `${lowPercent}%`,
                                    "--high": `${highPercent}%`,
                                }}
                            >
                                <div className="shop-slider-track" />

                                <input
                                    type="range"
                                    min="0"
                                    max={priceMax}
                                    step="10"
                                    value={priceRange[0]}
                                    onChange={(event) => changeMin(Number(event.target.value))}
                                    aria-label={`${s("priceRange")} min`}
                                />

                                <input
                                    type="range"
                                    min="0"
                                    max={priceMax}
                                    step="10"
                                    value={priceRange[1]}
                                    onChange={(event) => changeMax(Number(event.target.value))}
                                    aria-label={`${s("priceRange")} max`}
                                />
                            </div>
                        </div>
                    )}

                    {/* Gamme */}
                    <div className="shop-filter">
                        <h3>{s("range")}</h3>

                        <div className="shop-checks">
                            {ranges.map((key) => (
                                <Check
                                    key={key}
                                    label={s(`ranges.${key}`)}
                                    checked={rangeFilter.includes(key)}
                                    onChange={() => toggleIn(rangeFilter, setRangeFilter, key)}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Usage */}
                    <div className="shop-filter">
                        <h3>{s("usage")}</h3>

                        <div className="shop-checks">
                            {usages.map((key) => (
                                <Check
                                    key={key}
                                    label={s(`usages.${key}`)}
                                    checked={usageFilter.includes(key)}
                                    onChange={() => toggleIn(usageFilter, setUsageFilter, key)}
                                />
                            ))}
                        </div>
                    </div>
                </aside>


                {/* ========== Bannière ========== */}
                <section className="shop-banner" aria-roledescription="carousel">
                    <div className="shop-banner-text">
                        <span className="shop-banner-eyebrow">{hero.eyebrow}</span>

                        <h1>
                            <span>{hero.l1}</span>
                            <span>{hero.l2}</span>
                            <span className="is-accent">{hero.l3}</span>
                        </h1>

                        <p>{hero.sub}</p>
                    </div>

                    <div className="shop-banner-media" aria-hidden="true">
                        {slides.map((item, index) => (
                            <img
                                key={item.id}
                                src={item.image}
                                alt=""
                                className={index === slide ? "is-active" : ""}
                            />
                        ))}
                    </div>

                    <p className="shop-banner-script">
                        {hero.script}
                        <svg viewBox="0 0 60 36" aria-hidden="true">
                            <path d="M58 4C40 4 18 10 6 30M6 30l1-12M6 30l12-4" />
                        </svg>
                    </p>

                    <button type="button" className="shop-banner-button" onClick={goToList}>
                        {hero.button}
                        {icons.arrow()}
                    </button>

                    <div className="shop-dots">
                        {slides.map((item, index) => (
                            <button
                                key={item.id}
                                type="button"
                                className={index === slide ? "is-active" : ""}
                                aria-label={s("slide", { number: index + 1 })}
                                aria-current={index === slide}
                                onClick={() => setSlide(index)}
                            />
                        ))}
                    </div>
                </section>


                {/* ========== Chiffres ========== */}
                <div className="shop-stats">
                    {stats.map((stat) => (
                        <div className="shop-stat" key={stat.label}>
                            <span className="shop-stat-icon">{icons[stat.icon]()}</span>

                            <div>
                                <small>{stat.label}</small>
                                <strong>{stat.value}</strong>
                            </div>

                            <span className="shop-stat-arrow">{icons.chevron()}</span>
                        </div>
                    ))}
                </div>


                {/* ========== Liste des produits ========== */}
                <section className="shop-main" id="shop-list" aria-label={s("productsAria")}>
                    <header className="shop-toolbar">
                        <div>
                            <h2>{s("available")}</h2>
                            <p>{s("count", { count: list.length })}</p>
                        </div>

                        <div className="shop-tools">
                            <button
                                type="button"
                                className="shop-filter-button"
                                onClick={() => setFiltersOpen(true)}
                            >
                                {icons.filter()}
                                {s("filtersButton")}
                            </button>

                            <label className="shop-sort">
                                <span>{s("sortBy")}</span>

                                <span className="shop-select">
                                    <select
                                        value={sort}
                                        onChange={(event) => setSort(event.target.value)}
                                    >
                                        {["popularity", "priceAsc", "priceDesc", "rating"]
                                            .filter((key) => isOnline || !key.startsWith("price"))
                                            .map((key) => (
                                                <option key={key} value={key}>
                                                    {s(`sort.${key}`)}
                                                </option>
                                            ))}
                                    </select>
                                    {icons.chevronDown()}
                                </span>
                            </label>

                            <div className="shop-views">
                                <button
                                    type="button"
                                    className={view === "grid" ? "is-active" : ""}
                                    aria-label={s("viewGrid")}
                                    aria-pressed={view === "grid"}
                                    onClick={() => setView("grid")}
                                >
                                    {icons.grid()}
                                </button>

                                <button
                                    type="button"
                                    className={view === "list" ? "is-active" : ""}
                                    aria-label={s("viewList")}
                                    aria-pressed={view === "list"}
                                    onClick={() => setView("list")}
                                >
                                    {icons.list()}
                                </button>
                            </div>
                        </div>
                    </header>

                    {list.length === 0 ? (
                        <div className="shop-empty">
                            <p>{s("empty")}</p>

                            <button type="button" onClick={resetFilters}>
                                {s("emptyReset")}
                            </button>
                        </div>
                    ) : (
                        <div className={`shop-grid ${view === "list" ? "is-list" : ""}`}>
                            {list.map((item, index) => {
                                const badge = badgeOf(item);
                                const name = t(item.nameKey);
                                const isFavorite = favorites.includes(item.id);

                                return (
                                    <article
                                        key={item.id}
                                        className={`shop-card ${selected?.id === item.id ? "is-selected" : ""}`}
                                        style={{ "--i": Math.min(index, 8) }}
                                    >
                                        <button
                                            type="button"
                                            className="shop-card-main"
                                            onClick={() => chooseProduct(item.id)}
                                            aria-label={s("choose", { name })}
                                        >
                                            <span className="shop-card-media">
                                                <img src={item.image} alt="" loading="lazy" />

                                                {badge && (
                                                    <span className={`shop-badge is-${badge.kind}`}>
                                                        {badge.text}
                                                    </span>
                                                )}
                                            </span>

                                            <span className="shop-card-body">
                                                <strong className="shop-card-name">{name}</strong>

                                                <span className="shop-rating">
                                                    <Stars />
                                                    <b>{item.rating}</b>
                                                    <small>({item.reviews})</small>
                                                </span>

                                                <span className="shop-card-bottom">
                                                    <span className="shop-card-specs">
                                                        <span>
                                                            {icons[SPEC_ICON[item.spec1.type]]()}
                                                            {local(item.spec1.value)}
                                                        </span>

                                                        <span>
                                                            {icons[SPEC_ICON[item.spec2.type]]()}
                                                            {local(item.spec2.value)}
                                                        </span>
                                                    </span>

                                                    <span className="shop-card-price">
                                                        {item.price != null ? (
                                                            <>
                                                                <b>{formatPrice(item.price)}</b>
                                                                {item.oldPrice && <s>{formatPrice(item.oldPrice)}</s>}
                                                            </>
                                                        ) : (
                                                            <b className="is-quote">{s("onQuote")}</b>
                                                        )}
                                                    </span>
                                                </span>
                                            </span>
                                        </button>

                                        <button
                                            type="button"
                                            className={`shop-heart ${isFavorite ? "is-on" : ""}`}
                                            aria-label={isFavorite ? s("favoriteRemove") : s("favoriteAdd")}
                                            aria-pressed={isFavorite}
                                            onClick={() => toggleFavorite(item.id)}
                                        >
                                            {icons.heart(isFavorite)}
                                        </button>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>


                {/* ========== Fiche du produit ========== */}
                <aside
                    className={`shop-detail ${detailOpen ? "is-open" : ""}`}
                    aria-label={s("detailAria")}
                >
                    {selected && (
                        <div className="shop-detail-inner" key={selected.id}>
                            <div className="shop-detail-top">
                                <button
                                    type="button"
                                    className="shop-icon-button shop-detail-close"
                                    onClick={() => setDetailOpen(false)}
                                    aria-label={s("close")}
                                >
                                    {icons.close()}
                                </button>

                                <button
                                    type="button"
                                    className={`shop-heart is-static ${favorites.includes(selected.id) ? "is-on" : ""}`}
                                    aria-label={
                                        favorites.includes(selected.id)
                                            ? s("favoriteRemove")
                                            : s("favoriteAdd")
                                    }
                                    aria-pressed={favorites.includes(selected.id)}
                                    onClick={() => toggleFavorite(selected.id)}
                                >
                                    {icons.heart(favorites.includes(selected.id))}
                                </button>
                            </div>

                            <div className="shop-detail-image">
                                <img src={selected.image} alt={t(selected.nameKey)} />
                            </div>

                            <h2>{t(selected.nameKey)}</h2>

                            <p className="shop-rating is-large">
                                <Stars />
                                <b>{selected.rating}</b>
                                <small>{s("reviewsFull", { count: selected.reviews })}</small>
                            </p>

                            <p className="shop-detail-price">
                                {selected.price != null ? (
                                    <>
                                        <strong>{formatPrice(selected.price)}</strong>

                                        {selected.oldPrice && (
                                            <s>{formatPrice(selected.oldPrice)}</s>
                                        )}

                                        {discount > 0 && (
                                            <span className="shop-off">
                                                {s("badges.off", { percent: discount })}
                                            </span>
                                        )}
                                    </>
                                ) : (
                                    <strong>{s("onQuote")}</strong>
                                )}
                            </p>

                            <p className="shop-detail-text">{t(selected.descKey)}</p>

                            <ul className="shop-specs">
                                <li>
                                    {icons[SPEC_ICON[selected.spec1.type]]()}
                                    <b>{local(selected.spec1.value)}</b>
                                    <small>{specLabel(selected.spec1.type)}</small>
                                </li>

                                <li>
                                    {icons[SPEC_ICON[selected.spec2.type]]()}
                                    <b>{local(selected.spec2.value)}</b>
                                    <small>{specLabel(selected.spec2.type)}</small>
                                </li>

                                <li>
                                    {icons.shield()}
                                    <b>{s("years", { count: selected.warranty })}</b>
                                    <small>{specLabel("warranty")}</small>
                                </li>
                            </ul>

                            <p className="shop-stock">
                                <span className="shop-stock-dot" />
                                <b>{s("inStock")}</b>
                                <small>{isOnline ? s("delivery") : s("deliveryQuote")}</small>
                            </p>

                            <div className="shop-actions">
                                <Link
                                    className="shop-add is-link"
                                    to={productPath(selected.id)}
                                >
                                    {s("viewDetails", { defaultValue: "Voir les détails" })}
                                    {icons.arrow()}
                                </Link>
                            </div>
                        </div>
                    )}
                </aside>

            </div>
        </div>
    );
}


/* Le profil change (Particuliers / Entreprises) : tout repart de zéro */
export default function ProductPage({ audience = "particuliers" }) {
    return (
        <Shop key={audience} audience={audience} />
    );
}