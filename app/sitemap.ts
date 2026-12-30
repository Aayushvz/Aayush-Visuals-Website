import type { MetadataRoute } from "next";
import { ARTICLES } from "@/app/articles/articles.data";
import { PROJECTS } from "@/components/projects/projectData";
import { SITE_URL } from "@/lib/site";

/*
  Generated at build time, served at /sitemap.xml. Project pages are derived
  from PROJECTS, so a new case study appears in the sitemap automatically
  rather than needing to be remembered here.

  There is no lastModified: it used to be the build time, which told search
  engines that every page had changed at every deploy, and a date they find to
  be wrong is one they stop reading. The covers are listed so that they can be
  found in image search.
*/
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/hire", "/work", "/articles", "/about", "/contact", "/playground", "/contract", "/cricket", "/frog"];

  return [
    ...pages.map((path) => ({
      url: `${SITE_URL}${path}`,
      ...(path === "/about" ? { images: [`${SITE_URL}/about/portrait.webp`] } : {}),
    })),
    ...PROJECTS.map((p) => ({
      url: `${SITE_URL}/work/${p.id}`,
      images: [`${SITE_URL}${p.cover}`],
    })),
    ...ARTICLES.map((a) => ({ url: `${SITE_URL}/articles/${a.slug}` })),
  ];
}
