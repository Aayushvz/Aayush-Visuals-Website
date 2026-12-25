/* What the project panel needs to know about each piece of work, gathered
   from the two places it is written down so neither has to be copied. */
import { EXPERIMENTS } from "../experiments";
import { descentCards } from "../descent/cards";
import type { ComponentType } from "react";

export type Work = {
  id: string; title: string; kind: string; line?: string; blurb: string; href: string; cta: string;
  accent: string; onAccent: string; tags: string[]; poster?: string; video?: string; cover?: ComponentType;
};

const COLOURS: Record<string, [string, string]> = {
  yantra: ["#ffb02e", "#241300"],
  "mike-tyson-invitational": ["#e0202b", "#ffffff"],
  dropby: ["#ff7a45", "#260d00"],
};

export const WORKS: Record<string, Work> = Object.fromEntries(
  descentCards(EXPERIMENTS).map((c) => {
    const e = EXPERIMENTS.find((x) => x.id === c.id);
    const [accent, onAccent] = e ? [e.theme.accent, e.theme.onAccent] : COLOURS[c.id];
    return [c.id, {
      id: c.id, title: c.title, kind: c.kind, line: e?.tagline, blurb: c.blurb, href: c.href, cta: e?.cta ?? "Open the case study",
      accent, onAccent, tags: e?.tags.map((t) => t.label) ?? [], poster: c.poster, video: c.video, cover: e?.cover,
    }];
  })
);
