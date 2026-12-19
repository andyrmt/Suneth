import {
  Suspense,
  lazy,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";

import "./App.css";

import { audienceContent, formatPrice } from "./data/data";
import { shopItems } from "./data/shopData";
import i18n from "./i18n";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Benefits from "./components/Benefits";
import ProductsSection from "./components/ProductsSection";
import About from "./components/About";
import KnowledgeSection from "./components/KnowledgeSection";
import ContactSection from "./components/ContactSection";
import Faq from "./components/Faq";
import Footer from "./components/Footer";
import CartDrawer from "./components/CartDrawer";
import AuthRequiredModal from "./components/AuthRequiredModal"; /* ← AJOUTÉ : fenêtre « connectez-vous » */
import CookieBanner from "./components/CookieBanner"; /* ← AJOUTÉ : bandeau cookies */
import VerifyEmailBanner from "./components/VerifyEmailBanner"; /* ← AJOUTÉ : rappel « vérifie ton e-mail » */
import { getConsent, useCookieConsent } from "./utils/cookieConsent";
import { deliveryFee, isPaymentMethod } from "./data/checkoutData";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/useAuth";
import { makeId, withActivity } from "./components/profile/profileUtils";
import { sendNotification } from "./utils/notifications";
import { sendOrder } from "./orderService";
import { sendContactMessage } from "./contactService";

/* Pages chargées à la demande : le premier chargement du site est plus léger.
   Elles sont ensuite préchargées en arrière-plan (voir plus bas) : quand on
   change de page, elle s'affiche tout de suite, sans écran vide. */
const pageLoaders = {
  ServicesPage: () => import("./components/pages/ServicesPage"),
  AuthPage: () => import("./components/pages/AuthPage"),
  ProfilePage: () => import("./components/pages/ProfilePage"),
  QuotePage: () => import("./components/pages/QuotePage"),
  QuoteConfirmationPage: () => import("./components/pages/QuoteConfirmationPage"),
  StartPage: () => import("./components/pages/StartPage"),
  ProductPage: () => import("./components/pages/ProductPage"),
  ProductDetailPage: () => import("./components/pages/ProductDetailPage"),
  OrderConfirmationPage: () => import("./components/pages/OrderConfirmationPage"),
  CheckoutPage: () => import("./components/pages/CheckoutPage"),
  PaymentPage: () => import("./components/pages/PaymentPage"),
  KnowledgePage: () => import("./components/pages/KnowledgePage"),
  NotFoundPage: () => import("./components/pages/NotFoundPage"),
  TermsPage: () => import("./components/pages/TermsPage"),
  PrivacyPage: () => import("./components/pages/PrivacyPage"),
  CookiePage: () => import("./components/pages/CookiePage"),
  WindAiPage: () => import("./components/pages/WindAiPage"),
  DiscoverAiPage: () => import("./components/pages/DiscoverAiPage"),
};

const ServicesPage = lazy(pageLoaders.ServicesPage);
const AuthPage = lazy(pageLoaders.AuthPage);
const ProfilePage = lazy(pageLoaders.ProfilePage);
const QuotePage = lazy(pageLoaders.QuotePage);
const QuoteConfirmationPage = lazy(pageLoaders.QuoteConfirmationPage);
const StartPage = lazy(pageLoaders.StartPage);
const ProductPage = lazy(pageLoaders.ProductPage);
const ProductDetailPage = lazy(pageLoaders.ProductDetailPage);
const OrderConfirmationPage = lazy(pageLoaders.OrderConfirmationPage);
const CheckoutPage = lazy(pageLoaders.CheckoutPage);
const PaymentPage = lazy(pageLoaders.PaymentPage);
const KnowledgePage = lazy(pageLoaders.KnowledgePage);
const NotFoundPage = lazy(pageLoaders.NotFoundPage);
const TermsPage = lazy(pageLoaders.TermsPage);
const PrivacyPage = lazy(pageLoaders.PrivacyPage);
const CookiePage = lazy(pageLoaders.CookiePage);
const WindAiPage = lazy(pageLoaders.WindAiPage);
const DiscoverAiPage = lazy(pageLoaders.DiscoverAiPage);

/* Les sections qui se trouvent sur la page d'accueil */
const HOME_SECTIONS = [
  "#accueil",
  "#solutions",
  "#produits",
  "#a-propos",
  "#contact",
];

/* Pages sans navbar */
const AUTH_PATHS = ["/connexion", "/inscription"];

/* Durée du skeleton, en millisecondes */
const SKELETON_DURATION = 1200;

/* Le choix Particuliers / Entreprises est gardé en mémoire */
const AUDIENCE_KEY = "suneth-audience";

function readSavedAudience() {
  /* Mémoriser le profil est un cookie « fonctionnel » : seulement avec accord */
  if (!getConsent().functional) return "particuliers";

  try {
    const saved = window.localStorage.getItem(AUDIENCE_KEY);

    if (saved && Object.hasOwn(audienceContent, saved)) {
      return saved;
    }
  } catch {
    /* stockage bloqué par le navigateur */
  }

  return "particuliers";
}

/* Le panier est gardé dans le navigateur : il survit au rafraîchissement */
/* Un panier par compte : « suneth-cart-v2:<id du compte> ».
   Sans compte (visiteur) : « suneth-cart-v2 ».
   Les anciennes clés (« suneth-cart », « suneth-cart-owner ») sont effacées :
   elles mélangeaient les paniers de tous les comptes. */
const CART_KEY = "suneth-cart-v2";
const OLD_CART_KEYS = ["suneth-cart", "suneth-cart-owner"];

function cartKey(accountId) {
  return accountId ? `${CART_KEY}:${accountId}` : CART_KEY;
}
const MAX_ORDERS = 20;

function readSavedCart(accountId = null) {
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(cartKey(accountId))
    );

    if (!Array.isArray(parsed)) return [];

    /* On ne garde que les lignes valides (données abîmées ignorées) */
    return parsed
      .filter(
        (item) =>
          item &&
          item.id != null &&
          typeof item.name === "string" &&
          Number.isFinite(item.price) &&
          Number.isInteger(item.quantity) &&
          item.quantity > 0
      )
      .slice(0, 50);
  } catch {
    return [];
  }
}

/* Le panier est aussi enregistré dans le compte (champ « cart » du profil),
   pour le retrouver sur un autre appareil ou une autre adresse.
   On n'y garde que l'identifiant et la quantité : le nom, l'image et le prix
   sont relus dans la liste des produits (jamais d'un prix venu du navigateur). */
const MAX_CART_LINES = 50;

function serializeCart(cart) {
  return cart.slice(0, MAX_CART_LINES).map((item) => ({
    id: item.id,
    quantity: item.quantity,
  }));
}

/* Cherche un produit vendu en ligne à partir de son identifiant.
   1) les produits de l'accueil ; 2) tout le catalogue de la page Produits
   (ProductPage / fiche produit : ids 5 à 12 et suivants). */
function findSellable(id) {
  const home = (audienceContent.particuliers?.products ?? []).find(
    (item) => String(item.id) === String(id)
  );

  if (home) return home.price == null ? null : home;

  const shop = shopItems.find(
    (item) =>
      item.audience === "particuliers" && String(item.id) === String(id)
  );

  if (!shop || shop.price == null) return null;

  /* Même forme que celle ajoutée par la fiche produit */
  return {
    id: shop.id,
    name: i18n.t(shop.nameKey),
    power: shop.spec1?.value ?? "",
    price: shop.price,
    image: shop.image,
  };
}

/* Reconstruit les lignes du panier à partir des lignes enregistrées */
function hydrateCart(lines) {
  if (!Array.isArray(lines)) return [];

  return lines
    .map((line) => {
      const product = findSellable(line?.id);

      if (!product) return null;
      if (!Number.isInteger(line.quantity) || line.quantity < 1) return null;

      return { ...product, quantity: Math.min(line.quantity, 20) };
    })
    .filter(Boolean)
    .slice(0, MAX_CART_LINES);
}

/* Réunit deux paniers (même produit : quantités additionnées, max 20) */
function mergeCarts(base, extra) {
  const merged = base.map((item) => ({ ...item }));

  extra.forEach((item) => {
    const found = merged.find((line) => line.id === item.id);

    if (found) {
      found.quantity = Math.min(found.quantity + item.quantity, 20);
    } else {
      merged.push({ ...item });
    }
  });

  return merged.slice(0, 50);
}

/* Référence lisible : CMD-2026-4821 */
function makeOrderRef() {
  return `CMD-${new Date().getFullYear()}-${Math.floor(
    1000 + Math.random() * 9000
  )}`;
}

function App() {
  /* ========== États ========== */

  const { user, authUser, ready, updateProfile } = useAuth();
  const cookieConsent = useCookieConsent();

  const [menuOpen, setMenuOpen] = useState(false);
  /* Panier + compte à qui il appartient (null = visiteur) */
  const [cart, setCart] = useState(() => readSavedCart(null));
  const [cartOwner, setCartOwner] = useState(null);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState(false);
  const checkoutLock = useRef(false);
  /* Même commande réessayée après une coupure : même identifiant (pas de doublon) */
  const orderDraft = useRef(null);
  /* Informations saisies à l'étape 4, gardées jusqu'au paiement */
  const [checkoutInfo, setCheckoutInfo] = useState(null);
  /* Dernier panier connu du compte (reçu ou envoyé), en texte : évite les envois inutiles */
  const syncedCart = useRef(null);
  const [cartOpen, setCartOpen] = useState(false);
  /* Fenêtre « connectez-vous » : { reason, to } ou null */
  const [authPrompt, setAuthPrompt] = useState(null);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [audience, setAudience] = useState(readSavedAudience);
  const [cardHidden, setCardHidden] = useState(false);
  const [navPhase, setNavPhase] = useState("top");
  /* Formulaire de contact : "idle" | "sending" | "sent" | "error" */
  const [contactStatus, setContactStatus] = useState("idle");
  const contactLock = useRef(false);

  /* Précharge toutes les pages peu après l'affichage de l'accueil */
  useEffect(() => {
    const timer = setTimeout(() => {
      Object.values(pageLoaders).forEach((load) => {
        load().catch(() => {
          /* sans gravité : la page se chargera à l'ouverture */
        });
      });
    }, 800);

    return () => clearTimeout(timer);
  }, []);

  /* Une fois connecté, la fenêtre « connectez-vous » se ferme */
  useEffect(() => {
    if (user) setAuthPrompt(null);
  }, [user]);

  /* Tout le contenu du profil choisi */
  const content = audienceContent[audience];

  const location = useLocation();
  const navigate = useNavigate();
  const previousPath = useRef(location.pathname);
  /* Vrai uniquement au tout premier affichage (ou après un rechargement) */
  const firstLoad = useRef(true);
  const previousAudience = useRef(audience);

  /*
   * Même comportement de navbar sur toutes les pages.
   */
  const scrolled =
    navPhase === "scrolled" || navPhase === "leaving";

  /* ========== Skeleton de toute la page ========== */

  /* Il revient à chaque changement de page ou de profil */
  const skeletonKey = `${location.pathname}|${audience}`;
  const [readyKey, setReadyKey] = useState(null);
  const loading = readyKey !== skeletonKey;

  useEffect(() => {
    const timer = setTimeout(
      () => setReadyKey(skeletonKey),
      SKELETON_DURATION
    );

    return () => clearTimeout(timer);
  }, [skeletonKey]);

  /* ========== Mémoriser le profil ========== */

  useEffect(() => {
    try {
      if (cookieConsent.functional) {
        window.localStorage.setItem(AUDIENCE_KEY, audience);
      } else {
        window.localStorage.removeItem(AUDIENCE_KEY);
      }
    } catch {
      /* stockage bloqué : le choix reste valable jusqu'au rechargement */
    }
  }, [audience, cookieConsent.functional]);

  /* ========== Un panier par compte ========== */

  /* Le panier d'un compte n'apparaît jamais dans un autre compte :
     chaque compte a son propre panier dans le navigateur. Le panier d'un
     visiteur est repris par le compte qui se connecte. */
  const accountId = user?.id ?? authUser?.uid ?? null;

  /* Anciennes clés : effacées une fois */
  useEffect(() => {
    try {
      OLD_CART_KEYS.forEach((key) => window.localStorage.removeItem(key));
    } catch {
      /* stockage bloqué */
    }
  }, []);

  /* Connexion, changement de compte ou déconnexion */
  useEffect(() => {
    if (!ready || accountId === cartOwner) return;

    if (accountId) {
      /* Seul un panier de visiteur est repris, jamais celui d'un autre compte */
      const guest = cartOwner === null ? cart : [];

      /* Le panier du compte (Firestore) fait foi ; à défaut, celui de ce navigateur */
      const remote = Array.isArray(user?.cart) ? user.cart : null;
      const stored = remote ? hydrateCart(remote) : readSavedCart(accountId);

      syncedCart.current = remote
        ? JSON.stringify(serializeCart(stored))
        : null;

      setCart(mergeCarts(stored, guest));

      if (cartOwner === null) {
        try {
          window.localStorage.removeItem(cartKey(null));
        } catch {
          /* stockage bloqué */
        }
      }
    } else {
      syncedCart.current = null;
      setCart([]);
    }

    /* Rien de personnel ne reste d'un compte à l'autre */
    setCheckoutInfo(null);
    setCheckoutError(false);
    orderDraft.current = null;
    setCartOwner(accountId);
  }, [ready, accountId, cartOwner, cart, user]);

  /* Mémoriser le panier (sous la clé du compte à qui il appartient) */
  useEffect(() => {
    if (cartOwner !== accountId) return;

    try {
      window.localStorage.setItem(
        cartKey(cartOwner),
        JSON.stringify(cart)
      );
    } catch {
      /* stockage bloqué : le panier reste valable jusqu'au rechargement */
    }
  }, [cart, cartOwner, accountId]);

  /* Enregistre le panier dans le compte (avec un petit délai : une seule
     écriture quand on change plusieurs quantités à la suite) */
  useEffect(() => {
    if (!ready || !user || cartOwner !== accountId) return undefined;

    const lines = serializeCart(cart);
    const json = JSON.stringify(lines);

    if (json === syncedCart.current) return undefined;

    const timer = setTimeout(() => {
      updateProfile({ cart: lines })
        .then(() => {
          syncedCart.current = json;
        })
        .catch(() => {
          /* Panier gardé dans ce navigateur ; nouvel essai à la prochaine modification */
        });
    }, 800);

    return () => clearTimeout(timer);
  }, [cart, cartOwner, accountId, ready, user, updateProfile]);

  /* ========== Redirections ========== */

  /* Reste dans useEffect : au premier affichage, le routeur
     n'est pas encore prêt pendant un useLayoutEffect */
  useEffect(() => {
    const { pathname, hash } = location;

    /* Ancienne adresse "#/services" */
    if (hash.startsWith("#/")) {
      navigate(hash.slice(1), { replace: true });
      return;
    }

    /* Lien "#contact" cliqué depuis une autre page :
       on retourne à l'accueil, sur la bonne section */
    if (pathname !== "/" && HOME_SECTIONS.includes(hash)) {
      navigate(`/${hash}`, { replace: true });
    }
  }, [location, navigate]);

  /* ========== Changement de page ou de section ========== */

  /* useLayoutEffect : la position est réglée AVANT que la
     nouvelle page soit dessinée à l'écran */
  useLayoutEffect(() => {
    const { pathname, hash } = location;

    /* Une redirection va suivre : on ne fait rien */
    if (
      hash.startsWith("#/") ||
      (pathname !== "/" && HOME_SECTIONS.includes(hash))
    ) {
      return;
    }

    setMenuOpen(false);
    setOpenDropdown(null);
    setCartOpen(false);

    const pageChanged = previousPath.current !== pathname;
    previousPath.current = pathname;

    /* Premier affichage ou rechargement : on laisse le navigateur
       remettre la page là où elle était, sans remonter en haut */
    const isFirstLoad = firstLoad.current;
    firstLoad.current = false;

    /* Nouvelle page : on arrive directement, sans animation.
       Même page : on garde le défilement doux du CSS. */
    const behavior = pageChanged ? "instant" : "auto";

    /* "#accueil" = tout en haut de la page */
    const section =
      hash && hash !== "#accueil"
        ? document.getElementById(hash.slice(1))
        : null;

    if (section) {
      section.scrollIntoView({ behavior });
    } else if (
      !isFirstLoad &&
      (!hash || hash === "#accueil" || pageChanged)
    ) {
      window.scrollTo({ top: 0, behavior });
    }

    if (pageChanged) {
      /* Pas d'animation de sortie de la navbar
         quand on change de page */
      setNavPhase(window.scrollY > 60 ? "scrolled" : "top");
    }

    window.dispatchEvent(new Event("scroll"));
  }, [location]);

  /* ========== Changement de profil : retour en haut (toutes les pages) ========== */

  /* Le contenu change de hauteur : sans ce retour en haut, le navigateur
     « colle » la page en bas et on se retrouve d'un coup sur le footer */
  useLayoutEffect(() => {
    if (previousAudience.current === audience) return;

    previousAudience.current = audience;

    window.scrollTo({ top: 0, behavior: "instant" });
    window.dispatchEvent(new Event("scroll"));
  }, [audience]);

  /* ========== Carte du hero pendant le défilement ========== */

  useEffect(() => {
    function handleScroll() {
      const about = document.getElementById("a-propos");

      if (!about) return;

      setCardHidden(
        about.getBoundingClientRect().top <=
          window.innerHeight * 0.75
      );
    }

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });
    window.addEventListener("resize", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [location.pathname, audience]);

  /* ========== Animation de la navbar ========== */

  useEffect(() => {
    function handleNavScroll() {
      const isDown = window.scrollY > 60;

      setNavPhase((phase) => {
        if (isDown) {
          return "scrolled";
        }

        return phase === "scrolled" ? "leaving" : phase;
      });
    }

    handleNavScroll();

    window.addEventListener("scroll", handleNavScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleNavScroll);
    };
  }, []);

  useEffect(() => {
    if (navPhase !== "leaving") return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const timer = setTimeout(
      () => setNavPhase("returning"),
      reduceMotion ? 0 : 450
    );

    return () => clearTimeout(timer);
  }, [navPhase]);

  /* ========== Fermer les menus ========== */

  function closeMenus() {
    setMenuOpen(false);
    setOpenDropdown(null);
  }

  useEffect(() => {
    function handleKey(event) {
      if (event.key !== "Escape") return;

      setMenuOpen(false);
      setOpenDropdown(null);
      setCartOpen(false);
    }

    window.addEventListener("keydown", handleKey);

    return () => {
      window.removeEventListener("keydown", handleKey);
    };
  }, []);

  /* ========== Calculs du panier ========== */

  const itemCount = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  /* Pas de suggestions quand le profil est "Sur devis" */
  /* Qui peut commander ? Un compte connecté suit son TYPE de compte :
     particulier = oui, entreprise = non (devis), même si l'autre mode
     est affiché. Un visiteur suit le mode affiché. */
  const canBuy = user?.type
    ? user.type === "particuliers"
    : content.sellOnline;

  /* Compte particulier en mode Entreprises : on garde la boutique particuliers */
  const shopContent = content.sellOnline
    ? content
    : audienceContent.particuliers;

  const suggestions = canBuy
    ? shopContent.products.filter(
        (product) => !cart.some((item) => item.id === product.id)
      )
    : [];

  /* ========== Ouverture du panier ========== */

  useEffect(() => {
    if (!cartOpen) return;

    const previousFocus = document.activeElement;

    const background = document.querySelectorAll(
      ".site > header, .site > main, .site > footer"
    );

    const root = document.documentElement;
    const scrollbarWidth = window.innerWidth - root.clientWidth;

    root.style.setProperty(
      "--scrollbar-width",
      `${scrollbarWidth}px`
    );

    root.classList.add("no-scroll");

    background.forEach((element) => {
      element.setAttribute("inert", "");
    });

    document
      .querySelector(".cart-close")
      ?.focus({ preventScroll: true });

    return () => {
      root.classList.remove("no-scroll");
      root.style.removeProperty("--scrollbar-width");

      background.forEach((element) => {
        element.removeAttribute("inert");
      });

      previousFocus?.focus({ preventScroll: true });
    };
  }, [cartOpen]);

  /* ========== Ajouter un produit au panier ========== */

  function addToCart(product, amount = 1) {
    /* Compte entreprise : pas d'achat en ligne, on propose un devis */
    if (!canBuy) {
      setCartOpen(false);
      navigate("/devis");
      return;
    }

    /* Quantité : un entier entre 1 et 20 (page Produits) */
    const quantity = Number.isInteger(amount)
      ? Math.min(Math.max(amount, 1), 20)
      : 1;

    setCart((current) => {
      const exists = current.some(
        (item) => item.id === product.id
      );

      if (!exists) {
        return [
          ...current,
          {
            ...product,
            quantity,
          },
        ];
      }

      return current.map((item) =>
        item.id === product.id
          ? {
              ...item,
              quantity: item.quantity + quantity,
            }
          : item
      );
    });

    setCartOpen(true);
  }

  /* ========== Modifier la quantité ========== */

  function changeQuantity(id, change) {
    setCart((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              quantity: Math.max(1, item.quantity + change),
            }
          : item
      )
    );
  }

  /* ========== Supprimer un produit ========== */

  function removeFromCart(id) {
    setCart((current) =>
      current.filter((item) => item.id !== id)
    );

    document.querySelector(".cart-close")?.focus();
  }

  /* ========== Vider le panier ========== */

  function clearCart() {
    setCart([]);
    document.querySelector(".cart-close")?.focus();
  }

  /* ========== Passer à la commande : ouvre la page d'informations ========== */

  function handleCheckout() {
    if (cart.length === 0 || !ready) return;

    setCartOpen(false);

    /* Pas connecté : le panier est gardé, on propose de se connecter */
    if (!user) {
      setAuthPrompt({ reason: "checkout", to: "/commande" });
      return;
    }

    setCheckoutError(false);
    navigate("/commande");
  }

  /* ========== Valider la commande : enregistre la commande dans le profil ========== */

  function continueToPayment(info) {
    setCheckoutInfo(info);
    setCheckoutError(false);
    navigate("/commande/paiement");
  }

  async function placeOrder(paymentMethod, paymentExtra = {}) {
    const info = checkoutInfo;

    /* Un seul envoi à la fois (double clic) */
    if (checkoutLock.current || cart.length === 0 || !user || !info) return;
    /* Compte entreprise : pas d'achat en ligne (devis) */
    if (!canBuy) return;
    if (!isPaymentMethod(paymentMethod)) return;

    checkoutLock.current = true;
    setCheckoutBusy(true);
    setCheckoutError(false);

    /* Les frais sont recalculés ici : on ne reprend pas ceux de l'écran */
    const fee = deliveryFee(info.deliveryMode, total);

    /* Identifiant, référence et date restent les mêmes tant que la commande
       est identique : un réessai réécrit le même document au lieu d'en créer un autre */
    const signature = JSON.stringify([
      cart.map((item) => [item.id, item.quantity, item.price]),
      info.deliveryMode,
      paymentMethod,
    ]);

    if (orderDraft.current?.signature !== signature) {
      orderDraft.current = {
        signature,
        id: makeId(),
        ref: makeOrderRef(),
        createdAt: new Date().toISOString(),
      };
    }

    const draft = orderDraft.current;

    const order = {
      id: draft.id,
      ref: draft.ref,
      createdAt: draft.createdAt,
      status: "received",
      items: cart.map((item) => ({
        id: item.id,
        name: item.name,
        power: item.power ?? "",
        price: item.price,
        quantity: item.quantity,
      })),
      contact: {
        name: info.contact.name,
        phone: info.contact.phone,
        email: user.email,
      },
      delivery: {
        mode: info.deliveryMode,
        fee,
        address: info.address,
      },
      payment: {
        method: paymentMethod,
        /* Virement / livraison : confirmé par l'équipe.
           Carte : démonstration, rien n'est réellement prélevé. */
        status: paymentMethod === "card" ? "paid" : "pending",
        ...(paymentMethod === "card"
          ? {
              demo: true,
              /* seuls les 4 derniers chiffres sont gardés, jamais le numéro entier */
              last4: String(paymentExtra.last4 ?? "").replace(/\D/g, "").slice(-4),
            }
          : {}),
      },
      subtotal: total,
      total: total + fee,
    };

    /* « remote » : cette commande existe aussi dans la collection « orders » */
    const changes = {
      orders: [{ ...order, remote: true }, ...(user.orders || [])].slice(
        0,
        MAX_ORDERS
      ),
    };

    /* Téléphone repris dans le profil s'il était vide */
    if (!user.phone && info.contact.phone) {
      changes.phone = info.contact.phone;
    }

    /* Nouvelle adresse : ajoutée au carnet d'adresses si demandé */
    if (info.saveAddress && info.address) {
      const current = user.addresses || [];

      changes.addresses = [
        ...current,
        {
          id: makeId(),
          ...info.address,
          isDefault: current.length === 0,
        },
      ];
    }

    try {
      /* 1) Copie pour l'équipe : collection « orders » */
      await sendOrder(user.id, order);

      /* 2) Copie dans le profil (affichée dans « Mes commandes ») */
      await updateProfile(withActivity(user, "orderCreated", changes));
      orderDraft.current = null;

      /* Le panier n'est vidé qu'une fois la commande bien enregistrée */
      setCart([]);
      setCartOpen(false);
      setCheckoutInfo(null);
      navigate(`/commande/confirmation?ref=${order.ref}`, {
        state: { order },
      });

      /* Notification dans la cloche (facultative : n'empêche jamais la commande) */
      sendNotification(
        user,
        updateProfile,
        "orderCreated",
        { ref: order.ref },
        "/profil#commandes"
      );
    } catch {
      setCheckoutError(true);
    } finally {
      checkoutLock.current = false;
      setCheckoutBusy(false);
    }
  }

  /* ========== Formulaire de contact ========== */

  async function handleContact(event) {
    event.preventDefault();

    /* Un seul envoi à la fois (double clic) */
    if (contactLock.current) return;

    /* Visiteur : on propose de se connecter (le texte écrit reste dans le formulaire) */
    if (!user) {
      if (ready) {
        setAuthPrompt({
          reason: "contact",
          to: { pathname: "/", hash: "#contact" },
        });
      }
      return;
    }

    const formElement = event.currentTarget;
    const form = new FormData(formElement);

    /* Champ caché : seul un robot le remplit. On fait comme si c'était envoyé. */
    if (form.get("website")) {
      formElement.reset();
      setContactStatus("sent");
      return;
    }

    /* Le panier n'est joint que pour un achat en ligne */
    const cartSummary =
      content.sellOnline && cart.length
        ? cart
            .map((item) => `${item.quantity} x ${item.name}`)
            .join("\n") + `\nTotal indicatif : ${formatPrice(total)}`
        : "";

    const language = (document.documentElement.lang || "fr").slice(0, 2);

    contactLock.current = true;
    setContactStatus("sending");

    try {
      await sendContactMessage({
        name: String(form.get("name") || "").trim().slice(0, 120),
        email: String(form.get("email") || "").trim().slice(0, 200),
        message: String(form.get("project") || "").trim().slice(0, 2000),
        audience,
        language: ["fr", "en", "es"].includes(language) ? language : "fr",
        cart: cartSummary.slice(0, 1500),
      });

      formElement.reset();
      setContactStatus("sent");
    } catch (error) {
      console.warn("Message de contact non envoyé :", error);
      setContactStatus("error");
    } finally {
      contactLock.current = false;
    }
  }

  /* Dès que la personne retape quelque chose, le message d'état disparaît */
  function handleContactInput() {
    setContactStatus((current) =>
      current === "sent" || current === "error" ? "idle" : current
    );
  }

  /* ========== Affichage du site ========== */

  /* Pas de navbar sur les pages de connexion et d'inscription */
  const hideNavbar = AUTH_PATHS.includes(location.pathname);

  return (
    <div className="site">
      {/* Navbar identique sur toutes les pages (sauf connexion / inscription) */}
      {!hideNavbar && (
      <Navbar
          menuOpen={menuOpen}
          setMenuOpen={setMenuOpen}
          cartOpen={cartOpen}
          setCartOpen={setCartOpen}
          openDropdown={openDropdown}
          setOpenDropdown={setOpenDropdown}
          closeMenus={closeMenus}
          audience={audience}
          setAudience={setAudience}
          navPhase={navPhase}
          scrolled={scrolled}
          itemCount={itemCount}
          loading={loading}
          onRequireAuth={setAuthPrompt}
      />
      )}
      <main
        className={loading ? "is-skeleton" : undefined}
        aria-busy={loading}
      >
        <Suspense fallback={<div className="route-loading" aria-hidden="true" />}>
        <Routes>
          {/* Page d'accueil */}
          <Route
            path="/"
            element={
              <>
                <Hero
                  audience={audience}
                  navPhase={navPhase}
                  cardHidden={cardHidden}
                />

                {/* key : les animations se rejouent
                    quand le profil change */}
                <Benefits key={audience} audience={audience} />

                <ProductsSection
                  audience={audience}
                  addToCart={addToCart}
                />

                <About audience={audience} />

                {/* Articles : « Smarter Energy Starts with Knowledge » */}
                <KnowledgeSection audience={audience} />

                <ContactSection
                  audience={audience}
                  handleContact={handleContact}
                  contactStatus={contactStatus}
                  onContactInput={handleContactInput}
                />

                <Faq audience={audience} />
              </>
            }
          />

          {/* Page Services */}
          <Route
            path="/services"
            element={<ServicesPage audience={audience} />}
          />

          {/* ← AJOUTÉ : Page Blog (bouton « Explorer notre blog ») */}
          <Route
            path="/blog"
            element={<KnowledgePage audience={audience} />}
          />

          {/* Page Produits : filtres, liste et fiche produit */}
          <Route
            path="/produits"
            element={
              <ProductPage
                audience={audience}
                addToCart={addToCart}
              />
            }
          />

          {/* Fiche d'un produit : /produit/3 */}
          <Route
            path="/produit/:id"
            element={
              <ProductDetailPage
                audience={audience}
                addToCart={addToCart}
              />
            }
          />

          {/* Connexion et inscription */}
          <Route path="/connexion" element={<AuthPage mode="login" />} />
          <Route path="/inscription" element={<AuthPage mode="signup" />} />

          {/* Page d'entrée du parcours : prépare la demande avant la connexion */}
          <Route
            path="/demarrer"
            element={<StartPage audience={audience} />}
          />

          {/* Demande de devis : réservée aux personnes connectées */}
          <Route
            path="/devis"
            element={
              <ProtectedRoute
                fallback={
                  /* Pendant la vérification de la session, on affiche
                     le squelette déjà prévu pour la page de devis
                     (et non celui du profil) */
                  <div
                    className="is-skeleton"
                    aria-busy="true"
                    ref={(element) =>
                      element?.setAttribute("inert", "")
                    }
                  >
                    <QuotePage audience={audience} />
                  </div>
                }
              >
                <QuotePage audience={audience} />
              </ProtectedRoute>
            }
          />

          {/* Confirmation : « Votre demande a bien été envoyée » */}
          <Route
            path="/devis/confirmation"
            element={
              <ProtectedRoute>
                <QuoteConfirmationPage audience={audience} />
              </ProtectedRoute>
            }
          />

          {/* Informations de commande : réservées aux personnes connectées */}
          <Route
            path="/commande"
            element={
              <ProtectedRoute>
                <CheckoutPage
                  cart={cart}
                  subtotal={total}
                  sellOnline={canBuy}
                  initial={checkoutInfo}
                  onContinue={continueToPayment}
                />
              </ProtectedRoute>
            }
          />

          {/* Paiement : réservé aux personnes connectées */}
          <Route
            path="/commande/paiement"
            element={
              <ProtectedRoute>
                <PaymentPage
                  cart={cart}
                  subtotal={total}
                  info={checkoutInfo}
                  onPlaceOrder={placeOrder}
                  busy={checkoutBusy}
                  error={checkoutError}
                />
              </ProtectedRoute>
            }
          />

          {/* Confirmation de commande : réservée aux personnes connectées */}
          <Route
            path="/commande/confirmation"
            element={
              <ProtectedRoute>
                <OrderConfirmationPage />
              </ProtectedRoute>
            }
          />

          {/* Profil : réservé aux personnes connectées */}
          <Route
            path="/profil"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* ← AJOUTÉ : Éolien & IA (bouton de la navbar) */}
          <Route path="/eolien-ia" element={<WindAiPage />} />
          <Route path="/eolien-ia/decouvrir" element={<DiscoverAiPage />} />

          {/* ← AJOUTÉ : Conditions générales (lien du footer) */}
          <Route path="/conditions" element={<TermsPage />} />

          {/* ← AJOUTÉ : Politique de confidentialité (lien du footer) */}
          <Route path="/confidentialite" element={<PrivacyPage />} />

          {/* ← AJOUTÉ : Politique des cookies (lien du footer) */}
          <Route path="/cookies" element={<CookiePage />} />

          {/* Page inconnue : page 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </Suspense>
      </main>

      {/* Footer partagé (pas sur les pages de connexion et d'inscription) */}
      {!hideNavbar && <Footer loading={loading} />}

      {/* Panier partagé */}
      <CartDrawer
        cartOpen={cartOpen}
        setCartOpen={setCartOpen}
        cart={cart}
        itemCount={itemCount}
        total={total}
        suggestions={suggestions}
        changeQuantity={changeQuantity}
        removeFromCart={removeFromCart}
        clearCart={clearCart}
        addToCart={addToCart}
        sellOnline={canBuy}
        loggedIn={Boolean(user)}
        onCheckout={handleCheckout}
        checkoutBusy={checkoutBusy}
        checkoutError={checkoutError}
        switchToParticuliers={() => setAudience("particuliers")}
      />

      {/* Visiteur : se connecter ou créer un compte */}
      <AuthRequiredModal
        prompt={authPrompt}
        onClose={() => setAuthPrompt(null)}
      />

      {/* Rappel « vérifie ton e-mail » (compte e-mail + mot de passe non vérifié) */}
      {!hideNavbar && <VerifyEmailBanner />}

      {/* Bandeau cookies : disparaît une fois le choix fait */}
      <CookieBanner />
    </div>
  );
}

export default App;