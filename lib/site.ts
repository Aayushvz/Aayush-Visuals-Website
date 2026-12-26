import type { Metadata } from "next";

/*
  Single source of truth for everything SEO touches: canonical URLs, the
  sitemap, robots, JSON-LD (see lib/schema.ts) and the absolute OG image URL.

  >>> SITE_URL must match the live domain exactly, including https and with
  >>> no trailing slash. A canonical tag pointing at a domain you don't serve
  >>> actively suppresses the real one in search results, so this is the one
  >>> value worth double-checking before deploying.
*/
export const SITE_URL = "https://aayushvisuals.com";

export const PERSON_NAME = "Aayush Raj";
export const BRAND_NAME = "Aayush Visuals";
export const ROLE = "Product Designer & Design Engineer";
export const EMAIL = "aayushvisuals@gmail.com";

/* the brand is in here because it is searched for more than the job title is */
export const DEFAULT_TITLE = `${PERSON_NAME} (${BRAND_NAME}) - Product & UI/UX Designer`;

export const DEFAULT_DESCRIPTION =
  "Aayush Raj (Aayush Visuals) is a product and UI/UX designer in India who also builds what he designs: apps, websites, brand identities and motion.";

/*
  Other ways people write his name and the brand. They go in structured data
  (alternateName), and one question on /hire says it in plain words. Real
  spellings of real names only: a list of keywords here, or hidden on a page,
  is what search engines call spam.
*/
export const PERSON_ALIASES = ["Aayush", "Ayush Raj", "Aayush Visuals", "Ayush Visuals", "aayushvz"];
export const BRAND_ALIASES = ["Ayush Visuals", "AayushVisuals", "Aayush Raj Portfolio", "aayushvisuals.com"];

/* Profiles Google uses to confirm this site and the person behind it are the
   same entity (schema.org sameAs). Keep in sync with Footer.tsx / the contact
   page — the more of these that link back here, the stronger the signal. */
export const SOCIAL_PROFILES = [
  "https://www.behance.net/AAYUSHVISUALS",
  "https://www.instagram.com/aayush.visuals",
  "https://www.linkedin.com/in/aayushvz",
  "https://github.com/Aayushvz",
];

export const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: `Aayush Visuals — Designing Interfaces, Shaping Brands. ${PERSON_NAME}, ${ROLE}.`,
};

type ShareImage = { url: string; alt: string; width?: number; height?: number };

/*
  A page's metadata, whole.

  Next replaces `openGraph` and `twitter` rather than merging them into the
  root layout's, so a page that set only openGraph was shared on X with the
  homepage's title. Going through here, a page cannot forget one.
*/
export function pageMeta({
  title,
  description,
  path,
  image = OG_IMAGE,
  type = "website",
  fullTitle = false,
}: {
  /** without the name: the root layout's template adds " - Aayush Raj" */
  title: string;
  description: string;
  path: string;
  image?: ShareImage;
  type?: "website" | "article" | "profile";
  /** the title already carries his name, so use it as it is */
  fullTitle?: boolean;
}): Metadata {
  const whole = fullTitle ? title : `${title} - ${PERSON_NAME}`;
  return {
    title: fullTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      url: path,
      siteName: BRAND_NAME,
      locale: "en_IN",
      title: whole,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: whole,
      description,
      images: [{ url: image.url, alt: image.alt }],
    },
  };
}

/** `text` cut at a word, for a search snippet (they show about 160 characters) */
export function snippet(text: string, max = 158) {
  const plain = text.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
  if (plain.length <= max) return plain;
  /* a whole sentence reads better than a longer half of one */
  const stop = plain.lastIndexOf(". ", max - 1);
  if (stop > 90) return plain.slice(0, stop + 1);
  return `${plain.slice(0, plain.lastIndexOf(" ", max - 1)).replace(/[,;:]$/, "")}…`;
}
