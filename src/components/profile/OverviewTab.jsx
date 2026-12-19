import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
    estimateSolar,
    formatDate,
    formatMoney,
    formatNumber,
    getCompletion,
} from "./profileUtils";

/* Cercle de progression */
function Ring({ percent }) {
    const radius = 34;
    const circumference = 2 * Math.PI * radius;

    return (
        <svg className="pf-ring" viewBox="0 0 84 84" role="img" aria-label={`${percent}%`}>
            <circle className="pf-ring-track" cx="42" cy="42" r={radius} />
            <circle
                className="pf-ring-value"
                cx="42"
                cy="42"
                r={radius}
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - percent / 100)}
                transform="rotate(-90 42 42)"
            />
            <text x="42" y="47" textAnchor="middle">
                {percent}%
            </text>
        </svg>
    );
}

export default function OverviewTab({ user, goTab, startQuote }) {
    const { t, i18n } = useTranslation();
    const lang = i18n.resolvedLanguage || "fr";

    const isCompany = user.type === "entreprises";
    const firstName = (user.name || user.email).trim().split(/\s+/)[0];
    const completion = getCompletion(user);
    const estimate = estimateSolar(user.solar, user.type);
    const quotes = user.quotes || [];
    const addresses = user.addresses || [];

    /* Activité : les actions enregistrées, puis la création du compte */
    const activity = [
        ...(user.activity || []),
        { id: "created", type: "created", at: user.createdAt },
    ].slice(0, 6);

    const stats = [
        { id: "quotes", value: quotes.length, tab: "commandes" },
        ...(isCompany ? [] : [{ id: "orders", value: (user.orders || []).length, tab: "commandes" }]),
        { id: "addresses", value: addresses.length, tab: "adresses" },
        { id: "completion", value: `${completion.percent}%`, tab: "profil" },
    ];

    const incomplete = completion.items.filter((item) => !item.done);

    return (
        <>
            <section className="pf-card">
                <h2>{t("profilePage.overview.title", { name: firstName })}</h2>
                <p className="pf-lead">{t("profilePage.overview.text")}</p>

                <div className="pf-stats">
                    {stats.map((stat) => (
                        <button
                            key={stat.id}
                            type="button"
                            className="pf-stat"
                            onClick={() => goTab(stat.tab)}
                        >
                            <strong>{stat.value}</strong>
                            <span>{t(`profilePage.overview.stats.${stat.id}`)}</span>
                        </button>
                    ))}
                </div>
            </section>

            <div className="pf-two">
                {/* Complétion du profil */}
                <section className="pf-card">
                    <h2>{t("profilePage.overview.completion.title")}</h2>

                    <div className="pf-completion">
                        <Ring percent={completion.percent} />

                        <p>
                            {incomplete.length === 0
                                ? t("profilePage.overview.completion.done")
                                : t("profilePage.overview.completion.text")}
                        </p>
                    </div>

                    <ul className="pf-checklist">
                        {completion.items.map((item) => (
                            <li
                                key={item.id}
                                className={`pf-check${item.done ? " is-done" : ""}`}
                            >
                                <span className="pf-check-mark" aria-hidden="true">
                                    {item.done ? "✓" : ""}
                                </span>

                                <span className="pf-check-label">
                                    {t(`profilePage.overview.completion.items.${item.id}`)}
                                </span>

                                {!item.done && (
                                    <button
                                        type="button"
                                        className="pf-link-button"
                                        onClick={() => goTab(item.tab)}
                                    >
                                        {t("profilePage.overview.completion.action")}
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>

                {/* Estimation solaire */}
                <section className="pf-card pf-card-dark">
                    <h2>{t("profilePage.overview.estimate.title")}</h2>

                    {estimate && estimate.panels > 0 ? (
                        <>
                            <div className="pf-estimate pf-estimate-compact">
                                <div className="pf-estimate-item">
                                    <strong>{formatNumber(estimate.kwp, lang)} kWp</strong>
                                    <span>{t("profilePage.project.estimate.power")}</span>
                                </div>

                                <div className="pf-estimate-item">
                                    <strong>
                                        {formatNumber(estimate.production, lang)} kWh
                                    </strong>
                                    <span>{t("profilePage.project.estimate.production")}</span>
                                </div>

                                <div className="pf-estimate-item">
                                    <strong>{formatMoney(estimate.savings, lang)}</strong>
                                    <span>{t("profilePage.project.estimate.savings")}</span>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="pf-button pf-button-white"
                                onClick={() => goTab("projet")}
                            >
                                {t("profilePage.overview.estimate.detail")}
                            </button>
                        </>
                    ) : (
                        <>
                            <p className="pf-dark-text">
                                {t("profilePage.overview.estimate.empty")}
                            </p>

                            <button
                                type="button"
                                className="pf-button pf-button-white"
                                onClick={() => goTab("projet")}
                            >
                                {t("profilePage.overview.estimate.cta")}
                            </button>
                        </>
                    )}
                </section>
            </div>

            <div className="pf-two">
                {/* Actions rapides */}
                <section className="pf-card">
                    <h2>{t("profilePage.overview.quick.title")}</h2>

                    <div className="pf-quick">
                        <button type="button" className="pf-quick-item" onClick={startQuote}>
                            {t("profilePage.overview.quick.newQuote")}
                            <span aria-hidden="true">→</span>
                        </button>

                        <Link className="pf-quick-item" to="/#produits">
                            {t("profilePage.overview.quick.products")}
                            <span aria-hidden="true">→</span>
                        </Link>

                        <Link className="pf-quick-item" to="/#contact">
                            {t("profilePage.overview.quick.contact")}
                            <span aria-hidden="true">→</span>
                        </Link>
                    </div>
                </section>

                {/* Activité récente */}
                <section className="pf-card">
                    <h2>{t("profilePage.overview.activity.title")}</h2>

                    <ul className="pf-activity">
                        {activity.map((item) => (
                            <li key={item.id}>
                                <span className="pf-activity-dot" aria-hidden="true" />

                                <span>
                                    {t(`profilePage.overview.activity.types.${item.type}`)}
                                </span>

                                <time dateTime={item.at}>
                                    {formatDate(item.at, lang, {
                                        day: "numeric",
                                        month: "short",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                    })}
                                </time>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </>
    );
}