import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Field, Toggle } from "./Field";
import { DEFAULT_PREFERENCES, useSaved } from "./profileUtils";

/* Même clé que dans src/i18n.js */
const LANGUAGE_KEY = "suneth-lang";

/* Langues proposées dans les paramètres */
const LANGUAGES = [
    { code: "en", label: "EN" },
    { code: "fr", label: "FR" },
    { code: "es", label: "ES" },
];

export default function SettingsTab({ user, updateProfile, onLogout, onDelete }) {
    const { t, i18n } = useTranslation();
    const language = i18n.resolvedLanguage || "fr";

    const [confirmDelete, setConfirmDelete] = useState(false);
    const [confirmReset, setConfirmReset] = useState(false);
    const [saved, flashSaved] = useSaved();
    const [resetDone, flashReset] = useSaved();
    const [contactError, setContactError] = useState("");
    const [dataError, setDataError] = useState("");
    const [resetting, setResetting] = useState(false);

    const preferences = { ...DEFAULT_PREFERENCES, ...(user.preferences || {}) };

    const change = async (patch) => {
        setContactError("");

        try {
            await updateProfile({ preferences: { ...preferences, ...patch } });
            flashSaved();
        } catch {
            setContactError(t("auth.errors.generic"));
        }
    };

    /* Change la langue et la mémorise (comme sur la page de connexion) */
    const changeLanguage = (code) => {
        i18n.changeLanguage(code);
        document.documentElement.lang = code;

        try {
            window.localStorage.setItem(LANGUAGE_KEY, code);
        } catch {
            /* Le choix reste valable pour la session */
        }
    };

    /* Télécharge toutes les données du compte dans un fichier JSON */
    const handleExport = () => {
        const data = { exportedAt: new Date().toISOString(), account: user };
        const blob = new Blob([JSON.stringify(data, null, 2)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "suneth-mes-donnees.json";
        document.body.appendChild(link);
        link.click();
        link.remove();

        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    /* Efface projet, adresses, demandes et préférences (le compte reste) */
    const handleReset = async () => {
        if (resetting) return;

        setResetting(true);
        setDataError("");

        try {
            await updateProfile({
                solar: undefined,
                addresses: undefined,
                address: undefined,
                quotes: undefined,
                notifications: undefined,
                preferences: undefined,
                activity: undefined,
            });

            setConfirmReset(false);
            flashReset();
        } catch {
            setDataError(t("auth.errors.generic"));
        } finally {
            setResetting(false);
        }
    };

    return (
        <>
            <section className="pf-card" id="parametres">
                <h2>{t("profilePage.settings.title")}</h2>

                <div className="pf-row">
                    <div>
                        <h3>{t("profilePage.settings.languageTitle")}</h3>
                        <p>{t("profilePage.settings.languageText")}</p>
                    </div>

                    <div
                        className="profile-lang"
                        role="group"
                        aria-label={t("profile.languageAria")}
                        style={{
                            "--lang-index": Math.max(
                                0,
                                LANGUAGES.findIndex((item) => item.code === language)
                            ),
                        }}
                    >
                        <span className="profile-lang-thumb" aria-hidden="true" />

                        {LANGUAGES.map((item) => (
                            <button
                                key={item.code}
                                type="button"
                                className={language === item.code ? "active" : ""}
                                aria-pressed={language === item.code}
                                aria-label={t(`profile.languages.${item.code}`)}
                                onClick={() => changeLanguage(item.code)}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                </div>
            </section>

            {/* Contact et confidentialité */}
            <section className="pf-card">
                <h2>{t("profilePage.settings.contact.title")}</h2>
                <p className="pf-lead">{t("profilePage.settings.contact.text")}</p>

                {saved && (
                    <p className="pf-saved" role="status">
                        {t("profilePage.settings.saved")}
                    </p>
                )}

                {contactError && (
                    <p className="auth-error-text" role="alert">
                        {contactError}
                    </p>
                )}

                <div className="pf-grid">
                    <Field id="st-method" label={t("profilePage.settings.contact.method")}>
                        <select
                            id="st-method"
                            value={preferences.contactMethod}
                            onChange={(event) => change({ contactMethod: event.target.value })}
                        >
                            {["email", "phone"].map((value) => (
                                <option key={value} value={value}>
                                    {t(`profilePage.settings.contact.methods.${value}`)}
                                </option>
                            ))}
                        </select>
                    </Field>

                    <Field id="st-time" label={t("profilePage.settings.contact.time")}>
                        <select
                            id="st-time"
                            value={preferences.contactTime}
                            onChange={(event) => change({ contactTime: event.target.value })}
                        >
                            {["morning", "afternoon", "evening", "anytime"].map((value) => (
                                <option key={value} value={value}>
                                    {t(`profilePage.settings.contact.times.${value}`)}
                                </option>
                            ))}
                        </select>
                    </Field>
                </div>

                <h3 className="pf-subtitle">{t("profilePage.settings.privacy.title")}</h3>

                <div className="pf-toggles">
                    <Toggle
                        id="st-share"
                        checked={preferences.shareProject}
                        onChange={(value) => change({ shareProject: value })}
                        label={t("profilePage.settings.privacy.shareProject")}
                        description={t("profilePage.settings.privacy.shareProjectText")}
                    />
                </div>
            </section>

            {/* Données */}
            <section className="pf-card">
                <h2>{t("profilePage.settings.data.title")}</h2>

                {resetDone && (
                    <p className="pf-saved" role="status">
                        {t("profilePage.settings.data.resetDone")}
                    </p>
                )}

                {dataError && (
                    <p className="auth-error-text" role="alert">
                        {dataError}
                    </p>
                )}

                <div className="pf-row">
                    <div>
                        <h3>{t("profilePage.settings.data.exportTitle")}</h3>
                        <p>{t("profilePage.settings.data.exportText")}</p>
                    </div>

                    <button
                        className="pf-button pf-button-light"
                        type="button"
                        onClick={handleExport}
                    >
                        {t("profilePage.settings.data.export")}
                    </button>
                </div>

                <div className="pf-row">
                    <div>
                        <h3>{t("profilePage.settings.data.resetTitle")}</h3>
                        <p>
                            {confirmReset
                                ? t("profilePage.settings.data.resetConfirmText")
                                : t("profilePage.settings.data.resetText")}
                        </p>
                    </div>

                    {confirmReset ? (
                        <div className="pf-confirm">
                            <button
                                className="pf-button pf-button-danger"
                                type="button"
                                onClick={handleReset}
                                disabled={resetting}
                            >
                                {t("profilePage.settings.confirm")}
                            </button>

                            <button
                                className="pf-button pf-button-light"
                                type="button"
                                onClick={() => setConfirmReset(false)}
                            >
                                {t("profilePage.settings.cancel")}
                            </button>
                        </div>
                    ) : (
                        <button
                            className="pf-button pf-button-light"
                            type="button"
                            onClick={() => setConfirmReset(true)}
                        >
                            {t("profilePage.settings.data.reset")}
                        </button>
                    )}
                </div>
            </section>

            {/* Compte */}
            <section className="pf-card">
                <h2>{t("profilePage.settings.accountTitle")}</h2>

                <div className="pf-row">
                    <div>
                        <h3>{t("profilePage.settings.logoutTitle")}</h3>
                        <p>{t("profilePage.settings.logoutText")}</p>
                    </div>

                    <button
                        className="pf-button pf-button-light"
                        type="button"
                        onClick={onLogout}
                    >
                        {t("profile.logout")}
                    </button>
                </div>

                <div className="pf-row pf-row-danger">
                    <div>
                        <h3>{t("profilePage.settings.deleteTitle")}</h3>
                        <p>
                            {confirmDelete
                                ? t("profilePage.settings.confirmText")
                                : t("profilePage.settings.deleteText")}
                        </p>
                    </div>

                    {confirmDelete ? (
                        <div className="pf-confirm">
                            <button
                                className="pf-button pf-button-danger"
                                type="button"
                                onClick={onDelete}
                            >
                                {t("profilePage.settings.confirm")}
                            </button>

                            <button
                                className="pf-button pf-button-light"
                                type="button"
                                onClick={() => setConfirmDelete(false)}
                            >
                                {t("profilePage.settings.cancel")}
                            </button>
                        </div>
                    ) : (
                        <button
                            className="pf-button pf-button-outline-danger"
                            type="button"
                            onClick={() => setConfirmDelete(true)}
                        >
                            {t("profilePage.settings.delete")}
                        </button>
                    )}
                </div>
            </section>
        </>
    );
}