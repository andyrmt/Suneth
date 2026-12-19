import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { useAuth } from "../../context/useAuth";
import {
    DEFAULT_DELIVERY_MODE,
    DELIVERY_MODES,
    deliveryFee,
    getDeliveryMode,
} from "../../data/checkoutData";
import { Field } from "../profile/Field";
import { formatAddress, formatMoney, getCountryName } from "../profile/profileUtils";

const NEW = "new";

/* Longueurs maximales des champs (évite les textes démesurés) */
const MAX = { name: 100, phone: 30, street: 120, zip: 20, city: 80, country: 80 };

/* Étape 4 : informations de commande (coordonnées, adresse, mode de livraison) */
export default function CheckoutPage({
    cart = [],
    subtotal = 0,
    sellOnline = true,
    initial = null,
    onContinue,
}) {
    const { t, i18n } = useTranslation();
    const { user } = useAuth();

    const lang = i18n.resolvedLanguage || "fr";
    const c = (key, options) => t(`checkout.${key}`, options);

    const addresses = user?.addresses || [];
    const defaultAddress = addresses.find((item) => item.isDefault) || addresses[0] || null;

    const [name, setName] = useState(initial?.contact?.name || user?.name || "");
    const [phone, setPhone] = useState(initial?.contact?.phone || user?.phone || "");
    const [mode, setMode] = useState(initial?.deliveryMode || DEFAULT_DELIVERY_MODE);
    const [addressId, setAddressId] = useState(defaultAddress ? defaultAddress.id : NEW);
    const [fresh, setFresh] = useState({
        street: "",
        zip: "",
        city: "",
        country: getCountryName(user?.country, lang),
    });
    const [saveAddress, setSaveAddress] = useState(true);
    const [errors, setErrors] = useState({});

    const selectedMode = getDeliveryMode(mode);
    const needsAddress = selectedMode ? selectedMode.needsAddress : true;
    const fee = deliveryFee(mode, subtotal);
    const grandTotal = subtotal + fee;

    /* Panier vide (ou profil Entreprises, sur devis) : rien à commander */
    if (cart.length === 0 || !sellOnline) {
        return (
            <div className="shop pd co">
                <div className="pd-wrap">
                    <div className="pd-missing">
                        <h1>{c("emptyTitle")}</h1>
                        <p>{c(sellOnline ? "emptyText" : "quoteText")}</p>

                        <Link
                            className="pd-btn is-primary"
                            to={sellOnline ? "/produits" : "/devis"}
                        >
                            {c(sellOnline ? "emptyButton" : "quoteButton")}
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const setFreshField = (field) => (event) => {
        setFresh((current) => ({ ...current, [field]: event.target.value }));
        setErrors((current) => ({ ...current, [field]: false }));
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        const usingNew = needsAddress && addressId === NEW;

        const nextErrors = {
            name: !name.trim(),
            phone: phone.replace(/\D/g, "").length < 6,
            street: usingNew && !fresh.street.trim(),
            city: usingNew && !fresh.city.trim(),
        };

        setErrors(nextErrors);

        if (Object.values(nextErrors).some(Boolean)) {
            document.querySelector(".co .is-invalid")?.focus();
            return;
        }

        let address = null;

        if (needsAddress) {
            if (usingNew) {
                address = {
                    label: "home",
                    street: fresh.street.trim().slice(0, MAX.street),
                    zip: fresh.zip.trim().slice(0, MAX.zip),
                    city: fresh.city.trim().slice(0, MAX.city),
                    country: fresh.country.trim().slice(0, MAX.country),
                };
            } else {
                const saved = addresses.find((item) => item.id === addressId);

                address = saved
                    ? {
                          label: saved.label,
                          street: saved.street,
                          zip: saved.zip,
                          city: saved.city,
                          country: saved.country,
                      }
                    : null;
            }
        }

        onContinue?.({
            contact: {
                name: name.trim().slice(0, MAX.name),
                phone: phone.trim().slice(0, MAX.phone),
            },
            address,
            saveAddress: usingNew && saveAddress,
            deliveryMode: mode,
        });
    };

    const textField = (id, label, value, onChange, props = {}) => (
        <Field id={id} label={label} error={errors[props.errorKey] ? t("auth.errors.required") : ""} wide={props.wide}>
            <input
                id={id}
                value={value}
                onChange={onChange}
                autoComplete={props.autoComplete}
                maxLength={props.maxLength}
                type={props.type || "text"}
                inputMode={props.inputMode}
                readOnly={props.readOnly}
                className={errors[props.errorKey] ? "is-invalid" : ""}
                aria-invalid={errors[props.errorKey] ? "true" : undefined}
            />
        </Field>
    );

    return (
        <div className="shop pd co">
            <div className="pd-wrap">
                <nav className="co-steps" aria-label={c("stepsLabel")}>
                    <ol>
                        <li className="is-done">{c("step1")}</li>
                        <li className="is-current" aria-current="step">
                            {c("step2")}
                        </li>
                        <li>{c("step3")}</li>
                        <li>{c("step4")}</li>
                    </ol>
                </nav>

                <h1 className="co-title">{c("title")}</h1>

                <form className="co-layout" onSubmit={handleSubmit} noValidate>
                    <div className="co-main">
                        {/* 1. Coordonnées */}
                        <section className="co-card">
                            <h2>
                                <span className="co-num">1</span>
                                {c("contactTitle")}
                            </h2>

                            <div className="pf-grid">
                                {textField("co-name", c("name"), name, (e) => {
                                    setName(e.target.value);
                                    setErrors((cur) => ({ ...cur, name: false }));
                                }, { errorKey: "name", autoComplete: "name", maxLength: MAX.name })}

                                {textField("co-phone", c("phone"), phone, (e) => {
                                    setPhone(e.target.value);
                                    setErrors((cur) => ({ ...cur, phone: false }));
                                }, { errorKey: "phone", autoComplete: "tel", type: "tel", inputMode: "tel", maxLength: MAX.phone })}

                                {textField("co-email", c("email"), user?.email || "", () => {}, {
                                    readOnly: true,
                                    wide: true,
                                    autoComplete: "email",
                                })}
                            </div>
                        </section>

                        {/* 2. Mode de livraison */}
                        <section className="co-card">
                            <h2>
                                <span className="co-num">2</span>
                                {c("modeTitle")}
                            </h2>

                            <div className="co-options" role="radiogroup" aria-label={c("modeTitle")}>
                                {DELIVERY_MODES.map((item) => {
                                    const itemFee = deliveryFee(item.id, subtotal);

                                    return (
                                        <label
                                            key={item.id}
                                            className={`co-option${mode === item.id ? " is-selected" : ""}`}
                                        >
                                            <input
                                                type="radio"
                                                name="delivery-mode"
                                                value={item.id}
                                                checked={mode === item.id}
                                                onChange={() => setMode(item.id)}
                                            />

                                            <span className="co-option-body">
                                                <strong>{c(`modes.${item.id}.name`)}</strong>
                                                <small>
                                                    {c(`modes.${item.id}.delay`)}
                                                    {item.freeFrom !== null &&
                                                        ` · ${c("freeFrom", {
                                                            amount: formatMoney(item.freeFrom, lang),
                                                        })}`}
                                                </small>
                                            </span>

                                            <b className="co-option-price">
                                                {itemFee === 0 ? c("free") : formatMoney(itemFee, lang)}
                                            </b>
                                        </label>
                                    );
                                })}
                            </div>
                        </section>

                        {/* 3. Adresse (sauf retrait) */}
                        <section className="co-card">
                            <h2>
                                <span className="co-num">3</span>
                                {c(needsAddress ? "addressTitle" : "pickupTitle")}
                            </h2>

                            {!needsAddress ? (
                                <p className="co-note">{c("pickupText")}</p>
                            ) : (
                                <>
                                    {addresses.length > 0 && (
                                        <div className="co-options" role="radiogroup" aria-label={c("addressTitle")}>
                                            {addresses.map((item) => (
                                                <label
                                                    key={item.id}
                                                    className={`co-option${addressId === item.id ? " is-selected" : ""}`}
                                                >
                                                    <input
                                                        type="radio"
                                                        name="delivery-address"
                                                        value={item.id}
                                                        checked={addressId === item.id}
                                                        onChange={() => setAddressId(item.id)}
                                                    />

                                                    <span className="co-option-body">
                                                        <strong>
                                                            {t(`profilePage.addresses.types.${item.label}`)}
                                                            {item.isDefault && (
                                                                <em>{t("profilePage.addresses.default")}</em>
                                                            )}
                                                        </strong>
                                                        <small>{formatAddress(item)}</small>
                                                    </span>
                                                </label>
                                            ))}

                                            <label
                                                className={`co-option${addressId === NEW ? " is-selected" : ""}`}
                                            >
                                                <input
                                                    type="radio"
                                                    name="delivery-address"
                                                    value={NEW}
                                                    checked={addressId === NEW}
                                                    onChange={() => setAddressId(NEW)}
                                                />

                                                <span className="co-option-body">
                                                    <strong>{c("newAddress")}</strong>
                                                </span>
                                            </label>
                                        </div>
                                    )}

                                    {addressId === NEW && (
                                        <div className="co-new">
                                            <div className="pf-grid">
                                                {textField(
                                                    "co-street",
                                                    t("profilePage.addresses.fields.street"),
                                                    fresh.street,
                                                    setFreshField("street"),
                                                    { errorKey: "street", wide: true, autoComplete: "address-line1", maxLength: MAX.street }
                                                )}
                                                {textField(
                                                    "co-zip",
                                                    t("profilePage.addresses.fields.zip"),
                                                    fresh.zip,
                                                    setFreshField("zip"),
                                                    { errorKey: "zip", autoComplete: "postal-code", maxLength: MAX.zip }
                                                )}
                                                {textField(
                                                    "co-city",
                                                    t("profilePage.addresses.fields.city"),
                                                    fresh.city,
                                                    setFreshField("city"),
                                                    { errorKey: "city", autoComplete: "address-level2", maxLength: MAX.city }
                                                )}
                                                {textField(
                                                    "co-country",
                                                    t("profilePage.addresses.fields.country"),
                                                    fresh.country,
                                                    setFreshField("country"),
                                                    { errorKey: "country", autoComplete: "country-name", maxLength: MAX.country }
                                                )}
                                            </div>

                                            <label className="co-check">
                                                <input
                                                    type="checkbox"
                                                    checked={saveAddress}
                                                    onChange={(e) => setSaveAddress(e.target.checked)}
                                                />
                                                <span>{c("saveAddress")}</span>
                                            </label>
                                        </div>
                                    )}
                                </>
                            )}
                        </section>
                    </div>

                    {/* Récapitulatif */}
                    <aside className="co-summary" aria-label={c("summaryTitle")}>
                        <h2>{c("summaryTitle")}</h2>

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
                                <dt>{c("subtotal")}</dt>
                                <dd>{formatMoney(subtotal, lang)}</dd>
                            </div>
                            <div>
                                <dt>{c("delivery")}</dt>
                                <dd>{fee === 0 ? c("free") : formatMoney(fee, lang)}</dd>
                            </div>
                            <div className="is-total">
                                <dt>{c("total")}</dt>
                                <dd>{formatMoney(grandTotal, lang)}</dd>
                            </div>
                        </dl>

                        <button className="pd-btn is-primary co-submit" type="submit">
                            {c("submit")}
                        </button>

                        <Link className="co-back" to="/produits">
                            {c("back")}
                        </Link>
                    </aside>
                </form>
            </div>
        </div>
    );
}