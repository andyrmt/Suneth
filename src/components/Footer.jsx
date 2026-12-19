import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaYoutube,
} from "react-icons/fa6";

import { useAuth } from "../context/useAuth";
import { footerMenu, legalLinks, contactInfo } from "../data/data";
import { toPath } from "../utils/links";
import sunethLogo from "../assets/sunethlogo.png";

/* Remplacez chaque adresse par celle de votre page.
   "color" = couleur qui remplit le bouton au survol */
const socialLinks = [
  {
    label: "Facebook",
    href: "https://www.facebook.com/",
    Icon: FaFacebookF,
    color: "#1877f2",
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/",
    Icon: FaInstagram,
    color: "linear-gradient(45deg, #f09433, #dc2743 50%, #bc1888)",
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/",
    Icon: FaYoutube,
    color: "#e60000",
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/",
    Icon: FaLinkedinIn,
    color: "#0a66c2",
  },
];

/* Langues proposées (même liste que dans la navbar) */
const LANGUAGES = [
  { code: "en", label: "EN" },
  { code: "fr", label: "FR" },
  { code: "es", label: "ES" },
];

/* Texte « tous droits réservés » dans les 3 langues */
const RIGHTS = {
  fr: "Tous droits réservés.",
  en: "All rights reserved.",
  es: "Todos los derechos reservados.",
};

/* loading : true pendant le skeleton de la page (envoyé par App.jsx) */
export default function Footer({ loading = false }) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || "en";
  const rights = RIGHTS[language] || RIGHTS.fr;

  /* Visiteur (non connecté) : le choix de la langue est ici, pas dans la
     navbar. Une personne connectée le trouve dans le menu de son profil. */
  const { user, authUser, ready } = useAuth();
  const showLanguage = ready && !user && !authUser;

  return (
    <footer
      className={`footer ftr ${loading ? "is-skeleton" : ""}`}
      aria-busy={loading}
    >
      {/* Logo Suneth semi-transparent au centre du footer */}
      <img className="ftr-watermark" src={sunethLogo} alt="" aria-hidden="true" />

      <div className="ftr-inner">
        {/* ===== Haut : marque ===== */}
        <div className="ftr-top">
          <div className="ftr-brand">
            <Link
              className="footer-brand"
              to="/#accueil"
              aria-label={t("footer.brandAria")}
            >
              <span className="footer-logo-icon">
                <img src={sunethLogo} alt="" />
              </span>
              <span className="footer-logo-text">Suneth</span>
            </Link>

            <p className="ftr-intro">{t("footer.intro")}</p>
          </div>
        </div>

        {/* ===== Milieu : grands textes + colonnes ===== */}
        <div className="ftr-mid">
          <div className="ftr-lead">
            <h2 className="ftr-lead-label">{t("footer.browse")}</h2>
            <p className="ftr-lead-text">{t("footer.browseText")}</p>

            <h2 className="ftr-lead-label">{t("footer.explore")}</h2>
            <p className="ftr-lead-text">{t("footer.exploreText")}</p>
          </div>

          <div className="ftr-cols">
            {/* Navigation */}
            <nav className="footer-menu" aria-label={t("footer.menuAria")}>
              <h2 className="footer-label">{t("footer.menuLabel")}</h2>

              <ul>
                {footerMenu.map((link) => (
                  <li key={link.href}>
                    <Link to={toPath(link.href)}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Téléphone */}
            <div className="footer-column">
              <h2 className="footer-label">{t("footer.contacts")}</h2>

              <ul>
                <li>{contactInfo.phone}</li>
              </ul>
            </div>

            {/* Adresse */}
            <div className="footer-column">
              <h2 className="footer-label">{t("footer.address")}</h2>

              <address>
                <span>{contactInfo.address}</span>
              </address>
            </div>
          </div>
        </div>

        {/* ===== Bas : liens légaux à gauche, réseaux à droite ===== */}
        <div className="ftr-bar">
          <ul className="ft-legal" aria-label={t("footer.legal")}>
            {legalLinks.map((link, index) => (
              <li key={index}>
                {link.href ? (
                  <Link className="footer-legal-button" to={toPath(link.href)}>
                    {link.label}
                  </Link>
                ) : (
                  <button type="button" className="footer-legal-button">
                    {link.label}
                  </button>
                )}
              </li>
            ))}
          </ul>

          {showLanguage && (
            <div
              className="profile-lang footer-lang"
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
                  onClick={() => i18n.changeLanguage(item.code)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          <div
            className="footer-social"
            aria-label={t("footer.socialAria")}
            role="group"
          >
            <ul>
              {socialLinks.map(({ label, href, Icon, color }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t("footer.newTab", { label })}
                    data-label={label}
                    style={{ "--brand": color }}
                  >
                    <Icon aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="ftr-copy">
          © {new Date().getFullYear()} Suneth. <span>{rights}</span>
        </p>
      </div>
    </footer>
  );
}