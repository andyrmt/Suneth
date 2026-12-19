import i18n from "../i18n";

/* =========================================
   TEXTES : DES CLÉS, PAS DU FRANÇAIS
   Chaque texte ci-dessous est une clé, par exemple
   "data.products.1.name". Le vrai texte est écrit
   dans les fichiers de langue :
     src/locales/fr.json, en.json et es.json
   (section "data").
   Pour modifier un texte, changez-le dans ces fichiers.
   Pour ajouter un produit, un service, etc., ajoutez
   ici la clé et son texte dans les trois fichiers.
   Les images, prix, puissances et identifiants
   restent écrits ici.
========================================= */

/* Remplace chaque clé "data..." par son texte,
   lu au moment de l'affichage : si la langue du site
   change, le texte change aussi. */
function localize(value) {
    if (Array.isArray(value)) {
        const list = new Array(value.length);

        value.forEach((item, index) => {
            if (isKey(item)) {
                Object.defineProperty(list, index, {
                    enumerable: true,
                    get: () => i18n.t(item)
                });
            } else {
                list[index] = localize(item);
            }
        });

        return list;
    }

    if (value !== null && typeof value === "object") {
        const result = {};

        Object.entries(value).forEach(([name, child]) => {
            if (isKey(child)) {
                Object.defineProperty(result, name, {
                    enumerable: true,
                    get: () => i18n.t(child)
                });
            } else {
                result[name] = localize(child);
            }
        });

        return result;
    }

    return value;
}

const isKey = (value) =>
    typeof value === "string" && value.startsWith("data.");

/* Fusionne plusieurs objets en gardant leurs textes traduits */
function merge(...objects) {
    return Object.defineProperties(
        {},
        Object.assign({}, ...objects.map(Object.getOwnPropertyDescriptors))
    );
}


export const products = localize([
    {
        id: 1,
        name: "data.products.1.name",
        category: "data.products.1.category",
        power: "400 W",
        price: 249,
        image: "https://shopify.sosolar.co.za/cdn/shop/files/500wSOLARPANEL.1xlsx_0c107e09-ab67-4a6a-94ce-09453a0996cb.jpg?v=1691138083"
    },
    {
        id: 2,
        name: "data.products.2.name",
        category: "data.products.2.category",
        power: "450 W",
        price: 329,
        image: "https://assets.ratedpower.com/1694510178-how-20solar-20modules-20differ-20-20a-20comprehensive-20guide.jpeg?auto=format&crop=focalpoint&fit=crop&fp-x=0.5&fp-y=0.5&h=1508&w=1508"
    },
    {
        id: 3,
        name: "data.products.3.name",
        category: "data.products.3.category",
        power: "1 800 W",
        price: 1490,
        image: "https://www.offgridtec.com/media/cb/d4/c7/1752486937/4-01-019940-jpg_97b146fda7d66372.jpg"
    },
    {
        id: 4,
        name: "data.products.4.name",
        category: "data.products.4.category",
        power: "5 000 W",
        price: 890,
        image: "https://breen.com.ua/content/images/36/600x600l80mc0/copy_must-hibrydnyi-invertor-ph19-10048-exp-2mrrt-13872661026067.jpg"
    }
]);



/* =========================================
   SERVICES / AVANTAGES
========================================= */

export const services = localize([
    {
        icon: "leaf",
        title: "data.services.0.title",
        text: "data.services.0.text"
    },
    {
        icon: "house",
        title: "data.services.1.title",
        text: "data.services.1.text"
    },
    {
        icon: "handshake",
        title: "data.services.2.title",
        text: "data.services.2.text"
    }
]);


export const benefitStatsAreExamples = true;


export const benefitDetails = localize([
    {
        icon: "leaf",
        tag: "data.benefitDetails.0.tag",
        image: "https://images.pexels.com/photos/35105427/pexels-photo-35105427/free-photo-of-renewable-energy-landscape-with-solar-panels.jpeg?auto=compress&dpr=1&h=750&w=1260",
        imageAlt: "data.benefitDetails.0.imageAlt",
        percent: 70,
        percentTitle: "data.benefitDetails.0.percentTitle",
        percentLabel: "data.benefitDetails.0.percentLabel",
        extraTitle: "data.benefitDetails.0.extraTitle",
        extraText: "data.benefitDetails.0.extraText"
    },
    {
        icon: "house",
        tag: "data.benefitDetails.1.tag",
        image: "https://images.pexels.com/photos/32992781/pexels-photo-32992781/free-photo-of-modern-suburban-house-with-solar-panels.jpeg?auto=compress&dpr=1&h=750&w=1260",
        imageAlt: "data.benefitDetails.1.imageAlt",
        percent: 100,
        percentTitle: "data.benefitDetails.1.percentTitle",
        percentLabel: "data.benefitDetails.1.percentLabel",
        extraTitle: "data.benefitDetails.1.extraTitle",
        extraText: "data.benefitDetails.1.extraText"
    },
    {
        icon: "handshake",
        tag: "data.benefitDetails.2.tag",
        image: "https://images.pexels.com/photos/4254157/pexels-photo-4254157.jpeg?auto=compress&dpr=1&h=750&w=1260",
        imageAlt: "data.benefitDetails.2.imageAlt",
        percent: 95,
        percentTitle: "data.benefitDetails.2.percentTitle",
        percentLabel: "data.benefitDetails.2.percentLabel",
        extraTitle: "data.benefitDetails.2.extraTitle",
        extraText: "data.benefitDetails.2.extraText"
    }
]);



export const trust = localize({
    label: "data.trust.label",
    title: "data.trust.title",
    text: "data.trust.text",

    stats: [
        /* customers: true = compté dans « 970+ clients » du hero.
           suffix : "+" ou "%" affiché après le nombre. */
        { icon: "building", count: 120, suffix: "+", customers: true, label: "data.trust.stats.0.label" },
        { icon: "people", count: 850, suffix: "+", customers: true, label: "data.trust.stats.1.label" },
        { count: 350, suffix: "+", customers: false, label: "data.trust.stats.2.label" },
        { count: 95, suffix: "%", customers: false, label: "data.trust.stats.3.label" },
        { count: 10, suffix: "+", customers: false, label: "data.trust.stats.4.label" }
    ],

    /* mark : "sun", "hexagon", "wave" ou "blocks".
       Pour un vrai logo :
       1. import monLogo from "../assets/mon-logo.png";
       2. ajoutez logo: monLogo à l'entreprise.
       Noms d'EXEMPLE : mettez uniquement de vrais clients
       qui ont donné leur accord.
       Les noms d'entreprises ne sont pas traduits. */
    companies: [
        { name: "Michelin", sector: "data.trust.companies.0.sector", mark: "sun" },
        { name: "Engrenages Richard ", sector: "data.trust.companies.1.sector", mark: "hexagon" },
        { name: "Safran", sector: "data.trust.companies.2.sector", mark: "wave" },
        { name: "Groupe Casino", sector: "data.trust.companies.3.sector", mark: "blocks" }
    ]
});


/* =========================================
   IMAGES
========================================= */
export const HERO_IMAGE_PARTICULIERS =
    "https://images.unsplash.com/photo-1637417494521-78b4d1d33029?auto=format&fit=crop&w=2400&q=90";

export const HERO_IMAGE_ENTREPRISES =
    "https://images.unsplash.com/photo-1726866492047-7f9516558c6e?auto=format&fit=crop&w=2400&q=85";

export const VIDEO_URL = "/videos/suneth-presentation.mp4";

/* Pastille « clients » du hero : le nombre et 3 photos d'exemple.
   Remplacez les adresses par de vraies photos de clients
   (avec leur accord) : image carrée, au moins 96 x 96 px. */
export const heroCustomers = {
    count: "+12",
    avatars: [
            "https://randomuser.me/api/portraits/men/52.jpg",
            "https://randomuser.me/api/portraits/men/75.jpg",
            "https://randomuser.me/api/portraits/men/85.jpg"    
    ]
};


/* Sponsors / partenaires : défilent en bas du hero.
   Pour un vrai logo : import monLogo from "../assets/mon-logo.png";
   puis ajoutez logo: monLogo. Sans logo, un symbole simple est affiché.
   Noms d'EXEMPLE : gardez uniquement de vrais partenaires
   qui ont donné leur accord. */
/* Facultatif : height = hauteur du logo en pixels (28 par défaut).
   Augmentez-la si un logo paraît trop petit. */
export const heroSponsors = [
    {
        name: "Michelin",
        logo: "https://commons.wikimedia.org/wiki/Special:FilePath/Michelin_Wordmark.svg",
        type: "wordmark"
    },
    {
        name: "Safran",
        logo: "https://commons.wikimedia.org/wiki/Special:FilePath/Safran_2016_logo.svg",
        type: "wordmark"
    },
    {
        name: "Plesio",
        previousName: "Groupe Casino",
        logo: "https://commons.wikimedia.org/wiki/Special:FilePath/Plesio_2026.svg",
        type: "wordmark"
    },
    {
        name: "Engrenages Richard",
        logo: null,
        type: "text"
    },
    {
        name: "Airbus",
        logo: "https://cdn.simpleicons.org/airbus/00205B",
        type: "symbol",
        height: 42
    },
    {
        name: "Schneider Electric",
        logo: "https://cdn.simpleicons.org/schneiderelectric/3DCD58",
        type: "symbol"
    },
    {
        name: "Legrand",
        logo: "https://commons.wikimedia.org/wiki/Special:FilePath/Logo_Legrand_SA.svg",
        type: "wordmark"
    },
    {
        name: "Bouygues",
        logo: "https://cdn.brandfetch.io/id5GOIZxT6/theme/dark/logo.svg?c=1bxid64Mup7aczewSAYMX&t=1667683756297",
        type: "wordmark",
        height: 44
    },
    {
        name: "VINCI",
        logo: "https://commons.wikimedia.org/wiki/Special:FilePath/Vinci_(Unternehmen)_logo.svg",
        type: "wordmark"
    },
    {
        name: "Renault",
        logo: "https://commons.wikimedia.org/wiki/Special:FilePath/Renault_2021.svg",
        type: "symbol"
    }
];


/* =========================================
   MÉDIAS PAR PROFIL (ex-audienceTexts.js)
   Les textes sont dans les fichiers de langue.
   Ici : seulement la vidéo de la carte du hero
   et l'image de la section « À propos ».
========================================= */

export const audienceMedia = {
    particuliers: {
        /* Vidéo de la carte du hero */
        heroVideo: VIDEO_URL,
        aboutImage: "https://fvelektrarna.cz/realizace/svratka.jpg"
    },

    entreprises: {
        /* Autre vidéo possible : "/videos/suneth-entreprises.mp4" */
        heroVideo: VIDEO_URL,
        aboutImage: "https://cdn.prod.website-files.com/654294e32f6bdaacaf6abde0/6554fe266a64b9d90687628a_newark-1.jpg"
    }
};


/* =========================================
   TYPES DE CLIENTS
========================================= */

export const audiences = {
    particuliers: localize({
        label: "data.audiences.particuliers.label",

        heading: [
            "data.audiences.particuliers.heading.0",
            "data.audiences.particuliers.heading.1",
            "data.audiences.particuliers.heading.2"
        ],

        ctaLabel: "data.audiences.particuliers.ctaLabel",

        image: HERO_IMAGE_PARTICULIERS,

        text: "data.audiences.particuliers.text"
    }),

    entreprises: localize({
        label: "data.audiences.entreprises.label",

        heading: [
            "data.audiences.entreprises.heading.0",
            "data.audiences.entreprises.heading.1",
            "data.audiences.entreprises.heading.2"
        ],

        ctaLabel: "data.audiences.entreprises.ctaLabel",

        image: HERO_IMAGE_ENTREPRISES,

        text: "data.audiences.entreprises.text"
    })
};



/* =========================================
   CONTENU PAR TYPE DE CLIENT
   Les exports du haut (products, services,
   benefitDetails, trust) = les Particuliers.
   Ci-dessous : ceux des Entreprises.
   Prix, puissances, pourcentages et chiffres
   sont des EXEMPLES à remplacer.
========================================= */

export const productsEntreprises = localize([
    {
        id: 101,
        name: "data.productsEntreprises.101.name",
        category: "data.productsEntreprises.101.category",
        power: "36 kWc",
        price: null,
        image: "https://www.world-energy.org/uploadfile/2024/1216/20241216100126271.jpg"
    },
    {
        id: 102,
        name: "data.productsEntreprises.102.name",
        category: "data.productsEntreprises.102.category",
        power: "250 kWc",
        price: null,
        image: "https://cdn.prod.website-files.com/66e864781488f5d0d63d005e/67d1ef2b36894c9ff5422a2a_6-Campus-Dr-1920.jpg"

    },
    {
        id: 103,
        name: "data.productsEntreprises.103.name",
        category: "data.productsEntreprises.103.category",
        power: "100 kWh",
        price: null,
        image: "https://www.eveenergyus.com/static/images/home/1610dd.webp"

    },
    {
        id: 104,
        name: "data.productsEntreprises.104.name",
        category: "data.productsEntreprises.104.category",
        power: "50 kW",
        price: null,
        image: "https://ecdn6.globalso.com/upload/p/1042/image_other/2026-04/commercial-solar-battery-storage.jpg"
    }
]);

export const servicesEntreprises = localize([
    {
        icon: "leaf",
        title: "data.servicesEntreprises.0.title",
        text: "data.servicesEntreprises.0.text"
    },
    {
        icon: "house",
        title: "data.servicesEntreprises.1.title",
        text: "data.servicesEntreprises.1.text"
    },
    {
        icon: "handshake",
        title: "data.servicesEntreprises.2.title",
        text: "data.servicesEntreprises.2.text"
    }
]);

export const benefitDetailsEntreprises = localize([
    {
        icon: "leaf",
        tag: "data.benefitDetailsEntreprises.0.tag",
        image: "https://images.unsplash.com/photo-1713544123580-12096cc9eb12?auto=format&fit=crop&w=1200&q=80",
        imageAlt: "data.benefitDetailsEntreprises.0.imageAlt",
        percent: 40,
        percentTitle: "data.benefitDetailsEntreprises.0.percentTitle",
        percentLabel: "data.benefitDetailsEntreprises.0.percentLabel",
        extraTitle: "data.benefitDetailsEntreprises.0.extraTitle",
        extraText: "data.benefitDetailsEntreprises.0.extraText"
    },
    {
        icon: "house",
        tag: "data.benefitDetailsEntreprises.1.tag",
        image: "https://images.unsplash.com/photo-1726221062287-fda475b85493?auto=format&fit=crop&w=1200&q=80",
        imageAlt: "data.benefitDetailsEntreprises.1.imageAlt",
        percent: 100,
        percentTitle: "data.benefitDetailsEntreprises.1.percentTitle",
        percentLabel: "data.benefitDetailsEntreprises.1.percentLabel",
        extraTitle: "data.benefitDetailsEntreprises.1.extraTitle",
        extraText: "data.benefitDetailsEntreprises.1.extraText"
    },
    {
        icon: "handshake",
        tag: "data.benefitDetailsEntreprises.2.tag",
        image: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=80",
        imageAlt: "data.benefitDetailsEntreprises.2.imageAlt",
        percent: 90,
        percentTitle: "data.benefitDetailsEntreprises.2.percentTitle",
        percentLabel: "data.benefitDetailsEntreprises.2.percentLabel",
        extraTitle: "data.benefitDetailsEntreprises.2.extraTitle",
        extraText: "data.benefitDetailsEntreprises.2.extraText"
    }
]);

/* Même liste d'entreprises que les Particuliers, titre et texte différents */
export const trustEntreprises = merge(
    trust,
    localize({
        title: "data.trustEntreprises.title",
        text: "data.trustEntreprises.text"
    })
);

export const audienceContent = {
    particuliers: merge(
        {
            /* true : prix affichés et panier */
            sellOnline: true,
            products,
            services,
            benefitDetails,
            trust
        },
        localize({
            navCta: "data.audienceContent.particuliers.navCta",
            mailSubject: "data.audienceContent.particuliers.mailSubject"
        })
    ),

    entreprises: merge(
        {
            /* false : "Sur devis", sans panier.
               Pour vendre en ligne aux entreprises, mettez true
               ET donnez un prix à chaque produit ci-dessus. */
            sellOnline: false,
            products: productsEntreprises,
            services: servicesEntreprises,
            benefitDetails: benefitDetailsEntreprises,
            trust: trustEntreprises
        },
        localize({
            navCta: "data.audienceContent.entreprises.navCta",
            mailSubject: "data.audienceContent.entreprises.mailSubject"
        })
    )
};



/* ========== Page Services ========== */

export const serviceDetails = localize([
    {
        id: "installation",
        shortTitle: "data.serviceDetails.installation.shortTitle",
        title: "data.serviceDetails.installation.title",
        text: "data.serviceDetails.installation.text",
        points: [
            "data.serviceDetails.installation.points.0",
            "data.serviceDetails.installation.points.1",
            "data.serviceDetails.installation.points.2",
            "data.serviceDetails.installation.points.3",
        ],
        image: "https://cdn.sanity.io/images/0i0vhpm0/~production/95411d14627cb43b2a57daf576cb7233dda50d5a-1254x836.jpg?auto=format&fit=crop&q=100&w=1200",
    },
    {
        id: "maintenance",
        shortTitle: "data.serviceDetails.maintenance.shortTitle",
        title: "data.serviceDetails.maintenance.title",
        text: "data.serviceDetails.maintenance.text",
        points: [
            "data.serviceDetails.maintenance.points.0",
            "data.serviceDetails.maintenance.points.1",
            "data.serviceDetails.maintenance.points.2",
            "data.serviceDetails.maintenance.points.3",
        ],
        image: "https://images.pexels.com/photos/4254159/pexels-photo-4254159.jpeg?auto=compress&cs=tinysrgb&w=1200",
    },
    {
        id: "etudes",
        shortTitle: "data.serviceDetails.etudes.shortTitle",
        title: "data.serviceDetails.etudes.title",
        text: "data.serviceDetails.etudes.text",
        points: [
            "data.serviceDetails.etudes.points.0",
            "data.serviceDetails.etudes.points.1",
            "data.serviceDetails.etudes.points.2",
            "data.serviceDetails.etudes.points.3",
        ],
        image: "https://www.solatech.fr/web/image/55066-7500314f/bureau-etude.png",
    },
    {
        id: "pro",
        shortTitle: "data.serviceDetails.pro.shortTitle",
        title: "data.serviceDetails.pro.title",
        text: "data.serviceDetails.pro.text",
        points: [
            "data.serviceDetails.pro.points.0",
            "data.serviceDetails.pro.points.1",
            "data.serviceDetails.pro.points.2",
            "data.serviceDetails.pro.points.3",
        ],
        image: "https://www.cscphoto.com.tw/images/proKao_img9.jpg",
    },
]);

export const serviceSteps = localize([
    { title: "data.serviceSteps.0.title", text: "data.serviceSteps.0.text" },
    { title: "data.serviceSteps.1.title", text: "data.serviceSteps.1.text" },
    { title: "data.serviceSteps.2.title", text: "data.serviceSteps.2.text" },
    { title: "data.serviceSteps.3.title", text: "data.serviceSteps.3.text" },
]);

/* ========== FAQ ========== */

export const faqContent = {
  particuliers: localize({
    image: "https://cmsplatform.blob.core.windows.net/wwwtruhome-proscom/gallery/original/16e920b3-69ab-498f-b863-e3026999f167.jpg",
    imageAlt: "data.faqContent.particuliers.imageAlt",
    questions: [
      {
        question: "data.faqContent.particuliers.questions.0.question",
        answer:
          "data.faqContent.particuliers.questions.0.answer",
      },
      {
        question: "data.faqContent.particuliers.questions.1.question",
        answer:
          "data.faqContent.particuliers.questions.1.answer",
      },
      {
        question: "data.faqContent.particuliers.questions.2.question",
        answer:
          "data.faqContent.particuliers.questions.2.answer",
      },
      {
        question: "data.faqContent.particuliers.questions.3.question",
        answer:
          "data.faqContent.particuliers.questions.3.answer",
      },
      {
        question: "data.faqContent.particuliers.questions.4.question",
        answer:
          "data.faqContent.particuliers.questions.4.answer",
      },
    ],
  }),

  entreprises: localize({
    image: "https://upload.wikimedia.org/wikipedia/commons/9/95/Commercial_buildings_with_solar_panels_on_the_roof_-_geograph.org.uk_-_8031930.jpg",
    imageAlt: "data.faqContent.entreprises.imageAlt",
    questions: [
      {
        question: "data.faqContent.entreprises.questions.0.question",
        answer:
          "data.faqContent.entreprises.questions.0.answer",
      },
      {
        question: "data.faqContent.entreprises.questions.1.question",
        answer:
          "data.faqContent.entreprises.questions.1.answer",
      },
      {
        question: "data.faqContent.entreprises.questions.2.question",
        answer:
          "data.faqContent.entreprises.questions.2.answer",
      },
      {
        question: "data.faqContent.entreprises.questions.3.question",
        answer:
          "data.faqContent.entreprises.questions.3.answer",
      },
      {
        question: "data.faqContent.entreprises.questions.4.question",
        answer:
          "data.faqContent.entreprises.questions.4.answer",
      },
    ],
  }),
};


/* =========================================
   BLOC « CONNAISSANCE » (articles de l'accueil)
   Les textes sont dans les fichiers de langue
   (clés "data.knowledge..."). Ici : identifiants,
   dates, liens et images.
   Remplacez href: "#" par l'adresse de chaque article.
========================================= */

/* Adresse de votre blog (bouton sous les cartes) */
export const BLOG_URL = "#";

export const knowledgeContent = {
    particuliers: localize({
        title: "data.knowledge.particuliers.title",
        text: "data.knowledge.particuliers.text",
        articles: [
        {
            id: "maintenance",
            title: "data.knowledge.articles.maintenance",
            date: "2026-11-12",
            href: "#",
            image: "https://images.pexels.com/photos/9875414/pexels-photo-9875414.jpeg",
        },
        {
            id: "bills",
            title: "data.knowledge.articles.bills",
            date: "2026-10-28",
            href: "#",
            image: "https://ipla.pluscdn.pl/dituel/cp/mc/mcdpx7mg1k9md2e18s74qtj7u7m5z89q.png",
        },
        {
            id: "worth",
            title: "data.knowledge.articles.worth",
            date: "2026-10-09",
            href: "#",
            image: "https://images.pexels.com/photos/29206495/pexels-photo-29206495.jpeg?cs=srgb&dl=pexels-sdvmovies-29206495.jpg&fm=jpg"
        }
        ]
    }),

    entreprises: localize({
        title: "data.knowledge.entreprises.title",
        text: "data.knowledge.entreprises.text",
        articles: [
        {
            id: "roof",
            title: "data.knowledge.articles.roof",
            date: "2026-11-05",
            href: "#",
            image: "https://images.pexels.com/photos/35454187/pexels-photo-35454187.jpeg?auto=compress&cs=tinysrgb&w=1200"
        
        },
        {
            id: "storage",
            title: "data.knowledge.articles.storage",
            date: "2026-10-21",
            href: "#",
            image: "https://stateofenergy.wa.gov.au/_next/image?q=75&url=%2Fimages%2Fdefault-source%2Fsynergy-batteries%2Fkbess%2Frenewables_kbess2_1y7a3111.jpg%3Fsfvrsn%3Dcfaf3869_3&w=3840"
        },
        {
            id: "selfuse",
            title: "data.knowledge.articles.selfuse",
            date: "2026-10-02",
            href: "#",
            image: "https://prosolia.com/app/uploads/2025/10/Schreiber-Foods_UPAC-1-scaled.webp"
        }
        ]
    })
};


/* =========================================
   PAGES CONNEXION / INSCRIPTION
   Panneau de gauche (titre et textes).
   Les vrais textes sont dans les fichiers de langue,
   section "data.authVisual".
========================================= */

export const authVisual = {
    login: localize({
        title: "data.authVisual.login.title",
        text: "data.authVisual.login.text",
        tagline: "data.authVisual.login.tagline"
    }),

    signup: localize({
        title: "data.authVisual.signup.title",
        text: "data.authVisual.signup.text",
        tagline: "data.authVisual.signup.tagline"
    })
};


/* =========================================
   MENUS DE NAVIGATION
   (textes déjà présents dans les fichiers de langue)
========================================= */

export const menus = [
    { id: "solutions", href: "/#solutions" },
    { id: "produits", href: "/#produits" },
].map((menu) => Object.defineProperty(menu, "label", {
    enumerable: true,
    get: () => i18n.t(`menus.${menu.id}`)
}));

/* =========================================
   MENU DU FOOTER
========================================= */

export const footerMenu = [
    { key: "nav.home", href: "/#accueil" },
    { key: "menus.solutions", href: "/#solutions" },
    { key: "menus.produits", href: "/#produits" },
    { key: "nav.about", href: "/#a-propos" },
    { key: "nav.contact", href: "/#contact" },
    { key: "nav.services", href: "/services" },
].map(({ key, href }) => ({
    href,
    get label() {
        return i18n.t(key);
    }
}));


/* =========================================
   LIENS LÉGAUX
========================================= */

export const legalLinks = localize([
    {
        label: "data.legalLinks.0.label",
        href: "/conditions"
    },
    {
        label: "data.legalLinks.1.label",
        href: "/cookies"
    },
    {
        label: "data.legalLinks.2.label",
        href: "/confidentialite"
    }
]);


/* =========================================
   COORDONNÉES
========================================= */

/* Textes provisoires : remplacez-les par votre vraie adresse
   et votre vrai téléphone dans fr.json, en.json et es.json
   (clés "data.contact.address" et "data.contact.phone"). */
export const contactInfo = localize({
    address: "data.contact.address",
    phone: "data.contact.phone"
});

/* Anciens noms, gardés pour ne rien casser ailleurs.
   Le footer utilise maintenant contactInfo. */
export const CONTACT_ADDRESS = "Votre adresse, votre ville";

export const CONTACT_PHONE = "Votre numéro de téléphone";


/* =========================================
   FORMATAGE DES PRIX
   Le format suit la langue du site.
========================================= */

const PRICE_LOCALES = {
    fr: "fr-FR",
    en: "en-IE",
    es: "es-ES"
};

export const formatPrice = (price) => {
    const language = (i18n.language || "fr").slice(0, 2);

    return new Intl.NumberFormat(PRICE_LOCALES[language] || "fr-FR", {
        style: "currency",
        currency: "EUR",
        maximumFractionDigits: 0
    }).format(price);
};


/* =========================================
   PAGE SERVICES : CONTENU DE CHAQUE PROFIL
   Particuliers = serviceDetails et serviceSteps (plus haut).
   Entreprises = les deux listes ci-dessous.
   Textes et images : à adapter à votre activité.
========================================= */

export const serviceDetailsEntreprises = localize([
    {
        id: "etudes",
        shortTitle: "data.serviceDetailsEntreprises.etudes.shortTitle",
        title: "data.serviceDetailsEntreprises.etudes.title",
        text: "data.serviceDetailsEntreprises.etudes.text",
        points: [
            "data.serviceDetailsEntreprises.etudes.points.0",
            "data.serviceDetailsEntreprises.etudes.points.1",
            "data.serviceDetailsEntreprises.etudes.points.2",
            "data.serviceDetailsEntreprises.etudes.points.3",
        ],
        image: "https://static.wixstatic.com/media/c519eb_3485ed357758450f8e2ff3899055b424~mv2.jpg/v1/fill/w_980,h_658,al_c,q_85/c519eb_3485ed357758450f8e2ff3899055b424~mv2.jpg",
    },
    {
        id: "installation",
        shortTitle: "data.serviceDetailsEntreprises.installation.shortTitle",
        title: "data.serviceDetailsEntreprises.installation.title",
        text: "data.serviceDetailsEntreprises.installation.text",
        points: [
            "data.serviceDetailsEntreprises.installation.points.0",
            "data.serviceDetailsEntreprises.installation.points.1",
            "data.serviceDetailsEntreprises.installation.points.2",
            "data.serviceDetailsEntreprises.installation.points.3",
        ],
        image: "https://images.squarespace-cdn.com/content/v1/5f4f9895e09c563a9267f110/1781555071766-G1GPGWSBEYNLGNON0IYT/Solar%2BInstallers%2BArticle.png?format=1500w",
    },
    {
        id: "maintenance",
        shortTitle: "data.serviceDetailsEntreprises.maintenance.shortTitle",
        title: "data.serviceDetailsEntreprises.maintenance.title",
        text: "data.serviceDetailsEntreprises.maintenance.text",
        points: [
            "data.serviceDetailsEntreprises.maintenance.points.0",
            "data.serviceDetailsEntreprises.maintenance.points.1",
            "data.serviceDetailsEntreprises.maintenance.points.2",
            "data.serviceDetailsEntreprises.maintenance.points.3",
        ],
        image: "https://images.pexels.com/photos/4254163/pexels-photo-4254163.jpeg",
    },
    {
        id: "pro",
        shortTitle: "data.serviceDetailsEntreprises.pro.shortTitle",
        title: "data.serviceDetailsEntreprises.pro.title",
        text: "data.serviceDetailsEntreprises.pro.text",
        points: [
            "data.serviceDetailsEntreprises.pro.points.0",
            "data.serviceDetailsEntreprises.pro.points.1",
            "data.serviceDetailsEntreprises.pro.points.2",
            "data.serviceDetailsEntreprises.pro.points.3",
        ],
        image: "https://www.speira.com/media/304n3ga3/speichern-entlasten-und-sparen-speiras-neuer-3-mw-batteriespeicher-c-speira.jpg?height=576&rnd=133838251998370000&width=1024",
    },
]);

export const serviceStepsEntreprises = localize([
    { title: "data.serviceStepsEntreprises.0.title", text: "data.serviceStepsEntreprises.0.text" },
    { title: "data.serviceStepsEntreprises.1.title", text: "data.serviceStepsEntreprises.1.text" },
    { title: "data.serviceStepsEntreprises.2.title", text: "data.serviceStepsEntreprises.2.text" },
    { title: "data.serviceStepsEntreprises.3.title", text: "data.serviceStepsEntreprises.3.text" },
    { title: "data.serviceStepsEntreprises.4.title", text: "data.serviceStepsEntreprises.4.text" },
]);

export const servicesPageData = {
    particuliers: merge(
        localize({
            listButton: "data.servicesPageData.particuliers.listButton",
            stepsLabel: "data.servicesPageData.particuliers.stepsLabel",
            stepsTitle: "data.servicesPageData.particuliers.stepsTitle"
        }),
        { services: serviceDetails, steps: serviceSteps }
    ),

    entreprises: merge(
        localize({
            listButton: "data.servicesPageData.entreprises.listButton",
            stepsLabel: "data.servicesPageData.entreprises.stepsLabel",
            stepsTitle: "data.servicesPageData.entreprises.stepsTitle"
        }),
        { services: serviceDetailsEntreprises, steps: serviceStepsEntreprises }
    ),
};