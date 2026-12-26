"use client";

import { useMemo, useState } from "react";
import ProjectCard from "./ProjectCard";
import { WORK_CATEGORIES, filterWorks, type WorkItem } from "./works";

/*
  The /work projects listing: an editorial header, a working search field, a
  row of category filter chips, and a two-column grid of large project cards.
  Search + category filter together (data-driven via filterWorks). Clicking a
  card opens the project's full Figma-styled case study page at /work/[id].
*/

export default function WorksSection({ works }: { works: WorkItem[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");

  const results = useMemo(() => filterWorks(works, category, query), [works, category, query]);

  return (
    <section className="worksSection" id="work">
      <header className="worksSection__head">
        <h1 className="worksSection__title" data-reveal>
          Projects<span className="worksSection__dot">.</span>
        </h1>
        <div className="worksSection__intro" data-reveal>
          <span className="worksSection__meta">(2020-26)</span>
          <p className="worksSection__desc">
            Every project, in one place. Product, brand and website work from
            real launches.
          </p>
        </div>
      </header>

      <div className="worksControls" data-reveal>
        <label className="worksSearch">
          <svg viewBox="0 0 20 20" fill="none" aria-hidden>
            <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.6" />
            <path d="m14 14 3.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            className="worksSearch__input"
            placeholder="Search projects..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search projects"
          />
        </label>

        <div className="worksFilters" role="tablist" aria-label="Filter projects by category">
          {WORK_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={category === c}
              className={`worksChip${category === c ? " worksChip--active" : ""}`}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {results.length > 0 ? (
        <div className="worksGrid">
          {results.map((item, i) => (
            <ProjectCard key={item.id} item={item} index={i} above={i < 3} />
          ))}
        </div>
      ) : (
        <p className="worksEmpty">No projects found.</p>
      )}
    </section>
  );
}
