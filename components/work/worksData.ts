/*
  Works listing data — derived from the single source of truth in
  components/projects/projectData.ts so the homepage and the /work listing
  never drift. This layer only adds the listing-specific taxonomy (the filter
  categories + free-text search tags) and picks the thumbnail/wordmark; it does
  not duplicate copy. New projects added to PROJECTS flow in automatically.

  SERVER ONLY in practice: it imports every case study to build the list, so
  the page reads it and passes the result down. Client components take their
  types and the filter from ./works.
*/

import { PROJECTS } from "@/components/projects/projectData";
import type { WorkItem } from "./works";

/* map each existing project onto the listing taxonomy. Categories the site
   doesn't have work for yet (Posters, Motion Graphics, ...) simply stay empty
   until matching projects are added to PROJECTS.

   Branding is deliberately narrow: Aayush's call, and it is currently the
   three projects that are identity work first - dropby, IP-TT Cell and AIU.
   Several others do carry identity work (Mike Tyson, Layover, Riviera,
   Elevation, Futurepreneurs, Gravitas) and used to sit under this chip; they
   were taken out so the filter answers "show me branding" with branding
   rather than with most of the site. Their `tags` still carry the words, so
   a text search for "branding" or "identity" still finds them. */
const TAXONOMY: Record<string, { categories: string[]; tags: string[] }> = {
  "mike-tyson-invitational": {
    categories: ["UI/UX"],
    tags: ["website", "webflow", "sports", "boxing", "branding", "motion"],
  },
  "elevation-capital": {
    categories: ["UI/UX"],
    tags: ["website", "framer", "ai", "report", "startups", "development"],
  },
  riviera: {
    categories: ["UI/UX"],
    tags: ["website", "festival", "framer", "event", "identity"],
  },
  cpgrams: {
    categories: ["Product Design", "UI/UX"],
    tags: [
      "chatbot",
      "conversational",
      "government",
      "govtech",
      "accessibility",
      "voice",
      "multilingual",
      "india",
      "darpg",
      "grievance",
      "mascot",
    ],
  },
  "cat-operator-assistant": {
    categories: ["Product Design", "UI/UX"],
    tags: ["dashboard", "tablet", "caterpillar", "construction", "safety", "3d", "three.js", "concept", "telemetry"],
  },
  layover: {
    categories: ["Product Design", "UI/UX"],
    tags: ["app", "booking", "travel", "mobile", "prototyping", "airport", "identity"],
  },
  "meal-maestro": {
    categories: ["Product Design", "UI/UX"],
    tags: ["app", "food", "recipes", "meal planning", "mobile", "gdg", "hackathon"],
  },
  yantra: {
    categories: ["UI/UX"],
    tags: ["3d", "website", "fest", "interactive", "webgl"],
  },
  dropby: {
    categories: ["Branding", "Product Design", "UI/UX"],
    tags: ["app", "social", "location", "mobile", "identity", "rebrand", "campaign", "logo"],
  },
  futurepreneurs: {
    categories: ["UI/UX"],
    tags: ["event", "website", "framer", "startup", "founders"],
  },
  posterfolio: {
    /* "Graphic Design" was not one of WORK_CATEGORIES, so this matched no
       chip and the project was reachable only under All */
    categories: ["Posters", "Social Media Creatives"],
    tags: ["poster", "print", "typography", "editorial", "series", "graphic design", "social"],
  },
  gravitas: {
    categories: ["UI/UX"],
    tags: ["branding", "website", "fest", "identity", "print"],
  },
  /*
    Without an entry here a project falls back to [p.category], and a
    category that is not one of WORK_CATEGORIES matches no chip at all - see
    the note on posterfolio. "Branding" now IS a chip, but "UI Design" is
    not, so all three of these needed naming against the real taxonomy
    rather than against the label in their hero.
  */
  "ip-tt-cell": {
    categories: ["Branding"],
    tags: ["logo", "branding", "identity", "university", "vit", "intellectual property", "patents", "pillar"],
  },
  aiu: {
    categories: ["Branding"],
    tags: ["logo", "branding", "identity", "redesign", "seal", "emblem", "university", "education"],
  },
  "moon-store": {
    categories: ["UI/UX"],
    tags: ["website", "ecommerce", "fashion", "clothing", "gen-z", "storefront", "customisation"],
  },
  "solo-leveling": {
    categories: ["UI/UX"],
    tags: ["website", "anime", "manga", "streaming", "ecommerce", "merch", "fan", "concept", "dark mode"],
  },
  /* Branding was narrowed to identity-first work; this is identity and
     nothing else, so it joins dropby, IP-TT Cell and AIU there. */
  "posterfolio-vol2": {
    categories: ["Posters", "Social Media Creatives"],
    tags: ["poster", "typography", "print", "series", "editorial", "graphic design", "volume", "posterfolio"],
  },
  "gravitas-showcase": {
    categories: ["Branding", "Product Design"],
    tags: ["event", "fest", "identity", "branding", "logo", "website", "print", "merch", "signage", "vit", "gravitas"],
  },
  fuzion: {
    categories: ["Branding"],
    tags: ["branding", "identity", "logo", "wordmark", "streetwear", "fashion", "typography", "stationery", "billboard"],
  },
};

/* A deep dive is a category you can filter by, not just a section further
   down the page: someone looking for long-form process work should be able
   to ask for it from the same control as everything else. Derived from the
   project flags so the chip can never disagree with the Case Studies list. */
const isDeepDive = (p: (typeof PROJECTS)[number]) =>
  p.kind === "case-study" || p.alsoCaseStudy === true;

const toWorkItem = (p: (typeof PROJECTS)[number]): WorkItem => ({
  id: p.id,
  title: p.title,
  year: p.year,
  category: p.category,
  categories: [
    ...(isDeepDive(p) ? ["Case Studies"] : []),
    ...(TAXONOMY[p.id]?.categories ?? [p.category]),
  ],
  tags: TAXONOMY[p.id]?.tags ?? [],
  thumbnail: p.bgVideoUrl ?? p.cover,
  poster: p.cover,
  logo: p.logoUrl,
  wordmark: p.logoText,
});

/*
  Running order, set by hand.

  The grid leads with the work that should be seen first. Anything not named
  here still appears, appended in PROJECTS order, so a newly added project is
  never silently dropped.
*/
const PROJECT_ORDER = [
  "mike-tyson-invitational",
  "cpgrams",
  "cat-operator-assistant",
  "layover",
  "gravitas",
  "gravitas-showcase",
  "meal-maestro",
  "elevation-capital",
  "posterfolio",
  "dropby",
  "riviera",
  "fuzion",
  "yantra",
] as const;

/* unlisted ids sort to the end; Array#sort is stable, so they keep their
   PROJECTS order relative to each other */
const byOrder = (ids: readonly string[]) => (a: WorkItem, b: WorkItem) => {
  const rank = (id: string) => {
    const i = ids.indexOf(id);
    return i === -1 ? ids.length : i;
  };
  return rank(a.id) - rank(b.id);
};

/* The filterable grid, and it lists EVERY project without exception: this
   section is the complete body of work, so anything added to PROJECTS shows
   up here automatically and nothing has to be opted in.

   Every deep dive carries the "Case Studies" chip so the filter can isolate
   them. */
export const WORKS: WorkItem[] = PROJECTS.map(toWorkItem).sort(byOrder(PROJECT_ORDER));
