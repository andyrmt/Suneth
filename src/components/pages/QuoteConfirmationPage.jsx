import { Link, Navigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { windImages } from "../../data/windAiData";
import { CheckIcon, Visual } from "./QuotePage";

/* Page affichée après l'envoi d'une demande de devis (route /devis/confirmation).
   Les informations (référence, prénom…) arrivent par la navigation :
   sans elles, on revient au formulaire.
   Demande « Éolien & IA » (state.wind) : image du héros éolien et textes éoliens. */
export default function QuoteConfirmationPage({ audience = "particuliers" }) {
  const { t } = useTranslation();
  const { state } = useLocation();

  const isWind = state?.wind === true;

  if (!state?.ref) {
    return <Navigate to={isWind ? "/devis?type=eolien-ia" : "/devis"} replace />;
  }

  const t_ = (key, options) => t(`quotePage.${key}`, options);
  /* Textes de confirmation : éoliens si la demande venait de la page Éolien & IA */
  const s_ = (key, options) =>
    t_(isWind ? `wind.success.${key}` : `success.${key}`, options);

  const firstName = String(state.name || "").split(/\s+/)[0];

  return (
    <div className="qt">
      <div className="qt-stage">
        <div className="container">
          <div className="qt-shell">
            <Visual
              audience={isWind ? "entreprises" : audience}
              t_={t_}
              withSteps={false}
              image={isWind ? windImages.hero : undefined}
            />

            <div className="qt-panel qt-done" role="status">
              <span className="qt-done-icon" aria-hidden="true">
                <CheckIcon />
              </span>

              <h1>{s_("title")}</h1>

              <p className="qt-done-text">
                {s_("text", { name: firstName })}
              </p>

              <div className="qt-ref">
                <small>{t_("success.refLabel")}</small>
                <strong>{state.ref}</strong>
              </div>

              {state.profileSaved === false && (
                <p className="qt-done-warning">
                  {t_("success.profileWarning")}
                </p>
              )}

              <ol className="qt-done-steps">
                {["n1", "n2", "n3"].map((key) => (
                  <li key={key}>{s_(key)}</li>
                ))}
              </ol>

              <div className="qt-done-actions">
                {state.profileSaved !== false && (
                  <Link className="qt-button" to="/profil#commandes">
                    {t_("success.viewQuotes")}
                  </Link>
                )}

                <Link
                  className={`qt-button ${
                    state.profileSaved !== false ? "qt-button-light" : ""
                  }`}
                  to={isWind ? "/eolien-ia" : "/"}
                >
                  {isWind ? t_("wind.success.back") : t_("success.home")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}