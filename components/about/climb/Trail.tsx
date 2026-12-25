import Link from "next/link";
import { useIntent } from "@/lib/intent";
import { CAMPS } from "./camps";

function Project({ href, label }: { href: string; label: string }) {
  return <Link className="trail__link" href={href} {...useIntent(href)}>{label}</Link>;
}

/* Everywhere he has worked, one camp after another up the mountain. The tents
   and the flags are in the picture (engine.ts); these are the words to them. */
export default function Trail() {
  return (
    <section className="trail" data-stop="title" aria-labelledby="experience">
      <div className="trail__head">
        <h2 className="trail__title" id="experience" data-word>Experience</h2>
      </div>
      <ol className="trail__camps">
        {CAMPS.map((c) => (
          <li key={c.name} className="trail__stop" data-stop="camps">
            <div className="trail__in">
              <h3 className="trail__name" data-word>{c.name}</h3>
              <p className="trail__role" data-word>
                {c.role}
                <span>{c.when}</span>
              </p>
              <p className="trail__did" data-word>{c.did}</p>
              {c.link && (
                <p data-word>
                  {c.link.href.startsWith("#")
                    ? <a className="trail__link" href={c.link.href}>{c.link.label}</a>
                    : <Project {...c.link} />}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
