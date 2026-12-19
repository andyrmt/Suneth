export function toPath(href) {
    if (href === "#accueil") return "/";
    if (href.startsWith("#/")) return href.slice(1);
    if (href.startsWith("#")) return `/${href}`;
    return href;
}