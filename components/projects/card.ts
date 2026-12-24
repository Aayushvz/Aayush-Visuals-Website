import type { Project } from "./projectData";

/*
  What a card needs from a project, and nothing else.

  projectData holds every case study in full, 280 KB of writing. Any client
  component that imports PROJECTS ships all of it to the browser, which the
  homepage, /work and /about each did for the sake of a title and a cover.
  The server components read projectData and hand the client these instead.
*/
export type ProjectCardData = Pick<Project, "id" | "title" | "category" | "year" | "cover" | "bgVideoUrl">;

export const toCard = ({ id, title, category, year, cover, bgVideoUrl }: Project): ProjectCardData => ({
  id,
  title,
  category,
  year,
  cover,
  bgVideoUrl,
});
