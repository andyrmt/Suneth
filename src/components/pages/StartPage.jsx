import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { clearEstimate, saveEstimate } from "../../startEstimate";
import { estimateSolar } from "../profile/profileUtils";

/* Types de bâtiment proposés (les mêmes que la page de devis) */
const HOUSING = {
  particuliers: ["house", "building", "other"],
  entreprises: ["shop", "office", "industry", "warehouse", "farm"],
};

/* Chiffres uniquement, 7 au maximum */
const digitsOnly = (value) => String(value).replace(/\D/g, "").slice(0, 7);

/* ========== Icônes ========== */

function Icon({ children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const ICONS = {
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  arrow: <path d="M5 12H19M19 12L13 6M19 12L13 18" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  tag: (
    <>
      <path d="M3 12V4h8l10 10-8 8L3 12Z" />
      <circle cx="7.5" cy="8.5" r="1.2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="8" cy="17" r="2" />
    </>
  ),
  bookmark: <path d="M6 3h12v18l-6-4-6 4V3Z" />,
  doc: (
    <>
      <path d="M7 3h7l4 4v14H7V3Z" />
      <path d="M14 3v4h4M9.5 12h5M9.5 16h5" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  home: (
    <>
      <path d="m3 11 9-8 9 8" />
      <path d="M5 10v10h14V10" />
      <path d="M10 20v-5h4v5" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="17" rx="3" />
      <path d="M8 2v4M16 2v4M3 10h18" />
    </>
  ),
};

const I = ({ name }) => <Icon>{ICONS[name]}</Icon>;

/* Une icône par carte de la grille « Notre démarche » (dans l'ordre) */
const FEATURE_ICONS = ["clock", "tag", "user", "route", "sliders", "bookmark"];

/* Les 3 choses à préparer */
const PREPARE_ICONS = ["doc", "pin", "home"];

/* ========== Bouton moderne (même famille que les boutons du hero) ========== */

function Cta({ variant = "dark", small = false, to, onClick, children }) {
  const className = `st-cta st-cta-${variant}${small ? " is-small" : ""}`;

  const content = (
    <>
      <span className="st-cta-label">{children}</span>
      <span className="st-cta-icon" aria-hidden="true">
        <I name="arrow" />
      </span>
    </>
  );

  if (to) {
    return (
      <Link className={className} to={to}>
        {content}
      </Link>
    );
  }

  return (
    <button className={className} type="button" onClick={onClick}>
      {content}
    </button>
  );
}

/* ========== Animations ========== */

const reduceMotion = () =>
  typeof window !== "undefined" &&
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

/* Attend que l'élément soit à l'écran ET que le skeleton soit terminé :
   l'animation se joue ainsi sous les yeux du visiteur, pas pendant le chargement. */
function watchReveal(elements, onIn) {
  const list = elements.filter(Boolean);

  if (list.length === 0) return () => {};

  const main = list[0].closest("main");
  const waiting = () => Boolean(main?.classList.contains("is-skeleton"));
  const done = new Set();

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || waiting() || done.has(entry.target)) return;

        done.add(entry.target);
        io.unobserve(entry.target);
        onIn(entry.target);
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
  );

  list.forEach((element) => io.observe(element));

  /* Quand le skeleton disparaît, on relance l'observation */
  const mo = main
    ? new MutationObserver(() => {
        if (waiting()) return;

        list.forEach((element) => {
          if (done.has(element)) return;

          io.unobserve(element);
          io.observe(element);
        });
      })
    : null;

  mo?.observe(main, { attributes: true, attributeFilter: ["class"] });

  return () => {
    io.disconnect();
    mo?.disconnect();
  };
}

/* Petite aide : une liste lue dans le fichier de langue */
function useList(path) {
  const { t } = useTranslation();
  const value = t(path, { returnObjects: true, defaultValue: [] });

  return Array.isArray(value) ? value : [];
}

/* Hauteurs (en %) des barres du graphique d'illustration : mars à juillet */
const CHART_MONTHS = [2, 3, 4, 5, 6];
const CHART_HEIGHTS = [42, 56, 74, 92, 100];

/* Page d'entrée du parcours : /demarrer
   Elle prépare la demande (estimation rapide) avant la connexion. */
export default function StartPage({ audience = "particuliers" }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const lang = i18n.resolvedLanguage || "fr";
  const base = `startPage.${audience}`;
  const s = (key, options) => t(`startPage.${key}`, options);
  const p = (key, options) => t(`${base}.${key}`, options);
  const c = (key) => t(`startPage.cards.${key}`);

  const pageRef = useRef(null);

  /* Apparition des blocs au défilement.
     Relancé quand le mode change (particuliers / entreprises) :
     les nouvelles cartes doivent aussi apparaître, toutes ensemble. */
  useEffect(() => {
    const items = [...(pageRef.current?.querySelectorAll(".st-rv:not(.is-in)") ?? [])];

    if (reduceMotion()) {
      items.forEach((element) => element.classList.add("is-in"));
      return undefined;
    }

    return watchReveal(items, (element) => element.classList.add("is-in"));
  }, [audience]);

  const [housing, setHousing] = useState("");
  const [bill, setBill] = useState("");
  const [roof, setRoof] = useState("");

  const number = useMemo(() => new Intl.NumberFormat(lang), [lang]);
  const decimal = useMemo(
    () => new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }),
    [lang]
  );

  /* Noms des mois du graphique, dans la langue du site */
  const months = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(lang, { month: "short" });

    return CHART_MONTHS.map((month) => {
      const name = formatter.format(new Date(2026, month, 1)).replace(".", "");

      return name.charAt(0).toUpperCase() + name.slice(1);
    });
  }, [lang]);

  const housingOptions = HOUSING[audience] || HOUSING.particuliers;
  const housingValue = housingOptions.includes(housing) ? housing : "";

  /* Estimation : le code est celui du profil (estimateSolar) */
  const estimate = useMemo(() => {
    if (!housingValue || Number(bill) <= 0) return null;

    const result = estimateSolar(
      {
        housing: housingValue,
        monthlyBill: bill,
        roofArea: roof,
        orientation: "unknown",
      },
      audience
    );

    return result ? { ...result, roofArea: Number(roof) || 0 } : null;
  }, [housingValue, bill, roof, audience]);

  const steps = useList(`${base}.steps`);
  const receive = useList(`${base}.receive`);
  const prepare = useList(`${base}.prepare`);
  const faq = useList(`${base}.faq`);
  const promises = useList(`${base}.promises`);
  const more = useList("startPage.more");
  const badges = useList("startPage.badges");

  /* Grille « Notre démarche » : 4 engagements + 2 atouts communs */
  const features = [...promises, ...more];

  /* Vers le devis : avec l'estimation si elle existe */
  const goQuote = () => {
    if (estimate) {
      const payload = {
        audience,
        housing: housingValue,
        monthlyBill: Number(bill),
        roofArea: estimate.roofArea,
        kwp: estimate.kwp,
        panels: estimate.panels,
        production: estimate.production,
        savings: estimate.savings,
      };

      saveEstimate(payload);
      navigate("/devis", { state: { estimate: payload } });
      return;
    }

    clearEstimate();
    navigate("/devis");
  };

  const quoteLabel = estimate ? s("ctaEstimate") : s("cta");

  /* Change quand le résultat change : les lignes réapparaissent en cascade */
  const resultKey = estimate
    ? `${estimate.kwp}-${estimate.production}-${estimate.savings}`
    : "empty";

  return (
    <div className="st" ref={pageRef}>
      {/* ========== 1. En-tête + cartes flottantes ========== */}
      <section className="st-hero" aria-labelledby="st-title">
        <div className="st-hero-bg" aria-hidden="true" />

        <div className="st-wrap st-hero-inner">
          <p className="st-pill st-pill-dark hero-anim">{p("eyebrow")}</p>

          <h1 id="st-title" className="hero-anim" style={{ "--reveal-delay": "0.1s" }}>
            {p("title")}
          </h1>

          <p className="st-lead hero-anim" style={{ "--reveal-delay": "0.25s" }}>
            {p("text")}
          </p>

          <div className="st-actions hero-anim" style={{ "--reveal-delay": "0.4s" }}>
            <Cta variant="light" onClick={goQuote}>
              {s("cta")}
            </Cta>

            <Cta variant="glass" to={{ hash: "#estimation" }}>
              {s("tryEstimate")}
            </Cta>
          </div>

          {/* Cartes d'illustration (décoratives) */}
          <div
            className="st-ui-row hero-anim"
            style={{ "--reveal-delay": "0.6s" }}
            aria-hidden="true"
          >
            <div className="st-ui-col">
              <div className="st-ui st-ui-project">
                <span className="st-ui-bubble">
                  <I name="sun" />
                </span>

                <div className="st-ui-head">
                  <span className="st-ui-ico">
                    <I name="home" />
                  </span>

                  <div>
                    <strong>{c("projectTitle")}</strong>
                    <small>{c("projectSub")}</small>
                  </div>
                </div>

                <div className="st-ui-progress">
                  <span>{c("progress")}</span>
                  <b>{c("progressValue")}</b>
                </div>

                <div className="st-bar">
                  <i />
                </div>
              </div>

              <div className="st-ui st-ui-advisor">
                <span className="st-ui-avatar">
                  <I name="user" />
                </span>

                <div>
                  <strong>{c("advisorTitle")}</strong>
                  <small>{c("advisorSub")}</small>
                </div>

                <b className="st-ui-badge">{c("advisorBadge")}</b>
              </div>
            </div>

            <div className="st-ui st-ui-chart">
              <div className="st-ui-top">
                <strong>{c("chartTitle")}</strong>
                <span className="st-ui-tag">{c("chartBadge")}</span>
              </div>

              <div className="st-chart">
                {months.map((month, index) => (
                  <div
                    key={month}
                    className={`st-chart-col${index === months.length - 1 ? " is-hi" : ""}`}
                    style={{ "--h": `${CHART_HEIGHTS[index]}%`, "--i": index }}
                  >
                    <i>
                      {index === months.length - 1 && (
                        <em>
                          <I name="sun" />
                        </em>
                      )}
                    </i>
                    <span>{month}</span>
                  </div>
                ))}
              </div>

              <small>{c("chartNote")}</small>
            </div>

            <div className="st-ui-col">
              <div className="st-ui st-ui-time">
                <div>
                  <strong>{c("timeValue")}</strong>
                  <small>{c("timeLabel")}</small>
                </div>

                <span className="st-ui-clock">
                  <I name="clock" />
                </span>
              </div>

              <div className="st-ui st-ui-study">
                <span className="st-ui-ico">
                  <I name="calendar" />
                </span>

                <strong>{c("studyTitle")}</strong>
                <small>{c("studyText")}</small>

                <div className="st-ui-chips">
                  {badges.slice(0, 2).map((badge) => (
                    <span key={badge}>{badge}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========== 2. Grille « Notre démarche » ========== */}
      <section className="st-section" aria-labelledby="st-features-title">
        <div className="st-wrap">
          <header className="st-head st-rv">
            <p className="st-pill">{s("featuresLabel")}</p>
            <h2 id="st-features-title">{s("featuresTitle")}</h2>
            <p>{s("featuresText")}</p>
          </header>

          <ul className="st-features">
            {features.map((item, index) => (
              <li
                key={index}
                className={`st-feature st-rv${index === 4 ? " is-hi" : ""}`}
                style={{ "--i": index % 3 }}
              >
                <span className="st-ico" aria-hidden="true">
                  <I name={FEATURE_ICONS[index % FEATURE_ICONS.length]} />
                </span>

                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ========== 3 et 4. Deux blocs en alternance ========== */}
      <section className="st-band">
        <div className="st-wrap">
          {/* Estimation rapide : texte à gauche, outil à droite */}
          <div className="st-row" id="estimation">
            <div className="st-row-text st-rv">
              <p className="st-pill">{s("estimate.eyebrow")}</p>
              <h2>{s("estimate.title")}</h2>
              <p>{s("estimate.text")}</p>

              <Cta small onClick={goQuote}>
                {s("cta")}
              </Cta>
            </div>

            <div className="st-panel st-rv" style={{ "--i": 1 }}>
              <form
                className="st-form"
                onSubmit={(event) => event.preventDefault()}
                noValidate
              >
                <div className="st-field">
                  <label htmlFor="st-housing">{p("housingLabel")}</label>
                  <select
                    id="st-housing"
                    value={housingValue}
                    onChange={(event) => setHousing(event.target.value)}
                  >
                    <option value="">{s("estimate.choose")}</option>
                    {housingOptions.map((key) => (
                      <option key={key} value={key}>
                        {t(`profilePage.project.options.housing.${key}`)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="st-field-pair">
                  <div className="st-field">
                    <label htmlFor="st-bill">{s("estimate.bill")}</label>
                    <input
                      id="st-bill"
                      inputMode="numeric"
                      autoComplete="off"
                      value={bill}
                      placeholder={s("estimate.billPlaceholder")}
                      onChange={(event) => setBill(digitsOnly(event.target.value))}
                    />
                  </div>

                  <div className="st-field">
                    <label htmlFor="st-roof">{s("estimate.roof")}</label>
                    <input
                      id="st-roof"
                      inputMode="numeric"
                      autoComplete="off"
                      value={roof}
                      placeholder={s("estimate.roofPlaceholder")}
                      onChange={(event) => setRoof(digitsOnly(event.target.value))}
                    />
                  </div>
                </div>
              </form>

              <div className="st-result" aria-live="polite">
                {estimate ? (
                  <>
                    <dl key={resultKey}>
                      <div>
                        <dt>{s("estimate.power")}</dt>
                        <dd>
                          {s("estimate.powerValue", {
                            kwp: decimal.format(estimate.kwp),
                            panels: number.format(estimate.panels),
                          })}
                        </dd>
                      </div>

                      <div>
                        <dt>{s("estimate.production")}</dt>
                        <dd>
                          {s("estimate.productionValue", {
                            value: number.format(estimate.production),
                          })}
                        </dd>
                      </div>

                      <div>
                        <dt>{s("estimate.savings")}</dt>
                        <dd>
                          {s("estimate.savingsValue", {
                            value: number.format(estimate.savings),
                          })}
                        </dd>
                      </div>

                      <div>
                        <dt>{s("estimate.coverage")}</dt>
                        <dd>{estimate.coverage} %</dd>
                      </div>
                    </dl>

                    {estimate.limited && (
                      <p className="st-result-note">{s("estimate.limited")}</p>
                    )}

                    <Cta variant="light" small onClick={goQuote}>
                      {quoteLabel}
                    </Cta>

                    <small>{s("estimate.note")}</small>
                  </>
                ) : (
                  <p className="st-result-empty">{s("estimate.empty")}</p>
                )}
              </div>
            </div>
          </div>

          {/* Les étapes : parcours à gauche, texte à droite */}
          <div className="st-row is-reverse">
            <div className="st-row-text st-rv">
              <p className="st-pill">{s("stepsLabel")}</p>
              <h2>{s("stepsTitle")}</h2>
              <p>{s("stepsText")}</p>

              <Cta small variant="ghost" onClick={goQuote}>
                {s("cta")}
              </Cta>
            </div>

            <div className="st-panel st-rv" style={{ "--i": 1 }}>
              <ol className="st-timeline">
                {steps.map((step, index) => (
                  <li key={step.title} className="st-tl-item" style={{ "--i": index }}>
                    <span className="st-num" aria-hidden="true">
                      {index + 1}
                    </span>

                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* ========== 5. Ce qu'il faut préparer ========== */}
      <section className="st-section" aria-labelledby="st-prepare-title">
        <div className="st-wrap">
          <header className="st-head st-rv">
            <p className="st-pill">{s("prepareLabel")}</p>
            <h2 id="st-prepare-title">{s("prepareTitle")}</h2>
            <p>{s("prepareText")}</p>
          </header>

          <div className="st-tiles-card st-rv">
            <ul className="st-tiles">
              {prepare.map((item, index) => (
                <li key={item} className="st-tile" style={{ "--i": index }}>
                  <span className="st-tile-ico" aria-hidden="true">
                    <I name={PREPARE_ICONS[index % PREPARE_ICONS.length]} />
                  </span>

                  <h3 className="st-tile-label">{item}</h3>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ========== 6. Ce que vous recevez (3 cartes) ========== */}
      <section className="st-section st-plans-section" aria-labelledby="st-receive-title">
        <div className="st-wrap">
          <header className="st-head st-rv">
            <p className="st-pill">{s("receiveLabel")}</p>
            <h2 id="st-receive-title">{s("receiveTitle")}</h2>
            <p>{s("receiveText")}</p>
          </header>

          <div className="st-plans">
            {receive.map((item, index) => (
              <article
                key={item.title}
                className={`st-plan st-rv${index === 1 ? " is-hi" : ""}`}
                style={{ "--i": index }}
              >
                <div className="st-plan-head">
                  <h3>{item.title}</h3>
                  <span className="st-plan-badge">{badges[0]}</span>
                </div>

                <p>{item.text}</p>

                <ul>
                  {(item.points || []).map((point) => (
                    <li key={point}>
                      <span aria-hidden="true">
                        <I name="check" />
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>

                <button
                  className={`st-plan-btn${index === 1 ? " is-hi" : ""}`}
                  type="button"
                  onClick={goQuote}
                >
                  {s("cta")}
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ========== 7. FAQ courte ========== */}
      <section className="st-section st-faq-section" aria-labelledby="st-faq-title">
        <div className="st-wrap st-faq-wrap">
          <header className="st-head st-rv">
            <p className="st-pill">{s("faqLabel")}</p>
            <h2 id="st-faq-title">{s("faqTitle")}</h2>
          </header>

          <div className="st-faq">
            {faq.map((item, index) => (
              <details key={item.q} className="st-rv" style={{ "--i": index }}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ========== 8. Appel à l'action final ========== */}
      <section className="st-section st-final-section" aria-labelledby="st-final-title">
        <div className="st-wrap">
          <div className="st-final st-rv">
            <div className="st-final-deco st-final-deco-a" aria-hidden="true">
              <span className="st-ui-clock">
                <I name="clock" />
              </span>
              <div>
                <strong>{c("timeValue")}</strong>
                <small>{c("timeLabel")}</small>
              </div>
            </div>

            <div className="st-final-deco st-final-deco-b" aria-hidden="true">
              <span className="st-ui-ico">
                <I name="sun" />
              </span>
              <div>
                <strong>{c("projectTitle")}</strong>
                <small>{c("projectSub")}</small>
              </div>
            </div>

            <p className="st-pill">{p("eyebrow")}</p>
            <h2 id="st-final-title">{s("finalTitle")}</h2>

            <p className="st-final-text">
              {p("finalText")}
              {estimate ? ` ${s("estimateReady")}` : ""}
            </p>

            <div className="st-actions st-actions-center">
              <Cta onClick={goQuote}>{quoteLabel}</Cta>

              <Cta variant="ghost" to="/services">
                {t("hero.secondary")}
              </Cta>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}