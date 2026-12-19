import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { getCountryGroups, getCountryName } from "./profileUtils";

/* Compare sans tenir compte des accents ni des majuscules */
const normalize = (text) =>
    text
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase();

/* Drapeau du pays (images fournies par le paquet « flag-icons ») */
function Flag({ code }) {
    return (
        <span
            className={`fi fi-${code.toLowerCase()} cp-flag`}
            aria-hidden="true"
        />
    );
}

/* Choix du pays : liste avec recherche, regroupée par zone */
export default function CountryPicker({ id, value, onChange }) {
    const { t, i18n } = useTranslation();
    const lang = i18n.resolvedLanguage || "fr";

    const listId = useId();
    const rootRef = useRef(null);
    const triggerRef = useRef(null);
    const searchRef = useRef(null);
    const listRef = useRef(null);

    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [active, setActive] = useState(0);

    const groups = useMemo(() => getCountryGroups(lang), [lang]);

    /* Zones filtrées par la recherche (nom ou code) */
    const filtered = useMemo(() => {
        const search = normalize(query.trim());

        return groups
            .map((group) => ({
                ...group,
                items: search
                    ? group.items.filter(
                          (item) =>
                              normalize(item.name).includes(search) ||
                              item.code.toLowerCase() === search
                      )
                    : group.items,
            }))
            .filter((group) => group.items.length > 0);
    }, [groups, query]);

    const flat = useMemo(
        () => filtered.flatMap((group) => group.items),
        [filtered]
    );

    const openList = () => {
        const index = flat.findIndex((item) => item.code === value);

        setQuery("");
        setActive(Math.max(index, 0));
        setOpen(true);
    };

    const close = (refocus = false) => {
        setOpen(false);

        if (refocus) triggerRef.current?.focus();
    };

    const select = (code) => {
        onChange(code);
        close(true);
    };

    /* Le champ de recherche prend le focus à l'ouverture */
    useEffect(() => {
        if (open) searchRef.current?.focus();
    }, [open]);

    /* Clic en dehors : la liste se ferme */
    useEffect(() => {
        if (!open) return undefined;

        const handlePointer = (event) => {
            if (!rootRef.current?.contains(event.target)) setOpen(false);
        };

        document.addEventListener("mousedown", handlePointer);

        return () => document.removeEventListener("mousedown", handlePointer);
    }, [open]);

    /* L'option active reste visible pendant la navigation au clavier */
    useEffect(() => {
        if (!open) return;

        listRef.current
            ?.querySelector(`[data-index="${active}"]`)
            ?.scrollIntoView({ block: "nearest" });
    }, [active, open]);

    const handleSearchKey = (event) => {
        if (event.key === "ArrowDown") {
            event.preventDefault();
            setActive((index) => Math.min(index + 1, flat.length - 1));
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive((index) => Math.max(index - 1, 0));
        } else if (event.key === "Enter") {
            event.preventDefault();

            if (flat[active]) select(flat[active].code);
        } else if (event.key === "Escape") {
            event.preventDefault();
            close(true);
        } else if (event.key === "Tab") {
            setOpen(false);
        }
    };

    const handleTriggerKey = (event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openList();
        }
    };

    const name = getCountryName(value, lang);
    let index = -1;

    return (
        <div className={`cp${open ? " is-open" : ""}`} ref={rootRef}>
            <button
                id={id}
                ref={triggerRef}
                type="button"
                className="cp-trigger"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={open ? listId : undefined}
                onClick={() => (open ? close() : openList())}
                onKeyDown={handleTriggerKey}
            >
                {value ? (
                    <>
                        <Flag code={value} />
                        <span className="cp-value">{name}</span>
                    </>
                ) : (
                    <span className="cp-placeholder">
                        {t("profilePage.profile.countryChoose")}
                    </span>
                )}

                <svg
                    className="cp-chevron"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <path d="m6 9 6 6 6-6" />
                </svg>
            </button>

            {open && (
                <div className="cp-panel">
                    <div className="cp-search">
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <circle cx="11" cy="11" r="7" />
                            <path d="m20 20-3.5-3.5" />
                        </svg>

                        <input
                            ref={searchRef}
                            type="text"
                            role="combobox"
                            aria-expanded="true"
                            aria-controls={listId}
                            aria-activedescendant={
                                flat[active] ? `${listId}-${flat[active].code}` : undefined
                            }
                            aria-label={t("profilePage.profile.countrySearch")}
                            placeholder={t("profilePage.profile.countrySearch")}
                            autoComplete="off"
                            value={query}
                            onChange={(event) => {
                                setQuery(event.target.value);
                                setActive(0);
                            }}
                            onKeyDown={handleSearchKey}
                        />
                    </div>

                    <div
                        id={listId}
                        className="cp-list"
                        role="listbox"
                        ref={listRef}
                    >
                        {filtered.length === 0 && (
                            <p className="cp-empty">
                                {t("profilePage.profile.countryEmpty")}
                            </p>
                        )}

                        {filtered.map((group) => (
                            <div
                                key={group.id}
                                role="group"
                                aria-label={t(`profilePage.profile.regions.${group.id}`)}
                            >
                                <p className="cp-group" aria-hidden="true">
                                    {t(`profilePage.profile.regions.${group.id}`)}
                                </p>

                                {group.items.map((item) => {
                                    index += 1;

                                    const position = index;

                                    return (
                                        <div
                                            key={item.code}
                                            id={`${listId}-${item.code}`}
                                            role="option"
                                            aria-selected={item.code === value}
                                            data-index={position}
                                            className={`cp-option${
                                                position === active ? " is-active" : ""
                                            }${item.code === value ? " is-selected" : ""}`}
                                            onMouseEnter={() => setActive(position)}
                                            onMouseDown={(event) => event.preventDefault()}
                                            onClick={() => select(item.code)}
                                        >
                                            <Flag code={item.code} />
                                            <span className="cp-name">{item.name}</span>

                                            {item.code === value && (
                                                <svg
                                                    className="cp-check"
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
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}