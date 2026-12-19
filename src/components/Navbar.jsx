import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { useAuth } from "../context/useAuth";

import {
  audienceContent,
  audiences,
  menus,
} from "../data/data";
import { toPath } from "../utils/links";
import { DEFAULT_NOTIFICATIONS } from "./profile/profileUtils";
import {
  notificationsEnabled,
  readInbox,
  timeAgo,
} from "../utils/notifications";
import LogoSvg from "./LogoSvg";

import sunethLogo from "../assets/sunethlogo.png";

/* Initiales affichées quand il n'y a pas de photo */
function getInitials(name, email) {
  const source = (name || email || "?").trim();

  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

/* Langues proposées dans le menu */
const LANGUAGES = [
  { code: "en", label: "EN" },
  { code: "fr", label: "FR" },
  { code: "es", label: "ES" },
];

/* Même clé que dans src/i18n.js */
const LANGUAGE_KEY = "suneth-lang";

/* Dernier état de connexion connu : sert seulement à l'affichage,
   le temps que Firebase vérifie la session (jamais à la sécurité) */
const SESSION_HINT_KEY = "suneth-session-hint";

function readSessionHint() {
  try {
    return window.localStorage.getItem(SESSION_HINT_KEY) === "in"
      ? "in"
      : "out";
  } catch {
    return "out";
  }
}

/* Page du bouton « Éolien & IA » */
const WIND_AI_PATH = "/eolien-ia";

/* Filtres de la cloche (onglets du menu des notifications) */
const NOTIF_FILTERS = ["all", "unread", "orders", "quotes"];

function matchesNotifFilter(item, filter) {
  if (filter === "unread") return !item.read;
  if (filter === "orders") return item.type === "orderCreated";
  if (filter === "quotes") return item.type === "quoteCreated";

  return true;
}

/* Sections de l'accueil */
const NAV_SECTIONS = [
  "accueil",
  "solutions",
  "produits",
  "a-propos",
  "contact",
];

export default function Navbar({
  menuOpen,
  setMenuOpen,
  cartOpen,
  setCartOpen,
  closeMenus,
  audience,
  setAudience,
  navPhase,
  scrolled,
  itemCount,
  loading = false,
  onRequireAuth,
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [visibleSection, setVisibleSection] = useState("accueil");
  const [notifBusy, setNotifBusy] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState("all");

  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || "en";

  const { user: profile, authUser, ready, logout, updateProfile } =
    useAuth();

  /* « Connecté » = la session Firebase existe. On n'attend pas la fin du
     chargement du profil Firestore (plus lent) pour afficher panier et menu. */
  const user = profile ?? authUser;

  /* Interrupteur « Notifications » du menu profil : enregistré dans le profil
     (notifications.inapp). Coupé = plus aucune nouvelle notification dans la cloche. */
  const notificationsOn = notificationsEnabled(profile);

  async function toggleNotifications() {
    if (!profile || notifBusy) return;

    setNotifBusy(true);

    try {
      await updateProfile({
        notifications: {
          ...DEFAULT_NOTIFICATIONS,
          ...profile.notifications,
          inapp: !notificationsOn,
        },
      });
    } catch (error) {
      console.warn("Réglage des notifications non enregistré :", error);
    } finally {
      setNotifBusy(false);
    }
  }

  /* Cloche : notifications enregistrées dans le profil */
  const inbox = readInbox(profile);
  const unreadCount = inbox.filter((item) => !item.read).length;
  const visibleInbox = inbox.filter((item) =>
    matchesNotifFilter(item, notifFilter)
  );

  /* Fermée d'office si le panier s'ouvre ou si on se déconnecte */

  /* Type du compte (« particuliers » ou « entreprises »), connu dès que
     le profil est chargé */
  const accountType = audiences[profile?.type] ? profile.type : null;

  /* À la connexion (ou au changement de type de compte), le sélecteur
     passe directement sur le type du compte. Ensuite la personne reste
     libre de visiter l'autre clientèle. */
  const setAudienceRef = useRef(setAudience);
  setAudienceRef.current = setAudience;

  useEffect(() => {
    if (accountType) setAudienceRef.current(accountType);
  }, [accountType]);

  /* Au rechargement, la session Firebase est vérifiée en quelques instants.
     Pendant ce temps, on affiche ce qui était affiché la dernière fois :
     boutons visiteur, ou pastille de chargement si on était connecté. */
  const [sessionHint] = useState(readSessionHint);
  const showGuest = user ? false : ready ? true : sessionHint !== "in";
  const showSessionLoading = !ready && !user && sessionHint === "in";

  /* Cloche ouverte : fermée d'office si le panier s'ouvre */
  const notifShown = notifOpen && !cartOpen && (Boolean(user) || showGuest);

  useEffect(() => {
    if (!ready) return;

    try {
      window.localStorage.setItem(
        SESSION_HINT_KEY,
        user ? "in" : "out"
      );
    } catch {
      /* Facultatif : le stockage peut être bloqué */
    }
  }, [ready, user]);

  const navigate = useNavigate();
  const location = useLocation();

  /* Sur la page Éolien & IA, le choix Particuliers / Entreprises
     n'a aucun effet : on masque le sélecteur (voir App.css) */
  const isWindPage =
    location.pathname === WIND_AI_PATH ||
    location.pathname.startsWith(`${WIND_AI_PATH}/`);

  const profileRef = useRef(null);
  const profileButtonRef = useRef(null);
  const notifRef = useRef(null);
  const notifButtonRef = useRef(null);

  const content = audienceContent[audience];

  /* Panier et demande de devis : visibles aussi pour les visiteurs.
     Sans connexion, le devis et la commande ouvrent une fenêtre qui
     propose de se connecter ou de créer un compte. */
  /* Compte connecté : le TYPE du compte décide (particulier = achat en ligne,
     entreprise = devis), quel que soit le mode affiché.
     Visiteur : le mode affiché décide. */
  const canBuy = accountType
    ? accountType === "particuliers"
    : content.sellOnline;

  /* Déconnecté : le panier est toujours visible.
     Connecté : voir la règle canBuy ci-dessus. */
  const showCart = showGuest || (Boolean(user) && (canBuy || itemCount > 0));

  const navCta = t(`navCta.${audience}`, {
    defaultValue: content.navCta,
  });

  /* Suit la section affichée sur la page d'accueil */
  useEffect(() => {
    if (location.pathname !== "/") return undefined;

    function updateSection() {
      const line = window.innerHeight * 0.4;
      let current = "accueil";

      NAV_SECTIONS.forEach((id) => {
        const section = document.getElementById(id);

        if (
          section &&
          section.getBoundingClientRect().top <= line
        ) {
          current = id;
        }
      });

      setVisibleSection(current);
    }

    updateSection();

    window.addEventListener("scroll", updateSection, {
      passive: true,
    });
    window.addEventListener("resize", updateSection);

    return () => {
      window.removeEventListener("scroll", updateSection);
      window.removeEventListener("resize", updateSection);
    };
  }, [location.pathname, audience]);

  const activeSection =
    location.pathname === "/" ? visibleSection : null;

  /* Ferme le menu profil au clic extérieur ou avec Échap */
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }

      if (
        notifRef.current &&
        !notifRef.current.contains(event.target)
      ) {
        setNotifOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key !== "Escape") return;

      if (notifOpen) {
        setNotifOpen(false);
        notifButtonRef.current?.focus();
      }

      if (profileOpen) {
        setProfileOpen(false);
        profileButtonRef.current?.focus();
      }

      if (menuOpen) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleClickOutside
      );
      document.removeEventListener("keydown", handleEscape);
    };
  }, [profileOpen, notifOpen, menuOpen, setMenuOpen]);

  /* Menu hamburger ouvert puis fenêtre agrandie : on le referme,
     sinon la navbar garde son style « menu ouvert » sur grand écran */
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1241px)");

    function closeOnDesktop(event) {
      if (event.matches) setMenuOpen(false);
    }

    desktop.addEventListener("change", closeOnDesktop);

    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [setMenuOpen]);

  /* Mémorise la langue choisie */
  useEffect(() => {
    document.documentElement.lang = language;

    try {
      window.localStorage.setItem(LANGUAGE_KEY, language);
    } catch {
      /* Le choix reste valable jusqu'au rechargement */
    }
  }, [language]);

  /* Coupe les animations pendant un redimensionnement */
  useEffect(() => {
    let timer;

    function pauseTransitions() {
      document.documentElement.classList.add("is-resizing");

      window.clearTimeout(timer);

      timer = window.setTimeout(() => {
        document.documentElement.classList.remove("is-resizing");
      }, 200);
    }

    window.addEventListener("resize", pauseTransitions);

    return () => {
      window.removeEventListener("resize", pauseTransitions);
      window.clearTimeout(timer);
      document.documentElement.classList.remove("is-resizing");
    };
  }, []);

  /* Sélecteur de langue */
  function languageSwitch(extraClass = "") {
    return (
      <div
        className={`profile-lang ${extraClass}`}
        role="group"
        aria-label={t("profile.languageAria")}
        style={{
          "--lang-index": Math.max(
            0,
            LANGUAGES.findIndex(
              (item) => item.code === language
            )
          ),
        }}
      >
        <span
          className="profile-lang-thumb"
          aria-hidden="true"
        />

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
    );
  }

  /* On retourne à l'accueil AVANT de déconnecter : sinon la page
     protégée (profil, devis) voit « plus connecté », se vide et
     redirige vers /connexion pendant un instant (le pied de page
     remonte et défile). */
  async function handleLogout() {
    setProfileOpen(false);
    setNotifOpen(false);
    closeMenus();
    navigate("/", { replace: true });

    try {
      await logout();
    } catch (error) {
      console.error("Échec de la déconnexion :", error);
      window.alert(t("auth.errors.generic"));
    }
  }

  /* Enregistre la liste des notifications (échec sans gravité) */
  async function saveInbox(next) {
    if (!profile) return;

    try {
      await updateProfile({ inbox: next });
    } catch (error) {
      console.warn("Notifications non enregistrées :", error);
    }
  }

  function markAllRead() {
    if (unreadCount === 0) return;

    saveInbox(inbox.map((item) => ({ ...item, read: true })));
  }

  function clearInbox() {
    if (inbox.length === 0) return;

    saveInbox([]);
  }

  function openNotification(item) {
    setNotifOpen(false);

    if (!item.read) {
      saveInbox(
        inbox.map((entry) =>
          entry.id === item.id ? { ...entry, read: true } : entry
        )
      );
    }
  }

  function closeNotifications() {
    setNotifOpen(false);
    notifButtonRef.current?.focus();
  }

  /* Visiteur : demande de connexion (fenêtre au centre de l'écran) */
  function requireAuth(event, reason, to) {
    event.preventDefault();

    closeMenus();
    setProfileOpen(false);
    setNotifOpen(false);
    setCartOpen(false);

    if (onRequireAuth) {
      onRequireAuth({ reason, to });
    } else {
      navigate("/connexion", { state: { from: to } });
    }
  }

  function toggleMobileMenu() {
    setCartOpen(false);
    setProfileOpen(false);
    setNotifOpen(false);
    setMenuOpen((current) => !current);
  }

  return (
    <header
      className={`
        header
        ${scrolled ? "is-scrolled" : ""}
        ${navPhase === "leaving" ? "is-leaving" : ""}
        ${navPhase === "returning" ? "is-returning" : ""}
        ${loading ? "is-nav-skeleton" : ""}
        ${menuOpen ? "is-menu-open" : ""}
        ${isWindPage ? "is-wind-page" : ""}
      `}
      aria-busy={loading}
    >
      <div className="container nav">
        {/* Menu mobile */}
        <button
          className="menu-toggle"
          type="button"
          aria-label={
            menuOpen ? t("nav.closeMenu") : t("nav.openMenu")
          }
          aria-expanded={menuOpen}
          aria-controls="menu-principal"
          onClick={toggleMobileMenu}
        >
          <svg
            className="menu-toggle-icon"
            viewBox="0 -0.5 25 25"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <line className="menu-bar menu-bar-top" x1="5.5" y1="8.5" x2="19.5" y2="8.5" />
            <line className="menu-bar menu-bar-mid" x1="5.5" y1="12.5" x2="17.5" y2="12.5" />
            <line className="menu-bar menu-bar-bot" x1="5.5" y1="16.5" x2="12.5" y2="16.5" />
          </svg>
        </button>

        {/* Logo */}
        <Link
          className="logo"
          to="/#accueil"
          aria-label={t("nav.logoAria")}
          onClick={closeMenus}
        >
          <span className="logo-full">
            <span className="logo-icon">
              <img src={sunethLogo} alt="" />
            </span>
            <span className="logo-text">Suneth</span>
            <span className="logo-dot">.</span>
          </span>

          <span className="logo-compact" aria-hidden="true">
            <LogoSvg />
          </span>
        </Link>

        {/* Sélecteur de clientèle */}
        <div
          className="audience-switch"
          role="group"
          aria-label={t("nav.clientType")}
          style={{
            "--audience-index": Math.max(
              0,
              Object.keys(audiences).indexOf(audience)
            ),
            "--audience-count": Object.keys(audiences).length,
          }}
        >
          <span
            className="audience-switch-thumb"
            aria-hidden="true"
          />

          {Object.entries(audiences).map(([key, item]) => (
            <button
              key={key}
              type="button"
              className={audience === key ? "active" : ""}
              aria-pressed={audience === key}
              onClick={() => setAudience(key)}
            >
              {t(`audiences.${key}`, {
                defaultValue: item.label,
              })}
            </button>
          ))}
        </div>

        {/* Navigation principale */}
        <nav
          id="menu-principal"
          className={`nav-links ${menuOpen ? "open" : ""}`}
          aria-label={t("nav.mainNav")}
        >
          <Link
            to="/#accueil"
            className={activeSection === "accueil" ? "active" : ""}
            onClick={closeMenus}
          >
            {t("nav.home")}
          </Link>

          <NavLink to="/services" onClick={closeMenus}>
            {t("nav.services")}
          </NavLink>

          {/* « Produits » n'est plus dans la navbar */}
          {menus
            .filter((menu) => menu.id !== "produits")
            .map((menu) => (
            <Link
              key={menu.id}
              to={toPath(menu.href)}
              className={
                activeSection === menu.id ? "active" : ""
              }
              onClick={closeMenus}
            >
              {t(`menus.${menu.id}`, {
                defaultValue: menu.label,
              })}
            </Link>
          ))}

          <Link
            to="/#a-propos"
            className={activeSection === "a-propos" ? "active" : ""}
            onClick={closeMenus}
          >
            {t("nav.about")}
          </Link>

          <Link
            to="/#contact"
            className={activeSection === "contact" ? "active" : ""}
            onClick={closeMenus}
          >
            {t("nav.contact")}
          </Link>

          {/* Bouton « Éolien & IA » : fond bleu marine, liseré tricolore animé */}
          <Link
            className="nav-wind"
            to={WIND_AI_PATH}
            onClick={closeMenus}
          >
            <span>{t("nav.windAi")}</span>
          </Link>

          {showGuest && (
            <>
              <Link
                className="menu-auth"
                to="/connexion"
                onClick={closeMenus}
              >
                {t("profile.login")}
              </Link>

              <Link
                className="menu-auth"
                to="/inscription"
                onClick={closeMenus}
              >
                {t("profile.signup")}
              </Link>
            </>
          )}

          {showGuest && (
            <div className="menu-lang">
              {languageSwitch()}
            </div>
          )}

          {user && (
            <Link
              className="menu-cta"
              to="/devis"
              onClick={closeMenus}
            >
              {navCta}
            </Link>
          )}

          {showGuest && (
            <Link
              className="menu-cta"
              to="/devis"
              onClick={(event) => requireAuth(event, "quote", "/devis")}
            >
              {navCta}
            </Link>
          )}
        </nav>

        {/* Actions */}
        <div className="nav-actions">
          {/* Cloche : notifications (visible aussi déconnecté) */}
          {(user || showGuest) && (
            <div className="notif-wrapper" ref={notifRef}>
              <button
                ref={notifButtonRef}
                type="button"
                className="cart-button notif-button"
                aria-label={
                  unreadCount > 0
                    ? t("notif.ariaUnread", { count: unreadCount })
                    : t("notif.aria")
                }
                aria-expanded={notifShown}
                aria-controls="notif-menu"
                onClick={() => {
                  closeMenus();
                  setCartOpen(false);
                  setProfileOpen(false);
                  setNotifOpen((current) => !current);
                }}
              >
                <svg
                  className="cart-button-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" />
                  <path d="M10 20a2 2 0 0 0 4 0" />
                </svg>

                {unreadCount > 0 && (
                  <span className="cart-button-count" aria-hidden="true">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              <div
                className={`notif-menu ${notifShown ? "is-open" : ""}`}
                id="notif-menu"
                role="region"
                aria-label={t("notif.title")}
              >
                <div className="notif-top">
                  <h2>{t("notif.title")}</h2>

                  <button
                    type="button"
                    className="notif-close"
                    aria-label={t("notif.close")}
                    onClick={closeNotifications}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                </div>

                {/* Onglets : tout, non lues, commandes, devis */}
                <div
                  className="notif-tabs"
                  role="group"
                  aria-label={t("notif.filtersAria")}
                  style={{
                    "--tab-index": Math.max(
                      0,
                      NOTIF_FILTERS.indexOf(notifFilter)
                    ),
                    "--tab-count": NOTIF_FILTERS.length,
                  }}
                >
                  <span className="notif-tabs-thumb" aria-hidden="true" />

                  {NOTIF_FILTERS.map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      className={notifFilter === filter ? "active" : ""}
                      aria-pressed={notifFilter === filter}
                      onClick={() => setNotifFilter(filter)}
                    >
                      {t(`notif.filters.${filter}`)}
                    </button>
                  ))}
                </div>

                {visibleInbox.length === 0 ? (
                  <div className="notif-empty">
                    <span className="notif-empty-icon" aria-hidden="true">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" />
                        <path d="M10 20a2 2 0 0 0 4 0" />
                      </svg>
                    </span>

                    <strong>
                      {inbox.length === 0
                        ? t("notif.emptyTitle")
                        : t("notif.emptyFilterTitle")}
                    </strong>
                    <p>
                      {inbox.length === 0
                        ? t("notif.emptyText")
                        : t("notif.emptyFilterText")}
                    </p>
                  </div>
                ) : (
                  <ul className="notif-list">
                    {visibleInbox.map((item) => (
                      <li key={item.id}>
                        <Link
                          className={`notif-item ${
                            item.read ? "" : "is-unread"
                          }`}
                          to={item.to || "/profil"}
                          onClick={() => openNotification(item)}
                        >
                          {!item.read && (
                            <span
                              className="notif-dot"
                              role="img"
                              aria-label={t("notif.unread")}
                            />
                          )}

                          <span className="notif-icon" aria-hidden="true">
                            {item.type === "orderCreated" ? (
                              <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
                                <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
                              </svg>
                            ) : (
                              <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M7 3h7l5 5v13H7V3Z" />
                                <path d="M14 3v5h5M10 13h6M10 17h6" />
                              </svg>
                            )}
                          </span>

                          <span className="notif-body">
                            <span className="notif-meta">
                              <span className="notif-kind">
                                {t(`notif.types.${item.type}.title`)}
                              </span>
                              <span className="notif-time">
                                {timeAgo(item.at, language)}
                              </span>
                            </span>

                            <span className="notif-text">
                              {t(
                                `notif.types.${item.type}.text`,
                                item.params
                              )}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="notif-foot">
                  <button
                    type="button"
                    className="notif-link"
                    onClick={markAllRead}
                    disabled={unreadCount === 0}
                  >
                    {t("notif.markAll")}
                  </button>

                  <button
                    type="button"
                    className="notif-link"
                    onClick={clearInbox}
                    disabled={inbox.length === 0}
                  >
                    {t("notif.clearAll")}
                  </button>

                  <Link
                    className="notif-link"
                    to="/profil#notifications"
                    onClick={() => setNotifOpen(false)}
                  >
                    {t("notif.manage")}
                  </Link>
                </div>
              </div>
            </div>
          )}

          {showCart && (
            <button
              className="cart-button"
              type="button"
              onClick={() => {
                closeMenus();
                setProfileOpen(false);
                setNotifOpen(false);
                setCartOpen(!cartOpen);
              }}
              aria-label={t("nav.cartAria", {
                count: itemCount,
              })}
              aria-expanded={cartOpen}
              aria-haspopup="dialog"
              aria-controls="panier"
            >
              <svg
                className="cart-button-icon"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M2 1C1.44772 1 1 1.44772 1 2C1 2.55228 1.44772 3 2 3H3.21922L6.78345 17.2569C5.73276 17.7236 5 18.7762 5 20C5 21.6569 6.34315 23 8 23C9.65685 23 11 21.6569 11 20C11 19.6494 10.9398 19.3128 10.8293 19H15.1707C15.0602 19.3128 15 19.6494 15 20C15 21.6569 16.3431 23 18 23C19.6569 23 21 21.6569 21 20C21 18.3431 19.6569 17 18 17H8.78078L8.28078 15H18C20.0642 15 21.3019 13.6959 21.9887 12.2559C22.6599 10.8487 22.8935 9.16692 22.975 7.94368C23.0884 6.24014 21.6803 5 20.1211 5H5.78078L5.15951 2.51493C4.93692 1.62459 4.13696 1 3.21922 1H2ZM18 13H7.78078L6.28078 7H20.1211C20.6742 7 21.0063 7.40675 20.9794 7.81078C20.9034 8.9522 20.6906 10.3318 20.1836 11.3949C19.6922 12.4251 19.0201 13 18 13ZM18 20.9938C17.4511 20.9938 17.0062 20.5489 17.0062 20C17.0062 19.4511 17.4511 19.0062 18 19.0062C18.5489 19.0062 18.9938 19.4511 18.9938 20C18.9938 20.5489 18.5489 20.9938 18 20.9938ZM7.00617 20C7.00617 20.5489 7.45112 20.9938 8 20.9938C8.54888 20.9938 8.99383 20.5489 8.99383 20C8.99383 19.4511 8.54888 19.0062 8 19.0062C7.45112 19.0062 7.00617 19.4511 7.00617 20Z"
                  fill="currentColor"
                />
              </svg>

              {itemCount > 0 && (
                <span className="cart-button-count">
                  {itemCount}
                </span>
              )}
            </button>
          )}

          {user && (
            <Link
              className="button button-black nav-cta"
              to="/devis"
              onClick={() => {
                closeMenus();
                setProfileOpen(false);
              }}
            >
              {navCta}
            </Link>
          )}

          {showGuest && (
            <Link
              className="button button-black nav-cta"
              to="/devis"
              onClick={(event) => requireAuth(event, "quote", "/devis")}
            >
              {navCta}
            </Link>
          )}

          {/* Vérification de la session : pastille de chargement */}
          {showSessionLoading && (
            <>
              {(canBuy || itemCount > 0) && (
                <span
                  className="nav-session-loading nav-session-cart"
                  aria-hidden="true"
                />
              )}

              <span
                className="nav-cta nav-session-loading nav-session-cta"
                aria-hidden="true"
              />

              <span className="nav-session-loading" aria-hidden="true" />
            </>
          )}

          {/* Actions des visiteurs */}
          {showGuest && (
            <div className="nav-auth">
              <Link
                className="nav-auth-button nav-auth-light"
                to="/connexion"
                onClick={closeMenus}
              >
                {t("profile.login")}
              </Link>

              <Link
                className="nav-auth-button"
                to="/inscription"
                onClick={closeMenus}
              >
                {t("profile.signup")}
              </Link>
            </div>
          )}

          {/* Menu du profil connecté */}
          {user && (
            <div className="profile-menu-wrapper" ref={profileRef}>
              <button
                ref={profileButtonRef}
                type="button"
                className="profile-button"
                aria-label={t("nav.profileMenu")}
                aria-expanded={profileOpen}
                aria-controls="profile-menu"
                onClick={() => {
                  closeMenus();
                  setCartOpen(false);
                  setNotifOpen(false);
                  setProfileOpen((current) => !current);
                }}
              >
                {user.photo ? (
                  <img src={user.photo} alt="" />
                ) : (
                  <span
                    className="profile-initials"
                    aria-hidden="true"
                  >
                    {getInitials(user.name, user.email)}
                  </span>
                )}
              </button>

              {/* Point vert : le compte est connecté */}
              <span className="profile-status" aria-hidden="true" />

              <div
                className={`profile-menu ${
                  profileOpen ? "is-open" : ""
                }`}
                id="profile-menu"
                aria-hidden={!profileOpen}
              >
                <div className="profile-menu-header">
                  {user.photo ? (
                    <img src={user.photo} alt="" />
                  ) : (
                    <div
                      className="profile-menu-initials"
                      aria-hidden="true"
                    >
                      {getInitials(user.name, user.email)}
                    </div>
                  )}

                  <div>
                    <div className="profile-menu-namerow">
                      <strong>{user.name || user.email}</strong>

                      {accountType && (
                        <b
                          className={`profile-type-badge is-${accountType}`}
                        >
                          {t(`audiences.${accountType}`)}
                        </b>
                      )}
                    </div>
                    <span>{user.email}</span>
                  </div>
                </div>

                <div className="profile-menu-group">
                  <p className="profile-menu-title">
                    {t("profile.mySpace")}
                  </p>

                  <Link
                    to="/profil"
                    onClick={() => setProfileOpen(false)}
                  >
                    <svg
                      className="profile-menu-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="8" r="4" />
                      <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
                    </svg>
                    {t("profile.myProfile")}
                  </Link>

                  {/* Compte entreprise : pas de commande en ligne, on affiche « Mes devis » */}
                  {accountType === "entreprises" ? (
                    <Link
                      to="/profil#commandes"
                      onClick={() => setProfileOpen(false)}
                    >
                      <svg
                        className="profile-menu-icon"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M7 3h7l5 5v13H7V3Z" />
                        <path d="M14 3v5h5M10 13h6M10 17h6" />
                      </svg>
                      {t("profile.myQuotes")}
                    </Link>
                  ) : (
                    <Link
                      to="/profil#commandes"
                      onClick={() => setProfileOpen(false)}
                    >
                      <svg
                        className="profile-menu-icon"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
                        <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
                        <path d="m8 5.25 8 4.5" />
                      </svg>
                      {t("profile.myOrders")}
                    </Link>
                  )}

                  <Link
                    to="/profil#parametres"
                    onClick={() => setProfileOpen(false)}
                  >
                    <svg
                      className="profile-menu-icon"
                      viewBox="0 0 1024 1024"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M600.704 64a32 32 0 0 1 30.464 22.208l35.2 109.376c14.784 7.232 28.928 15.36 42.432 24.512l112.384-24.192a32 32 0 0 1 34.432 15.36L944.32 364.8a32 32 0 0 1-4.032 37.504l-77.12 85.12a357.12 357.12 0 0 1 0 49.024l77.12 85.248a32 32 0 0 1 4.032 37.504l-88.704 153.6a32 32 0 0 1-34.432 15.296L708.8 803.904c-13.44 9.088-27.648 17.28-42.368 24.512l-35.264 109.376A32 32 0 0 1 600.704 960H423.296a32 32 0 0 1-30.464-22.208L357.696 828.48a351.616 351.616 0 0 1-42.56-24.64l-112.32 24.256a32 32 0 0 1-34.432-15.36L79.68 659.2a32 32 0 0 1 4.032-37.504l77.12-85.248a357.12 357.12 0 0 1 0-48.896l-77.12-85.248A32 32 0 0 1 79.68 364.8l88.704-153.6a32 32 0 0 1 34.432-15.296l112.32 24.256c13.568-9.152 27.776-17.408 42.56-24.64l35.2-109.312A32 32 0 0 1 423.232 64H600.64zm-23.424 64H446.72l-36.352 113.088-24.512 11.968a294.113 294.113 0 0 0-34.816 20.096l-22.656 15.36-116.224-25.088-65.28 113.152 79.68 88.192-1.92 27.136a293.12 293.12 0 0 0 0 40.192l1.92 27.136-79.808 88.192 65.344 113.152 116.224-25.024 22.656 15.296a294.113 294.113 0 0 0 34.816 20.096l24.512 11.968L446.72 896h130.688l36.48-113.152 24.448-11.904a288.282 288.282 0 0 0 34.752-20.096l22.592-15.296 116.288 25.024 65.28-113.152-79.744-88.192 1.92-27.136a293.12 293.12 0 0 0 0-40.256l-1.92-27.136 79.808-88.128-65.344-113.152-116.288 24.96-22.592-15.232a287.616 287.616 0 0 0-34.752-20.096l-24.448-11.904L577.344 128zM512 320a192 192 0 1 1 0 384 192 192 0 0 1 0-384zm0 64a128 128 0 1 0 0 256 128 128 0 0 0 0-256z" />
                    </svg>
                    {t("profile.settings")}
                  </Link>
                </div>

                <div className="profile-menu-group">
                  <p className="profile-menu-title">
                    {t("profile.language")}
                  </p>

                  {languageSwitch()}
                </div>

                <div className="profile-menu-group">
                  <p className="profile-menu-title">
                    {t("profile.preferences")}
                  </p>

                  <button
                    type="button"
                    className="profile-switch"
                    role="switch"
                    aria-checked={notificationsOn}
                    aria-busy={notifBusy}
                    disabled={!profile || notifBusy}
                    onClick={toggleNotifications}
                  >
                    <span className="profile-switch-label">
                      <svg
                        className="profile-menu-icon"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" />
                        <path d="M10 20a2 2 0 0 0 4 0" />
                      </svg>
                      {t("profile.notifications")}
                    </span>

                    <span
                      className="profile-switch-track"
                      aria-hidden="true"
                    />
                  </button>

                  <Link
                    to="/#contact"
                    onClick={() => setProfileOpen(false)}
                  >
                    <svg
                      className="profile-menu-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="9" />
                      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01" />
                    </svg>
                    {t("profile.help")}
                  </Link>
                </div>

                <div className="profile-menu-footer">
                  <button
                    type="button"
                    className="profile-menu-logout"
                    onClick={handleLogout}
                  >
                    <svg
                      className="profile-menu-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <path d="m16 17 5-5-5-5M21 12H9" />
                    </svg>
                    {t("profile.logout")}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Fond sombre derrière le menu mobile */}
      <div
        className={`menu-backdrop ${menuOpen ? "is-visible" : ""}`}
        aria-hidden="true"
        onClick={closeMenus}
      />
    </header>
  );
}