import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { formatPrice } from "../../data/data";
import useReveal from "../../utils/useReveal";
import Icon from "./WindAiIcon";
import WindAiChat from "./WindAiChat";
import {
  WIND_LINKS,
  discoverAvatars,
  discoverDesignedIcons,
  discoverImage,
  discoverStatIcons,
  discoverStripIcons,
  windAiForecast,
  windAiOrbit,
  windAiPlans,
} from "../../data/windAiData";

/* Sponsors de cette page : fichier à part, indépendant de la page Éolien & IA */
import { discoverSponsors } from "../../data/discoverSponsors";

/* Le CSS de cette page est séparé de wind-ai.css */
import "../../discover-ai.css";

/* Animation d'apparition : « left », « right » ou « top » (useReveal) */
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

/* Logo d'un sponsor : l'image vient de son adresse (logo). Si elle ne se charge pas,
   on affiche le nom à la place : la bande reste complète. */
function SponsorLogo({ sponsor, hidden }) {
  const [failed, setFailed] = useState(false);

  if (sponsor.logo && !failed) {
    return (
      <img
        src={sponsor.logo}
        alt={hidden ? "" : sponsor.name}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <>
      {sponsor.icon && (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={sponsor.icon} />
        </svg>
      )}
      <span>{sponsor.name}</span>
    </>
  );
}

/* Liste des sponsors (écrite deux fois pour que le défilement soit sans fin) */
function SponsorList({ hidden = false, label }) {
  return (
    <ul
      className="dc-logos"
      aria-hidden={hidden || undefined}
      aria-label={hidden ? undefined : label}
    >
      {discoverSponsors.map((sponsor) => (
        <li key={sponsor.id} className="dc-sponsor" data-brand={sponsor.brand}>
          <SponsorLogo sponsor={sponsor} hidden={hidden} />
        </li>
      ))}
    </ul>
  );
}

/* Petite touche clavier : « Ask the AI » */
function Hint({ before, keyLabel, after }) {
  return (
    <p className="dc-hint">
      <span>{before}</span>
      <kbd>{keyLabel}</kbd>
      <span>{after}</span>
    </p>
  );
}

/* Onde sonore (barres animées) */
function Wave({ bars = 9 }) {
  return (
    <span className="dc-wave" aria-hidden="true">
      {Array.from({ length: bars }, (_, index) => (
        <i key={index} style={{ "--i": index }} />
      ))}
    </span>
  );
}

/* Fenêtre de navigateur (3 points + adresse) */
function WindowBar({ url }) {
  return (
    <div className="dc-window-bar" aria-hidden="true">
      <span className="dc-dots">
        <i />
        <i />
        <i />
      </span>
      {url && <span className="dc-url">{url}</span>}
    </div>
  );
}

/* Pastille ronde « note » : mini courbe de prévision */
function MiniForecast() {
  return (
    <div className="dc-bars" aria-hidden="true">
      {windAiForecast.bars.map((value, index) => (
        <i
          key={index}
          className={index === windAiForecast.highlight ? "is-hot" : ""}
          style={{ "--h": `${value}%` }}
        />
      ))}
    </div>
  );
}

/* Conversation d'exemple : se rejoue toutes les minutes */
const CYCLE = 60000; /* durée d'un cycle, en millisecondes */
const TICK = 70; /* vitesse de frappe : un mot toutes les 70 ms */
const FIRST_WAIT = 700;
const DOTS_WAIT = 1100;
const TURN_GAP = 2200;

function buildTimeline(turns) {
  let at = FIRST_WAIT;

  return turns.map((turn) => {
    const words = String(turn.a || "").split(" ");
    const userAt = at;
    const dotsAt = userAt + 800;
    const aiAt = dotsAt + DOTS_WAIT;
    const aiEnd = aiAt + words.length * TICK;

    at = aiEnd + TURN_GAP;

    return { turn, words, userAt, dotsAt, aiAt };
  });
}

function HeroChat() {
  const { t } = useTranslation();
  const turns = asList(t("windAi.discover.hero.demo.turns", { returnObjects: true }));
  const timeline = buildTimeline(turns);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")
      .matches;

    if (reduce) {
      setElapsed(CYCLE - 1);
      return undefined;
    }

    let start = Date.now();

    const timer = setInterval(() => {
      let value = Date.now() - start;

      /* Nouvelle minute : la conversation recommence au début */
      if (value >= CYCLE) {
        start = Date.now();
        value = 0;
      }

      setElapsed(value);
    }, TICK);

    return () => clearInterval(timer);
  }, []);

  return (
    <div
      className="dc-demo dc-skel"
      role="img"
      aria-label={t("windAi.discover.hero.demo.aria")}
    >
      <header>
        <span aria-hidden="true">
          <Icon name="spark" />
        </span>
        <div>
          <strong>{t("windAi.discover.app.chatName")}</strong>
          <small>
            <i aria-hidden="true" />
            {t("windAi.discover.hero.demo.status")}
          </small>
        </div>
      </header>

      <div className="dc-demo-body" aria-hidden="true">
        {timeline.map((step, index) => {
          const showUser = elapsed >= step.userAt;
          const typing = elapsed >= step.dotsAt && elapsed < step.aiAt;
          const count = Math.max(
            0,
            Math.min(step.words.length, Math.floor((elapsed - step.aiAt) / TICK) + 1)
          );
          const showAi = elapsed >= step.aiAt;

          return (
            <div className="dc-demo-turn" key={index}>
              {showUser && <p className="dc-msg is-me">{step.turn.q}</p>}
              {typing && (
                <p className="dc-msg is-ai dc-typing">
                  <i />
                  <i />
                  <i />
                </p>
              )}
              {showAi && (
                <p className="dc-msg is-ai">
                  {step.words.slice(0, count).join(" ")}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="dc-chat-input">
        <span>{t("windAi.discover.app.placeholder")}</span>
      </div>
    </div>
  );
}

/* Suivi en direct : fenêtre animée (graphique, message de l'IA qui s'écrit) */
const LIVE_CYCLE = 16000;
const LIVE_TICK = 60;
const LIVE_SPARKS = [
  [40, 64, 52, 78, 60, 88, 70],
  [58, 72, 66, 90, 84, 96, 92],
  [30, 44, 38, 52, 46, 60, 55],
  [70, 62, 80, 74, 90, 82, 94],
  [50, 56, 48, 62, 58, 54, 64],
];
const LIVE_LINE =
  "M0 92 C40 86 70 60 110 66 S180 98 220 70 S290 24 340 38 S420 80 470 50 S540 18 600 30";

function LiveWindow({ sites }) {
  const { t } = useTranslation();
  const rootRef = useRef(null);
  const [elapsed, setElapsed] = useState(0);
  const [visible, setVisible] = useState(false);

  const kpis = asList(t("windAi.discover.live.kpis", { returnObjects: true }));
  const chips = asList(t("windAi.discover.live.chips", { returnObjects: true }));

  const message = String(t("windAi.discover.live.message") || "");
  const words = message.split(" ");

  /* Les temps de la séquence (millisecondes) */
  const THINK_AT = 900;
  const WRITE_AT = 2400;
  const WRITE_END = WRITE_AT + words.length * LIVE_TICK;
  const MENTION_AT = WRITE_END + 700;
  const CHIPS_AT = MENTION_AT + 900;

  /* La séquence ne tourne que lorsque la fenêtre est à l'écran */
  useEffect(() => {
    const node = rootRef.current;

    if (!node || !("IntersectionObserver" in window)) {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.2 }
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")
      .matches;

    if (reduce) {
      setElapsed(LIVE_CYCLE - 1);
      return undefined;
    }

    if (!visible) return undefined;

    let start = Date.now() - elapsed;

    const timer = setInterval(() => {
      let value = Date.now() - start;

      if (value >= LIVE_CYCLE) {
        start = Date.now();
        value = 0;
      }

      setElapsed(value);
    }, LIVE_TICK);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const thinking = elapsed >= THINK_AT && elapsed < WRITE_AT;
  const count = Math.max(
    0,
    Math.min(words.length, Math.floor((elapsed - WRITE_AT) / LIVE_TICK) + 1)
  );
  const showMessage = elapsed >= WRITE_AT;
  const showMention = elapsed >= MENTION_AT;
  const showChips = elapsed >= CHIPS_AT;

  return (
    <div className="dc-window dc-live-window dc-skel" ref={rootRef}>
      <div className="dc-window-bar is-colored" aria-hidden="true">
        <span className="dc-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="dc-url">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
            <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
          </svg>
          {t("windAi.discover.app.url")}
        </span>
        <span className="dc-bar-tools">
          <Icon name="search" />
          <Icon name="bell" />
        </span>
      </div>

      <div className="dc-slack">
        <nav className="dc-side" aria-label={t("windAi.discover.live.sidebar")}>
          <strong>{t("windAi.discover.live.sidebar")}</strong>
          <ul>
            {sites.map((site, index) => (
              <li key={index} className={index === 1 ? "is-on" : ""}>
                <span className="dc-site-dot" aria-hidden="true" />
                <span className="dc-site-name">
                  {site.name}
                  <small>{site.value}</small>
                </span>
                <span className="dc-spark" aria-hidden="true">
                  {LIVE_SPARKS[index % LIVE_SPARKS.length].map((v, n) => (
                    <i key={n} style={{ "--h": `${v}%`, "--n": n }} />
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </nav>

        <div className="dc-thread">
          <div className="dc-live-top">
            <div>
              <h3>{sites[1]?.name}</h3>
              <small>{t("windAi.discover.live.chart")}</small>
            </div>
            <span className="dc-live">
              <i className="dc-live-dot" aria-hidden="true" />
              {t("windAi.discover.live.status")}
            </span>
          </div>

          <div className="dc-chart" aria-hidden="true">
            <svg viewBox="0 0 600 120" preserveAspectRatio="none">
              <path className="dc-chart-area" d={`${LIVE_LINE} L600 120 L0 120 Z`} />
              <path className="dc-chart-line" d={LIVE_LINE} pathLength="1" />
            </svg>
            <span className="dc-chart-dot" />
          </div>

          <ul className="dc-kpis">
            {kpis.map((kpi, index) => (
              <li key={index}>
                <small>{kpi.label}</small>
                <strong>{kpi.value}</strong>
              </li>
            ))}
          </ul>

          <p className="dc-day">{t("windAi.discover.live.today")}</p>

          <div className="dc-post">
            <span className="dc-post-avatar" aria-hidden="true">
              <Icon name="spark" />
            </span>
            <div>
              <strong>
                {t("windAi.discover.live.author")}
                <small>{t("windAi.discover.live.time")}</small>
              </strong>

              {thinking && (
                <p className="dc-thinking">
                  <span className="dc-typing">
                    <i />
                    <i />
                    <i />
                  </span>
                  {t("windAi.discover.live.analysing")}
                </p>
              )}

              {showMessage && <p>{words.slice(0, count).join(" ")}</p>}

              {showMention && (
                <p className="dc-mention">{t("windAi.discover.live.mention")}</p>
              )}

              {showChips && (
                <p className="dc-chips">
                  {chips.map((chip, index) => (
                    <span key={index}>
                      <Icon name={index === 0 ? "check" : "calendar"} />
                      {chip}
                    </span>
                  ))}
                </p>
              )}
            </div>
          </div>

          <div className="dc-composer">
            <span>{t("windAi.discover.live.placeholder")}</span>
            <b aria-hidden="true">
              <Icon name="send" />
            </b>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Phrase éclairée au défilement : chaque mot s'allume tour à tour */
function LitSentence({ text }) {
  const rootRef = useRef(null);
  const [lit, setLit] = useState(0);

  const tokens = String(text || "").split(" ").filter(Boolean);

  useEffect(() => {
    const root = rootRef.current;

    if (!root) return undefined;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")
      .matches;

    if (reduce) {
      setLit(tokens.length);
      return undefined;
    }

    let frame = 0;

    const update = () => {
      frame = 0;

      const rect = root.getBoundingClientRect();
      const height = window.innerHeight;
      /* 0 quand la phrase entre par le bas, 1 quand elle atteint 35 % */
      const start = height * 0.9;
      const end = height * 0.35;
      const progress = Math.min(
        1,
        Math.max(0, (start - rect.top) / (start - end + rect.height * 0.6))
      );
      const next = Math.round(progress * tokens.length);

      setLit((current) => (current === next ? current : next));
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  return (
    <p className="dc-sentence" ref={rootRef}>
      {tokens.map((token, index) => {
        const on = index < lit ? "is-lit" : "";

        if (token === "{wave}") {
          return (
            <span key={index} className={`dc-chip ${on}`} aria-hidden="true">
              <Wave bars={5} />
            </span>
          );
        }

        if (token === "{icon}") {
          return (
            <span key={index} className={`dc-chip ${on}`} aria-hidden="true">
              <Icon name="wind" />
            </span>
          );
        }

        return (
          <span key={index} className={`dc-word ${on}`}>
            {token}{" "}
          </span>
        );
      })}
    </p>
  );
}

export default function DiscoverAiPage() {
  const { t } = useTranslation();
  const rootRef = useReveal();

  const [chatOpen, setChatOpen] = useState(false);
  const [goals, setGoals] = useState(null);
  const [goalText, setGoalText] = useState("");

  const stats = asList(t("windAi.discover.app.stats", { returnObjects: true }));
  const tips = asList(t("windAi.discover.app.tips", { returnObjects: true }));
  const rows = asList(t("windAi.discover.how.data.rows", { returnObjects: true }));
  const examples = asList(
    t("windAi.discover.how.goals.examples", { returnObjects: true })
  );
  const strip = asList(t("windAi.discover.strip.items", { returnObjects: true }));
  const sites = asList(t("windAi.hero.sites", { returnObjects: true }));
  const reviews = asList(t("windAi.discover.love.items", { returnObjects: true }));
  const plans = asList(t("windAi.ai.pricing.plans", { returnObjects: true }));
  const includes = asList(
    t("windAi.discover.pricing.includes", { returnObjects: true })
  );

  const goalList = goals ?? examples;

  const addGoal = (event) => {
    event.preventDefault();

    const value = goalText.trim();

    if (!value) return;

    setGoals([...goalList, value].slice(-6));
    setGoalText("");
  };

  /* Avis : 2 à gauche, 1 texte + 1 image au centre, 2 à droite */
  const review = (index) => reviews[index] || {};

  const reviewCard = (index, direction, delay) => {
    const item = review(index);

    return (
      <article className="dc-card dc-review" {...rv(direction, delay)}>
        <header>
          <img src={discoverAvatars[index]} alt="" loading="lazy" />
          <div>
            <strong>{item.name}</strong>
            <small>{item.handle}</small>
          </div>
        </header>
        <p>{item.text}</p>
      </article>
    );
  };

  return (
    <div className="dc-page" ref={rootRef}>
      {/* Filtre « noir -> blanc » pour les logos noir et blanc (BMW) :
          le noir devient blanc, le blanc devient transparent, le transparent reste transparent */}
      <svg
        width="0"
        height="0"
        style={{ position: "absolute" }}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <filter id="dc-bw-to-white" colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 1
                      0 0 0 0 1
                      0 0 0 0 1
                      -0.2126 -0.7152 -0.0722 1 0"
            />
          </filter>
        </defs>
      </svg>

      {/* ============ Héros ============ */}
      <section className="dc-top">
        <div className="dc-top-bg" aria-hidden="true">
          <svg viewBox="0 0 735 360" preserveAspectRatio="xMidYMid slice">
            <rect width="735" height="360" fill="#0a86c4" />
            <polygon points="0,160 385,0 655,0 0,275" fill="#1596d8" />
            <polygon points="0,275 655,0 735,0 735,95 360,235 80,260 0,290" fill="#0d7fc4" />
            <polygon points="0,295 80,260 440,172 360,235 210,360 0,360" fill="#1f67b8" />
            <polygon points="0,330 80,262 330,248 215,360 0,360" fill="#175ca8" />
            <polygon points="655,0 735,0 735,95 360,235" fill="#0a3f7c" />
            <polygon points="735,92 735,205 410,360 215,360 365,238" fill="#0a4c92" />
            <polygon points="735,205 735,360 410,360" fill="#041f55" />
          </svg>
        </div>

        <div className="dc-wrap dc-hero">
          <div className="dc-hero-copy">
            <span className="dc-badge" {...rv("left")}>
              <Icon name="spark" />
              {t("windAi.discover.hero.badge")}
            </span>

            <h1 {...rv("left", 0.08)}>
              {t("windAi.discover.hero.titleLead")}
              <span>{t("windAi.discover.hero.titleAccent")}</span>
            </h1>

            <p className="dc-lead" {...rv("left", 0.16)}>
              {t("windAi.discover.hero.text")}
            </p>

            <div className="dc-actions" {...rv("left", 0.24)}>
              <Link className="dc-btn dc-btn-light" to={WIND_LINKS.demo}>
                {t("windAi.discover.hero.cta")}
                <span className="dc-tab" aria-hidden="true">
                  <Icon name="arrow" />
                </span>
              </Link>

              <button
                type="button"
                className="dc-btn dc-btn-ghost"
                onClick={() => setChatOpen(true)}
              >
                {t("windAi.discover.hero.chat")}
                <span className="dc-tab" aria-hidden="true">
                  <Icon name="spark" />
                </span>
              </button>
            </div>

            <div {...rv("left", 0.32)}>
              <Hint
                before={t("windAi.discover.hero.hintBefore")}
                keyLabel={t("windAi.discover.hero.hintKey")}
                after={t("windAi.discover.hero.hintAfter")}
              />
            </div>
          </div>

          <div className="dc-hero-visual" {...rv("right", 0.12)}>
            <HeroChat />
          </div>
        </div>
      </section>

      <div className="dc-wrap dc-stack">
        {/* ============ Fenêtre d'application ============ */}
        <section className="dc-window dc-skel" {...rv("top")}>
          <WindowBar url={t("windAi.discover.app.url")} />

          <div className="dc-app">
            <div className="dc-app-main">
              <div className="dc-stats">
                {stats.map((stat, index) => (
                  <article className="dc-stat" key={index}>
                    <span aria-hidden="true">
                      <Icon name={discoverStatIcons[index]} />
                    </span>
                    <strong>
                      {stat.value}
                      <small>{stat.unit}</small>
                    </strong>
                    <p>{stat.label}</p>
                  </article>
                ))}
              </div>

              <div className="dc-editor">
                <header>
                  <h3>{t("windAi.discover.app.forecastTitle")}</h3>
                  <span className="dc-live">
                    <Wave bars={5} />
                    {t("windAi.discover.app.listening")}
                  </span>
                </header>

                <p>{t("windAi.discover.app.forecastText")}</p>
                <MiniForecast />
              </div>
            </div>

            <aside className="dc-chat" aria-label={t("windAi.discover.app.chatName")}>
              <header>
                <span aria-hidden="true">
                  <Icon name="spark" />
                </span>
                <strong>{t("windAi.discover.app.chatName")}</strong>
              </header>

              <div className="dc-chat-body">
                <p className="dc-msg is-ai">{t("windAi.discover.app.hello")}</p>
                <p className="dc-msg is-me">{t("windAi.discover.app.question")}</p>
                <p className="dc-msg is-ai">
                  {t("windAi.discover.app.answerIntro")}
                  {tips.map((tip, index) => (
                    <span className="dc-tip" key={index}>
                      <b>{tip.title}</b>
                      {tip.text}
                    </span>
                  ))}
                </p>
              </div>

              <div className="dc-chat-input">
                <span>{t("windAi.discover.app.placeholder")}</span>
                <div>
                  <em>{t("windAi.discover.app.model")}</em>
                  <button type="button" onClick={() => setChatOpen(true)}>
                    {t("windAi.discover.app.send")}
                    <Icon name="send" />
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* ============ Logos ============ */}
        <div className="dc-marquee" {...rv("top", 0.05)}>
          <SponsorList label={t("windAi.discover.partnersAria")} />

          {/* Copie : la boucle est sans fin et sans saut */}
          <SponsorList hidden />
        </div>

        {/* ============ Comment ça marche ============ */}
        <section className="dc-section">
          <header className="dc-head">
            <div>
              <span className="dc-badge is-dark" {...rv("left")}>
                {t("windAi.discover.how.badge")}
              </span>
              <h2 {...rv("left", 0.08)}>{t("windAi.discover.how.title")}</h2>
            </div>

            <div className="dc-head-side" {...rv("right", 0.1)}>
              <p>{t("windAi.discover.how.text")}</p>
              <Link className="dc-btn dc-btn-dark" to={WIND_LINKS.demo}>
                {t("windAi.discover.how.cta")}
                <span className="dc-tab" aria-hidden="true">
                  <Icon name="arrow" />
                </span>
              </Link>
            </div>
          </header>

          <div className="dc-bento">
            <article className="dc-card dc-skel dc-wide" {...rv("left")}>
              <div className="dc-card-visual dc-rows">
                {rows.map((row, index) => (
                  <p key={index} className={index === 2 ? "is-hot" : ""}>
                    <Icon name={index === 2 ? "check" : "dots"} />
                    {row}
                  </p>
                ))}
              </div>
              <h3>{t("windAi.discover.how.data.title")}</h3>
              <p>{t("windAi.discover.how.data.text")}</p>
            </article>

            <article className="dc-card dc-skel dc-wide" {...rv("right", 0.08)}>
              <div className="dc-card-visual dc-bubble-box">
                <p className="dc-bubble">{t("windAi.discover.how.rules.bubble")}</p>
                <span className="dc-bubble-avatar" aria-hidden="true">
                  <Icon name="spark" />
                </span>
              </div>
              <h3>{t("windAi.discover.how.rules.title")}</h3>
              <p>{t("windAi.discover.how.rules.text")}</p>
            </article>

            <article className="dc-card dc-skel" {...rv("left", 0.04)}>
              <div className="dc-card-visual dc-goals">
                <form onSubmit={addGoal}>
                  <input
                    value={goalText}
                    onChange={(event) => setGoalText(event.target.value)}
                    placeholder={t("windAi.discover.how.goals.placeholder")}
                    aria-label={t("windAi.discover.how.goals.placeholder")}
                  />
                  <button type="submit" aria-label={t("windAi.discover.how.goals.add")}>
                    <Icon name="plus" />
                  </button>
                </form>

                <ul>
                  {goalList.map((goal, index) => (
                    <li key={`${goal}-${index}`}>{goal}</li>
                  ))}
                </ul>
              </div>
              <h3>{t("windAi.discover.how.goals.title")}</h3>
              <p>{t("windAi.discover.how.goals.text")}</p>
            </article>

            <article className="dc-card dc-skel" {...rv("top", 0.08)}>
              <div
                className="dc-card-visual dc-globe-box"
                role="img"
                aria-label={t("windAi.discover.how.language.aria")}
              >
                <svg viewBox="0 0 64 64" className="dc-globe" aria-hidden="true">
                  <circle cx="32" cy="32" r="24" />
                  <ellipse cx="32" cy="32" rx="10" ry="24" />
                  <path d="M8 32h48M12 20h40M12 44h40" />
                </svg>

                {windAiOrbit.map((node, index) => (
                  <span
                    key={index}
                    className="dc-orbit"
                    style={{ left: `${12 + node.x * 0.76}%`, top: `${14 + node.y * 0.72}%` }}
                    aria-hidden="true"
                  >
                    <Icon name={node.icon} />
                  </span>
                ))}
              </div>
              <h3>{t("windAi.discover.how.language.title")}</h3>
              <p>{t("windAi.discover.how.language.text")}</p>
            </article>

            <article className="dc-card dc-skel" {...rv("right", 0.04)}>
              <div className="dc-card-visual dc-lock-box">
                <span className="dc-lock" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <rect x="4.5" y="10.5" width="15" height="10" rx="3" />
                    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
                    <circle cx="12" cy="15.5" r="1.3" />
                  </svg>
                  {t("windAi.discover.how.history.lock")}
                </span>
              </div>
              <h3>{t("windAi.discover.how.history.title")}</h3>
              <p>{t("windAi.discover.how.history.text")}</p>
            </article>
          </div>
        </section>

        {/* ============ Trois colonnes ============ */}
        <section className="dc-strip dc-skel" {...rv("top")}>
          {strip.map((item, index) => (
            <article key={index} className={index === 1 ? "is-mid" : ""}>
              <span aria-hidden="true">
                <Icon name={discoverStripIcons[index]} />
              </span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </section>

        {/* ============ Grande phrase ============ */}
        <section className="dc-sentence-wrap">
          <LitSentence text={t("windAi.discover.sentence")} />
        </section>

        {/* ============ Suivi en direct ============ */}
        <section className="dc-section">
          <header className="dc-head">
            <div>
              <span className="dc-badge is-dark" {...rv("left")}>
                {t("windAi.discover.live.badge")}
              </span>
              <h2 {...rv("left", 0.08)}>{t("windAi.discover.live.title")}</h2>
            </div>

            <div className="dc-head-side" {...rv("right", 0.1)}>
              <p>{t("windAi.discover.live.text")}</p>
              <Link className="dc-btn dc-btn-dark" to={WIND_LINKS.demo}>
                {t("windAi.discover.live.cta")}
                <span className="dc-tab" aria-hidden="true">
                  <Icon name="arrow" />
                </span>
              </Link>
            </div>
          </header>

          <div className="dc-live-stage" {...rv("top", 0.1)}>
            <div className="dc-peek is-left" aria-hidden="true">
              <b />
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="dc-peek is-right" aria-hidden="true">
              <b />
              <i />
              <i />
              <i />
              <i />
            </div>

            <LiveWindow sites={sites} />
          </div>
        </section>

        {/* ============ Clarté ============ */}
        <section className="dc-clarity dc-skel" {...rv("top")}>
          <div>
            <h2>{t("windAi.discover.clarity.title")}</h2>
            <p>{t("windAi.discover.clarity.text")}</p>
            <Hint
              before={t("windAi.discover.clarity.hintBefore")}
              keyLabel={t("windAi.discover.clarity.hintKey")}
              after={t("windAi.discover.clarity.hintAfter")}
            />
          </div>

          <div
            className="dc-designed"
            role="img"
            aria-label={t("windAi.discover.clarity.designedAria")}
          >
            <small>{t("windAi.discover.clarity.designed")}</small>
            <ul aria-hidden="true">
              {discoverDesignedIcons.map((name, index) => (
                <li key={index}>
                  <Icon name={name} />
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ============ Avis ============ */}
        <section className="dc-section">
          <header className="dc-head is-center">
            <span className="dc-badge is-dark" {...rv("top")}>
              {t("windAi.discover.love.badge")}
            </span>
            <h2 {...rv("top", 0.08)}>{t("windAi.discover.love.title")}</h2>
          </header>

          <div className="dc-reviews">
            <div className="dc-col">
              {reviewCard(0, "left", 0)}
              {reviewCard(1, "left", 0.08)}
            </div>

            <div className="dc-col">
              {reviewCard(2, "top", 0.04)}
              <figure className="dc-card dc-photo" {...rv("top", 0.12)}>
                <img src={discoverImage} alt="" loading="lazy" />
              </figure>
            </div>

            <div className="dc-col">
              {reviewCard(3, "right", 0)}
              {reviewCard(4, "right", 0.08)}
            </div>
          </div>
        </section>

        {/* ============ Tarifs ============ */}
        <section className="dc-section" id="dc-pricing">
          <header className="dc-head is-center">
            <span className="dc-badge is-dark" {...rv("top")}>
              {t("windAi.discover.pricing.badge")}
            </span>
            <h2 {...rv("top", 0.08)}>{t("windAi.discover.pricing.title")}</h2>
            <p {...rv("top", 0.16)}>{t("windAi.discover.pricing.text")}</p>
          </header>

          <div className="dc-plans">
            {plans.map((plan, index) => {
              const info = windAiPlans[index % windAiPlans.length];
              const variant = ["outline", "dark", "text"][index % 3];

              return (
                <article
                  key={index}
                  className={`dc-card dc-plan dc-skel ${info.popular ? "is-popular" : ""}`}
                  {...rv(["left", "top", "right"][index % 3], (index % 3) * 0.08)}
                >
                  <header>
                    <h3>{plan.name}</h3>
                    {info.popular && (
                      <span className="dc-pill">
                        {t("windAi.ai.pricing.popular")}
                      </span>
                    )}
                  </header>

                  <p className="dc-plan-text">{plan.text}</p>

                  <strong className="dc-price">
                    {formatPrice(info.price)}
                    <small>{t("windAi.ai.pricing.period")}</small>
                  </strong>

                  <Link
                    className={`dc-plan-btn is-${variant}`}
                    to={WIND_LINKS.start}
                  >
                    {plan.cta}
                    <span className="dc-tab" aria-hidden="true">
                      <Icon name="arrow" />
                    </span>
                  </Link>

                  <p className="dc-includes">{includes[index]}</p>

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
                </article>
              );
            })}
          </div>
        </section>

        {/* ============ Appel final ============ */}
        <section className="dc-final dc-skel" {...rv("top")}>
          <div className="dc-final-copy">
            <span className="dc-badge">{t("windAi.discover.final.badge")}</span>
            <h2>{t("windAi.discover.final.title")}</h2>
            <p>{t("windAi.discover.final.text")}</p>

            <div className="dc-actions">
              <Link className="dc-btn dc-btn-light" to={WIND_LINKS.start}>
                {t("windAi.discover.final.quote")}
                <span className="dc-tab" aria-hidden="true">
                  <Icon name="arrow" />
                </span>
              </Link>
            </div>
          </div>

          <div className="dc-doc">
            <WindowBar />
            <div className="dc-doc-body">
              <h3>{t("windAi.discover.final.docTitle")}</h3>
              <p>{t("windAi.discover.final.docText")}</p>
            </div>

            <button
              type="button"
              className="dc-mic"
              onClick={() => setChatOpen(true)}
            >
              <span aria-hidden="true">
                <Icon name="spark" />
              </span>
              <Wave bars={7} />
              <b>{t("windAi.discover.final.chat")}</b>
            </button>
          </div>
        </section>
      </div>

      <WindAiChat open={chatOpen} onOpenChange={setChatOpen} />
    </div>
  );
}