/*
  The /work listing's vocabulary: its filter chips, the shape of one entry
  and the filter itself. The entries come from ./worksData, on the server.
*/

export const WORK_CATEGORIES = [
  "All",
  "Case Studies",
  "Product Design",
  "UI/UX",
  "Posters",
  "Branding",
  "Social Media Creatives",
  "Motion Graphics",
  "Video Edits",
] as const;

export type WorkCategory = (typeof WORK_CATEGORIES)[number];

export type WorkItem = {
  id: string;
  title: string;
  year: string;
  /** every filter category this project belongs to (drives the chips) */
  categories: string[];
  /*
    The project's own single discipline, for the hover cursor.

    NOT `categories[0]`: that array is the filter taxonomy, it can be several
    entries long and "Case Studies" is prepended to it for deep dives - so the
    first element is often the word "Case Studies" rather than what the work
    IS. This is the same `category` string the homepage reel passes to the
    same cursor, so a project reads identically in both places.
  */
  category: string;
  /** extra free-text terms the search should match beyond title/category */
  tags: string[];
  thumbnail: string;
  /* the still behind a moving thumbnail — a poster for the <video>, and
     what shows if the loop is still in flight */
  poster: string;
  /** real logo asset shown centred + sharp over the image (when one exists) */
  logo?: string;
  /** text wordmark fallback for projects without a logo asset (e.g. Yantra) */
  wordmark: string;
};

/** shared filter predicate so search + category always agree */
export function filterWorks(items: WorkItem[], category: string, query: string) {
  const q = query.trim().toLowerCase();
  return items.filter((w) => {
    const inCategory = category === "All" || w.categories.includes(category);
    if (!inCategory) return false;
    if (!q) return true;
    return (
      w.title.toLowerCase().includes(q) ||
      w.categories.some((c) => c.toLowerCase().includes(q)) ||
      w.tags.some((t) => t.toLowerCase().includes(q))
    );
  });
}
