import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";

import { DEFAULT_PAYMENT_METHOD, PAYMENT_METHODS, deliveryFee } from "../../data/checkoutData";
import { Field } from "../profile/Field";
import { formatAddress, formatMoney } from "../profile/profileUtils";

/* ---------- Aides pour le formulaire carte (démonstration) ---------- */

function detectBrand(digits) {
    if (/^4/.test(digits)) return "visa";
    if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return "mastercard";
    if (/^3[47]/.test(digits)) return "amex";
    return "";
}

function formatCardNumber(value) {
    const digits = value.replace(/\D/g, "").slice(0, 19);
    return digits.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(value) {
    const digits = value.replace(/\D/g, "").slice(0, 4);
    return digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits;
}

function passesLuhn(digits) {
    let sum = 0;

    for (let i = 0; i < digits.length; i += 1) {
        let n = Number(digits[digits.length - 1 - i]);
        if (i % 2 === 1) {
            n *= 2;
            if (n > 9) n -= 9;
        }
        sum += n;
    }

    return digits.length >= 13 && sum % 10 === 0;
}

function expiryIsValid(value) {
    const digits = value.replace(/\D/g, "");
    if (digits.length !== 4) return false;

    const month = Number(digits.slice(0, 2));
    const year = 2000 + Number(digits.slice(2));
    if (month < 1 || month > 12) return false;

    /* valable jusqu'à la fin du mois indiqué */
    return new Date(year, month, 1) > new Date();
}

/* Carte de test qui simule un refus */
const DECLINED_TEST_CARD = "4000000000000002";
const FAKE_DELAY_MS = 1400;

/* Étape 5 : choix du moyen de paiement et validation de la commande */
export default function PaymentPage({
    cart = [],
    subtotal = 0,
    info = null,
    onPlaceOrder,
    busy = false,
    error = false,
}) {
    const { t, i18n } = useTranslation();
    const [method, setMethod] = useState(DEFAULT_PAYMENT_METHOD);

    /* Formulaire carte (démonstration : rien n'est envoyé ni enregistré) */
    const [holder, setHolder] = useState(info?.contact?.name || "");
    const [number, setNumber] = useState("");
    const [expiry, setExpiry] = useState("");
    const [cvc, setCvc] = useState("");
    const [cardErrors, setCardErrors] = useState({});
    const [declined, setDeclined] = useState(false);
    const [processing, setProcessing] = useState(false);
    const timer = useRef(null);

    useEffect(() => () => clearTimeout(timer.current), []);

    const lang = i18n.resolvedLanguage || "fr";
    const p = (key, options) => t(`payment.${key}`, options);

    /* Panier vide (ou commande juste validée) */
    if (cart.length === 0) {
        return (
            <div className="shop pd co">
                <div className="pd-wrap">
                    <div className="pd-missing">
                        <h1>{t("checkout.emptyTitle")}</h1>
                        <p>{t("checkout.emptyText")}</p>
                        <Link className="pd-btn is-primary" to="/produits">
                            {t("checkout.emptyButton")}
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    /* Informations de l'étape 4 absentes (page rechargée) */
    if (!info) {
        return <Navigate to="/commande" replace />;
    }

    const fee = deliveryFee(info.deliveryMode, subtotal);
    const isPickup = info.deliveryMode === "pickup";

    const digits = number.replace(/\D/g, "");
    const brand = detectBrand(digits);
    const cvcLength = brand === "amex" ? 4 : 3;
    const working = busy || processing;

    const handleSubmit = (event) => {
        event.preventDefault();
        if (working) return;

        if (method !== "card") {
            onPlaceOrder?.(method);
            return;
        }

        const nextErrors = {
            holder: !holder.trim(),
            number: !passesLuhn(digits),
            expiry: !expiryIsValid(expiry),
            cvc: cvc.length !== cvcLength,
        };

        setCardErrors(nextErrors);
        setDeclined(false);

        if (Object.values(nextErrors).some(Boolean)) {
            document.querySelector(".co .is-invalid")?.focus();
            return;
        }

        setProcessing(true);

        /* Paiement simulé : aucune requête n'est envoyée */
        timer.current = setTimeout(() => {
            setProcessing(false);

            if (digits === DECLINED_TEST_CARD) {
                setDeclined(true);
                return;
            }

            onPlaceOrder?.("card", { last4: digits.slice(-4) });
        }, FAKE_DELAY_MS);
    };

    const cardField = (id, key, label, value, onChange, props = {}) => (
        <Field id={id} label={label} error={cardErrors[key] ? p(`card.errors.${key}`) : ""} wide={props.wide}>
            <input
                id={id}
                value={value}
                onChange={onChange}
                autoComplete={props.autoComplete}
                inputMode={props.inputMode}
                placeholder={props.placeholder}
                maxLength={props.maxLength}
                className={cardErrors[key] ? "is-invalid" : ""}
                aria-invalid={cardErrors[key] ? "true" : undefined}
            />
        </Field>
    );

    const clearCardError = (key) => setCardErrors((current) => ({ ...current, [key]: false }));

    return (
        <div className="shop pd co">
            <div className="pd-wrap">
                <nav className="co-steps" aria-label={t("checkout.stepsLabel")}>
                    <ol>
                        <li className="is-done">{t("checkout.step1")}</li>
                        <li className="is-done">{t("checkout.step2")}</li>
                        <li className="is-current" aria-current="step">
                            {t("checkout.step3")}
                        </li>
                        <li>{t("checkout.step4")}</li>
                    </ol>
                </nav>

                <h1 className="co-title">{p("title")}</h1>

                <form className="co-layout" onSubmit={handleSubmit} noValidate>
                    <div className="co-main">
                        <section className="co-card">
                            <h2>
                                <span className="co-num">1</span>
                                {p("methodTitle")}
                            </h2>

                            <div className="co-options" role="radiogroup" aria-label={p("methodTitle")}>
                                {PAYMENT_METHODS.map((item) => (
                                    <label
                                        key={item.id}
                                        className={`co-option${method === item.id ? " is-selected" : ""}`}
                                    >
                                        <input
                                            type="radio"
                                            name="payment-method"
                                            value={item.id}
                                            checked={method === item.id}
                                            onChange={() => setMethod(item.id)}
                                        />

                                        <span className="co-option-body">
                                            <strong>
                                                {p(
                                                    item.id === "cod" && isPickup
                                                        ? "methods.cod.namePickup"
                                                        : `methods.${item.id}.name`
                                                )}
                                            </strong>
                                            <small>{p(`methods.${item.id}.text`)}</small>
                                        </span>
                                    </label>
                                ))}
                            </div>

                            {method === "card" && (
                                <div className="co-card-form">
                                    <p className="co-demo" role="note">
                                        {p("card.demoNote")}
                                    </p>

                                    <div className="pf-grid">
                                        {cardField("cc-holder", "holder", p("card.holder"), holder, (e) => {
                                            setHolder(e.target.value);
                                            clearCardError("holder");
                                        }, { wide: true, autoComplete: "cc-name" })}

                                        <div className="co-card-number pf-wide">
                                            {cardField("cc-number", "number", p("card.number"), number, (e) => {
                                                setNumber(formatCardNumber(e.target.value));
                                                clearCardError("number");
                                                setDeclined(false);
                                            }, {
                                                wide: true,
                                                autoComplete: "cc-number",
                                                inputMode: "numeric",
                                                placeholder: "1234 1234 1234 1234",
                                                maxLength: 23,
                                            })}

                                            {brand && <span className="co-brand">{p(`card.brands.${brand}`)}</span>}
                                        </div>

                                        {cardField("cc-expiry", "expiry", p("card.expiry"), expiry, (e) => {
                                            setExpiry(formatExpiry(e.target.value));
                                            clearCardError("expiry");
                                        }, {
                                            autoComplete: "cc-exp",
                                            inputMode: "numeric",
                                            placeholder: "MM / AA",
                                            maxLength: 7,
                                        })}

                                        {cardField("cc-cvc", "cvc", p("card.cvc"), cvc, (e) => {
                                            setCvc(e.target.value.replace(/\D/g, "").slice(0, 4));
                                            clearCardError("cvc");
                                        }, {
                                            autoComplete: "cc-csc",
                                            inputMode: "numeric",
                                            placeholder: brand === "amex" ? "1234" : "123",
                                            maxLength: 4,
                                        })}
                                    </div>

                                    {declined && (
                                        <p className="auth-error-text" role="alert">
                                            {p("card.declined")}
                                        </p>
                                    )}

                                    <p className="co-note">{p("card.testHint")}</p>
                                </div>
                            )}

                            {method !== "card" && <p className="co-note">{p("secureNote")}</p>}
                        </section>

                        <section className="co-card">
                            <h2>
                                <span className="co-num">2</span>
                                {p("recapTitle")}
                            </h2>

                            <dl className="oc-delivery">
                                <div>
                                    <dt>{t("checkout.name")}</dt>
                                    <dd>{info.contact.name}</dd>
                                </div>
                                <div>
                                    <dt>{t("checkout.phone")}</dt>
                                    <dd>{info.contact.phone}</dd>
                                </div>
                                <div>
                                    <dt>{t("orderPage.deliveryMode")}</dt>
                                    <dd>{t(`checkout.modes.${info.deliveryMode}.name`)}</dd>
                                </div>
                                {info.address && (
                                    <div>
                                        <dt>{t("orderPage.deliveryAddress")}</dt>
                                        <dd>{formatAddress(info.address)}</dd>
                                    </div>
                                )}
                            </dl>

                            <Link className="co-back" to="/commande">
                                {p("edit")}
                            </Link>
                        </section>
                    </div>

                    <aside className="co-summary" aria-label={t("checkout.summaryTitle")}>
                        <h2>{t("checkout.summaryTitle")}</h2>

                        <ul className="co-lines">
                            {cart.map((line) => (
                                <li key={line.id}>
                                    {line.image && <img src={line.image} alt="" loading="lazy" />}
                                    <span>
                                        {line.name}
                                        <small>× {line.quantity}</small>
                                    </span>
                                    <b>{formatMoney(line.price * line.quantity, lang)}</b>
                                </li>
                            ))}
                        </ul>

                        <dl className="co-totals">
                            <div>
                                <dt>{t("checkout.subtotal")}</dt>
                                <dd>{formatMoney(subtotal, lang)}</dd>
                            </div>
                            <div>
                                <dt>{t("checkout.delivery")}</dt>
                                <dd>{fee === 0 ? t("checkout.free") : formatMoney(fee, lang)}</dd>
                            </div>
                            <div className="is-total">
                                <dt>{t("checkout.total")}</dt>
                                <dd>{formatMoney(subtotal + fee, lang)}</dd>
                            </div>
                        </dl>

                        {error && (
                            <p className="auth-error-text" role="alert">
                                {t("cart.orderError")}
                            </p>
                        )}

                        <button className="pd-btn is-primary co-submit" type="submit" disabled={working} aria-busy={working}>
                            {processing
                                ? p("card.processing")
                                : busy
                                  ? t("cart.orderSaving")
                                  : method === "card"
                                    ? p("card.pay", { amount: formatMoney(subtotal + fee, lang) })
                                    : p("submit")}
                        </button>

                        <Link className="co-back" to="/commande">
                            {t("payment.back")}
                        </Link>
                    </aside>
                </form>
            </div>
        </div>
    );
}