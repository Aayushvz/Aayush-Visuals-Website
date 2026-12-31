import { shareImageOf, type Article } from "@/app/articles/articles.data";
import type { Project } from "@/components/projects/projectData";
import {
  BRAND_ALIASES,
  BRAND_NAME,
  DEFAULT_DESCRIPTION,
  EMAIL,
  PERSON_ALIASES,
  PERSON_NAME,
  SITE_URL,
  SOCIAL_PROFILES,
  snippet,
} from "./site";

/*
  Everything the site says about itself in schema.org terms.

  There is one Person and one WebSite, each with an @id, and every page's own
  node points at those rather than describing him again. That is what tells a
  search engine, or an assistant reading the page, that the case studies, the
  hiring page and the name all belong to the same man.

  Facts only: anything stated here is also said somewhere a visitor can read.
*/

const PERSON_ID = `${SITE_URL}/#person`;
const SITE_ID = `${SITE_URL}/#website`;
const abs = (path: string) => (path.startsWith("http") ? path : `${SITE_URL}${path === "/" ? "" : path}`);

const person = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: PERSON_NAME,
  alternateName: PERSON_ALIASES,
  url: SITE_URL,
  image: abs("/about/portrait.webp"),
  email: `mailto:${EMAIL}`,
  jobTitle: ["Product Designer", "UI/UX Designer", "Design Engineer"],
  description: DEFAULT_DESCRIPTION,
  address: { "@type": "PostalAddress", addressCountry: "IN" },
  brand: { "@type": "Brand", name: BRAND_NAME, alternateName: BRAND_ALIASES[0], url: SITE_URL },
  knowsAbout: [
    "Product Design",
    "UI/UX Design",
    "Website Design",
    "Design Systems",
    "User Research",
    "Brand Identity",
    "Graphic Design",
    "Motion Design",
    "Front-end Development",
    "React",
    "Framer",
    "Webflow",
  ],
  alumniOf: { "@type": "CollegeOrUniversity", name: "Vellore Institute of Technology, Vellore" },
  hasCredential: [
    {
      "@type": "EducationalOccupationalCredential",
      name: "Google UX Design Certificate",
      credentialCategory: "certificate",
      recognizedBy: { "@type": "Organization", name: "Google" },
    },
    {
      "@type": "EducationalOccupationalCredential",
      name: "Generative AI",
      credentialCategory: "certificate",
      recognizedBy: { "@type": "Organization", name: "IBM" },
    },
  ],
  sameAs: SOCIAL_PROFILES,
};

const website = {
  "@type": "WebSite",
  "@id": SITE_ID,
  url: SITE_URL,
  name: BRAND_NAME,
  alternateName: BRAND_ALIASES,
  description: DEFAULT_DESCRIPTION,
  inLanguage: "en",
  publisher: { "@id": PERSON_ID },
};

/** on every page, from the root layout */
export const siteSchema = [person, website];

export const profileSchema = (description: string) => [
  {
    "@type": "ProfilePage",
    "@id": `${SITE_URL}/about#page`,
    url: `${SITE_URL}/about`,
    name: `About ${PERSON_NAME}`,
    description,
    inLanguage: "en",
    isPartOf: { "@id": SITE_ID },
    mainEntity: { "@id": PERSON_ID },
  },
];

export const breadcrumbs = (trail: [name: string, path: string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, path], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: abs(path),
  })),
});

export const workSchema = (projects: Pick<Project, "id" | "title">[], description: string) => [
  {
    "@type": "CollectionPage",
    "@id": `${SITE_URL}/work#page`,
    url: `${SITE_URL}/work`,
    name: `Projects by ${PERSON_NAME}`,
    description,
    isPartOf: { "@id": SITE_ID },
    about: { "@id": PERSON_ID },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: projects.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: p.title,
        url: abs(`/work/${p.id}`),
      })),
    },
  },
];

export const caseStudySchema = (p: Project) => [
  {
    "@type": "CreativeWork",
    "@id": `${SITE_URL}/work/${p.id}#work`,
    url: abs(`/work/${p.id}`),
    name: p.title,
    headline: p.headline ?? `${p.title}: ${p.category}`,
    description: snippet(p.lead ?? p.description, 400),
    image: abs(p.cover),
    genre: p.category,
    keywords: (p.services ?? [p.category]).join(", "),
    dateCreated: p.year,
    inLanguage: "en",
    creator: { "@id": PERSON_ID },
    isPartOf: { "@id": SITE_ID },
  },
  breadcrumbs([
    ["Home", "/"],
    ["Projects", "/work"],
    [p.title, `/work/${p.id}`],
  ]),
];

export const articlesSchema = (articles: Pick<Article, "slug" | "title" | "date">[], description: string) => [
  {
    "@type": "Blog",
    "@id": `${SITE_URL}/articles#blog`,
    url: `${SITE_URL}/articles`,
    name: `Articles by ${PERSON_NAME}`,
    description,
    inLanguage: "en",
    author: { "@id": PERSON_ID },
    isPartOf: { "@id": SITE_ID },
    blogPost: articles.map((a) => ({
      "@type": "BlogPosting",
      "@id": `${SITE_URL}/articles/${a.slug}#article`,
      url: abs(`/articles/${a.slug}`),
      headline: a.title,
      datePublished: a.date,
      author: { "@id": PERSON_ID },
    })),
  },
  breadcrumbs([
    ["Home", "/"],
    ["Articles", "/articles"],
  ]),
];

export const articleSchema = (a: Article) => [
  {
    "@type": "BlogPosting",
    "@id": `${SITE_URL}/articles/${a.slug}#article`,
    url: abs(`/articles/${a.slug}`),
    mainEntityOfPage: abs(`/articles/${a.slug}`),
    headline: a.title,
    description: a.description,
    image: abs(shareImageOf(a)),
    datePublished: a.date,
    inLanguage: "en",
    author: { "@id": PERSON_ID },
    publisher: { "@id": PERSON_ID },
    about: { "@id": `${SITE_URL}/work/${a.project}#work` },
    isPartOf: { "@id": `${SITE_URL}/articles#blog` },
  },
  breadcrumbs([
    ["Home", "/"],
    ["Articles", "/articles"],
    [a.title, `/articles/${a.slug}`],
  ]),
];

export const hireSchema = (
  description: string,
  offers: { title: string; text: string }[],
  questions: { q: string; a: string }[]
) => [
  {
    "@type": "Service",
    "@id": `${SITE_URL}/hire#service`,
    url: `${SITE_URL}/hire`,
    name: "Freelance product, UI/UX, website and brand design",
    serviceType: offers.map((o) => o.title),
    description,
    provider: { "@id": PERSON_ID },
    brand: { "@type": "Brand", name: BRAND_NAME },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Design services",
      itemListElement: offers.map((o) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: o.title, description: o.text },
      })),
    },
  },
  {
    "@type": "FAQPage",
    "@id": `${SITE_URL}/hire#questions`,
    mainEntity: questions.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  },
  breadcrumbs([
    ["Home", "/"],
    ["Hire", "/hire"],
  ]),
];
