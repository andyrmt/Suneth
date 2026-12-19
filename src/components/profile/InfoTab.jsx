import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import CountryPicker from "./CountryPicker";
import { Field } from "./Field";
import { getInitials, useSaved, withActivity } from "./profileUtils";

/* Photo de profil : taille maximale du fichier choisi et taille enregistrée.
   La photo est recadrée en carré puis réduite : elle reste légère
   (quelques dizaines de Ko) et tient dans le stockage du navigateur. */
const PHOTO_MAX_BYTES = 8 * 1024 * 1024;
const PHOTO_SIZE = 256;

function resizePhoto(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const image = new Image();

        image.onload = () => {
            const side = Math.min(image.naturalWidth, image.naturalHeight);
            const sx = (image.naturalWidth - side) / 2;
            const sy = (image.naturalHeight - side) / 2;

            const canvas = document.createElement("canvas");
            canvas.width = PHOTO_SIZE;
            canvas.height = PHOTO_SIZE;

            const context = canvas.getContext("2d");

            /* Fond blanc : une image transparente (PNG) ne devient pas noire en JPEG */
            context.fillStyle = "#fff";
            context.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);

            context.drawImage(image, sx, sy, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE);

            URL.revokeObjectURL(url);
            resolve(canvas.toDataURL("image/jpeg", 0.85));
        };

        image.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("read"));
        };

        image.src = url;
    });
}

export default function InfoTab({ user, updateProfile }) {
    const { t } = useTranslation();
    const isCompany = user.type === "entreprises";

    const [values, setValues] = useState({
        name: user.name || "",
        phone: user.phone || "",
        country: user.country || "",
        company: user.company || "",
        sector: user.sector || "",
    });
    const [nameError, setNameError] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saved, flashSaved, clearSaved] = useSaved();
    const [saveError, setSaveError] = useState("");
    const [photoError, setPhotoError] = useState("");
    const [photoBusy, setPhotoBusy] = useState(false);
    const photoInput = useRef(null);

    const setField = (field) => (event) => {
        const { value } = event.target;

        setValues((current) => ({ ...current, [field]: value }));
        clearSaved();

        if (field === "name") setNameError(false);
    };

    const handleSave = async (event) => {
        event.preventDefault();

        if (!values.name.trim()) {
            setNameError(true);
            return;
        }

        setSaving(true);
        setSaveError("");

        try {
            await updateProfile(
                withActivity(user, "profileUpdated", {
                    name: values.name.trim(),
                    phone: values.phone.trim(),
                    country: values.country,
                    ...(isCompany && {
                        company: values.company.trim(),
                        sector: values.sector.trim(),
                    }),
                })
            );

            flashSaved();
        } catch {
            setSaveError(t("auth.errors.generic"));
        } finally {
            setSaving(false);
        }
    };

    /* Choix d'une photo : enregistrée tout de suite */
    const handlePhotoChange = async (event) => {
        const file = event.target.files?.[0];

        /* Permet de rechoisir le même fichier ensuite */
        event.target.value = "";

        if (!file) return;

        setPhotoError("");

        if (!file.type.startsWith("image/")) {
            setPhotoError("type");
            return;
        }

        if (file.size > PHOTO_MAX_BYTES) {
            setPhotoError("tooBig");
            return;
        }

        setPhotoBusy(true);

        try {
            const photo = await resizePhoto(file);

            await updateProfile(withActivity(user, "photoChanged", { photo }));
        } catch {
            setPhotoError("failed");
        } finally {
            setPhotoBusy(false);
        }
    };

    const handlePhotoRemove = async () => {
        setPhotoError("");
        setPhotoBusy(true);

        try {
            await updateProfile(withActivity(user, "photoRemoved", { photo: "" }));
        } catch {
            setPhotoError("failed");
        } finally {
            setPhotoBusy(false);
        }
    };

    /* Un champ texte */
    const textField = (name, { type = "text", autoComplete } = {}) => (
        <Field
            id={`pf-${name}`}
            label={t(`profilePage.profile.fields.${name}`)}
            error={name === "name" && nameError ? t("auth.errors.required") : ""}
        >
            <input
                id={`pf-${name}`}
                name={name}
                type={type}
                autoComplete={autoComplete}
                value={values[name]}
                onChange={setField(name)}
                placeholder={t(`profilePage.profile.placeholders.${name}`)}
                className={name === "name" && nameError ? "is-invalid" : ""}
                aria-invalid={name === "name" && nameError ? "true" : undefined}
            />
        </Field>
    );

    return (
        <section className="pf-card" id="profil">
            <h2>{t("profilePage.profile.title")}</h2>
            <p className="pf-lead">{t("profilePage.profile.text")}</p>

            {/* Photo de profil */}
            <div className="pf-photo">
                <span className="pf-photo-preview" aria-hidden="true">
                    {user.photo ? (
                        <img src={user.photo} alt="" />
                    ) : (
                        getInitials(user.name, user.email)
                    )}
                </span>

                <div className="pf-photo-info">
                    <strong>{t("profilePage.profile.photo.title")}</strong>
                    <p className="pf-help">{t("profilePage.profile.photo.hint")}</p>

                    <div className="pf-photo-actions">
                        <button
                            className="pf-button pf-button-light"
                            type="button"
                            disabled={photoBusy}
                            onClick={() => photoInput.current?.click()}
                        >
                            {user.photo
                                ? t("profilePage.profile.photo.change")
                                : t("profilePage.profile.photo.add")}
                        </button>

                        {user.photo && (
                            <button
                                className="pf-button pf-button-outline-danger"
                                type="button"
                                disabled={photoBusy}
                                onClick={handlePhotoRemove}
                            >
                                {t("profilePage.profile.photo.remove")}
                            </button>
                        )}
                    </div>

                    <input
                        ref={photoInput}
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={handlePhotoChange}
                    />

                    {photoError && (
                        <span className="auth-error-text" role="alert">
                            {t(`profilePage.profile.photo.errors.${photoError}`)}
                        </span>
                    )}
                </div>
            </div>

            <form onSubmit={handleSave} noValidate>
                <div className="pf-grid">
                    {textField("name", { autoComplete: "name" })}

                    <Field
                        id="pf-email"
                        label={t("profilePage.profile.fields.email")}
                        help={t("profilePage.profile.emailLocked")}
                    >
                        <input id="pf-email" type="email" value={user.email} readOnly />
                    </Field>

                    {textField("phone", { type: "tel", autoComplete: "tel" })}

                    {/* Pays : proposé aux particuliers comme aux entreprises */}
                    <Field
                        id="pf-country"
                        label={t("profilePage.profile.fields.country")}
                    >
                        <CountryPicker
                            id="pf-country"
                            value={values.country}
                            onChange={(code) => {
                                setValues((current) => ({ ...current, country: code }));
                                clearSaved();
                            }}
                        />
                    </Field>

                    {isCompany && textField("company", { autoComplete: "organization" })}
                    {isCompany && textField("sector")}
                </div>

                <div className="pf-actions">
                    <button className="pf-button" type="submit" disabled={saving}>
                        {saving
                            ? t("profilePage.profile.saving")
                            : t("profilePage.profile.save")}
                    </button>

                    {saved && (
                        <span className="pf-saved" role="status">
                            {t("profilePage.profile.saved")}
                        </span>
                    )}

                    {saveError && (
                        <p className="auth-error-text" role="alert">
                            {saveError}
                        </p>
                    )}
                </div>
            </form>
        </section>
    );
}