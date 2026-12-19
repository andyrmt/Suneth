import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useAuth } from "../../context/useAuth";
import {
  HERO_IMAGE_ENTREPRISES,
  HERO_IMAGE_PARTICULIERS,
} from "../../data/data";
import { windImages } from "../../data/windAiData";
import { sendQuoteRequest } from "../../quoteStore";
import { clearEstimate, readEstimate } from "../../startEstimate";
import {
  MAX_QUOTES,
  makeId,
  withActivity,
} from "../profile/profileUtils";
import { sendNotification } from "../../utils/notifications";

/* ========== Listes de choix (les textes sont dans les fichiers de langue) ========== */

const HOUSING = {
  particuliers: ["house", "building", "other"],
  entreprises: ["shop", "office", "industry", "warehouse", "farm"],
};

const OWNERSHIP = ["owner", "tenant"];
const ROOFS = ["tiles", "slate", "metal", "flat", "ground", "unknown"];
const TOPICS = [
  "installation",
  "maintenance",
  "study",
  "storage",
  "pro",
  "other",
];
const BUDGETS = ["b1", "b2", "b3", "b4", "unsure"];
const TIMELINES = ["asap", "m3", "m6", "m12", "exploring"];

/* Projet éolien & IA : les valeurs « housing », « topic » et « budget » restent
   dans les mêmes listes que le devis classique (la base de données ne change
   pas) ; seuls les libellés sont éoliens. Le reste est ajouté au message. */
const WIND_HOUSING = ["industry", "farm", "warehouse", "office"];
const WIND_TERRAINS = ["flat", "hills", "coast", "forest", "unknown"];
const WIND_DATA = ["measured", "estimated", "unknown"];
const WIND_AI = ["forecast", "maintenance", "monitoring", "reports"];
const WIND_TOPICS = ["installation", "maintenance", "study", "pro", "other"];

/* Mêmes limites que les règles Firestore */
const MAX_SHORT = 120;
const MAX_ADDRESS = 200;
const MAX_MESSAGE = 2000;

/* Début du message d'une demande « Éolien & IA » */
const WIND_TAG = "[Éolien & IA]";

/* ========== Petites fonctions ========== */

function pick(value, list) {
  return list.includes(value) ? value : "";
}

/* Chiffres uniquement (un point décimal accepté) */
function numberText(value) {
  const text = String(value ?? "")
    .replace(",", ".")
    .replace(/[^\d.]/g, "");

  const [whole, ...decimals] = text.split(".");

  return decimals.length
    ? `${whole}.${decimals.join("")}`.slice(0, 11)
    : whole.slice(0, 9);
}

const isValidNumber = (text) => /^\d{1,9}(\.\d{1,2})?$/.test(text);

function formatAddress(address) {
  return [
    address.street,
    [address.zip, address.city].filter(Boolean).join(" "),
    address.country,
  ]
    .filter(Boolean)
    .join(", ");
}

/* Référence lisible : SUN-2026-4821 */
function makeRef() {
  return `SUN-${new Date().getFullYear()}-${Math.floor(
    1000 + Math.random() * 9000
  )}`;
}

function makeRequestId() {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

/* Valeurs de départ : le profil pré-remplit ce qu'il connaît déjà */
function buildInitialForm(user, audience, estimate, t, wind = false) {
  const solar = user?.solar || {};
  const addresses = user?.addresses || [];
  const defaultAddress =
    addresses.find((item) => item.isDefault) || addresses[0];

  return {
    name: user?.name || "",
    phone: user?.phone || "",
    company: user?.company || "",
    sector: user?.sector || "",
    housing:
      pick(estimate?.housing, wind ? WIND_HOUSING : HOUSING[audience]) ||
      pick(solar.housing, wind ? WIND_HOUSING : HOUSING[audience]),
    ownership: pick(solar.ownership, OWNERSHIP),
    roofType: pick(solar.roofType, ROOFS),
    addressChoice: defaultAddress ? defaultAddress.id : "new",
    address: "",
    topic: !wind && audience === "entreprises" ? "pro" : "installation",
    monthlyBill: estimate
      ? numberText(estimate.monthlyBill)
      : numberText(solar.monthlyBill),
    consumption: numberText(solar.consumption),
    budget: wind ? "" : pick(solar.budget, BUDGETS),
    timeline: pick(solar.timeline, TIMELINES),
    /* Estimation faite sur /demarrer : résumée dans le message */
    message: estimate
      ? t("startPage.estimateMessage", {
          kwp: estimate.kwp,
          panels: estimate.panels,
          production: estimate.production,
          savings: estimate.savings,
          roof: estimate.roofArea,
        })
      : "",
    consent: false,
    /* Projet éolien & IA (ajoutés au message) */
    terrain: "",
    windData: "",
    turbines: "",
    power: "",
    ai: [],
  };
}

/* ========== Petits composants ========== */

export function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

function Section({ number, title, children }) {
  return (
    <section className="qt-section">
      <h2 className="qt-section-title">
        <span aria-hidden="true">{number}</span>
        {title}
      </h2>

      <div className="qt-section-body">{children}</div>
    </section>
  );
}

/* Photo de gauche + les 3 étapes */
export function Visual({ audience, t_, withSteps = true, image: custom }) {
  const image =
    custom ||
    (audience === "entreprises"
      ? HERO_IMAGE_ENTREPRISES
      : HERO_IMAGE_PARTICULIERS);

  return (
    <figure className="qt-visual">
      <img src={image} alt="" decoding="async" />

      {withSteps && (
        <figcaption className="qt-visual-steps">
          <strong>{t_("aside.stepsTitle")}</strong>

          <ol>
            {["s1", "s2", "s3"].map((key, index) => (
              <li key={key}>
                <span aria-hidden="true">{index + 1}</span>
                {t_(`aside.${key}.title`)}
              </li>
            ))}
          </ol>
        </figcaption>
      )}
    </figure>
  );
}

function Field({ id, label, error, hint, children, wide = false }) {
  return (
    <div className={`qt-field ${wide ? "qt-field-wide" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <small className="qt-hint">{hint}</small>}
      {error && (
        <small className="qt-error" id={`${id}-error`} role="alert">
          {error}
        </small>
      )}
    </div>
  );
}

/* Cartes à choisir (une seule réponse) */
function Choices({ name, legend, options, value, onChange, error, labelOf }) {
  return (
    <fieldset
      className="qt-choices-group"
      aria-invalid={Boolean(error)}
      id={`qt-${name}`}
      tabIndex={-1}
    >
      <legend>{legend}</legend>

      <div className="qt-choices">
        {options.map((option) => (
          <label className="qt-choice" key={option}>
            <input
              type="radio"
              name={`qt-${name}`}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            <span>{labelOf(option)}</span>
          </label>
        ))}
      </div>

      {error && (
        <small className="qt-error" role="alert">
          {error}
        </small>
      )}
    </fieldset>
  );
}

/* Cartes à cocher (plusieurs réponses) */
function MultiChoices({ name, legend, options, values, onChange, labelOf }) {
  return (
    <fieldset className="qt-choices-group" id={`qt-${name}`} tabIndex={-1}>
      <legend>{legend}</legend>

      <div className="qt-choices">
        {options.map((option) => (
          <label className="qt-choice" key={option}>
            <input
              type="checkbox"
              name={`qt-${name}`}
              value={option}
              checked={values.includes(option)}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...values, option]
                    : values.filter((item) => item !== option)
                )
              }
            />
            <span>{labelOf(option)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/* ========== Page ========== */

export default function QuotePage({ audience = "particuliers" }) {
  const { t, i18n } = useTranslation();
  const { user, authUser, updateProfile } = useAuth();
  const navigate = useNavigate();

  const language = (i18n.resolvedLanguage || "fr").slice(0, 2);
  const addresses = user?.addresses || [];

  const location = useLocation();

  /* Demande venue de la page « Éolien & IA » : /devis?type=eolien-ia
     (image, textes et préfixe du message adaptés aux éoliennes et à l'IA) */
  const isWind =
    new URLSearchParams(location.search).get("type") === "eolien-ia";

  /* Un projet éolien est réservé aux ENTREPRISES. C'est le TYPE du compte
     qui décide (pas le mode affiché) : un compte particulier ne peut pas
     l'envoyer, même en passant le sélecteur sur « Entreprises ». */
  const windBlocked = isWind && user?.type === "particuliers";

  /* Projet éolien : le formulaire est toujours celui d'une entreprise */
  const quoteAudience = isWind ? "entreprises" : audience;
  const isCompany = quoteAudience === "entreprises";

  /* Estimation venue de la page /demarrer (navigation ou mémoire de l'onglet) */
  const [estimate] = useState(() =>
    readEstimate(audience, location.state?.estimate)
  );

  const [form, setForm] = useState(() =>
    buildInitialForm(user, quoteAudience, isWind ? null : estimate, t, isWind)
  );
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  /* Un seul envoi à la fois + même identifiant en cas de nouvel essai */
  const lock = useRef(false);
  const pending = useRef(null);

  /* Le profil change (toggle Particuliers / Entreprises) : les listes
     de bâtiments ne sont plus les mêmes */
  const housingOptions = isWind ? WIND_HOUSING : HOUSING[quoteAudience];
  const housingValue = housingOptions.includes(form.housing)
    ? form.housing
    : "";

  const t_ = (key, options) => t(`quotePage.${key}`, options);
  const option = (group, key) =>
    t(`profilePage.project.options.${group}.${key}`);

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));

    /* Le formulaire a changé : un nouvel envoi aura un nouvel identifiant */
    pending.current = null;

    setErrors((current) => {
      if (!current[name]) return current;

      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  const onText = (name) => (event) => setField(name, event.target.value);
  const onNumber = (name) => (event) =>
    setField(name, numberText(event.target.value));

  function validate() {
    const found = {};

    if (form.name.trim().length < 2) found.name = t_("errors.name");

    if (
      form.phone.trim() &&
      form.phone.replace(/\D/g, "").length < 6
    ) {
      found.phone = t_("errors.phone");
    }

    if (!housingValue) found.housing = t_("errors.housing");

    if (form.monthlyBill && !isValidNumber(form.monthlyBill)) {
      found.monthlyBill = t_("errors.number");
    }

    if (form.consumption && !isValidNumber(form.consumption)) {
      found.consumption = t_("errors.number");
    }

    if (isWind) {
      if (form.turbines && !isValidNumber(form.turbines)) {
        found.turbines = t_("errors.number");
      }

      if (form.power && !isValidNumber(form.power)) {
        found.power = t_("errors.number");
      }
    }

    if (form.message.trim().length < 10) {
      found.message = t_("errors.message");
    }

    if (!form.consent) found.consent = t_("errors.consent");

    return found;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (lock.current || sending || windBlocked) return;

    const found = validate();
    setErrors(found);

    const firstKey = Object.keys(found)[0];

    if (firstKey) {
      document
        .getElementById(`qt-${firstKey}`)
        ?.focus({ preventScroll: false });
      return;
    }

    /* authUser (AuthContext) expose l'identifiant sous le nom "id" */
    const uid = authUser?.id ?? authUser?.uid;

    if (!uid) {
      setSendError(t_("errors.send"));
      return;
    }

    lock.current = true;
    setSending(true);
    setSendError("");

    /* Même document si la personne réessaie sans rien changer */
    if (!pending.current) {
      pending.current = {
        id: makeRequestId(),
        ref: makeRef(),
        createdAt: new Date().toISOString(),
      };
    }

    const { id: requestId, ref, createdAt } = pending.current;

    const savedAddress = addresses.find(
      (item) => item.id === form.addressChoice
    );

    const address = (
      savedAddress ? formatAddress(savedAddress) : form.address
    )
      .trim()
      .slice(0, MAX_ADDRESS);

    /* Projet éolien & IA : l'équipe le voit dès les premiers mots du message */
    let message = form.message.trim();

    if (isWind) {
      /* Les réponses propres à l'éolien sont écrites en français (lues par l'équipe) */
      const tf = i18n.getFixedT("fr");
      const w = (key, options) => tf(`quotePage.wind.${key}`, options);
      const lines = [
        `${w("summary.topic")} : ${w(`topics.${form.topic}`)}`,
        `${w("summary.siteType")} : ${w(`siteTypes.${housingValue}`)}`,
        form.terrain && `${w("summary.terrain")} : ${w(`terrains.${form.terrain}`)}`,
        form.windData && `${w("summary.windData")} : ${w(`windData.${form.windData}`)}`,
        form.turbines && `${w("summary.turbines")} : ${form.turbines}`,
        form.power && `${w("summary.power")} : ${form.power}`,
        form.ai.length > 0 &&
          `${w("summary.ai")} : ${form.ai.map((key) => w(`ai.${key}`)).join(", ")}`,
      ].filter(Boolean);

      message = `${WIND_TAG}\n${lines.join("\n")}\n\n${message}`;
    }

    message = message.slice(0, MAX_MESSAGE);

    /* Ce qui part vers l'équipe (aucun mot de passe, jamais) */
    const payload = {
      uid,
      ref,
      createdAt,
      status: "received",
      audience: quoteAudience,
      language,
      consent: true,
      contact: {
        name: form.name.trim().slice(0, MAX_SHORT),
        email: String(authUser.email || user?.email || "").slice(0, 200),
        phone: form.phone.trim().slice(0, 40),
        company: isCompany
          ? form.company.trim().slice(0, MAX_SHORT)
          : "",
        sector: isCompany
          ? form.sector.trim().slice(0, MAX_SHORT)
          : "",
      },
      site: {
        housing: housingValue,
        ownership: isCompany ? "" : form.ownership,
        roofType: isWind ? "" : form.roofType,
        address,
      },
      project: {
        topic: form.topic,
        monthlyBill: form.monthlyBill
          ? Number(form.monthlyBill)
          : null,
        consumption: form.consumption
          ? Number(form.consumption)
          : null,
        budget: form.budget,
        timeline: form.timeline,
      },
      message,
    };

    try {
      await sendQuoteRequest(requestId, payload);
    } catch (error) {
      console.error("Envoi du devis impossible :", error);

      const code = String(error?.code || "");
      const network =
        code.includes("timeout") ||
        code.includes("unavailable") ||
        code.includes("network");

      setSendError(
        network ? t_("errors.network") : t_("errors.send")
      );
      lock.current = false;
      setSending(false);
      return;
    }

    /* La demande est partie. On l'ajoute aussi dans « Mes devis » ;
       si cette étape échoue, la demande reste bien envoyée. */
    let profileSaved = true;

    try {
      const quote = {
        id: makeId(),
        /* Lien avec le document « quoteRequests » : sert à le supprimer aussi */
        requestId,
        remote: true,
        ref,
        createdAt,
        topic: form.topic,
        message,
        addressId: savedAddress ? savedAddress.id : "",
        project: null,
        status: "received",
      };

      await updateProfile(
        withActivity(user, "quoteCreated", {
          quotes: [quote, ...(user?.quotes || [])].slice(0, MAX_QUOTES),
        })
      );

      /* Notification dans la cloche (facultative) */
      sendNotification(
        user,
        updateProfile,
        "quoteCreated",
        { ref },
        "/profil#commandes"
      );
    } catch (error) {
      console.error("Devis non ajouté au profil :", error);
      profileSaved = false;
    }

    pending.current = null;
    lock.current = false;
    setSending(false);

    /* L'estimation a servi : on l'oublie */
    clearEstimate();

    /* Page de confirmation : « Votre demande a bien été envoyée » */
    navigate("/devis/confirmation", {
      replace: true,
      state: { ref, profileSaved, name: form.name.trim(), wind: isWind },
    });
  }

  /* ========== Formulaire ========== */

  const heroKey = isCompany ? "entreprises" : "particuliers";

  /* Compte particulier : pas de demande éolienne, on explique pourquoi */
  if (windBlocked) {
    return (
      <div className="qt">
        <div className="qt-stage is-blocked">
          <div className="container">
            <div className="qt-shell is-blocked">
              <Visual
                audience="entreprises"
                t_={t_}
                image={windImages.hero}
                withSteps={false}
              />

              <section className="qt-panel is-blocked">
                <header className="qt-head">
                  <p className="qt-eyebrow">{t_("wind.eyebrow")}</p>
                  <h1>{t_("wind.blockedTitle")}</h1>
                  <p>{t_("wind.blockedText")}</p>
                </header>

                <div className="qt-submit-row">
                  <Link className="qt-button" to="/devis">
                    {t_("wind.blockedSolar")}
                  </Link>

                  <Link className="qt-button" to="/eolien-ia">
                    {t_("wind.blockedBack")}
                  </Link>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="qt">
      <div className="qt-stage">
        <div className="container">
          <div className="qt-shell">
            <Visual
              audience={quoteAudience}
              t_={t_}
              image={isWind ? windImages.hero : undefined}
            />

            <form
              className="qt-panel"
              onSubmit={handleSubmit}
              noValidate
            >
              <header className="qt-head">
                <p className="qt-eyebrow">
                  {isWind ? t_("wind.eyebrow") : t_("eyebrow")}
                </p>
                <h1>
                  {isWind
                    ? t_("wind.title")
                    : t(`data.audienceContent.${heroKey}.navCta`)}
                </h1>
                <p>
                  {isWind
                    ? t_("wind.text")
                    : t_(`hero.${heroKey}.text`)}
                </p>
              </header>

          {/* 1. Coordonnées */}
          <Section
            number="1"
            title={t_("sections.contact")}
          >
            <div className="qt-grid">
              <Field
                id="qt-name"
                label={t_("fields.name")}
                error={errors.name}
              >
                <input
                  id="qt-name"
                  type="text"
                  autoComplete="name"
                  maxLength={MAX_SHORT}
                  value={form.name}
                  placeholder={t_("placeholders.name")}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={
                    errors.name ? "qt-name-error" : undefined
                  }
                  onChange={onText("name")}
                />
              </Field>

              <Field
                id="qt-email"
                label={t_("fields.email")}
                hint={t_("emailHint")}
              >
                <input
                  id="qt-email"
                  type="email"
                  value={authUser?.email || user?.email || ""}
                  readOnly
                  tabIndex={-1}
                />
              </Field>

              <Field
                id="qt-phone"
                label={t_("fields.phone")}
                error={errors.phone}
                wide={!isCompany}
              >
                <input
                  id="qt-phone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={40}
                  value={form.phone}
                  placeholder={t_("placeholders.phone")}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={
                    errors.phone ? "qt-phone-error" : undefined
                  }
                  onChange={onText("phone")}
                />
              </Field>

              {isCompany && (
                <>
                  <Field id="qt-company" label={t_("fields.company")}>
                    <input
                      id="qt-company"
                      type="text"
                      autoComplete="organization"
                      maxLength={MAX_SHORT}
                      value={form.company}
                      placeholder={t_("placeholders.company")}
                      onChange={onText("company")}
                    />
                  </Field>

                  <Field
                    id="qt-sector"
                    label={t_("fields.sector")}
                    wide
                  >
                    <input
                      id="qt-sector"
                      type="text"
                      maxLength={MAX_SHORT}
                      value={form.sector}
                      placeholder={t_("placeholders.sector")}
                      onChange={onText("sector")}
                    />
                  </Field>
                </>
              )}
            </div>
          </Section>

          {isWind ? (
            <>
          {/* 2. Site éolien */}
          <Section number="2" title={t_("wind.sections.site")}>
            <Choices
              name="housing"
              legend={t_("wind.fields.siteType")}
              options={housingOptions}
              value={housingValue}
              error={errors.housing}
              labelOf={(key) => t_(`wind.siteTypes.${key}`)}
              onChange={(value) => setField("housing", value)}
            />

            <div className="qt-grid">
              <Field id="qt-terrain" label={t_("wind.fields.terrain")}>
                <select
                  id="qt-terrain"
                  value={form.terrain}
                  onChange={onText("terrain")}
                >
                  <option value="">{t_("choose")}</option>
                  {WIND_TERRAINS.map((key) => (
                    <option key={key} value={key}>
                      {t_(`wind.terrains.${key}`)}
                    </option>
                  ))}
                </select>
              </Field>

              <Field id="qt-windData" label={t_("wind.fields.windData")}>
                <select
                  id="qt-windData"
                  value={form.windData}
                  onChange={onText("windData")}
                >
                  <option value="">{t_("choose")}</option>
                  {WIND_DATA.map((key) => (
                    <option key={key} value={key}>
                      {t_(`wind.windData.${key}`)}
                    </option>
                  ))}
                </select>
              </Field>

              {addresses.length > 0 ? (
                <Field
                  id="qt-addressChoice"
                  label={t_("wind.fields.address")}
                  wide
                >
                  <select
                    id="qt-addressChoice"
                    value={form.addressChoice}
                    onChange={onText("addressChoice")}
                  >
                    {addresses.map((item) => (
                      <option key={item.id} value={item.id}>
                        {formatAddress(item)}
                      </option>
                    ))}
                    <option value="new">{t_("addressNew")}</option>
                  </select>
                </Field>
              ) : null}

              {(addresses.length === 0 ||
                form.addressChoice === "new") && (
                <Field
                  id="qt-address"
                  label={t_("wind.fields.address")}
                  wide
                >
                  <input
                    id="qt-address"
                    type="text"
                    maxLength={MAX_ADDRESS}
                    value={form.address}
                    placeholder={t_("wind.placeholders.address")}
                    onChange={onText("address")}
                  />
                </Field>
              )}
            </div>
          </Section>

          {/* 3. Projet éolien */}
          <Section number="3" title={t_("wind.sections.project")}>
            <div className="qt-grid">
              <Field id="qt-topic" label={t_("wind.fields.topic")} wide>
                <select
                  id="qt-topic"
                  value={form.topic}
                  onChange={onText("topic")}
                >
                  {WIND_TOPICS.map((key) => (
                    <option key={key} value={key}>
                      {t_(`wind.topics.${key}`)}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                id="qt-turbines"
                label={t_("wind.fields.turbines")}
                error={errors.turbines}
              >
                <input
                  id="qt-turbines"
                  type="text"
                  inputMode="decimal"
                  value={form.turbines}
                  placeholder={t_("wind.placeholders.turbines")}
                  aria-invalid={Boolean(errors.turbines)}
                  onChange={onNumber("turbines")}
                />
              </Field>

              <Field
                id="qt-power"
                label={t_("wind.fields.power")}
                error={errors.power}
              >
                <input
                  id="qt-power"
                  type="text"
                  inputMode="decimal"
                  value={form.power}
                  placeholder={t_("wind.placeholders.power")}
                  aria-invalid={Boolean(errors.power)}
                  onChange={onNumber("power")}
                />
              </Field>

              <Field
                id="qt-consumption"
                label={t_("wind.fields.consumption")}
                error={errors.consumption}
              >
                <input
                  id="qt-consumption"
                  type="text"
                  inputMode="decimal"
                  value={form.consumption}
                  placeholder={t_("wind.placeholders.consumption")}
                  aria-invalid={Boolean(errors.consumption)}
                  onChange={onNumber("consumption")}
                />
              </Field>

              <Field id="qt-budget" label={t_("wind.fields.budget")}>
                <select
                  id="qt-budget"
                  value={form.budget}
                  onChange={onText("budget")}
                >
                  <option value="">{t_("choose")}</option>
                  {BUDGETS.map((key) => (
                    <option key={key} value={key}>
                      {t_(`wind.budgets.${key}`)}
                    </option>
                  ))}
                </select>
              </Field>

              <Field id="qt-timeline" label={t_("wind.fields.timeline")}>
                <select
                  id="qt-timeline"
                  value={form.timeline}
                  onChange={onText("timeline")}
                >
                  <option value="">{t_("choose")}</option>
                  {TIMELINES.map((key) => (
                    <option key={key} value={key}>
                      {option("timeline", key)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <MultiChoices
              name="ai"
              legend={t_("wind.fields.ai")}
              options={WIND_AI}
              values={form.ai}
              labelOf={(key) => t_(`wind.ai.${key}`)}
              onChange={(value) => setField("ai", value)}
            />
          </Section>

            </>
          ) : (
            <>
          {/* 2. Site */}
          <Section
            number="2"
            title={t_("sections.site")}
          >
            <Choices
              name="housing"
              legend={t_("fields.housing")}
              options={housingOptions}
              value={housingValue}
              error={errors.housing}
              labelOf={(key) => option("housing", key)}
              onChange={(value) => setField("housing", value)}
            />

            {!isCompany && (
              <Choices
                name="ownership"
                legend={t_("fields.ownership")}
                options={OWNERSHIP}
                value={form.ownership}
                labelOf={(key) => option("ownership", key)}
                onChange={(value) => setField("ownership", value)}
              />
            )}

            <div className="qt-grid">
              <Field
                id="qt-roofType"
                label={t_("fields.roofType")}
              >
                <select
                  id="qt-roofType"
                  value={form.roofType}
                  onChange={onText("roofType")}
                >
                  <option value="">{t_("choose")}</option>
                  {ROOFS.map((key) => (
                    <option key={key} value={key}>
                      {option("roofType", key)}
                    </option>
                  ))}
                </select>
              </Field>

              {addresses.length > 0 ? (
                <Field
                  id="qt-addressChoice"
                  label={t_("fields.address")}
                >
                  <select
                    id="qt-addressChoice"
                    value={form.addressChoice}
                    onChange={onText("addressChoice")}
                  >
                    {addresses.map((item) => (
                      <option key={item.id} value={item.id}>
                        {formatAddress(item)}
                      </option>
                    ))}
                    <option value="new">{t_("addressNew")}</option>
                  </select>
                </Field>
              ) : null}

              {(addresses.length === 0 ||
                form.addressChoice === "new") && (
                <Field
                  id="qt-address"
                  label={
                    addresses.length > 0
                      ? t_("fields.addressNew")
                      : t_("fields.address")
                  }
                  wide={addresses.length === 0}
                >
                  <input
                    id="qt-address"
                    type="text"
                    autoComplete="street-address"
                    maxLength={MAX_ADDRESS}
                    value={form.address}
                    placeholder={t_("placeholders.address")}
                    onChange={onText("address")}
                  />
                </Field>
              )}
            </div>
          </Section>

          {/* 3. Projet */}
          <Section
            number="3"
            title={t_("sections.project")}
          >
            <div className="qt-grid">
              <Field
                id="qt-topic"
                label={t_("fields.topic")}
                wide
              >
                <select
                  id="qt-topic"
                  value={form.topic}
                  onChange={onText("topic")}
                >
                  {TOPICS.map((key) => (
                    <option key={key} value={key}>
                      {t(`profilePage.orders.topics.${key}`)}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                id="qt-monthlyBill"
                label={t_("fields.monthlyBill")}
                error={errors.monthlyBill}
              >
                <input
                  id="qt-monthlyBill"
                  type="text"
                  inputMode="decimal"
                  value={form.monthlyBill}
                  placeholder={t_("placeholders.monthlyBill")}
                  aria-invalid={Boolean(errors.monthlyBill)}
                  aria-describedby={
                    errors.monthlyBill
                      ? "qt-monthlyBill-error"
                      : undefined
                  }
                  onChange={onNumber("monthlyBill")}
                />
              </Field>

              <Field
                id="qt-consumption"
                label={t_("fields.consumption")}
                error={errors.consumption}
              >
                <input
                  id="qt-consumption"
                  type="text"
                  inputMode="decimal"
                  value={form.consumption}
                  placeholder={t_("placeholders.consumption")}
                  aria-invalid={Boolean(errors.consumption)}
                  aria-describedby={
                    errors.consumption
                      ? "qt-consumption-error"
                      : undefined
                  }
                  onChange={onNumber("consumption")}
                />
              </Field>

              <Field id="qt-budget" label={t_("fields.budget")}>
                <select
                  id="qt-budget"
                  value={form.budget}
                  onChange={onText("budget")}
                >
                  <option value="">{t_("choose")}</option>
                  {BUDGETS.map((key) => (
                    <option key={key} value={key}>
                      {t(
                        `profilePage.project.options.budget.${quoteAudience}.${key}`
                      )}
                    </option>
                  ))}
                </select>
              </Field>

              <Field id="qt-timeline" label={t_("fields.timeline")}>
                <select
                  id="qt-timeline"
                  value={form.timeline}
                  onChange={onText("timeline")}
                >
                  <option value="">{t_("choose")}</option>
                  {TIMELINES.map((key) => (
                    <option key={key} value={key}>
                      {option("timeline", key)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Section>

            </>
          )}

          {/* 4. Message */}
          <Section
            number="4"
            title={t_("sections.message")}
          >
            <Field
              id="qt-message"
              label={t_("fields.message")}
              error={errors.message}
              wide
            >
              <textarea
                id="qt-message"
                rows={5}
                maxLength={MAX_MESSAGE}
                value={form.message}
                placeholder={
                  isWind
                    ? t_("wind.messagePlaceholder")
                    : t_("placeholders.message")
                }
                aria-invalid={Boolean(errors.message)}
                aria-describedby={
                  errors.message ? "qt-message-error" : undefined
                }
                onChange={onText("message")}
              />
            </Field>

            <label className="qt-consent">
              <input
                id="qt-consent"
                type="checkbox"
                checked={form.consent}
                aria-invalid={Boolean(errors.consent)}
                onChange={(event) =>
                  setField("consent", event.target.checked)
                }
              />
              <span>{t_("consent")}</span>
            </label>

            {errors.consent && (
              <small className="qt-error" role="alert">
                {errors.consent}
              </small>
            )}
          </Section>

          <div className="qt-submit-row">
            {sendError && (
              <p className="qt-alert" role="alert">
                {sendError}
              </p>
            )}

            <button
              className="qt-button"
              type="submit"
              disabled={sending}
            >
              {sending ? t_("sending") : t_("submit")}
            </button>
          </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}