import { knowledgeContent } from "./data";

/* =========================================
   PAGE BLOG (/blog)
   Les articles viennent de knowledgeContent (data.js) :
   titres, images et liens sont donc partagés avec la
   section « Connaissance » de l'accueil.
   Ici on ajoute seulement : catégorie et temps de lecture.
   Les descriptions sont dans les fichiers de langue
   (clés "blog.articles.<id>.desc").

   POUR AJOUTER UN ARTICLE :
   1. ajoutez-le dans knowledgeContent (data.js) OU
      directement dans la liste "extra" ci-dessous ;
   2. ajoutez "blog.articles.<id>.desc" et le titre
      "data.knowledge.articles.<id>" dans fr / en / es.json.
========================================= */

const META = {
    maintenance: { category: "maintenance", minutes: 5 },
    bills: { category: "savings", minutes: 4 },
    worth: { category: "savings", minutes: 6 },
    roof: { category: "business", minutes: 7 },
    storage: { category: "storage", minutes: 5 },
    selfuse: { category: "business", minutes: 4 }
};

const fromHome = [
    ...knowledgeContent.particuliers.articles,
    ...knowledgeContent.entreprises.articles
].map((article) => ({
    id: article.id,
    image: article.image,
    href: article.href,
    date: article.date,
    ...META[article.id]
}));

/* Articles supplémentaires (facultatif) */
const extra = [];

export const blogArticles = [...fromHome, ...extra];

/* Carrousel « Conseils utiles » */
export const blogTips = ["guides", "installation", "savings", "storage", "rules"];
