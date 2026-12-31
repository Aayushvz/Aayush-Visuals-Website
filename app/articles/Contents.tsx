"use client";

import { useEffect, useState } from "react";

/* The article's headings, beside the text, with the one being read marked. */

export default function Contents({ items }: { items: { id: string; text: string }[] }) {
  const [now, setNow] = useState("");

  useEffect(() => {
    /* a heading takes over once it reaches the top third of the screen, and
       keeps it until the next one does */
    const seen = new IntersectionObserver(
      () => {
        const line = window.innerHeight / 3;
        let current = "";
        for (const { id } of items) {
          const h = document.getElementById(id);
          if (h && h.getBoundingClientRect().top <= line + 1) current = id;
        }
        setNow(current);
      },
      /* everything above the line counts as inside, so a fast scroll that
         jumps a heading clean over the top third is still noticed */
      { rootMargin: "1000000px 0px -66% 0px" }
    );
    for (const { id } of items) {
      const h = document.getElementById(id);
      if (h) seen.observe(h);
    }
    return () => seen.disconnect();
  }, [items]);

  return (
    <nav className="art__contents" aria-label="In this article">
      <ol>
        {items.map(({ id, text }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={id === now ? "true" : undefined}>
              {text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
