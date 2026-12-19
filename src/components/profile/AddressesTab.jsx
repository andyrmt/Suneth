import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Field } from "./Field";
import {
    MAX_ADDRESSES,
    formatAddress,
    getCountryName,
    makeId,
    useSaved,
    withActivity,
} from "./profileUtils";

const TYPES = ["home", "work", "site", "billing", "other"];
const EMPTY = { label: "home", street: "", zip: "", city: "", country: "" };

export default function AddressesTab({ user, updateProfile }) {
    const { t, i18n } = useTranslation();

    const addresses = user.addresses || [];

    /* null = formulaire fermé, "new" = ajout, sinon identifiant à modifier */
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(EMPTY);
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [confirmId, setConfirmId] = useState("");
    const [saved, flashSaved] = useSaved();
    const [saveError, setSaveError] = useState("");

    /* Ancienne adresse unique du profil : reprise comme adresse par défaut */
    useEffect(() => {
        if (user.address && addresses.length === 0) {
            /* Un échec est ignoré : la migration sera retentée plus tard */
            updateProfile({
                address: "",
                addresses: [
                    {
                        id: makeId(),
                        label: "home",
                        street: user.address,
                        zip: "",
                        city: "",
                        country: "",
                        isDefault: true,
                    },
                ],
            }).catch(() => {});
        }
    }, [user.address, addresses.length, updateProfile]);

    const setField = (name) => (event) => {
        setForm((current) => ({ ...current, [name]: event.target.value }));
        setErrors((current) => ({ ...current, [name]: false }));
    };

    const openAdd = () => {
        /* Le pays du profil est proposé par défaut */
        setForm({
            ...EMPTY,
            country: getCountryName(user.country, i18n.resolvedLanguage || "fr"),
        });
        setErrors({});
        setEditing("new");
    };

    const openEdit = (item) => {
        setForm({
            label: item.label,
            street: item.street,
            zip: item.zip,
            city: item.city,
            country: item.country,
        });
        setErrors({});
        setEditing(item.id);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const nextErrors = {
            street: !form.street.trim(),
            city: !form.city.trim(),
        };

        setErrors(nextErrors);

        if (nextErrors.street || nextErrors.city) return;

        setSaving(true);
        setSaveError("");

        const clean = {
            label: form.label,
            street: form.street.trim(),
            zip: form.zip.trim(),
            city: form.city.trim(),
            country: form.country.trim(),
        };

        try {
            if (editing === "new") {
                await updateProfile(
                    withActivity(user, "addressAdded", {
                        addresses: [
                            ...addresses,
                            { id: makeId(), ...clean, isDefault: addresses.length === 0 },
                        ],
                    })
                );
            } else {
                await updateProfile(
                    withActivity(user, "addressUpdated", {
                        addresses: addresses.map((item) =>
                            item.id === editing ? { ...item, ...clean } : item
                        ),
                    })
                );
            }

            /* Le formulaire reste ouvert si l'enregistrement échoue */
            setEditing(null);
            flashSaved();
        } catch {
            setSaveError(t("auth.errors.generic"));
        } finally {
            setSaving(false);
        }
    };

    const makeDefault = async (id) => {
        setSaveError("");

        try {
            await updateProfile({
                addresses: addresses.map((item) => ({ ...item, isDefault: item.id === id })),
            });
        } catch {
            setSaveError(t("auth.errors.generic"));
        }
    };

    const handleRemove = async (id) => {
        const rest = addresses.filter((item) => item.id !== id);

        /* Si l'adresse par défaut disparaît, la première restante la remplace */
        if (rest.length > 0 && !rest.some((item) => item.isDefault)) {
            rest[0] = { ...rest[0], isDefault: true };
        }

        setSaveError("");

        try {
            await updateProfile(withActivity(user, "addressRemoved", { addresses: rest }));
        } catch {
            setSaveError(t("auth.errors.generic"));
        } finally {
            setConfirmId("");
        }
    };

    const text = (name, autoComplete) => (
        <Field
            id={`ad-${name}`}
            label={t(`profilePage.addresses.fields.${name}`)}
            error={errors[name] ? t("auth.errors.required") : ""}
            wide={name === "street"}
        >
            <input
                id={`ad-${name}`}
                value={form[name]}
                autoComplete={autoComplete}
                onChange={setField(name)}
                placeholder={t(`profilePage.addresses.placeholders.${name}`)}
                className={errors[name] ? "is-invalid" : ""}
                aria-invalid={errors[name] ? "true" : undefined}
            />
        </Field>
    );

    return (
        <section className="pf-card" id="adresses">
            <div className="pf-card-head">
                <div>
                    <h2>{t("profilePage.addresses.title")}</h2>
                    <p className="pf-lead">{t("profilePage.addresses.text")}</p>
                </div>

                {editing === null && addresses.length < MAX_ADDRESSES && (
                    <button className="pf-button" type="button" onClick={openAdd}>
                        {t("profilePage.addresses.add")}
                    </button>
                )}
            </div>

            {saved && (
                <p className="pf-saved" role="status">
                    {t("profilePage.addresses.saved")}
                </p>
            )}

            {saveError && (
                <p className="auth-error-text" role="alert">
                    {saveError}
                </p>
            )}

            {editing !== null && (
                <form className="pf-form-box" onSubmit={handleSubmit} noValidate>
                    <h3>
                        {editing === "new"
                            ? t("profilePage.addresses.formAdd")
                            : t("profilePage.addresses.formEdit")}
                    </h3>

                    <div className="pf-grid">
                        <Field id="ad-label" label={t("profilePage.addresses.fields.type")}>
                            <select id="ad-label" value={form.label} onChange={setField("label")}>
                                {TYPES.map((type) => (
                                    <option key={type} value={type}>
                                        {t(`profilePage.addresses.types.${type}`)}
                                    </option>
                                ))}
                            </select>
                        </Field>

                        {text("street", "address-line1")}
                        {text("zip", "postal-code")}
                        {text("city", "address-level2")}
                        {text("country", "country-name")}
                    </div>

                    <div className="pf-actions">
                        <button className="pf-button" type="submit" disabled={saving}>
                            {t("profilePage.addresses.save")}
                        </button>

                        <button
                            className="pf-button pf-button-light"
                            type="button"
                            onClick={() => setEditing(null)}
                        >
                            {t("profilePage.addresses.cancel")}
                        </button>
                    </div>
                </form>
            )}

            {addresses.length === 0 && editing === null ? (
                <div className="pf-empty">
                    <p>{t("profilePage.addresses.empty")}</p>
                </div>
            ) : (
                <ul className="pf-list">
                    {addresses.map((item) => (
                        <li key={item.id} className="pf-item">
                            <div className="pf-item-body">
                                <div className="pf-item-top">
                                    <strong>{t(`profilePage.addresses.types.${item.label}`)}</strong>

                                    {item.isDefault && (
                                        <span className="pf-status">
                                            {t("profilePage.addresses.default")}
                                        </span>
                                    )}
                                </div>

                                <p>{formatAddress(item)}</p>
                            </div>

                            <div className="pf-item-actions">
                                {confirmId === item.id ? (
                                    <>
                                        <button
                                            className="pf-button pf-button-danger pf-button-small"
                                            type="button"
                                            onClick={() => handleRemove(item.id)}
                                        >
                                            {t("profilePage.orders.confirmYes")}
                                        </button>

                                        <button
                                            className="pf-button pf-button-light pf-button-small"
                                            type="button"
                                            onClick={() => setConfirmId("")}
                                        >
                                            {t("profilePage.orders.confirmNo")}
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        {!item.isDefault && (
                                            <button
                                                className="pf-button pf-button-light pf-button-small"
                                                type="button"
                                                onClick={() => makeDefault(item.id)}
                                            >
                                                {t("profilePage.addresses.makeDefault")}
                                            </button>
                                        )}

                                        <button
                                            className="pf-button pf-button-light pf-button-small"
                                            type="button"
                                            onClick={() => openEdit(item)}
                                        >
                                            {t("profilePage.addresses.edit")}
                                        </button>

                                        <button
                                            className="pf-button pf-button-outline-danger pf-button-small"
                                            type="button"
                                            onClick={() => setConfirmId(item.id)}
                                        >
                                            {t("profilePage.addresses.remove")}
                                        </button>
                                    </>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {addresses.length >= MAX_ADDRESSES && (
                <p className="pf-help">{t("profilePage.addresses.limit")}</p>
            )}
        </section>
    );
}