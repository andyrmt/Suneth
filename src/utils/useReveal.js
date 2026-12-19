import { useEffect, useRef } from "react";

/* Anime les éléments qui ont l'attribut data-reveal
   quand ils arrivent à l'écran.
   "refreshKey" : relance la recherche quand le contenu change.

   Deux protections se complètent :
   1. un IntersectionObserver : le navigateur prévient quand l'élément
      arrive à l'écran, et l'animation se joue à ce moment-là ;
   2. un contrôle de secours à chaque défilement / redimensionnement :
      un élément qui est À L'ÉCRAN mais pas encore affiché (le navigateur
      a manqué l'information) est affiché, avec son animation.
   Un élément hors de l'écran (au-dessus ou en dessous) n'est jamais
   affiché d'avance : son animation se joue quand on arrive dessus,
   même après un rechargement au milieu de la page. */

/* Un élément doit entrer d'au moins ce nombre de pixels avant de s'animer */
const INSET = 40;

export default function useReveal(refreshKey) {
    const ref = useRef(null);

    useEffect(() => {
        const root = ref.current;

        if (!root) return;

        const pending = new Set(
            root.querySelectorAll("[data-reveal]:not([data-revealed])")
        );

        if (pending.size === 0) return;

        const reveal = (item) => {
            item.setAttribute("data-revealed", "");
            pending.delete(item);
        };

        /* Ancien navigateur : tout est affiché directement */
        if (!("IntersectionObserver" in window)) {
            [...pending].forEach(reveal);
            return;
        }

        let frame = 0;
        let observer = null;

        const stop = () => {
            observer?.disconnect();
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", schedule);
            window.removeEventListener("resize", schedule);
        };

        /* Contrôle de secours : seulement les éléments visibles à l'écran */
        const sweep = () => {
            frame = 0;

            [...pending].forEach((item) => {
                const rect = item.getBoundingClientRect();

                if (rect.bottom > 0 && rect.top < window.innerHeight - INSET) {
                    observer?.unobserve(item);
                    reveal(item);
                }
            });

            if (pending.size === 0) stop();
        };

        function schedule() {
            if (!frame) frame = requestAnimationFrame(sweep);
        }

        observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;

                    observer.unobserve(entry.target);
                    reveal(entry.target);
                });

                if (pending.size === 0) stop();
            },
            { rootMargin: `0px 0px -${INSET}px 0px` }
        );

        pending.forEach((item) => observer.observe(item));

        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", schedule);

        schedule();

        return stop;
    }, [refreshKey]);

    return ref;
}