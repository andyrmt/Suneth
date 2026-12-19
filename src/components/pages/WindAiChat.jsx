import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import Icon from "./WindAiIcon";

/* Retourne toujours une liste (jamais du texte) */
function asList(value) {
  return Array.isArray(value) ? value : [];
}

/* Durée de l'animation de fermeture, en millisecondes */
const CLOSE_DURATION = 220;

/* Téléphone : le chat prend tout l'écran (même seuil que le CSS) */
const PHONE_QUERY = "(max-width: 680px)";

/*
 * Vrai quand la page est prête et stable.
 * App.jsx met la classe « is-skeleton » sur <main> pendant le chargement, et
 * au rafraîchissement cette classe peut s'enlever et se remettre plusieurs
 * fois (session, profil, page…). Le bouton, rendu hors de <main> (portail),
 * attend donc que le skeleton soit parti depuis READY_DELAY millisecondes,
 * puis s'affiche UNE seule fois et ne se cache plus.
 */
const READY_DELAY = 400;

function usePageReady() {
  const [ready, setReady] = useState(false);
  const [assetsReady, setAssetsReady] = useState(false);

  /* Polices chargées : sans cela, l'icône s'affiche avant le texte du bouton
     (la police arrive un peu plus tard et le texte reste invisible). */
  useEffect(() => {
    let active = true;
    const done = () => active && setAssetsReady(true);
    const cap = window.setTimeout(done, 2000);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(done, done);
    } else {
      done();
    }

    return () => {
      active = false;
      window.clearTimeout(cap);
    };
  }, []);

  useEffect(() => {
    const main = document.querySelector("main");
    let timer = 0;

    const show = () => setReady(true);

    if (!main) {
      timer = window.setTimeout(show, READY_DELAY);
      return () => window.clearTimeout(timer);
    }

    const check = () => {
      window.clearTimeout(timer);

      if (main.classList.contains("is-skeleton")) return;

      timer = window.setTimeout(show, READY_DELAY);
    };

    check();

    const observer = new MutationObserver(check);
    observer.observe(main, { attributes: true, attributeFilter: ["class"] });

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  return ready && assetsReady;
}

/*
 * Panneau « AI Chat » (en bas à droite de la page Éolien & IA).
 * Version de démonstration : les réponses sont préenregistrées dans les
 * fichiers de langue (windAi.chat.topics). Pour brancher une vraie IA,
 * il faudra un serveur qui garde la clé secrète (jamais dans le site).
 *
 * Le bouton et le panneau sont rendus directement dans <body> (portail) :
 * ainsi, aucun parent de la page (animation, transform, overflow…) ne peut
 * les décaler ou les cacher. Ils restent toujours en bas à droite de l'écran.
 */
export default function WindAiChat({ open, onOpenChange }) {
  const { t, ready: translationsReady } = useTranslation();

  const topics = asList(t("windAi.chat.topics", { returnObjects: true }));

  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);

  /* Fermeture animée : le panneau s'efface avant de disparaître */
  const [closing, setClosing] = useState(false);

  /* Le bouton n'existe pas pendant le chargement : il apparaît une seule fois,
     avec son animation d'entrée, quand la page est prête et stable */
  const pageReady = usePageReady();

  const nextId = useRef(1);
  const timer = useRef(null);
  const closeTimer = useRef(null);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  /* Plus de réponse en attente quand on quitte la page */
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(closeTimer.current);
    },
    []
  );

  /* Ferme avec l'animation (même durée que « wd-chat-out » dans le CSS) */
  function requestClose() {
    if (closing) return;

    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) {
      onOpenChange(false);
      return;
    }

    setClosing(true);

    closeTimer.current = setTimeout(() => {
      setClosing(false);
      onOpenChange(false);
    }, CLOSE_DURATION);
  }

  /* Le curseur arrive dans le champ à l'ouverture (pas sur téléphone :
     le clavier se lèverait tout seul et cacherait la conversation) */
  useEffect(() => {
    if (!open) return;

    const phone = window.matchMedia(PHONE_QUERY).matches;

    if (!phone) inputRef.current?.focus({ preventScroll: true });
  }, [open]);

  /*
   * Téléphone : le panneau prend tout l'écran et suit la zone VISIBLE.
   * Quand le clavier s'ouvre (iPhone surtout), la zone visible rétrécit :
   * on lit sa hauteur (visualViewport) et le CSS cale le panneau dessus,
   * donc le champ de texte reste juste au-dessus du clavier.
   */
  useEffect(() => {
    if (!open) return undefined;

    const phone = window.matchMedia(PHONE_QUERY);
    const viewport = window.visualViewport;
    const root = document.documentElement;

    function clear() {
      root.style.removeProperty("--wd-vvh");
      root.style.removeProperty("--wd-vvt");
      root.classList.remove("wd-chat-kb", "wd-chat-lock");
    }

    function update() {
      if (!phone.matches) {
        clear();
        return;
      }

      const height = viewport ? viewport.height : window.innerHeight;
      const top = viewport ? viewport.offsetTop : 0;

      root.style.setProperty("--wd-vvh", `${height}px`);
      root.style.setProperty("--wd-vvt", `${top}px`);
      root.classList.add("wd-chat-lock");
      root.classList.toggle("wd-chat-kb", window.innerHeight - height > 120);

      /* La conversation reste calée sur le dernier message */
      const list = listRef.current;

      if (list) list.scrollTop = list.scrollHeight;
    }

    update();

    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    phone.addEventListener("change", update);

    return () => {
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      phone.removeEventListener("change", update);
      clear();
    };
  }, [open]);

  /* Toujours en bas de la conversation */
  useEffect(() => {
    const list = listRef.current;

    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, typing, open]);

  /* Échap ferme le panneau */
  useEffect(() => {
    if (!open) return undefined;

    function handleKey(event) {
      if (event.key === "Escape") requestClose();
    }

    window.addEventListener("keydown", handleKey);

    return () => window.removeEventListener("keydown", handleKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, closing, onOpenChange]);

  /* Numéro du sujet qui correspond à la question (-1 = aucun) */
  function topicFor(text) {
    const question = text.toLowerCase();

    return topics.findIndex((topic) =>
      asList(topic.keywords).some((word) =>
        question.includes(String(word).toLowerCase())
      )
    );
  }

  /*
   * Les messages gardent le NUMÉRO du sujet (et non le texte) : le texte est
   * recalculé à chaque affichage dans la langue active. Les sujets sont dans
   * le même ordre dans fr.json, en.json et es.json.
   * Une question tapée à la main reste telle quelle (elle n'a pas de traduction).
   */
  function push(role, content) {
    setMessages((current) => [
      ...current,
      { id: nextId.current++, role, ...content },
    ]);
  }

  /* Texte d'un message, dans la langue actuelle */
  function textOf(message) {
    if (message.role === "user") {
      return message.topic != null
        ? topics[message.topic]?.label ?? ""
        : message.text;
    }

    return message.topic >= 0 && topics[message.topic]
      ? topics[message.topic].answer
      : t("windAi.chat.fallback");
  }

  /* topic : numéro du sujet quand on clique une suggestion */
  function send(text, topic) {
    const clean = text.trim().slice(0, 300);

    if (!clean || typing) return;

    const answerTopic = topic != null ? topic : topicFor(clean);

    push("user", topic != null ? { topic } : { text: clean });
    setDraft("");
    setTyping(true);

    timer.current = setTimeout(() => {
      push("bot", { topic: answerTopic });
      setTyping(false);
    }, 700 + Math.min(clean.length * 8, 600));
  }

  function handleSubmit(event) {
    event.preventDefault();
    send(draft);
  }

  const started = messages.length > 0;

  const chat = (
    <div className={`wd-chat ${open ? "is-open" : ""}`}>
      {open ? (
        <section
          className={`wd-chat-panel ${closing ? "is-closing" : ""}`}
          role="dialog"
          aria-label={t("windAi.chat.title")}
        >
          <header className="wd-chat-head">
            <span className="wd-chat-avatar" aria-hidden="true">
              <Icon name="spark" />
            </span>

            <div>
              <strong>{t("windAi.chat.title")}</strong>
              <small>
                <i aria-hidden="true" />
                {t("windAi.chat.status")}
              </small>
            </div>

            <button
              type="button"
              className="wd-chat-close"
              aria-label={t("windAi.chat.close")}
              onClick={requestClose}
            >
              <Icon name="close" />
            </button>
          </header>

          <div className="wd-chat-list" ref={listRef} aria-live="polite">
            <p className="wd-msg is-bot">{t("windAi.chat.welcome")}</p>

            {messages.map((message) => (
              <p className={`wd-msg is-${message.role}`} key={message.id}>
                {textOf(message)}
              </p>
            ))}

            {typing && (
              <p
                className="wd-msg is-bot is-typing"
                aria-label={t("windAi.chat.typing")}
              >
                <i />
                <i />
                <i />
              </p>
            )}
          </div>

          {!started && (
            <div className="wd-chat-chips">
              {topics.map((topic, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => send(topic.label, index)}
                >
                  {topic.label}
                </button>
              ))}
            </div>
          )}

          <form className="wd-chat-form" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              value={draft}
              maxLength={300}
              placeholder={t("windAi.chat.placeholder")}
              aria-label={t("windAi.chat.placeholder")}
              onChange={(event) => setDraft(event.target.value)}
            />

            <button
              type="submit"
              aria-label={t("windAi.chat.send")}
              disabled={!draft.trim() || typing}
            >
              <Icon name="send" />
            </button>
          </form>

          <small className="wd-chat-note">{t("windAi.chat.note")}</small>
        </section>
      ) : (
        <button
          type="button"
          className="wd-chat-launcher"
          aria-label={t("windAi.chat.launcher")}
          onClick={() => onOpenChange(true)}
        >
          <Icon name="spark" />
          <span>{t("windAi.chat.launcher")}</span>
        </button>
      )}
    </div>
  );

  /* Rendu hors de la page, directement dans <body> */
  if (typeof document === "undefined" || !pageReady || !translationsReady) {
    return null;
  }

  return createPortal(chat, document.body);
}