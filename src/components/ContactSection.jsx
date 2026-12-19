import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
    HERO_IMAGE_ENTREPRISES,
    HERO_IMAGE_PARTICULIERS,
} from "../data/data";
import useReveal from "../utils/useReveal";

export default function ContactSection({
    audience = "particuliers",
    handleContact,
    contactStatus = "idle",
    onContactInput
}) {
    const { t } = useTranslation();

    /* Texte du profil : traduit si la clé existe */
    const tc = (field) =>
        t(`contact.${audience}.${field}`);
    const revealRef = useReveal(audience);

    const heroImage =
        audience === "entreprises"
            ? HERO_IMAGE_ENTREPRISES
            : HERO_IMAGE_PARTICULIERS;

    /* La photo n'occupe que la moitié de la carte : on demande une
       version plus légère (1200 px, qualité 80) que celle du hero (2400 px),
       elle se charge beaucoup plus vite sur grand écran */
    const image = heroImage.replace(/w=\d+/, "w=1200").replace(/q=\d+/, "q=80");

    return (
        <section
            ref={revealRef}
            className="contact section"
            id="contact"
        >
            <div className="container">
                <div className="ct-card" data-reveal="up">

                    {/* Photo à gauche */}
                    <figure className="ct-photo">
                        <img src={image} alt="" loading="lazy" decoding="async" />
                    </figure>

                    {/* Titre + formulaire à droite */}
                    <div className="ct-panel" key={audience}>

                        <span className="section-label ct-label">
                            {t("contact.eyebrow")}
                        </span>

                        <h2>{tc("title")}</h2>

                        <p className="ct-text">{tc("text")}</p>

                        <form
                            className="contact-form"
                            onSubmit={handleContact}
                            onInput={onContactInput}
                        >
                            <label htmlFor="name">
                                {t("contact.nameLabel")}
                            </label>

                            <input
                                id="name"
                                name="name"
                                type="text"
                                autoComplete="name"
                                placeholder={t("contact.namePlaceholder")}
                                required
                            />

                            <label htmlFor="email">
                                {tc("emailLabel")}
                            </label>

                            <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                placeholder={tc("emailPlaceholder")}
                                required
                            />

                            <label htmlFor="project">
                                {tc("projectLabel")}
                            </label>

                            <textarea
                                id="project"
                                name="project"
                                rows="3"
                                placeholder={tc("projectPlaceholder")}
                                required
                            />

                            {/* Piège à robots : jamais visible, jamais rempli par une personne */}
                            <div hidden aria-hidden="true">
                                <label htmlFor="website">Website</label>
                                <input
                                    id="website"
                                    name="website"
                                    type="text"
                                    tabIndex={-1}
                                    autoComplete="off"
                                />
                            </div>

                            <button
                                className="contact-button"
                                type="submit"
                                disabled={contactStatus === "sending"}
                            >
                                {contactStatus === "sending"
                                    ? t("contact.sending")
                                    : t("contact.button")}
                                <span className="contact-button-icon" aria-hidden="true">
                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M7 17 17 7M8 7h9v9" />
                                    </svg>
                                </span>
                            </button>

                            {contactStatus === "sent" && (
                                <p className="contact-status is-sent" role="status">
                                    {t("contact.sent")}
                                </p>
                            )}

                            {contactStatus === "error" && (
                                <p className="contact-status is-error" role="alert">
                                    {t("contact.error")}
                                </p>
                            )}

                            <small>
                                {t("contact.note")}
                            </small>

                            {/* Lien vers la vraie demande de devis */}
                            <p className="contact-quote">
                                {t("contact.quoteText")}{" "}
                                <Link to="/devis">
                                    {t("contact.quoteLink")}
                                </Link>
                            </p>
                        </form>

                    </div>
                </div>
            </div>
        </section>
    );
}