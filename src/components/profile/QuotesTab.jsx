import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { cancelRemoteOrder, deleteRemoteOrder } from "../../orderService";
import { deleteQuoteRequest } from "../../quoteDelete";
import { removeFromInbox } from "../../utils/notifications";
import { Field } from "./Field";
import {
    MAX_QUOTES,
    formatAddress,
    formatDate,
    formatMoney,
    isProjectFilled,
    makeId,
    useSaved,
    withActivity,
} from "./profileUtils";

const TOPICS = ["installation", "maintenance", "study", "storage", "pro", "other"];

/* Demande venue de la page Éolien & IA : le message commence par ce préfixe */
const WIND_PREFIX = "[Éolien & IA]";

/* Le message est enregistré en français au moment de l'envoi : on retrouve la clé de
   chaque libellé / valeur grâce au français, puis on les traduit dans la langue courante. */
const WIND_VALUE_GROUPS = {
    topic: "topics",
    siteType: "siteTypes",
    terrain: "terrains",
    windData: "windData",
    ai: "ai",
};

function translateWindRows(rows, t, fr) {
    const labels = fr("quotePage.wind.summary", { returnObjects: true }) || {};

    return rows.map(([label, value]) => {
        const field = Object.keys(labels).find((key) => labels[key] === label);

        if (!field) return [label, value];

        let shown = value;
        const group = WIND_VALUE_GROUPS[field];

        if (group) {
            const names = fr(`quotePage.wind.${group}`, { returnObjects: true }) || {};

            shown = value
                .split(", ")
                .map((part) => {
                    const key = Object.keys(names).find((name) => names[name] === part);

                    return key ? t(`quotePage.wind.${group}.${key}`) : part;
                })
                .join(", ");
        }

        return [t(`quotePage.wind.summary.${field}`), shown];
    });
}

/* Sépare le message en lignes « Libellé : valeur » et en texte libre */
function parseWindMessage(message) {
    const rows = [];
    const free = [];

    message
        .replace(WIND_PREFIX, "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .forEach((line) => {
            const match = line.match(/^([^:]{2,40}) : (.+)$/);

            if (match) rows.push([match[1], match[2]]);
            else free.push(line);
        });

    return { rows, text: free.join("\n") };
}

/* Retire de la cloche les notifications liées (ne touche à rien s'il n'y en a pas) */
function inboxPatch(user, type, refs) {
    const next = removeFromInbox(user, type, refs);

    return next ? { inbox: next } : {};
}

/* Référence lisible : SUN-2026-4821 */
function makeRef() {
    return `SUN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export default function QuotesTab({ user, updateProfile, formOpen, setFormOpen }) {
    const { t, i18n } = useTranslation();
    const fr = i18n.getFixedT("fr");
    const lang = i18n.resolvedLanguage || "fr";

    const isCompany = user.type === "entreprises";
    const quotes = user.quotes || [];
    const orders = user.orders || [];
    const addresses = user.addresses || [];
    const hasProject = isProjectFilled(user.solar);

    const emptyForm = () => ({
        topic: isCompany ? "pro" : "installation",
        message: "",
        addressId: addresses.find((item) => item.isDefault)?.id || "",
        includeProject: hasProject,
    });

    const [form, setForm] = useState(emptyForm);
    const [error, setError] = useState(false);
    const [saving, setSaving] = useState(false);
    const [confirmId, setConfirmId] = useState("");
    const [openId, setOpenId] = useState("");
    const [openOrderId, setOpenOrderId] = useState("");
    const [cancelId, setCancelId] = useState("");
    const [deleteOrderId, setDeleteOrderId] = useState("");
    const [clearConfirm, setClearConfirm] = useState(false);
    const [saved, flashSaved] = useSaved();
    const [saveError, setSaveError] = useState("");

    const setField = (name) => (event) => {
        setForm((current) => ({ ...current, [name]: event.target.value }));

        if (name === "message") setError(false);
    };

    const openForm = () => {
        setForm(emptyForm());
        setError(false);
        setFormOpen(true);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (form.message.trim().length < 10) {
            setError(true);
            return;
        }

        setSaving(true);
        setSaveError("");

        const quote = {
            id: makeId(),
            ref: makeRef(),
            createdAt: new Date().toISOString(),
            topic: form.topic,
            message: form.message.trim(),
            addressId: form.addressId,
            project: form.includeProject && hasProject ? user.solar : null,
            status: "received",
        };

        try {
            await updateProfile(
                withActivity(user, "quoteCreated", {
                    quotes: [quote, ...quotes].slice(0, MAX_QUOTES),
                })
            );

            /* Le formulaire reste ouvert (message conservé) si l'envoi échoue */
            setFormOpen(false);
            flashSaved();
        } catch {
            setSaveError(t("auth.errors.generic"));
        } finally {
            setSaving(false);
        }
    };

    const handleRemove = async (id) => {
        setSaveError("");

        try {
            /* Demande envoyée à l'équipe : on la supprime aussi dans « quoteRequests ».
               Si Firestore refuse (demande déjà prise en charge par l'équipe),
               elle reste côté équipe et disparaît seulement de ton profil. */
            const quote = quotes.find((item) => item.id === id);

            if (quote?.remote && quote.requestId) {
                try {
                    await deleteQuoteRequest(quote.requestId);
                } catch (error) {
                    if (error?.code !== "permission-denied") throw error;
                }
            }

            await updateProfile(
                withActivity(user, "quoteDeleted", {
                    quotes: quotes.filter((item) => item.id !== id),
                    /* La notification de ce devis disparaît aussi de la cloche */
                    ...inboxPatch(user, "quoteCreated", quote?.ref),
                })
            );
        } catch {
            setSaveError(t("auth.errors.generic"));
        } finally {
            setConfirmId("");
            setOpenId("");
        }
    };

    /* Annule une commande (elle reste dans la liste, avec le statut « Annulée ») */
    const handleCancelOrder = async (id) => {
        setSaveError("");

        try {
            /* Commande présente dans la collection « orders » : on l'annule aussi là-bas */
            if (orders.find((order) => order.id === id)?.remote) {
                await cancelRemoteOrder(id);
            }

            await updateProfile(
                withActivity(user, "orderCancelled", {
                    orders: orders.map((order) =>
                        order.id === id ? { ...order, status: "cancelled" } : order
                    ),
                    /* La notification de cette commande disparaît aussi de la cloche */
                    ...inboxPatch(user, "orderCreated", orders.find((order) => order.id === id)?.ref),
                })
            );
        } catch {
            setSaveError(t("auth.errors.generic"));
        } finally {
            setCancelId("");
            setOpenOrderId("");
        }
    };

    /* Supprime définitivement une commande annulée */
    const handleDeleteOrder = async (id) => {
        setSaveError("");

        try {
            /* Supprimée aussi dans la collection « orders » (commandes annulées seulement) */
            if (orders.find((order) => order.id === id)?.remote) {
                await deleteRemoteOrder(id);
            }

            await updateProfile(
                withActivity(user, "orderDeleted", {
                    orders: orders.filter((order) => !(order.id === id && order.status === "cancelled")),
                    ...inboxPatch(user, "orderCreated", orders.find((order) => order.id === id)?.ref),
                })
            );
        } catch {
            setSaveError(t("auth.errors.generic"));
        } finally {
            setDeleteOrderId("");
            setOpenOrderId("");
        }
    };

    /* Supprime d'un coup toutes les commandes annulées */
    const handleClearCancelled = async () => {
        setSaveError("");

        try {
            const cancelled = orders.filter((order) => order.status === "cancelled");

            /* Chaque suppression est indépendante : celles qui échouent restent dans la liste */
            const results = await Promise.allSettled(
                cancelled.map((order) =>
                    order.remote ? deleteRemoteOrder(order.id) : Promise.resolve()
                )
            );

            const removed = new Set(
                cancelled
                    .filter((_, index) => results[index].status === "fulfilled")
                    .map((order) => order.id)
            );

            await updateProfile(
                withActivity(user, "orderDeleted", {
                    orders: orders.filter((order) => !removed.has(order.id)),
                    ...inboxPatch(
                        user,
                        "orderCreated",
                        cancelled.map((order) => order.ref)
                    ),
                })
            );

            if (removed.size < cancelled.length) {
                setSaveError(t("auth.errors.generic"));
            }
        } catch {
            setSaveError(t("auth.errors.generic"));
        } finally {
            setClearConfirm(false);
        }
    };

    const closeModal = () => {
        setOpenId("");
        setConfirmId("");
        setOpenOrderId("");
        setCancelId("");
        setDeleteOrderId("");
    };

    /* Fenêtre de détail : Échap pour fermer, page figée derrière */
    useEffect(() => {
        if (!openId && !openOrderId) return undefined;

        const onKey = (event) => {
            if (event.key === "Escape") closeModal();
        };

        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKey);

        return () => {
            document.body.style.overflow = previous;
            window.removeEventListener("keydown", onKey);
        };
    }, [openId, openOrderId]);

    /* Informations affichables d'un devis (titre, détails éoliens traduits, texte libre) */
    const describe = (quote) => {
        const isWind = String(quote.message || "").startsWith(WIND_PREFIX);
        const wind = isWind ? parseWindMessage(quote.message) : null;

        return {
            isWind,
            rows: isWind ? translateWindRows(wind.rows, t, fr) : [],
            text: isWind ? wind.text : quote.message,
            title: isWind
                ? t(`profilePage.orders.windTopics.${quote.topic}`, {
                      defaultValue: t(`profilePage.orders.topics.${quote.topic}`),
                  })
                : t(`profilePage.orders.topics.${quote.topic}`),
        };
    };

    const openOrder = orders.find((item) => item.id === openOrderId);
    const orderCount = (order) =>
        (order.items || []).reduce((sum, line) => sum + (Number(line.quantity) || 0), 0);

    const openQuote = quotes.find((item) => item.id === openId);
    const openInfo = openQuote ? describe(openQuote) : null;
    const openAddress = openQuote ? addresses.find((item) => item.id === openQuote.addressId) : null;

    const cancelledCount = orders.filter((order) => order.status === "cancelled").length;

    return (
        <>
            {/* Commandes : seulement pour les particuliers (les entreprises passent par devis) */}
            {!isCompany && (
                <section className="pf-card" id="commandes">
                    <div className="pf-card-head">
                        <h2>{t("profilePage.orders.ordersTitle")}</h2>

                        {cancelledCount > 0 &&
                            (clearConfirm ? (
                                <div className="pf-item-actions">
                                    <button
                                        className="pf-button pf-button-danger pf-button-small"
                                        type="button"
                                        onClick={handleClearCancelled}
                                    >
                                        {t("profilePage.orders.clearCancelledYes", { count: cancelledCount })}
                                    </button>

                                    <button
                                        className="pf-button pf-button-light pf-button-small"
                                        type="button"
                                        onClick={() => setClearConfirm(false)}
                                    >
                                        {t("profilePage.orders.confirmNo")}
                                    </button>
                                </div>
                            ) : (
                                <button
                                    className="pf-button pf-button-outline-danger pf-button-small"
                                    type="button"
                                    onClick={() => setClearConfirm(true)}
                                >
                                    {t("profilePage.orders.clearCancelled", { count: cancelledCount })}
                                </button>
                            ))}
                    </div>

                    {saveError && (
                        <p className="auth-error-text" role="alert">
                            {saveError}
                        </p>
                    )}

                    {orders.length === 0 ? (
                        <div className="pf-empty">
                            <p>{t("profilePage.orders.emptyOrders")}</p>

                            <Link className="pf-button" to="/produits">
                                {t("profilePage.orders.cta")}
                            </Link>
                        </div>
                    ) : (
                        <ul className="pf-list">
                            {orders.map((order) => (
                                <li
                                    key={order.id}
                                    className="pf-item pf-quote is-clickable"
                                    role="button"
                                    tabIndex={0}
                                    aria-label={t("profilePage.orders.viewOrder", { ref: order.ref })}
                                    onClick={() => setOpenOrderId(order.id)}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter" || event.key === " ") {
                                            event.preventDefault();
                                            setOpenOrderId(order.id);
                                        }
                                    }}
                                >
                                    <div className="pf-item-body">
                                        <div className="pf-item-top">
                                            <strong>{t("profilePage.orders.ref", { ref: order.ref })}</strong>

                                            <span
                                                className={`pf-status${
                                                    order.status === "cancelled" ? " pf-status-cancelled" : ""
                                                }`}
                                            >
                                                {t(`profilePage.orders.status.${order.status}`)}
                                            </span>
                                        </div>

                                        <div className="pf-quote-meta">
                                            <small>{formatDate(order.createdAt, lang)}</small>
                                        </div>

                                        <p className="pf-quote-preview">
                                            {t("profilePage.orders.itemsCount", { count: orderCount(order) })} ·{" "}
                                            {formatMoney(order.total, lang)}
                                        </p>
                                    </div>

                                    <span className="pf-quote-more" aria-hidden="true">
                                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="m9 6 6 6-6 6" />
                                        </svg>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            )}

            <section className="pf-card" id={isCompany ? "commandes" : undefined}>
                <div className="pf-card-head">
                    <div>
                        <h2>{t("profilePage.orders.quotesTitle")}</h2>
                        <p className="pf-lead">{t("profilePage.orders.quotesText")}</p>
                    </div>

                    {!formOpen && (
                        <button className="pf-button" type="button" onClick={openForm}>
                            {t("profilePage.orders.newQuote")}
                        </button>
                    )}
                </div>

                {saved && (
                    <p className="pf-saved" role="status">
                        {t("profilePage.orders.saved")}
                    </p>
                )}

                {saveError && (
                    <p className="auth-error-text" role="alert">
                        {saveError}
                    </p>
                )}

                {formOpen && (
                    <form className="pf-form-box" onSubmit={handleSubmit} noValidate>
                        <h3>{t("profilePage.orders.form.title")}</h3>

                        <div className="pf-grid">
                            <Field id="q-topic" label={t("profilePage.orders.form.topic")}>
                                <select id="q-topic" value={form.topic} onChange={setField("topic")}>
                                    {TOPICS.map((topic) => (
                                        <option key={topic} value={topic}>
                                            {t(`profilePage.orders.topics.${topic}`)}
                                        </option>
                                    ))}
                                </select>
                            </Field>

                            <Field id="q-address" label={t("profilePage.orders.form.address")}>
                                <select
                                    id="q-address"
                                    value={form.addressId}
                                    onChange={setField("addressId")}
                                >
                                    <option value="">{t("profilePage.orders.form.noAddress")}</option>

                                    {addresses.map((item) => (
                                        <option key={item.id} value={item.id}>
                                            {t(`profilePage.addresses.types.${item.label}`)} —{" "}
                                            {formatAddress(item)}
                                        </option>
                                    ))}
                                </select>
                            </Field>

                            <Field
                                id="q-message"
                                wide
                                label={t("profilePage.orders.form.message")}
                                error={error ? t("profilePage.orders.errors.message") : ""}
                            >
                                <textarea
                                    id="q-message"
                                    rows={5}
                                    value={form.message}
                                    onChange={setField("message")}
                                    placeholder={t("profilePage.orders.form.messagePlaceholder")}
                                    className={error ? "is-invalid" : ""}
                                    aria-invalid={error ? "true" : undefined}
                                />
                            </Field>
                        </div>

                        {hasProject && (
                            <label className="pf-chip pf-chip-inline">
                                <input
                                    type="checkbox"
                                    checked={form.includeProject}
                                    onChange={(event) =>
                                        setForm((current) => ({
                                            ...current,
                                            includeProject: event.target.checked,
                                        }))
                                    }
                                />
                                {t("profilePage.orders.form.includeProject")}
                            </label>
                        )}

                        <p className="pf-note">{t("profilePage.orders.demo")}</p>

                        <div className="pf-actions">
                            <button className="pf-button" type="submit" disabled={saving}>
                                {t("profilePage.orders.form.submit")}
                            </button>

                            <button
                                className="pf-button pf-button-light"
                                type="button"
                                onClick={() => setFormOpen(false)}
                            >
                                {t("profilePage.orders.form.cancel")}
                            </button>
                        </div>
                    </form>
                )}

                {quotes.length === 0 && !formOpen ? (
                    <div className="pf-empty">
                        <p>{t("profilePage.orders.emptyQuotes")}</p>
                    </div>
                ) : (
                    <ul className="pf-list">
                        {quotes.map((quote) => {
                            const info = describe(quote);
                            const preview = info.text || info.rows.map(([, value]) => value).join(" · ");

                            return (
                                <li
                                    key={quote.id}
                                    className={`pf-item pf-quote is-clickable${info.isWind ? " is-wind" : ""}`}
                                    role="button"
                                    tabIndex={0}
                                    aria-label={t("profilePage.orders.view", { title: info.title })}
                                    onClick={() => setOpenId(quote.id)}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter" || event.key === " ") {
                                            event.preventDefault();
                                            setOpenId(quote.id);
                                        }
                                    }}
                                >
                                    <div className="pf-item-body">
                                        <div className="pf-item-top">
                                            <strong>{info.title}</strong>

                                            {info.isWind && (
                                                <span className="pf-status pf-status-soft">
                                                    {t("profilePage.orders.windBadge")}
                                                </span>
                                            )}

                                            <span className="pf-status">
                                                {t(`profilePage.orders.status.${quote.status}`)}
                                            </span>

                                            {quote.project && (
                                                <span className="pf-status pf-status-soft">
                                                    {t("profilePage.orders.withProject")}
                                                </span>
                                            )}
                                        </div>

                                        <div className="pf-quote-meta">
                                            <span className="pf-quote-ref">
                                                {t("profilePage.orders.ref", { ref: quote.ref })}
                                            </span>

                                            <small>{formatDate(quote.createdAt, lang)}</small>
                                        </div>

                                        {preview && <p className="pf-quote-preview">{preview}</p>}
                                    </div>

                                    <span className="pf-quote-more" aria-hidden="true">
                                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="m9 6 6 6-6 6" />
                                        </svg>
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>

            {openOrder &&
                createPortal(
                    <div
                        className="pf-qm"
                        role="presentation"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) closeModal();
                        }}
                    >
                        <div className="pf-qm-card" role="dialog" aria-modal="true" aria-labelledby="pf-om-title">
                            <button
                                className="pf-qm-close"
                                type="button"
                                onClick={closeModal}
                                aria-label={t("profilePage.orders.close")}
                            >
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                                    <path d="M6 6l12 12M18 6 6 18" />
                                </svg>
                            </button>

                            <header className="pf-qm-head">
                                <div className="pf-qm-tags">
                                    <span
                                        className={`pf-status${
                                            openOrder.status === "cancelled" ? " pf-status-cancelled" : ""
                                        }`}
                                    >
                                        {t(`profilePage.orders.status.${openOrder.status}`)}
                                    </span>
                                </div>

                                <h3 id="pf-om-title">{t("profilePage.orders.ref", { ref: openOrder.ref })}</h3>

                                <div className="pf-quote-meta">
                                    <small>{formatDate(openOrder.createdAt, lang)}</small>
                                </div>
                            </header>

                            <div className="pf-qm-body">
                                <section className="pf-qm-section">
                                    <h4>{t("profilePage.orders.itemsLabel")}</h4>

                                    <dl className="pf-quote-grid">
                                        {(openOrder.items || []).map((line) => (
                                            <div key={line.id} className="pf-quote-cell">
                                                <dt>
                                                    {line.quantity} × {line.name}
                                                </dt>
                                                <dd>{formatMoney(line.price * line.quantity, lang)}</dd>
                                            </div>
                                        ))}

                                        <div className="pf-quote-cell is-total">
                                            <dt>{t("profilePage.orders.total")}</dt>
                                            <dd>{formatMoney(openOrder.total, lang)}</dd>
                                        </div>
                                    </dl>
                                </section>
                            </div>

                            {(openOrder.status === "received" || openOrder.status === "cancelled") && (
                                <footer className="pf-qm-foot">
                                    {openOrder.status === "received" ? (
                                        cancelId === openOrder.id ? (
                                            <>
                                                <p>{t("profilePage.orders.cancelAsk")}</p>

                                                <div className="pf-qm-actions">
                                                    <button
                                                        className="pf-button pf-button-light"
                                                        type="button"
                                                        onClick={() => setCancelId("")}
                                                    >
                                                        {t("profilePage.orders.cancelNo")}
                                                    </button>

                                                    <button
                                                        className="pf-button pf-button-danger"
                                                        type="button"
                                                        onClick={() => handleCancelOrder(openOrder.id)}
                                                    >
                                                        {t("profilePage.orders.cancelYes")}
                                                    </button>
                                                </div>
                                            </>
                                        ) : (
                                            <button
                                                className="pf-button pf-button-outline-danger"
                                                type="button"
                                                onClick={() => setCancelId(openOrder.id)}
                                            >
                                                {t("profilePage.orders.cancelOrder")}
                                            </button>
                                        )
                                    ) : deleteOrderId === openOrder.id ? (
                                        <>
                                            <p>{t("profilePage.orders.deleteOrderAsk")}</p>

                                            <div className="pf-qm-actions">
                                                <button
                                                    className="pf-button pf-button-light"
                                                    type="button"
                                                    onClick={() => setDeleteOrderId("")}
                                                >
                                                    {t("profilePage.orders.confirmNo")}
                                                </button>

                                                <button
                                                    className="pf-button pf-button-danger"
                                                    type="button"
                                                    onClick={() => handleDeleteOrder(openOrder.id)}
                                                >
                                                    {t("profilePage.orders.confirmYes")}
                                                </button>
                                            </div>
                                        </>
                                    ) : (
                                        <button
                                            className="pf-button pf-button-outline-danger"
                                            type="button"
                                            onClick={() => setDeleteOrderId(openOrder.id)}
                                        >
                                            {t("profilePage.orders.remove")}
                                        </button>
                                    )}
                                </footer>
                            )}
                        </div>
                    </div>,
                    document.body
                )}

            {openQuote &&
                createPortal(
                    <div
                        className="pf-qm"
                        role="presentation"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) closeModal();
                        }}
                    >
                        <div className="pf-qm-card" role="dialog" aria-modal="true" aria-labelledby="pf-qm-title">
                            <button
                                className="pf-qm-close"
                                type="button"
                                onClick={closeModal}
                                aria-label={t("profilePage.orders.close")}
                            >
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                                    <path d="M6 6l12 12M18 6 6 18" />
                                </svg>
                            </button>

                            <header className="pf-qm-head">
                                <div className="pf-qm-tags">
                                    {openInfo.isWind && (
                                        <span className="pf-status pf-status-soft">
                                            {t("profilePage.orders.windBadge")}
                                        </span>
                                    )}

                                    <span className="pf-status">
                                        {t(`profilePage.orders.status.${openQuote.status}`)}
                                    </span>

                                    {openQuote.project && (
                                        <span className="pf-status pf-status-soft">
                                            {t("profilePage.orders.withProject")}
                                        </span>
                                    )}
                                </div>

                                <h3 id="pf-qm-title">{openInfo.title}</h3>

                                <div className="pf-quote-meta">
                                    <span className="pf-quote-ref">
                                        {t("profilePage.orders.ref", { ref: openQuote.ref })}
                                    </span>

                                    <small>{formatDate(openQuote.createdAt, lang)}</small>
                                </div>
                            </header>

                            <div className="pf-qm-body">
                                {openInfo.rows.length > 0 && (
                                    <dl className="pf-quote-grid">
                                        {openInfo.rows.map(([label, value]) => (
                                            <div key={label} className="pf-quote-cell">
                                                <dt>{label}</dt>
                                                <dd>{value}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                )}

                                {openInfo.text && (
                                    <section className="pf-qm-section">
                                        <h4>{t("profilePage.orders.messageLabel")}</h4>
                                        <p className="pf-quote-text">{openInfo.text}</p>
                                    </section>
                                )}

                                {openAddress && (
                                    <section className="pf-qm-section">
                                        <h4>{t("profilePage.orders.addressLabel")}</h4>
                                        <p className="pf-quote-text">{formatAddress(openAddress)}</p>
                                    </section>
                                )}
                            </div>

                            <footer className="pf-qm-foot">
                                {confirmId === openQuote.id ? (
                                    <>
                                        <p>{t("profilePage.orders.deleteAsk")}</p>

                                        <div className="pf-qm-actions">
                                            <button
                                                className="pf-button pf-button-light"
                                                type="button"
                                                onClick={() => setConfirmId("")}
                                            >
                                                {t("profilePage.orders.confirmNo")}
                                            </button>

                                            <button
                                                className="pf-button pf-button-danger"
                                                type="button"
                                                onClick={() => handleRemove(openQuote.id)}
                                            >
                                                {t("profilePage.orders.confirmYes")}
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                    <button
                                        className="pf-button pf-button-outline-danger pf-qm-delete"
                                        type="button"
                                        onClick={() => setConfirmId(openQuote.id)}
                                    >
                                        {t("profilePage.orders.remove")}
                                    </button>
                                )}
                            </footer>
                        </div>
                    </div>,
                    document.body
                )}
        </>
    );
}