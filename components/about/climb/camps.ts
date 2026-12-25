/*
  The camps on the trail: everywhere Aayush has worked, lowest and earliest
  first. This is the only file to change when one is added or a fact is wrong;
  there is room on the mountain for seven (ridge.ts).
*/
export type Camp = {
  name: string;
  role: string;
  when: string;
  did: string;
  link?: { href: string; label: string };
  /* the cloth of its flag, and which row of logos.webp is printed on it. Row
     0 is empty: the name is set on it instead. No flag: a bare pole. */
  flag?: { cloth: string; row: number };
  tent: string;
};

export const CAMPS: Camp[] = [
  {
    name: "Canvas & Co.",
    role: "Product designer and creative strategist",
    when: "2024",
    did: "My first work outside college, on real products.",
    flag: { cloth: "#c25a2b", row: 0 },
    tent: "#e0b04a",
  },
  {
    name: "Layover",
    role: "Founding product designer",
    when: "2025 to 2026",
    did: "A college startup taken from zero to one: research, structure and more than 20 screens.",
    link: { href: "/work/layover", label: "See the Layover project" },
    flag: { cloth: "#a67a26", row: 1 },
    tent: "#4c7fae",
  },
  {
    name: "Riviera",
    role: "Design manager",
    when: "2025 to 2026",
    did: "The identity, the platform and the team of more than 100 who made all of it.",
    link: { href: "/work/riviera", label: "See the Riviera project" },
    flag: { cloth: "#d2543a", row: 2 },
    tent: "#2f7f78",
  },
  {
    name: "Mike Tyson Invitational",
    role: "UI/UX designer",
    when: "2025 to 2026",
    did: "From the visual direction to all ten pages, built in Webflow.",
    link: { href: "/work/mike-tyson-invitational", label: "See the Mike Tyson Invitational project" },
    flag: { cloth: "#b81f1a", row: 3 },
    tent: "#e6a13c",
  },
  {
    name: "Elevation Capital",
    role: "Design engineer",
    when: "2025",
    did: "A report on AI in Indian startups, turned from a PDF into a site.",
    link: { href: "/work/elevation-capital", label: "See the Elevation Capital project" },
    flag: { cloth: "#1d2b44", row: 4 },
    tent: "#d9634a",
  },
  {
    name: "KPMG India",
    role: "Product design intern",
    when: "June to July 2026",
    did: "The CPGRAMS grievance chatbot, in 22 languages. The first version is live.",
    link: { href: "/work/cpgrams", label: "See the CPGRAMS project" },
    flag: { cloth: "#00338d", row: 5 },
    tent: "#e8b84c",
  },
  {
    name: "Now",
    role: "Open to full-time roles",
    when: "Today",
    did: "Finishing computer science at VIT, with room on this pole for the next flag.",
    link: { href: "#get-in-touch", label: "Get in touch" },
    tent: "#cf4f35",
  },
];
