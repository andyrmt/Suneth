import { useCallback, useEffect, useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";

import SkeletonImage from "../SkeletonImage";
import useReveal from "../../utils/useReveal";
import { blogArticles, blogTips } from "../../data/blogData";

/* ---------- Petites icônes ---------- */
const arrowPath =
    "M5 12h14m0 0-6-6m6 6-6 6";

function Arrow({ size = 14, flip = false }) {
    return (
        <svg
            viewBox="0 0 24 24"
            width={size}
            height={size}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={flip ? { transform: "scaleX(-1)" } : undefined}
        >
            <path d={arrowPath} />
        </svg>
    );
}

/* Icônes du carrousel (une par conseil) */
const TIP_ICONS = {
    guides: (
        <>
            <path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z" />
            <path d="M9 9h5M9 13h5" />
            <circle cx="17" cy="17" r="3.2" />
            <path d="m19.4 19.4 2 2" />
        </>
    ),
    installation: (
        <>
            <path d="m3 15 4-9h10l4 9H3Z" />
            <path d="M12 6v9M7.5 10.5h9M5 20h14" />
        </>
    ),
    savings: (
        <>
            <ellipse cx="12" cy="6" rx="7" ry="3" />
            <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6" />
            <path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
        </>
    ),
    storage: (
        <>
            <rect x="2.5" y="7" width="17" height="10" rx="2" />
            <path d="M22 10.5v3M7 10.5v3M11 10.5v3M15 10.5v3" />
        </>
    ),
    rules: (
        <>
            <path d="M6 3h9l4 4v14H6V3Z" />
            <path d="M14 3v5h5M9 13h7M9 17h7" />
        </>
    )
};

/* ---------- Carte d'article (image + texte par-dessus) ---------- */
function PhotoCard({ article, t, className = "" }) {
    const title = t(`data.knowledge.articles.${article.id}`);

    return (
        <a
            className={`bl-photo ${className}`}
            href={article.href}
            aria-label={title}
        >
            <span className="bl-photo-media">
                <SkeletonImage src={article.image} alt="" loading="lazy" />
            </span>
            <span className="bl-photo-go" aria-hidden="true">
                <Arrow size={16} />
            </span>
            <span className="bl-photo-text">
                <small>{t(`blog.categories.${article.category}`)}</small>
                <strong>{title}</strong>
            </span>
        </a>
    );
}

export default function KnowledgePage({ audience = "particuliers" }) {
    const { t } = useTranslation();
    const revealRef = useReveal(audience);

    const A = blogArticles;
    const title = (article) => t(`data.knowledge.articles.${article.id}`);
    const author = t("blog.author");

    /* Répartition des 6 articles dans les sections.
       Avec plus d'articles dans blogData.js, la page se remplit. */
    const at = (i) => A[i % A.length];
    const heroBig = at(0);
    const heroSmall = [at(1), at(2)];
    const popular = [at(3), at(4), at(5)];
    const featured = at(3);
    const list = A.filter((a) => a.id !== featured.id).slice(0, 5);
    const grid = Array.from({ length: 6 }, (_, i) => at(i));

    /* ---------- Carrousel ---------- */
    const trackRef = useRef(null);
    const [canPrev, setCanPrev] = useState(false);
    const [canNext, setCanNext] = useState(true);

    const updateArrows = useCallback(() => {
        const track = trackRef.current;
        if (!track) return;

        setCanPrev(track.scrollLeft > 4);
        setCanNext(
            track.scrollLeft + track.clientWidth < track.scrollWidth - 4
        );
    }, []);

    useEffect(() => {
        updateArrows();
        window.addEventListener("resize", updateArrows);
        return () => window.removeEventListener("resize", updateArrows);
    }, [updateArrows]);

    function slide(direction) {
        const track = trackRef.current;
        if (!track) return;

        const card = track.querySelector(".bl-tip");
        const step = card ? card.offsetWidth + 16 : 320;

        track.scrollBy({ left: direction * step, behavior: "smooth" });
    }

    /* ---------- Newsletter (aucun envoi réel : à brancher plus tard) ---------- */
    const [email, setEmail] = useState("");
    const [status, setStatus] = useState("idle");

    function subscribe(event) {
        event.preventDefault();

        const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
        setStatus(valid ? "ok" : "error");

        if (valid) setEmail("");
    }

    return (
        <div className="bl" ref={revealRef}>
            <div className="bl-wrap" key={audience}>

                {/* ===== 1. Mosaïque d'ouverture ===== */}
                <section className="bl-hero" aria-label={t("blog.hero.label")}>
                    <div className="bl-hero-side">
                        {heroSmall.map((article) => (
                            <PhotoCard
                                key={article.id}
                                article={article}
                                t={t}
                                className="is-small"
                            />
                        ))}
                    </div>

                    <article className="bl-hero-big">
                        <SkeletonImage
                            src={heroBig.image}
                            alt=""
                            loading="eager"
                        />
                        <div className="bl-hero-text">
                            <small>{t(`blog.categories.${heroBig.category}`)}</small>
                            <h1>{title(heroBig)}</h1>

                            <div className="bl-hero-actions">
                                <a className="bl-pill" href={heroBig.href}>
                                    {t("blog.readArticle")}
                                    <Arrow size={12} />
                                </a>
                                <span className="bl-pill is-author">
                                    <i aria-hidden="true">{author.charAt(0)}</i>
                                    {t("blog.by", { name: author })}
                                </span>
                            </div>
                        </div>
                    </article>
                </section>

                {/* ===== 2. Articles populaires (fond bleu très clair) ===== */}
                <section className="bl-block bl-soft">
                    <div className="bl-block-head" data-reveal="up">
                        <div>
                            <h2>{t("blog.popular.title")}</h2>
                            <p>{t("blog.popular.text")}</p>
                        </div>
                        <a className="bl-button" href="#">
                            {t("blog.readAll")}
                        </a>
                    </div>

                    <div className="bl-cards">
                        {popular.map((article, index) => (
                            <div
                                key={article.id}
                                data-reveal="up"
                                style={{ "--reveal-delay": `${index * 0.1}s` }}
                            >
                                <PhotoCard article={article} t={t} />
                            </div>
                        ))}
                    </div>
                </section>

                {/* ===== 3. Conseils utiles (carrousel bleu nuit) ===== */}
                <section className="bl-block bl-dark">
                    <h2 className="bl-center-title" data-reveal="up">
                        <Trans
                            i18nKey="blog.tips.title"
                            components={{ accent: <span className="bl-accent" /> }}
                        />
                    </h2>

                    <ul
                        className="bl-tips"
                        ref={trackRef}
                        onScroll={updateArrows}
                    >
                        {blogTips.map((id) => (
                            <li className="bl-tip" key={id}>
                                <svg
                                    viewBox="0 0 24 24"
                                    width="52"
                                    height="52"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    {TIP_ICONS[id]}
                                </svg>
                                <h3>{t(`blog.tips.items.${id}.title`)}</h3>
                                <p>{t(`blog.tips.items.${id}.text`)}</p>
                                <a className="bl-outline" href="#">
                                    {t("blog.tips.discover")}
                                </a>
                            </li>
                        ))}
                    </ul>

                    <div className="bl-arrows">
                        <button
                            type="button"
                            className="bl-arrow"
                            onClick={() => slide(-1)}
                            disabled={!canPrev}
                            aria-label={t("blog.tips.prev")}
                        >
                            <Arrow flip />
                        </button>
                        <button
                            type="button"
                            className="bl-arrow is-filled"
                            onClick={() => slide(1)}
                            disabled={!canNext}
                            aria-label={t("blog.tips.next")}
                        >
                            <Arrow />
                        </button>
                    </div>
                </section>

                {/* ===== 4. Article à la une + liste ===== */}
                <section className="bl-featured">
                    <article className="bl-featured-main" data-reveal="left">
                        <a
                            className="bl-featured-media"
                            href={featured.href}
                            aria-label={title(featured)}
                        >
                            <SkeletonImage
                                src={featured.image}
                                alt=""
                                loading="lazy"
                            />
                        </a>

                        <div className="bl-tags">
                            <span className="bl-tag">
                                {t(`blog.categories.${featured.category}`)}
                            </span>
                            <span className="bl-tag is-plain">
                                {t("blog.readTime", { count: featured.minutes })}
                            </span>
                        </div>

                        <h2>{title(featured)}</h2>
                        <p>{t(`blog.articles.${featured.id}.desc`)}</p>

                        <div className="bl-hero-actions is-light">
                            <a className="bl-pill" href={featured.href}>
                                {t("blog.readArticle")}
                                <Arrow size={12} />
                            </a>
                            <span className="bl-pill is-author">
                                <i aria-hidden="true">{author.charAt(0)}</i>
                                {t("blog.by", { name: author })}
                            </span>
                        </div>
                    </article>

                    <ul className="bl-list" data-reveal="right">
                        {list.map((article) => (
                            <li key={article.id}>
                                <a href={article.href}>
                                    <span className="bl-list-text">
                                        <span className="bl-tags">
                                            <span className="bl-tag">
                                                {t(`blog.categories.${article.category}`)}
                                            </span>
                                            <span className="bl-tag is-plain">
                                                {t("blog.readTime", {
                                                    count: article.minutes
                                                })}
                                            </span>
                                        </span>
                                        <strong>{title(article)}</strong>
                                    </span>
                                    <span className="bl-list-thumb">
                                        <SkeletonImage
                                            src={article.image}
                                            alt=""
                                            loading="lazy"
                                        />
                                    </span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* ===== 5. Tous les articles (fond bleu clair) ===== */}
                <section className="bl-block bl-sky">
                    <div className="bl-center-head" data-reveal="up">
                        <h2>{t("blog.more.title")}</h2>
                        <p>{t("blog.more.text")}</p>
                    </div>

                    <div className="bl-cards is-grid">
                        {grid.map((article, index) => (
                            <div
                                key={`${article.id}-${index}`}
                                data-reveal="up"
                                style={{ "--reveal-delay": `${(index % 3) * 0.1}s` }}
                            >
                                <PhotoCard article={article} t={t} />
                            </div>
                        ))}
                    </div>

                    <div className="bl-more">
                        <a className="bl-button" href="#">
                            {t("blog.readAll")}
                        </a>
                    </div>
                </section>

                {/* ===== 6. Newsletter ===== */}
                <section className="bl-block bl-dark bl-news">
                    <h2 className="bl-center-title" data-reveal="up">
                        <Trans
                            i18nKey="blog.newsletter.title"
                            components={{ accent: <span className="bl-accent" /> }}
                        />
                    </h2>

                    <form className="bl-form" onSubmit={subscribe} noValidate>
                        <label className="bl-sr" htmlFor="bl-email">
                            {t("blog.newsletter.placeholder")}
                        </label>
                        <input
                            id="bl-email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            placeholder={t("blog.newsletter.placeholder")}
                            aria-invalid={status === "error"}
                            onChange={(event) => {
                                setEmail(event.target.value);
                                if (status !== "idle") setStatus("idle");
                            }}
                        />
                        <button type="submit">{t("blog.newsletter.subscribe")}</button>
                    </form>

                    <p className="bl-form-msg" role="status" data-state={status}>
                        {status === "ok" && t("blog.newsletter.thanks")}
                        {status === "error" && t("blog.newsletter.invalid")}
                    </p>
                </section>
            </div>
        </div>
    );
}