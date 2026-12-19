import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { formatPrice } from "../../data/data";
import useReveal from "../../utils/useReveal";
import Icon from "./WindAiIcon";
import WindAiChat from "./WindAiChat";
import { windSponsors } from "../../data/windSponsors";
import {
  WIND_CHART_VALUES,
  WIND_LINKS,
  WIND_SOLAR_TOTAL,
  windAiFeatureIcons,
  windAiForecast,
  windAiOrbit,
  windAiPlans,
  windAiTools,
  windAvatars,
  windFinalAvatars,
  windMissionAvatars,
  windPersonAvatar,
  windBalance,
  windChart,
  windCost,
  windImages,
  windInsightImages,
  windPanels,
  windReviewImages,
  windSolutions,
  windSparkline,
  windStats,
  windSun,
  windSunMarks,
  windReviewRatings,
} from "../../data/windAiData";

const FEATURE_ICONS = ["target", "chart", "zero", "leaf", "map", "bolt"];

/* Animation d'apparition : « left », « right » ou « top », avec un délai en secondes.
   Gérée par useReveal (attribut data-reveal) ; styles dans wind-ai.css */
function rv(direction, delay = 0) {
  return {
    "data-reveal": direction,
    style: { "--reveal-delay": `${delay}s` },
  };
}

/* Retourne toujours une liste (jamais du texte) */
function asList(value) {
  return Array.isArray(value) ? value : [];
}

/* Étoiles : « (4.5) » */
function Stars({ rating }) {
  return (
    <span className="wd-stars">
      <span className="wd-stars-row" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <span
            key={star}
            className={star <= Math.round(rating) ? "is-on" : ""}
          >
            <Icon name="star" />
          </span>
        ))}
      </span>
      <span>({rating})</span>
    </span>
  );
}


/* Un sponsor : son logo (SVG). Si le logo ne se charge pas (réseau, lien
   cassé), le nom s'affiche à la place : le bandeau n'a jamais de trou. */
function Sponsor({ sponsor, hidden, copy }) {
  const [failed, setFailed] = useState(false);

  return (
    <li
      className={`wd-sponsor ${copy ? "is-copy" : ""}`}
      data-brand={sponsor.brand}
    >
      {sponsor.logo && !failed ? (
        <img
          src={sponsor.logo}
          alt={hidden ? "" : sponsor.name}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span>{sponsor.name}</span>
      )}
    </li>
  );
}

/* Sponsors : défilement sans fin. La liste est écrite deux fois : quand la
   première sort, la seconde la suit déjà (aucun vide). Le survol ne l'arrête pas. */
/* Chaque liste répète les logos : elle reste toujours plus large que l'écran,
   donc aucun espace vide n'apparaît quand la boucle recommence. */
const SPONSOR_REPEAT = 3;

function SponsorList({ hidden = false }) {
  return (
    <ul className="wd-sponsors-list" aria-hidden={hidden || undefined}>
      {Array.from({ length: SPONSOR_REPEAT }, (_, copy) =>
        windSponsors.map((sponsor) => (
          <Sponsor
            key={`${sponsor.id}-${copy}`}
            sponsor={sponsor}
            hidden={hidden || copy > 0}
            copy={copy > 0}
          />
        ))
      )}
    </ul>
  );
}

/* Fil en angle droit (comme un arbre généalogique) du centre vers une icône.
   Les icônes du haut et du bas : ligne droite. */
function orbitWire({ x, y }) {
  if (x === 50) return `M50 50V${y}`;

  const side = x > 50 ? 1 : -1;
  const turn = y < 50 ? -1 : 1;

  return `M50 50H${x - side * 10}Q${x} 50 ${x} ${50 + turn * 10}V${y}`;
}

/* ============ Petites cartes de la section IA ============ */

/* Carte « inspection » avec barre de progression */
function MiniProgress() {
  const { t } = useTranslation();

  return (
    <article className="wd-mini wd-mini-progress">
      <div className="wd-mini-head">
        <span className="wd-mini-icon" aria-hidden="true">
          <Icon name="spark" />
        </span>

        <div>
          <strong>{t("windAi.ai.cards.progressTitle")}</strong>
          <small>{t("windAi.ai.cards.progressText")}</small>
        </div>
      </div>

      <div className="wd-mini-bar">
        <span>{t("windAi.ai.cards.progress")}</span>
        <b>{windAiForecast.progress}%</b>
        <i style={{ "--value": `${windAiForecast.progress}%` }} />
      </div>
    </article>
  );
}

/* Carte « personne » */
function MiniPerson() {
  const { t } = useTranslation();

  return (
    <article className="wd-mini wd-mini-person">
      <img src={windPersonAvatar} alt="" loading="lazy" />

      <div>
        <strong>{t("windAi.ai.cards.person")}</strong>
        <small>{t("windAi.ai.cards.personRole")}</small>
      </div>

      <b aria-hidden="true">9</b>
    </article>
  );
}

/* Carte « temps gagné » */
function MiniTime() {
  const { t } = useTranslation();

  return (
    <article className="wd-mini wd-mini-time">
      <div>
        <strong>{t("windAi.ai.cards.time")}</strong>
        <small>{t("windAi.ai.cards.timeText")}</small>
      </div>

      <span aria-hidden="true">
        <Icon name="clock" />
      </span>
    </article>
  );
}

/* Carte « alerte prédictive » */
function MiniAlert() {
  const { t } = useTranslation();

  return (
    <article className="wd-mini wd-mini-alert">
      <header>
        <span className="wd-mini-icon" aria-hidden="true">
          <Icon name="monitor" />
        </span>
        <span className="wd-mini-dots" aria-hidden="true">
          <Icon name="dots" />
        </span>
      </header>

      <strong>{t("windAi.ai.cards.alertTitle")}</strong>
      <p>{t("windAi.ai.cards.alertText")}</p>

      <footer>
        <span>
          <Icon name="calendar" />
          {t("windAi.ai.cards.alertDate")}
        </span>
        <span>
          <Icon name="clock" />
          05:50
        </span>
      </footer>
    </article>
  );
}

/* Carte « graphique de prévision » */
function MiniChart({ selected, onSelect, ...rest }) {
  const { t } = useTranslation();
  const months = asList(t("windAi.ai.cards.months", { returnObjects: true }));

  return (
    <article className="wd-mini wd-mini-chart" {...rest}>
      <header>
        <strong>{t("windAi.ai.cards.chartTitle")}</strong>
        <span>
          {t("windAi.ai.cards.yearly")}
          <Icon name="chevron-down" />
        </span>
      </header>

      <div className="wd-mini-result">
        <b>12</b>
        <small>{t("windAi.ai.cards.result")}</small>
      </div>

      <div className="wd-mini-bars">
        {windAiForecast.bars.map((height, index) => (
          <button
            key={index}
            type="button"
            className={selected === index ? "is-active" : ""}
            aria-label={months[index]}
            onMouseEnter={() => onSelect(index)}
            onFocus={() => onSelect(index)}
            onClick={() => onSelect(index)}
          >
            <span style={{ height: `${height}%` }}>
              {selected === index && <em>{windAiForecast.badge}</em>}
            </span>
            <small>{months[index]}</small>
          </button>
        ))}
      </div>
    </article>
  );
}

/* ============ Section « Le coût caché de l'IA » ============ */

/* Passe à « true » quand la section entre à l'écran (après le skeleton) */
function useSeen(ref) {
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const element = ref.current;

    if (!element || seen) return undefined;

    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduce || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return undefined;
    }

    const main = element.closest("main");
    let observer = null;
    let waiter = null;

    const start = () => {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;

          setSeen(true);
          observer.disconnect();
        },
        { threshold: 0.25 }
      );

      observer.observe(element);
    };

    if (main?.classList.contains("is-skeleton")) {
      waiter = new MutationObserver(() => {
        if (main.classList.contains("is-skeleton")) return;

        waiter.disconnect();
        start();
      });

      waiter.observe(main, { attributes: true, attributeFilter: ["class"] });
    } else {
      start();
    }

    return () => {
      waiter?.disconnect();
      observer?.disconnect();
    };
  }, [ref, seen]);

  return seen;
}

/* Éolienne dessinée au trait (décor de la carte blanche) */
function TurbineLines() {
  const blade = "M100 178 C91 124 93 62 100 4 C107 62 109 124 100 178Z";

  return (
    <svg className="wd-cost-turbine" viewBox="0 0 200 420" aria-hidden="true">
      <path d="M96 200 L92 420 M104 200 L108 420" />
      <g>
        <path d={blade} />
        <path d={blade} transform="rotate(120 100 190)" />
        <path d={blade} transform="rotate(240 100 190)" />
      </g>
      <circle cx="100" cy="190" r="13" />
      <circle cx="100" cy="190" r="6" />
    </svg>
  );
}

function CostSection() {
  const { t } = useTranslation();
  const ref = useRef(null);
  const seen = useSeen(ref);

  const { xStart, xEnd, years, max, ticks, step, start, ai, renewable, dot } =
    windCost;

  /* Position en % : x de gauche à droite, y de haut en bas */
  const toX = (index) => (((start + index * step) - xStart) / (xEnd - xStart)) * 100;
  const toY = (value) => 100 - (value / max) * 100;
  const point = (value, index) => `${toX(index).toFixed(2)},${toY(value).toFixed(2)}`;

  const aiSolid = ai.slice(0, dot + 1).map(point).join(" ");
  const aiDashed = ai
    .map((value, index) => ({ value, index }))
    .slice(dot)
    .map(({ value, index }) => point(value, index))
    .join(" ");
  const renewableLine = renewable.map(point).join(" ");

  /* Zone hachurée entre les deux courbes */
  const gap = [
    ...ai.map((value, index) => `${toX(index).toFixed(2)}% ${toY(value).toFixed(2)}%`),
    ...renewable
      .map((value, index) => `${toX(index).toFixed(2)}% ${toY(value).toFixed(2)}%`)
      .reverse(),
  ].join(", ");

  const dotX = toX(dot);
  const dotY = toY(ai[dot]);

  return (
    <section className="wd-cost wd-wrap" ref={ref}>
      <div className={`wd-cost-card ${seen ? "is-in" : ""}`}>
        <img
          className="wd-cost-bg"
          src={windImages.cost}
          alt=""
          loading="lazy"
        />

        {/* ----- Graphique ----- */}
        <div className="wd-cost-chart" {...rv("left")}>
          <h2>{t("windAi.cost.chartTitle")}</h2>

          <div className="wd-cost-plot-wrap">
            <span className="wd-cost-axis">{t("windAi.cost.axis")}</span>

            <ul className="wd-cost-yticks" aria-hidden="true">
              {ticks.map((tick) => (
                <li key={tick} style={{ bottom: `${(tick / max) * 100}%` }}>
                  {tick === 0 ? "0" : `${tick}K`}
                </li>
              ))}
            </ul>

            <div
              className="wd-cost-plot"
              role="img"
              aria-label={t("windAi.cost.chartAria")}
            >
              {ticks.map((tick) => (
                <i
                  key={tick}
                  className="wd-cost-grid"
                  style={{ bottom: `${(tick / max) * 100}%` }}
                />
              ))}

              <div className="wd-cost-draw">
                <span
                  className="wd-cost-gap"
                  style={{ clipPath: `polygon(${gap})` }}
                />

                <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                  <polyline className="is-renewable" points={renewableLine} />
                  <polyline className="is-ai" points={aiSolid} />
                  <polyline className="is-ai is-dashed" points={aiDashed} />
                </svg>
              </div>

              <span className="wd-cost-gap-label">{t("windAi.cost.gap")}</span>

              <span
                className="wd-cost-dot"
                style={{ left: `${dotX}%`, top: `${dotY}%` }}
              />

              <span
                className="wd-cost-tip"
                style={{ right: `${100 - dotX}%`, top: `${dotY}%` }}
              >
                {t("windAi.cost.tip")}
              </span>
            </div>

            <ul className="wd-cost-years" aria-hidden="true">
              {years.map((year) => (
                <li
                  key={year}
                  style={{ left: `${((year - xStart) / (xEnd - xStart)) * 100}%` }}
                >
                  {year}
                </li>
              ))}
            </ul>
          </div>

          <ul className="wd-cost-legend">
            <li className="is-ai">{t("windAi.cost.legendAi")}</li>
            <li className="is-renewable">{t("windAi.cost.legendRenewable")}</li>
          </ul>
        </div>

        {/* ----- Carte blanche ----- */}
        <article className="wd-cost-info" {...rv("right", 0.12)}>
          <TurbineLines />

          <header>
            <p className="wd-cost-tag">{t("windAi.cost.tag")}</p>
            <h2>{t("windAi.cost.title")}</h2>
          </header>

          <div className="wd-cost-body">
            <p>{t("windAi.cost.text1")}</p>
            <p>{t("windAi.cost.text2")}</p>

            <Link className="wd-cost-btn" to={WIND_LINKS.learn}>
              <span>{t("windAi.cost.cta")}</span>
              <span className="wd-cost-btn-tab" aria-hidden="true">
                <Icon name="arrow" />
              </span>
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}

/* ============ Mission, chiffres clés et solutions ============ */

/* Chiffre qui monte jusqu'à sa valeur quand la section est visible */
function Counter({ to, decimals = 0, active }) {
  const { i18n } = useTranslation();
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) return undefined;

    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduce) {
      setValue(to);
      return undefined;
    }

    let frame = 0;
    const begin = performance.now();
    const duration = 1600;

    const tick = (now) => {
      const progress = Math.min((now - begin) / duration, 1);
      /* départ rapide, arrivée douce */
      setValue(to * (1 - Math.pow(1 - progress, 3)));

      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [active, to]);

  return (
    <>
      {value.toLocaleString(i18n.resolvedLanguage || "fr", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
    </>
  );
}

function MissionSection() {
  const { t } = useTranslation();
  const ref = useRef(null);
  const seen = useSeen(ref);
  const items = asList(t("windAi.stats.items", { returnObjects: true }));

  return (
    <section
      className={`wd-mission wd-wrap ${seen ? "is-in" : ""}`}
      ref={ref}
    >
      <div className="wd-mission-head" {...rv("top")}>
        <div className="wd-mission-side">
          <span className="wd-avatars is-small" aria-hidden="true">
            {windMissionAvatars.map((src) => (
              <img key={src} src={src} alt="" loading="lazy" />
            ))}
          </span>

          <p>{t("windAi.mission.caption")}</p>
        </div>

        <div className="wd-mission-main">
          <h2>
            {t("windAi.mission.lead")}
            <span>{t("windAi.mission.accent")}</span>
          </h2>

          <p>{t("windAi.mission.note")}</p>
        </div>
      </div>

      <ul className="wd-stats">
        {windStats.map((stat, index) => (
          <li
            key={index}
            className={`wd-stat ${stat.dark ? "is-dark" : ""}`}
            style={{ "--i": index }}
          >
            <span className="wd-stat-icon" aria-hidden="true">
              <Icon name={stat.icon} />
            </span>

            <strong>
              <Counter to={stat.to} decimals={stat.decimals} active={seen} />
              {stat.suffix}
              {stat.unit && <small>{stat.unit}</small>}
            </strong>

            <h3>{items[index]?.title}</h3>
            <p>{items[index]?.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SolutionsSection() {
  const { t } = useTranslation();
  const ref = useRef(null);
  const seen = useSeen(ref);
  const items = asList(t("windAi.solutions.items", { returnObjects: true }));

  /* La lumière suit le curseur sur la carte */
  const follow = (event) => {
    const box = event.currentTarget.getBoundingClientRect();

    event.currentTarget.style.setProperty("--mx", `${event.clientX - box.left}px`);
    event.currentTarget.style.setProperty("--my", `${event.clientY - box.top}px`);
  };

  return (
    <section
      className={`wd-solutions wd-wrap ${seen ? "is-in" : ""}`}
      ref={ref}
    >
      <header className="wd-solutions-head" {...rv("top")}>
        <p className="wd-solutions-tag">{t("windAi.solutions.tag")}</p>
        <h2>{t("windAi.solutions.title")}</h2>
      </header>

      <div className="wd-solutions-grid">
        {items.map((item, index) => {
          const info = windSolutions[index % windSolutions.length];

          return (
            <article
              key={index}
              className={`wd-solution ${info.dark ? "is-dark" : ""}`}
              style={{ "--i": index }}
              onPointerMove={follow}
            >
              <header>
                <h3>{item.title}</h3>

                <span className="wd-solution-icon" aria-hidden="true">
                  <Icon name={info.icon} />
                </span>
              </header>

              <ul>
                {asList(item.points).map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>

              <footer>
                <p>{item.text}</p>

                <Link
                  className="wd-solution-go"
                  to={WIND_LINKS.learn}
                  aria-label={`${t("windAi.solutions.learn")} : ${item.title}`}
                >
                  <Icon name="arrow" />
                </Link>
              </footer>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ============ Page ============ */

export default function WindAiPage() {
  const { t } = useTranslation();

  /* Tableau de bord */
  const [dark, setDark] = useState(false);
  const [period, setPeriod] = useState("monthly");
  const [selected, setSelected] = useState(4);

  /* Liste numérotée, cartes et avis */
  const [openRow, setOpenRow] = useState(1);
  const [activeFeature, setActiveFeature] = useState(1);
  const [review, setReview] = useState(1);

  /* Section IA et panneau de chat */
  const [forecastBar, setForecastBar] = useState(windAiForecast.highlight);
  const [aiFeature, setAiFeature] = useState(4);
  const [chatOpen, setChatOpen] = useState(false);

  const months = asList(t("windAi.platform.chart.months", { returnObjects: true }));
  const bars = windChart[period];
  const tabs = ["dashboard", "windmills", "analytics", "monitoring"];
  const periods = ["daily", "weekly", "monthly"];

  const maintenanceFeatures = asList(
    t("windAi.maintenance.features", { returnObjects: true })
  );
  const insightItems = asList(t("windAi.insights.items", { returnObjects: true }));
  const insightTags = asList(t("windAi.insights.tags", { returnObjects: true }));
  const featureCards = asList(t("windAi.empower.cards", { returnObjects: true }));
  const reviews = asList(t("windAi.reviews.items", { returnObjects: true }));
  const heroSites = asList(t("windAi.hero.sites", { returnObjects: true }));
  const aiFeatures = asList(t("windAi.ai.features.items", { returnObjects: true }));
  const aiTools = asList(t("windAi.ai.tools.items", { returnObjects: true }));
  const aiPlans = asList(t("windAi.ai.pricing.plans", { returnObjects: true }));

  /* Cercle du bilan d'énergie */
  const RADIUS = 52;
  const CIRCLE = 2 * Math.PI * RADIUS;
  const balanceParts = [
    { value: windBalance.produced, className: "is-produced" },
    { value: windBalance.consumed, className: "is-consumed" },
    { value: windBalance.estimate, className: "is-estimate" },
  ];
  const balanceTotal = balanceParts.reduce((sum, part) => sum + part.value, 0);
  let offset = 0;

  /* Animations d'apparition au défilement */
  const revealRef = useReveal(
    `${aiFeatures.length}-${aiPlans.length}-${aiTools.length}-${insightItems.length}-${reviews.length}`
  );

  const reviewCount = Math.max(reviews.length, 1);
  const safeReview = Math.min(review, reviewCount - 1);

  return (
    <div className={`wd-page ${dark ? "is-dark-dash" : ""}`} ref={revealRef}>
      {/* ============ 1. En-tête : « l'énergie qui suit le soleil » ============ */}
      <section className="wd-top">
        {/* Fond : bleu marine, anneaux de « rotor » + lignes de vent animées (sans image) */}
        <div className="wd-top-bg" aria-hidden="true">
          <svg
            className="wd-rings"
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
          >
            {/* Anneaux en haut à droite */}
            <circle cx="1440" cy="0" r="980" fill="#032b4d" style={{ "--i": 0 }} />
            <circle cx="1440" cy="0" r="780" fill="#043a68" style={{ "--i": 1 }} />
            <circle cx="1440" cy="0" r="590" fill="#064d86" style={{ "--i": 2 }} />
            <circle cx="1440" cy="0" r="410" fill="#0a68ad" style={{ "--i": 3 }} />
            <circle cx="1440" cy="0" r="240" fill="#2f8fd8" style={{ "--i": 4 }} />
            {/* Anneaux en bas à gauche */}
            <circle cx="0" cy="900" r="560" fill="#032b4d" style={{ "--i": 5 }} />
            <circle cx="0" cy="900" r="400" fill="#043a68" style={{ "--i": 6 }} />
            <circle cx="0" cy="900" r="250" fill="#064d86" style={{ "--i": 7 }} />
          </svg>

          <svg viewBox="0 0 1200 400" preserveAspectRatio="none">
            <path d="M-40 110 C200 40 420 190 660 100 S1020 40 1240 120" />
            <path d="M-40 190 C240 130 460 260 720 180 S1040 120 1240 200" />
            <path d="M-40 270 C180 220 420 330 700 255 S1060 210 1240 285" />
          </svg>
        </div>

        <div className="wd-top-head">
          <div {...rv("left")}>
            <p className="wd-top-label">{t("windAi.hero.label")}</p>

            <h1>
              {t("windAi.hero.titleLead")}
              <span>{t("windAi.hero.titleAccent")}</span>
            </h1>
          </div>

          <div className="wd-top-side" {...rv("right", 0.12)}>
            <p>{t("windAi.hero.text")}</p>

            <div className="wd-top-actions">
              <Link className="wd-lime-btn" to={WIND_LINKS.start}>
                <span>{t("windAi.hero.cta")}</span>
                <span className="wd-lime-tab" aria-hidden="true">
                  <Icon name="arrow" />
                </span>
              </Link>

              <Link className="wd-quiet-link" to={WIND_LINKS.discover}>
                {t("windAi.hero.secondary")}
              </Link>
            </div>
          </div>
        </div>

        <div className="wd-stage" {...rv("top", 0.2)}>
          <img
            src={windImages.hero}
            alt={t("windAi.hero.imageAlt")}
            fetchPriority="high"
          />

          {/* Arc du soleil : trait plein jusqu'à l'heure actuelle, pointillés ensuite */}
          <svg
            className="wd-arc"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M9 65 C12 25 30 11 38.6 11.4" />
            <path
              className="is-dashed"
              d="M38.6 11.4 C44 10.6 47 10 50 10 C70 10 88 25 91 65"
            />
          </svg>

          {windSunMarks.map((mark) => (
            <span
              key={mark.time}
              className={`wd-mark ${mark.y < 20 ? "is-top" : ""}`}
              style={{ left: `${mark.x}%`, top: `${mark.y}%` }}
              aria-hidden="true"
            >
              <i />
              <small>{mark.time}</small>
            </span>
          ))}

          <span
            className="wd-sun"
            style={{ left: `${windSun.x}%`, top: `${windSun.y}%` }}
            aria-hidden="true"
          />

          <p
            className="wd-sun-tip wd-glass"
            style={{ left: `${windSun.x}%`, top: `${windSun.y}%` }}
          >
            <b>{windSun.time}</b>
            {t("windAi.hero.irradiance")}
          </p>

          {/* Carte « en direct » */}
          <article className="wd-live wd-glass">
            <p className="wd-live-label">
              <i aria-hidden="true" />
              {t("windAi.hero.live")}
            </p>

            <div className="wd-live-row">
              <strong>
                {t("windAi.hero.liveValue")}
                <small>MW</small>
              </strong>

              <svg viewBox="0 0 100 28" aria-hidden="true">
                <polyline points={windSparkline} />
              </svg>
            </div>

            <small className="wd-live-forecast">{t("windAi.hero.forecast")}</small>
          </article>

          {/* Carte « tout le réseau » */}
          <article className="wd-grid-card wd-glass">
            <p className="wd-live-label">{t("windAi.hero.gridLabel")}</p>

            <div>
              <div>
                <strong>{t("windAi.hero.generatedValue")}</strong>
                <small>{t("windAi.hero.generated")}</small>
              </div>

              <div>
                <strong>{t("windAi.hero.avoidedValue")}</strong>
                <small>{t("windAi.hero.avoided")}</small>
              </div>
            </div>
          </article>
        </div>

        {/* Sponsors : défilement automatique sans fin */}
        <div
          className="wd-sponsors"
          aria-label={t("windAi.hero.sponsorsAria", { defaultValue: "Nos partenaires" })}
          {...rv("top", 0.25)}
        >
          <SponsorList />
          <SponsorList hidden />
        </div>

        {/* Sites en direct */}
        <ul className="wd-ticker" {...rv("top", 0.3)}>
          <li className="is-live">
            <i aria-hidden="true" />
            {t("windAi.hero.sitesLabel")}
          </li>

          {heroSites.map((site, index) => (
            <li key={index}>
              <strong>{site.value}</strong>
              <span>{site.name}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* ============ 3. À propos ============ */}
      <section className="wd-about wd-wrap">
        <div className="wd-reel" {...rv("left")}>
          <img
            src={windImages.about}
            alt={t("windAi.about.imageAlt")}
            loading="lazy"
          />
        </div>

        <div className="wd-about-text" {...rv("right", 0.12)}>
          <span className="wd-badge">{t("windAi.about.badge")}</span>
          <p>{t("windAi.about.text")}</p>
        </div>
      </section>

      {/* ============ 4. Plateforme (tableau de bord) ============ */}
      <section className="wd-wrap">
        <div className="wd-panel">
          <div className="wd-panel-head" {...rv("top")}>
            <h2>{t("windAi.platform.title")}</h2>

            <button
              type="button"
              className="wd-theme"
              role="switch"
              aria-checked={dark}
              aria-label={t("windAi.platform.themeAria")}
              onClick={() => setDark((current) => !current)}
            >
              <span className="wd-theme-sun">
                <Icon name="sun" />
              </span>
              <span className="wd-theme-moon">
                <Icon name="moon" />
              </span>
              <span className="wd-theme-thumb" aria-hidden="true" />
            </button>
          </div>

          <div className="wd-dash">
            {/* Barre du haut */}
            <div className="wd-dash-top" {...rv("top", 0.05)}>
              <span className="wd-dash-logo" aria-hidden="true">
                <Icon name="wind" />
                <small>Suneth</small>
              </span>

              <div className="wd-tabs" role="tablist">
                {tabs.map((tab, index) => (
                  <span
                    key={tab}
                    className={`wd-tab ${index === 0 ? "is-active" : ""}`}
                  >
                    {t(`windAi.platform.tabs.${tab}`)}
                  </span>
                ))}
              </div>

              <div className="wd-dash-user">
                <span className="wd-dash-icon" aria-hidden="true">
                  <Icon name="search" />
                </span>
                <span className="wd-dash-icon" aria-hidden="true">
                  <Icon name="bell" />
                </span>
                <span className="wd-dash-name">{t("windAi.platform.user")}</span>
                <img src={windAvatars[0]} alt="" loading="lazy" />
              </div>
            </div>

            {/* Titre + actions */}
            <div className="wd-dash-bar" {...rv("top", 0.12)}>
              <div className="wd-dash-title">
                <h3>{t("windAi.platform.perfTitle")}</h3>

                <span className="wd-avatars is-small" aria-hidden="true">
                  {windAvatars.slice(1, 4).map((src) => (
                    <img key={src} src={src} alt="" loading="lazy" />
                  ))}
                  <b>+5</b>
                </span>
              </div>

              <div className="wd-dash-actions">
                <span className="wd-dash-icon" aria-hidden="true">
                  <Icon name="filter" />
                </span>
                <span className="wd-dash-action">
                  <Icon name="plus" />
                  {t("windAi.platform.addWidget")}
                </span>
                <span className="wd-dash-action">
                  <Icon name="doc" />
                  {t("windAi.platform.createReport")}
                </span>
              </div>
            </div>

            {/* Grille de cartes */}
            <div className="wd-grid">
              {/* Météo */}
              <article className="wd-card wd-weather" {...rv("left")}>
                <img src={windImages.weather} alt="" loading="lazy" />

                <header>
                  <div>
                    <span>{t("windAi.platform.weather.title")}</span>
                    <strong>32&deg;C</strong>
                  </div>
                  <small>{t("windAi.platform.weather.height")}</small>
                </header>

                <span className="wd-sun" aria-hidden="true" />
                <span className="wd-cloud" aria-hidden="true" />

                <div className="wd-weather-row">
                  <div>
                    <strong>{t("windAi.platform.weather.calm")}</strong>
                    <small>0 - 6 RPM</small>
                    <small>{t("windAi.platform.weather.rotation")}</small>
                  </div>
                  <div>
                    <strong>{t("windAi.platform.weather.windy")}</strong>
                    <small>0 - 8 RPM</small>
                    <small>{t("windAi.platform.weather.rotation")}</small>
                  </div>
                </div>
              </article>

              {/* Génération vs irradiance */}
              <article className="wd-card wd-chart" {...rv("top", 0.08)}>
                <header>
                  <h4>{t("windAi.platform.chart.title")}</h4>

                  <div className="wd-periods" role="group">
                    {periods.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={period === item ? "is-active" : ""}
                        aria-pressed={period === item}
                        onClick={() => setPeriod(item)}
                      >
                        {t(`windAi.platform.chart.periods.${item}`)}
                      </button>
                    ))}
                  </div>
                </header>

                <div className="wd-bars">
                  {bars.map((bar, index) => (
                    <div className="wd-bar" key={index}>
                      <button
                        type="button"
                        className={selected === index ? "is-active" : ""}
                        aria-label={`${months[index] ?? ""} : ${WIND_CHART_VALUES[index]} kWh`}
                        onClick={() => setSelected(index)}
                        onMouseEnter={() => setSelected(index)}
                        onFocus={() => setSelected(index)}
                      >
                        <span
                          className="wd-bar-up"
                          style={{ height: `${bar.up}%` }}
                        />
                        <span
                          className="wd-bar-down"
                          style={{ height: `${bar.down}%` }}
                        />
                        {selected === index && (
                          <span className="wd-tip">
                            {t("windAi.platform.chart.gen")}{" "}
                            <b>{WIND_CHART_VALUES[index].toLocaleString("en-US")} kWh</b>
                          </span>
                        )}
                      </button>
                      <small>{months[index]}</small>
                    </div>
                  ))}
                </div>
              </article>

              {/* Éolienne à axe vertical */}
              <article className="wd-card wd-vawt" {...rv("right", 0.16)}>
                <img src={windImages.vawt} alt="" loading="lazy" />

                <div className="wd-vawt-body">
                  <small>{t("windAi.platform.vawt.eyebrow")}</small>
                  <h4>{t("windAi.platform.vawt.title")}</h4>

                  <ul>
                    <li>
                      <Icon name="wind" />
                      3-43 M/s
                    </li>
                    <li>
                      <Icon name="map" />
                      435 - {t("windAi.platform.vawt.meter")}
                    </li>
                    <li>
                      <Icon name="gear" />
                      10 - 200 RPM
                    </li>
                    <li>
                      <Icon name="bolt" />
                      34 - 46 {t("windAi.platform.vawt.efficiency")}
                    </li>
                  </ul>
                </div>
              </article>

              {/* Bilan d'énergie */}
              <article className="wd-card wd-balance" {...rv("left", 0.1)}>
                <h4>{t("windAi.platform.balance.title")}</h4>

                <div className="wd-donut">
                  <svg viewBox="0 0 140 140" aria-hidden="true">
                    <circle className="wd-donut-bg" cx="70" cy="70" r={RADIUS} />
                    {balanceParts.map((part) => {
                      const length = (part.value / balanceTotal) * CIRCLE;
                      const circle = (
                        <circle
                          key={part.className}
                          className={part.className}
                          cx="70"
                          cy="70"
                          r={RADIUS}
                          strokeDasharray={`${Math.max(length - 6, 0)} ${CIRCLE}`}
                          strokeDashoffset={-offset}
                        />
                      );
                      offset += length;
                      return circle;
                    })}
                  </svg>

                  <div className="wd-donut-center">
                    <strong>{windBalance.net}kwh</strong>
                    <small>{t("windAi.platform.balance.difference")}</small>
                  </div>

                  <span className="wd-donut-label is-top">
                    {windBalance.produced}kwh
                    <small>{t("windAi.platform.balance.produced")}</small>
                  </span>
                  <span className="wd-donut-label is-right">
                    {windBalance.consumed}kwh
                    <small>{t("windAi.platform.balance.consumed")}</small>
                  </span>
                  <span className="wd-donut-label is-bottom">
                    {windBalance.estimate}kwh
                    <small>{t("windAi.platform.balance.estimate")}</small>
                  </span>
                </div>

                <Link className="wd-link" to={WIND_LINKS.learn}>
                  {t("windAi.platform.balance.details")}
                </Link>
              </article>

              {/* Panneaux solaires */}
              <article className="wd-card wd-solar" {...rv("right", 0.2)}>
                <header>
                  <h4>{t("windAi.platform.solar.title")}</h4>
                  <strong>
                    {WIND_SOLAR_TOTAL} <small>mw</small>
                  </strong>
                </header>

                <p>{t("windAi.platform.solar.highlights")}</p>

                <ul>
                  {windPanels.map((panel) => (
                    <li key={panel.id}>
                      <span aria-hidden="true">
                        <Icon name="panel" />
                      </span>
                      <strong>{t(`windAi.platform.solar.panels.${panel.id}`)}</strong>
                      <small>
                        {t("windAi.platform.solar.capacity")} {panel.capacity} kwh
                      </small>
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* ============ 5. Maintenance ============ */}
      <section className="wd-maint wd-wrap">
        <div className="wd-maint-left" {...rv("left")}>
          <div>
            <span className="wd-eyebrow">{t("windAi.maintenance.eyebrow")}</span>
            <h2>{t("windAi.maintenance.title")}</h2>
          </div>

          <div className="wd-maint-note">
            <h3>{t("windAi.maintenance.question")}</h3>
            <p>{t("windAi.maintenance.text")}</p>
          </div>
        </div>

        <figure className="wd-maint-photo" {...rv("right", 0.12)}>
          <img src={windImages.maintenance} alt={t("windAi.maintenance.imageAlt")} loading="lazy" />

          <Link
            className="wd-round"
            to={WIND_LINKS.learn}
            aria-label={t("windAi.maintenance.learn")}
          >
            <Icon name="arrow" />
          </Link>

          <figcaption>
            <span className="wd-chip">{t("windAi.maintenance.learn")}</span>
            <strong>{t("windAi.maintenance.card")}</strong>
          </figcaption>
        </figure>

        <div className="wd-maint-features">
          {maintenanceFeatures.map((item, index) => (
            <article key={index} {...rv("top", index * 0.1)}>
              <span className="wd-feature-icon" aria-hidden="true">
                <Icon name={index === 0 ? "chart" : "gear"} />
              </span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ============ IA : en-tête avec cartes flottantes ============ */}
      <section className="wd-ai wd-ai-intro" id="wd-ia">
        <span className="wd-badge" {...rv("top")}>{t("windAi.ai.intro.badge")}</span>
        <h2 {...rv("top", 0.08)}>{t("windAi.ai.intro.title")}</h2>
        <p {...rv("top", 0.16)}>{t("windAi.ai.intro.text")}</p>

        <button
          type="button"
          className="wd-btn is-dark"
          onClick={() => setChatOpen(true)}
          {...rv("top", 0.24)}
        >
          <span>{t("windAi.ai.intro.cta")}</span>
          <span className="wd-btn-tab" aria-hidden="true">
            <Icon name="arrow" />
          </span>
        </button>

        <div className="wd-ai-cards">
          <div className="wd-ai-col is-left" {...rv("left", 0.1)}>
            <MiniProgress />
            <MiniPerson />
          </div>

          <MiniChart selected={forecastBar} onSelect={setForecastBar} {...rv("top", 0.2)} />

          <div className="wd-ai-col is-right" {...rv("right", 0.3)}>
            <MiniTime />
            <MiniAlert />
          </div>
        </div>
      </section>

      {/* ============ IA : tout ce dont l'équipe a besoin ============ */}
      <section className="wd-ai wd-ai-features">
        <span className="wd-badge" {...rv("top")}>{t("windAi.ai.features.badge")}</span>
        <h2 {...rv("top", 0.08)}>{t("windAi.ai.features.title")}</h2>
        <p {...rv("top", 0.16)}>{t("windAi.ai.features.text")}</p>

        <div className="wd-ai-grid">
          {aiFeatures.map((item, index) => (
            <article
              key={index}
              className={aiFeature === index ? "is-active" : ""}
              {...rv("top", (index % 3) * 0.1)}
              tabIndex={0}
              onMouseEnter={() => setAiFeature(index)}
              onFocus={() => setAiFeature(index)}
            >
              <span aria-hidden="true">
                <Icon name={windAiFeatureIcons[index % windAiFeatureIcons.length]} />
              </span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ============ IA : collaboration et suivi en temps réel ============ */}
      <section className="wd-ai wd-ai-band">
        <div className="wd-ai-row">
          <div className="wd-ai-copy" {...rv("left")}>
            <span className="wd-badge">{t("windAi.ai.collab.badge")}</span>
            <h2>{t("windAi.ai.collab.title")}</h2>
            <p>{t("windAi.ai.collab.text")}</p>

            <Link className="wd-btn is-dark" to={WIND_LINKS.learn}>
              <span>{t("windAi.maintenance.learn")}</span>
              <span className="wd-btn-tab" aria-hidden="true">
                <Icon name="arrow" />
              </span>
            </Link>
          </div>

          <div className="wd-orbit" aria-hidden="true" {...rv("right", 0.15)}>
            <div className="wd-orbit-inner">
              <svg viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="46" />
                <circle cx="50" cy="50" r="33" />
                <circle cx="50" cy="50" r="20" />

                {/* Fils « arbre généalogique » : du centre vers chaque icône */}
                {windAiOrbit.map((node, index) => (
                  <path
                    key={`wire-${node.icon}`}
                    id={`wd-wire-${index}`}
                    className="wd-wire"
                    d={orbitWire(node)}
                  />
                ))}

                {windAiOrbit.map((node, index) => (
                  <path
                    key={`flow-${node.icon}`}
                    className="wd-wire is-flow"
                    d={orbitWire(node)}
                    style={{ "--i": index }}
                  />
                ))}

                {/* Petites impulsions de données qui voyagent sur les fils */}
                {windAiOrbit.map((node, index) => (
                  <circle key={`pulse-${node.icon}`} className="wd-wire-pulse" r="1.1">
                    <animateMotion
                      dur={`${3.2 + (index % 3) * 0.6}s`}
                      begin={`${index * -0.7}s`}
                      repeatCount="indefinite"
                      keyPoints={index % 2 ? "1;0" : "0;1"}
                      keyTimes="0;1"
                      calcMode="linear"
                    >
                      <mpath href={`#wd-wire-${index}`} />
                    </animateMotion>
                  </circle>
                ))}
              </svg>

              <span className="wd-orbit-core">
                <Icon name="spark" />
              </span>

              {windAiOrbit.map((node) => (
                <span
                  key={node.icon}
                  className="wd-orbit-node"
                  style={{ left: `${node.x}%`, top: `${node.y}%` }}
                >
                  <Icon name={node.icon} />
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="wd-ai-row is-reverse">
          <div className="wd-ai-stack" aria-hidden="true" {...rv("left")}>
            <MiniProgress />
            <MiniTime />
            <MiniChart selected={forecastBar} onSelect={setForecastBar} />
          </div>

          <div className="wd-ai-copy" {...rv("right", 0.15)}>
            <span className="wd-badge">{t("windAi.ai.track.badge")}</span>
            <h2>{t("windAi.ai.track.title")}</h2>
            <p>{t("windAi.ai.track.text")}</p>

            <Link className="wd-btn is-dark" to={WIND_LINKS.learn}>
              <span>{t("windAi.maintenance.learn")}</span>
              <span className="wd-btn-tab" aria-hidden="true">
                <Icon name="arrow" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* ============ Le coût caché de l'IA (graphique) ============ */}
      <MissionSection />

      <CostSection />

      <SolutionsSection />

      {/* ============ IA : outils connectés ============ */}
      <section className="wd-ai wd-ai-tools">
        <h2 {...rv("top")}>{t("windAi.ai.tools.title")}</h2>
        <p {...rv("top", 0.08)}>{t("windAi.ai.tools.text")}</p>

        <ul className="wd-tools">
          {aiTools.map((label, index) => (
            <li key={index} {...rv("top", index * 0.06)}>
              <span aria-hidden="true">
                <Icon name={windAiTools[index % windAiTools.length]} />
              </span>
              <small>{label}</small>
            </li>
          ))}
        </ul>
      </section>

      {/* ============ IA : tarifs ============ */}
      <section className="wd-ai wd-ai-pricing">
        <span className="wd-badge" {...rv("top")}>{t("windAi.ai.pricing.badge")}</span>
        <h2 {...rv("top", 0.08)}>{t("windAi.ai.pricing.title")}</h2>
        <p {...rv("top", 0.16)}>{t("windAi.ai.pricing.text")}</p>

        <div className="wd-plans">
          {aiPlans.map((plan, index) => {
            const info = windAiPlans[index % windAiPlans.length];

            return (
              <article
                key={index}
                className={`wd-plan ${info.popular ? "is-popular" : ""}`}
                {...rv(["left", "top", "right"][index % 3], (index % 3) * 0.1)}
              >
                <header>
                  <div>
                    <h3>
                      {plan.name}
                      {info.popular && (
                        <span aria-label={t("windAi.ai.pricing.popular")}>
                          <Icon name="star" />
                        </span>
                      )}
                    </h3>
                    <p>{plan.text}</p>
                  </div>

                  <strong>
                    {formatPrice(info.price)}
                    <small>{t("windAi.ai.pricing.period")}</small>
                  </strong>
                </header>

                <ul>
                  {asList(plan.features).map((feature, number) => (
                    <li key={number}>
                      <span aria-hidden="true">
                        <Icon name="check" />
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <Link
                  className="wd-plan-cta"
                  to={info.popular || index === 0 ? WIND_LINKS.start : WIND_LINKS.demo}
                >
                  {plan.cta}
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      {/* ============ IA : appel à l'action ============ */}
      <section className="wd-ai wd-ai-final">
        <div className="wd-final" {...rv("top")}>
          <div className="wd-final-deco is-left" aria-hidden="true">
            <MiniAlert />
          </div>

          <div className="wd-final-deco is-right" aria-hidden="true">
            <MiniTime />
          </div>

          <span className="wd-avatars" aria-hidden="true">
            {windFinalAvatars.map((src) => (
              <img key={src} src={src} alt="" loading="lazy" />
            ))}
          </span>

          <small>{t("windAi.ai.final.badge")}</small>
          <h2>{t("windAi.ai.final.title")}</h2>

          <div className="wd-final-actions">
            <button
              type="button"
              className="wd-btn is-dark"
              onClick={() => setChatOpen(true)}
            >
              <span>{t("windAi.ai.intro.cta")}</span>
              <span className="wd-btn-tab" aria-hidden="true">
                <Icon name="arrow" />
              </span>
            </button>

            <Link className="wd-btn is-outline" to={WIND_LINKS.demo}>
              <span>{t("windAi.ai.final.demo")}</span>
              <span className="wd-btn-tab" aria-hidden="true">
                <Icon name="arrow" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* ============ 6. Liste numérotée ============ */}
      <section className="wd-list wd-wrap">
        {insightItems.map((item, index) => {
          const open = openRow === index;

          return (
            <div
              className={`wd-row ${open ? "is-open" : ""}`}
              key={index}
              {...rv(index % 2 === 0 ? "left" : "right", index * 0.08)}
            >
              <div className="wd-row-head">
                <span className="wd-row-number">0{index + 1}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>

                <button
                  type="button"
                  className="wd-toggle"
                  aria-expanded={open}
                  aria-controls={`wd-row-${index}`}
                  aria-label={item.title}
                  onClick={() => setOpenRow(open ? -1 : index)}
                >
                  <Icon name={open ? "chevron-up" : "chevron-down"} />
                </button>
              </div>

              {open && (
                <div className="wd-row-body" id={`wd-row-${index}`}>
                  <img
                    src={windInsightImages[index % windInsightImages.length]}
                    alt={item.title}
                    loading="lazy"
                  />

                  <ul>
                    {insightTags.map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* ============ 7. Ambitions durables ============ */}
      <section className="wd-empower wd-wrap">
        <div className="wd-empower-head">
          <h2 {...rv("left")}>{t("windAi.empower.title")}</h2>

          <div {...rv("right", 0.12)}>
            <p>{t("windAi.empower.text")}</p>

            <Link className="wd-btn" to={WIND_LINKS.start}>
              <span>{t("windAi.hero.cta")}</span>
              <span className="wd-btn-tab" aria-hidden="true">
                <Icon name="signal" />
              </span>
            </Link>
          </div>
        </div>

        <div className="wd-empower-grid">
          <figure className="wd-empower-photo" {...rv("left")}>
            <img src={windImages.empower} alt={t("windAi.empower.imageAlt")} loading="lazy" />

            <Link className="wd-chip is-blue" to={WIND_LINKS.learn}>
              {t("windAi.maintenance.learn")}
              <Icon name="arrow" />
            </Link>
          </figure>

          <div className="wd-features">
            {featureCards.map((item, index) => (
              <article
                key={index}
                className={activeFeature === index ? "is-active" : ""}
                {...rv("top", (index % 3) * 0.1)}
                tabIndex={0}
                onMouseEnter={() => setActiveFeature(index)}
                onFocus={() => setActiveFeature(index)}
              >
                <span aria-hidden="true">
                  <Icon name={FEATURE_ICONS[index % FEATURE_ICONS.length]} />
                </span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ============ 8. Avis ============ */}
      <section className="wd-reviews">
        <h2 {...rv("top")}>{t("windAi.reviews.title")}</h2>

        <div className="wd-wrap wd-reviews-inner" {...rv("top", 0.12)}>
          <button
            type="button"
            className="wd-round is-outline"
            aria-label={t("windAi.reviews.prev")}
            disabled={safeReview === 0}
            onClick={() => setReview(Math.max(safeReview - 1, 0))}
          >
            <Icon name="left" />
          </button>

          <div className="wd-viewport">
            <div
              className="wd-track"
              style={{
                "--shift": Math.max(safeReview - 1, 0),
                "--active": safeReview,
              }}
            >
              {reviews.map((item, index) => {
                const image = windReviewImages[index % windReviewImages.length];
                const rating = windReviewRatings[index % windReviewRatings.length];
                const state =
                  index === safeReview
                    ? "is-active"
                    : index < safeReview
                    ? "is-before"
                    : "is-after";

                /* Un calque non visible est désactivé (clavier et lecteurs d'écran) */
                const layer = (name) => ({
                  className: `wd-rv wd-rv-${name}`,
                  "aria-hidden": state !== `is-${name}`,
                  ref: (element) => {
                    if (!element) return;

                    if (state === `is-${name}`) element.removeAttribute("inert");
                    else element.setAttribute("inert", "");
                  },
                });

                return (
                  <article className={`wd-review ${state}`} key={index}>
                    {/* Avant : carte sombre */}
                    <div {...layer("before")}>
                      <Stars rating={rating} />

                      <div className="wd-review-person">
                        <img src={image} alt="" loading="lazy" />
                        <strong>{item.name}</strong>
                        <small>{item.role}</small>
                      </div>
                    </div>

                    {/* Après : photo plein cadre */}
                    <div {...layer("after")}>
                      <img src={image} alt="" loading="lazy" />

                      <div className="wd-review-person">
                        <strong>{item.name}</strong>
                        <small>{item.role}</small>
                      </div>
                    </div>

                    {/* Actif : photo + témoignage */}
                    <div {...layer("active")}>
                      <div className="wd-review-photo">
                        <img src={image} alt={item.name} loading="lazy" />
                        <div className="wd-review-person">
                          <strong>{item.name}</strong>
                          <small>{item.role}</small>
                        </div>
                      </div>

                      <div className="wd-review-text">
                        <span className="wd-quote" aria-hidden="true">
                          <Icon name="quote" />
                        </span>

                        <blockquote>{item.quote}</blockquote>

                        <div className="wd-review-foot">
                          <span>{t("windAi.reviews.first")}</span>
                          <span>{t("windAi.reviews.present")}</span>
                          <span>0{index + 1}</span>

                          <button
                            type="button"
                            className="wd-round is-blue"
                            aria-label={t("windAi.reviews.next")}
                            disabled={safeReview >= reviewCount - 1}
                            onClick={() =>
                              setReview(Math.min(safeReview + 1, reviewCount - 1))
                            }
                          >
                            <Icon name="right" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ============ Panneau AI Chat (en bas à droite) ============ */}
      <WindAiChat open={chatOpen} onOpenChange={setChatOpen} />
    </div>
  );
}