import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { Field, Toggle } from "./Field";
import { DEFAULT_NOTIFICATIONS, useSaved } from "./profileUtils";

const TOPICS = ["quotes", "maintenance", "news", "offers"];

export default function NotificationsTab({ user, updateProfile, goTab }) {
    const { t } = useTranslation();
    const [saved, flashSaved] = useSaved();
    const [saveError, setSaveError] = useState("");
    const busyRef = useRef(false);

    const settings = { ...DEFAULT_NOTIFICATIONS, ...(user.notifications || {}) };
    const hasPhone = Boolean(user.phone);

    /* Chaque changement est enregistré tout de suite */
    const change = async (patch) => {
        /* Un seul enregistrement à la fois : évite de perdre un réglage
           si on clique très vite sur deux interrupteurs */
        if (busyRef.current) return;

        busyRef.current = true;
        setSaveError("");

        try {
            await updateProfile({ notifications: { ...settings, ...patch } });
            flashSaved();
        } catch {
            setSaveError(t("auth.errors.generic"));
        } finally {
            busyRef.current = false;
        }
    };

    return (
        <>
            <section className="pf-card" id="notifications">
                <h2>{t("profilePage.notifications.title")}</h2>
                <p className="pf-lead">{t("profilePage.notifications.text")}</p>

                {saved && (
                    <p className="pf-saved" role="status">
                        {t("profilePage.notifications.saved")}
                    </p>
                )}

                {saveError && (
                    <p className="auth-error-text" role="alert">
                        {saveError}
                    </p>
                )}

                <h3 className="pf-subtitle">{t("profilePage.notifications.topics")}</h3>

                <div className="pf-toggles">
                    {TOPICS.map((topic) => (
                        <Toggle
                            key={topic}
                            id={`nt-${topic}`}
                            checked={settings[topic]}
                            onChange={(value) => change({ [topic]: value })}
                            label={t(`profilePage.notifications.items.${topic}.title`)}
                            description={t(`profilePage.notifications.items.${topic}.text`)}
                        />
                    ))}
                </div>
            </section>

            <section className="pf-card">
                <h3 className="pf-subtitle pf-subtitle-first">
                    {t("profilePage.notifications.channels")}
                </h3>

                <div className="pf-toggles">
                    <Toggle
                        id="nt-email"
                        checked={settings.email}
                        onChange={(value) => change({ email: value })}
                        label={t("profilePage.notifications.channelItems.email.title")}
                        description={user.email}
                    />

                    <Toggle
                        id="nt-sms"
                        checked={settings.sms && hasPhone}
                        disabled={!hasPhone}
                        onChange={(value) => change({ sms: value })}
                        label={t("profilePage.notifications.channelItems.sms.title")}
                        description={
                            hasPhone
                                ? user.phone
                                : t("profilePage.notifications.channelItems.sms.needPhone")
                        }
                    />
                </div>

                {!hasPhone && (
                    <button type="button" className="pf-link-button" onClick={() => goTab("profil")}>
                        {t("profilePage.notifications.addPhone")}
                    </button>
                )}

                <h3 className="pf-subtitle">{t("profilePage.notifications.frequency")}</h3>

                <div className="pf-grid">
                    <Field id="nt-frequency" label={t("profilePage.notifications.frequencyLabel")}>
                        <select
                            id="nt-frequency"
                            value={settings.frequency}
                            onChange={(event) => change({ frequency: event.target.value })}
                        >
                            {["immediate", "weekly", "monthly"].map((value) => (
                                <option key={value} value={value}>
                                    {t(`profilePage.notifications.frequencyOptions.${value}`)}
                                </option>
                            ))}
                        </select>
                    </Field>
                </div>
            </section>
        </>
    );
}