import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useAuth } from "../../context/useAuth";

import AddressesTab from "../profile/AddressesTab";
import InfoTab from "../profile/InfoTab";
import NotificationsTab from "../profile/NotificationsTab";
import OverviewTab from "../profile/OverviewTab";
import QuotesTab from "../profile/QuotesTab";
import SecurityTab from "../profile/SecurityTab";
import SettingsTab from "../profile/SettingsTab";
import SolarTab from "../profile/SolarTab";

import {
  TABS,
  TAB_LABELS,
  formatDate,
  getInitials,
} from "../profile/profileUtils";

/* Icônes du menu latéral */
function TabIcon({ name }) {
  const common = {
    className: "pf-menu-icon",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.7",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };

  switch (name) {
    case "apercu":
      return (
        <svg {...common}>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
        </svg>
      );

    case "profil":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
        </svg>
      );

    case "projet":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
        </svg>
      );

    case "commandes":
      return (
        <svg {...common}>
          <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
          <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
        </svg>
      );

    case "adresses":
      return (
        <svg {...common}>
          <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
          <circle cx="12" cy="10" r="2.4" />
        </svg>
      );

    case "notifications":
      return (
        <svg {...common}>
          <path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" />
          <path d="M10 20a2 2 0 0 0 4 0" />
        </svg>
      );

    case "securite":
      return (
        <svg {...common}>
          <path d="M12 3 5 6v5.5c0 4.4 3 8 7 9.5 4-1.5 7-5.1 7-9.5V6l-7-3Z" />
          <path d="m9 12 2.2 2.2L15.5 10" />
        </svg>
      );

    case "logout":
      return (
        <svg {...common}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="m16 17 5-5-5-5M21 12H9" />
        </svg>
      );

    default:
      return (
        <svg {...common}>
          <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
          <circle cx="15" cy="7" r="2" />
          <circle cx="9" cy="17" r="2" />
        </svg>
      );
  }
}

/* Fenêtre qui montre la photo en grand, en rond (la photo suit la souris) */
function PhotoViewer({ src, label, closeLabel, onClose }) {
  const closeRef = useRef(null);
  const tiltRef = useRef(null);
  const stopTimer = useRef(null);

  const handleMove = (event) => {
    const tilt = tiltRef.current;

    if (!tilt) return;

    const x = event.clientX / window.innerWidth - 0.5;
    const y = event.clientY / window.innerHeight - 0.5;

    tilt.classList.add("is-moving");
    tilt.style.setProperty("--px", x.toFixed(3));
    tilt.style.setProperty("--py", y.toFixed(3));

    /* Quand la souris s'arrête, la photo revient doucement */
    clearTimeout(stopTimer.current);
    stopTimer.current = setTimeout(
      () => tilt.classList.remove("is-moving"),
      120
    );
  };

  const handleLeave = () => {
    const tilt = tiltRef.current;

    if (!tilt) return;

    tilt.classList.remove("is-moving");
    tilt.style.setProperty("--px", 0);
    tilt.style.setProperty("--py", 0);
  };

  useEffect(() => () => clearTimeout(stopTimer.current), []);

  useEffect(() => {
    const previous = document.activeElement;
    const html = document.documentElement;
    const overflow = html.style.overflow;

    html.style.overflow = "hidden";
    closeRef.current?.focus();

    function handleKey(event) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("keydown", handleKey);
      html.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [onClose]);

  return createPortal(
    <div
      className="pf-photo-view"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <button
        ref={closeRef}
        type="button"
        className="pf-photo-view-close"
        aria-label={closeLabel}
        onClick={onClose}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M7 7l10 10M17 7 7 17"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>

      <div className="pf-photo-view-tilt" ref={tiltRef}>
        <div className="pf-photo-view-circle">
          <img src={src} alt="" />
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function ProfilePage() {
  const { t, i18n } = useTranslation();

  const { user, updateProfile, logout } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();
  const contentRef = useRef(null);

  /* Section affichée selon l'ancre de l'adresse */
  const hash = location.hash.replace("#", "");
  const tab = TABS.includes(hash) ? hash : "apercu";
  const isCompany = user.type === "entreprises";

  /* Formulaire de demande de devis */
  const [quoteFormOpen, setQuoteFormOpen] = useState(false);

  /* Photo de profil agrandie (clic sur l'image du menu latéral) */
  const [photoOpen, setPhotoOpen] = useState(false);

  const goTab = (id) => {
    navigate({ hash: `#${id}` }, { replace: true });

    /* Sur téléphone, descendre jusqu'au contenu */
    if (window.matchMedia("(max-width: 900px)").matches) {
      window.setTimeout(() => {
        contentRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 30);
    }
  };

  const startQuote = () => {
    setQuoteFormOpen(true);
    goTab("commandes");
  };

  /*
   * Déconnexion : on navigue vers l'accueil AVANT de déconnecter.
   * Sinon la route protégée voit "user = null" et redirige vers /connexion.
   */
  const loggingOutRef = useRef(false);

  const handleLogout = async () => {
    if (loggingOutRef.current) return;
    loggingOutRef.current = true;

    navigate("/", { replace: true });

    try {
      await logout();
    } catch (error) {
      console.error("Échec de la déconnexion :", error);
      window.alert(t("auth.errors.generic"));
    } finally {
      loggingOutRef.current = false;
    }
  };

  /*
   * Protection temporaire pendant la migration Firebase.
   *
   * La suppression définitive nécessitera :
   * - une réauthentification éventuelle ;
   * - la suppression du document Firestore ;
   * - la suppression du compte Firebase Authentication ;
   * - une gestion correcte des erreurs.
   */
  const handleDelete = () => {
    window.alert(
      t("profilePage.settings.deleteUnavailable", {
        defaultValue:
          "La suppression du compte sera disponible après la configuration de Firebase.",
      })
    );
  };

  const memberSince = formatDate(
    user.createdAt,
    i18n.resolvedLanguage || "fr"
  );

  /* Les entreprises voient le libellé « devis » */
  const tabLabel = (id) =>
    id === "commandes" && isCompany
      ? t("profilePage.tabs.quotes")
      : t(`profilePage.tabs.${TAB_LABELS[id]}`);

  return (
    <div className="pf">
      {/* Bandeau supérieur (sans titre) : garde la navbar lisible */}
      <section className="pf-hero pf-hero-slim" aria-hidden="true" />

      <div className="container pf-layout">
        {/* Menu latéral */}
        <aside className="pf-side">
          <div className="pf-user">
            <span className="pf-avatar-wrap">
              {user.photo ? (
                <span
                  className="pf-avatar"
                  role="button"
                  tabIndex={0}
                  style={{ cursor: "pointer" }}
                  aria-label={t("profilePage.profile.photo.view")}
                  onClick={() => setPhotoOpen(true)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setPhotoOpen(true);
                    }
                  }}
                >
                  <img src={user.photo} alt="" />
                </span>
              ) : (
                <span className="pf-avatar" aria-hidden="true">
                  {getInitials(user.name, user.email)}
                </span>
              )}

              {photoOpen && user.photo && (
                <PhotoViewer
                  src={user.photo}
                  label={t("profilePage.profile.photo.view")}
                  closeLabel={t("profilePage.profile.photo.close")}
                  onClose={() => setPhotoOpen(false)}
                />
              )}

              {/* Point vert : le compte est connecté */}
              <span className="pf-avatar-dot" aria-hidden="true" />
            </span>

            <strong>{user.name || user.email}</strong>

            <span className="pf-user-email">
              {user.email}
            </span>

            <span className="pf-badge">
              {t(`audiences.${user.type}`)}
            </span>

            <small>
              {t("profilePage.memberSince", {
                date: memberSince,
              })}
            </small>
          </div>

          <nav
            className="pf-menu"
            aria-label={t("profilePage.navAria")}
          >
            {TABS.map((id) => (
              <button
                key={id}
                type="button"
                className={`pf-menu-item${
                  tab === id ? " is-active" : ""
                }`}
                aria-current={tab === id ? "page" : undefined}
                onClick={() => goTab(id)}
              >
                <TabIcon name={id} />
                <span>{tabLabel(id)}</span>
              </button>
            ))}
          </nav>

          <button
            type="button"
            className="pf-menu-item is-danger"
            onClick={handleLogout}
          >
            <TabIcon name="logout" />
            <span>{t("profile.logout")}</span>
          </button>
        </aside>

        {/* Contenu de la section choisie */}
        <div className="pf-content" ref={contentRef}>
          {tab === "apercu" && (
            <OverviewTab
              user={user}
              goTab={goTab}
              startQuote={startQuote}
            />
          )}

          {tab === "profil" && (
            <InfoTab
              user={user}
              updateProfile={updateProfile}
            />
          )}

          {tab === "projet" && (
            <SolarTab
              user={user}
              updateProfile={updateProfile}
              startQuote={startQuote}
            />
          )}

          {tab === "commandes" && (
            <QuotesTab
              user={user}
              updateProfile={updateProfile}
              formOpen={quoteFormOpen}
              setFormOpen={setQuoteFormOpen}
            />
          )}

          {tab === "adresses" && (
            <AddressesTab
              user={user}
              updateProfile={updateProfile}
            />
          )}

          {tab === "notifications" && (
            <NotificationsTab
              user={user}
              updateProfile={updateProfile}
              goTab={goTab}
            />
          )}

          {tab === "securite" && (
            <SecurityTab
              user={user}
              updateProfile={updateProfile}
            />
          )}

          {tab === "parametres" && (
            <SettingsTab
              user={user}
              updateProfile={updateProfile}
              onLogout={handleLogout}
              onDelete={handleDelete}
            />
          )}
        </div>
      </div>
    </div>
  );
}