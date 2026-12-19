import { useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../context/useAuth";

import AuthRequiredModal from "./AuthRequiredModal";
import ProfileSkeleton from "./pages/ProfileSkeleton";
import ProfileUnavailable from "./pages/ProfileUnavailable";

/* Texte de la fenêtre selon la page demandée */
function reasonFor(pathname) {
  if (pathname.startsWith("/commande")) return "checkout";
  if (pathname.startsWith("/profil")) return "profile";

  return "quote";
}

/*
 * Espace réservé aux utilisateurs connectés.
 * - session en cours de vérification : squelette de la page demandée
 *   (par défaut celui du profil ; `fallback` permet d'en fournir un autre) ;
 * - profil chargé : page demandée ;
 * - connecté à Firebase mais profil indisponible : écran de reprise ;
 * - sinon : fenêtre « Connectez-vous / Créer un compte » devant le
 *   squelette de la page (elle ramène ensuite sur la page demandée).
 */
export default function ProtectedRoute({
  children,
  fallback = <ProfileSkeleton />,
}) {
  const { user, authUser, ready, profileError, loggingOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  /* Déconnexion en cours : on garde le squelette, sans redirection */
  if (!ready || loggingOut) {
    return fallback;
  }

  if (user) {
    return children;
  }

  if (authUser && profileError) {
    return (
      <section className="auth">
        <div className="auth-card">
          <ProfileUnavailable />
        </div>
      </section>
    );
  }

  /* Fermer la fenêtre : on revient à la page précédente
     (ou à l'accueil si la personne est arrivée directement ici).
     Si elle a choisi « Se connecter », la navigation est déjà faite. */
  function dismiss(info) {
    if (info?.navigated) return;

    if (location.key === "default") {
      navigate("/", { replace: true });
    } else {
      navigate(-1);
    }
  }

  /* Le squelette garde la hauteur de la page : le pied de page ne remonte
     pas derrière la fenêtre. */
  return (
    <>
      {fallback}

      <AuthRequiredModal
        prompt={{ reason: reasonFor(location.pathname), to: location }}
        onClose={dismiss}
      />
    </>
  );
}