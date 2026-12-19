import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { Field } from "./Field";
import {
    EMPTY_PROJECT,
    ESTIMATE,
    estimateSolar,
    formatMoney,
    formatNumber,
    formatPrice,
    useSaved,
    withActivity,
} from "./profileUtils";

/* Choix proposés selon le type de compte */
const HOUSING = {
    particuliers: ["house", "building", "other"],
    entreprises: ["shop", "office", "industry", "warehouse", "farm", "other"],
};

const OPTIONS = {
    ownership: ["owner", "tenant"],
    roofType: ["tiles", "slate", "metal", "flat", "ground", "unknown"],
    orientation: ["south", "eastwest", "north", "unknown"],
    budget: ["b1", "b2", "b3", "b4", "unsure"],
    timeline: ["asap", "m3", "m6", "m12", "exploring"],
};

const GOALS = ["bills", "autonomy", "backup", "ecology", "resale", "ev"];

export default function SolarTab({ user, updateProfile, startQuote }) {
    const { t, i18n } = useTranslation();
    const lang = i18n.resolvedLanguage || "fr";

    const [form, setForm] = useState({ ...EMPTY_PROJECT, ...(user.solar || {}) });
    const [saving, setSaving] = useState(false);
    const [saved, flashSaved, clearSaved] = useSaved();
    const [saveError, setSaveError] = useState("");

    /* L'estimation suit ce qui est saisi, sans attendre l'enregistrement */
    const estimate = useMemo(() => estimateSolar(form, user.type), [form, user.type]);

    const setField = (name) => (event) => {
        const { value } = event.target;

        setForm((current) => ({ ...current, [name]: value }));
        clearSaved();
    };

    const toggleGoal = (goal) => {
        setForm((current) => ({
            ...current,
            goals: current.goals.includes(goal)
                ? current.goals.filter((item) => item !== goal)
                : [...current.goals, goal],
        }));
        clearSaved();
    };

    /* Nombre positif ou vide (ignore les valeurs invalides) */
    const toNumber = (value) => {
        if (value === "") return "";

        const parsed = Number(value);

        return Number.isFinite(parsed) ? Math.max(0, parsed) : "";
    };

    /* Renvoie true seulement si l'enregistrement a réussi */
    const save = async () => {
        setSaving(true);
        setSaveError("");

        try {
            await updateProfile(
                withActivity(user, "projectSaved", {
                    solar: {
                        ...form,
                        roofArea: toNumber(form.roofArea),
                        monthlyBill: toNumber(form.monthlyBill),
                        consumption: toNumber(form.consumption),
                    },
                })
            );

            flashSaved();
            return true;
        } catch {
            setSaveError(t("auth.errors.generic"));
            return false;
        } finally {
            setSaving(false);
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        await save();
    };

    const handleQuote = async () => {
        /* On n'ouvre le devis que si le projet a bien été enregistré */
        if (await save()) startQuote();
    };

    const optionLabel = (name, key) =>
        t(
            name === "budget"
                ? `profilePage.project.options.budget.${user.type}.${key}`
                : `profilePage.project.options.${name}.${key}`
        );

    /* Liste déroulante */
    const select = (name, keys) => (
        <Field id={`pj-${name}`} label={t(`profilePage.project.fields.${name}`)}>
            <select id={`pj-${name}`} value={form[name]} onChange={setField(name)}>
                <option value="">{t("profilePage.project.choose")}</option>

                {keys.map((key) => (
                    <option key={key} value={key}>
                        {optionLabel(name, key)}
                    </option>
                ))}
            </select>
        </Field>
    );

    /* Champ numérique */
    const number = (name, help) => (
        <Field
            id={`pj-${name}`}
            label={t(`profilePage.project.fields.${name}`)}
            help={help}
        >
            <input
                id={`pj-${name}`}
                type="number"
                inputMode="decimal"
                min="0"
                value={form[name]}
                onChange={setField(name)}
                placeholder={t(`profilePage.project.placeholders.${name}`)}
            />
        </Field>
    );

    return (
        <>
            <section className="pf-card" id="projet">
                <h2>{t("profilePage.project.title")}</h2>
                <p className="pf-lead">{t("profilePage.project.text")}</p>

                <form onSubmit={handleSubmit} noValidate>
                    <h3 className="pf-subtitle">{t("profilePage.project.site")}</h3>

                    <div className="pf-grid">
                        {select("housing", HOUSING[user.type] || HOUSING.particuliers)}
                        {select("ownership", OPTIONS.ownership)}
                        {select("roofType", OPTIONS.roofType)}
                        {select("orientation", OPTIONS.orientation)}
                        {number("roofArea")}
                    </div>

                    <h3 className="pf-subtitle">{t("profilePage.project.consumption")}</h3>

                    <div className="pf-grid">
                        {number("monthlyBill")}
                        {number("consumption", t("profilePage.project.help.consumption"))}
                    </div>

                    <h3 className="pf-subtitle">{t("profilePage.project.goalsTitle")}</h3>

                    <div className="pf-chips" role="group" aria-label={t("profilePage.project.goalsTitle")}>
                        {GOALS.map((goal) => (
                            <label key={goal} className="pf-chip">
                                <input
                                    type="checkbox"
                                    checked={form.goals.includes(goal)}
                                    onChange={() => toggleGoal(goal)}
                                />
                                {t(`profilePage.project.options.goals.${goal}`)}
                            </label>
                        ))}
                    </div>

                    <h3 className="pf-subtitle">{t("profilePage.project.plan")}</h3>

                    <div className="pf-grid">
                        {select("budget", OPTIONS.budget)}
                        {select("timeline", OPTIONS.timeline)}
                    </div>

                    <div className="pf-actions">
                        <button className="pf-button" type="submit" disabled={saving}>
                            {saving
                                ? t("profilePage.project.saving")
                                : t("profilePage.project.save")}
                        </button>

                        {saved && (
                            <span className="pf-saved" role="status">
                                {t("profilePage.project.saved")}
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

            {/* Estimation : se met à jour pendant la saisie */}
            <section className="pf-card pf-card-dark">
                <h2>{t("profilePage.project.estimate.title")}</h2>

                {estimate && estimate.panels > 0 ? (
                    <>
                        <div className="pf-estimate">
                            <div className="pf-estimate-item">
                                <strong>{formatNumber(estimate.kwp, lang)} kWp</strong>
                                <span>{t("profilePage.project.estimate.power")}</span>
                            </div>

                            <div className="pf-estimate-item">
                                <strong>{estimate.panels}</strong>
                                <span>
                                    {t("profilePage.project.estimate.panels", {
                                        watts: ESTIMATE.panelWatts,
                                    })}
                                </span>
                            </div>

                            <div className="pf-estimate-item">
                                <strong>{formatNumber(estimate.production, lang)} kWh</strong>
                                <span>{t("profilePage.project.estimate.production")}</span>
                            </div>

                            <div className="pf-estimate-item">
                                <strong>{formatMoney(estimate.savings, lang)}</strong>
                                <span>{t("profilePage.project.estimate.savings")}</span>
                            </div>

                            <div className="pf-estimate-item">
                                <strong>{estimate.coverage}%</strong>
                                <span>{t("profilePage.project.estimate.coverage")}</span>
                            </div>

                            <div className="pf-estimate-item">
                                <strong>{formatNumber(estimate.area, lang)} m²</strong>
                                <span>{t("profilePage.project.estimate.area")}</span>
                            </div>
                        </div>

                        {estimate.limited && (
                            <p className="pf-dark-text">{t("profilePage.project.estimate.limited")}</p>
                        )}

                        <p className="pf-estimate-note">
                            {t("profilePage.project.estimate.assumptions", {
                                price: formatPrice(estimate.price, lang),
                                yield: formatNumber(ESTIMATE.yieldKwhPerKwp, lang),
                                self: Math.round(ESTIMATE.selfUse * 100),
                            })}{" "}
                            {t("profilePage.project.estimate.disclaimer")}
                        </p>

                        <button
                            type="button"
                            className="pf-button pf-button-white"
                            onClick={handleQuote}
                            disabled={saving}
                        >
                            {t("profilePage.project.estimate.cta")}
                        </button>
                    </>
                ) : (
                    <p className="pf-dark-text">{t("profilePage.project.estimate.empty")}</p>
                )}
            </section>
        </>
    );
}