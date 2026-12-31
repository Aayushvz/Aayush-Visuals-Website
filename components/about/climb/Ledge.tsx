import DotPortrait from "./DotPortrait";
import { FORMATION } from "../story";

/* Who he is, and the facts: two groups of words over the morning's sea of
   cloud, one after the other. */

const FACTS = [
  ["Based in", "India"],
  ["Designing since", "2020"],
  ["Projects completed", "15+"],
  ["Languages shipped", "22"],
  ["Visits served", "500K"],
  ["Open to", "Full-time roles"],
] as const;

export default function Ledge() {
  return (
    <section className="ledge" aria-label="About">
      <div className="ledge__stop" data-stop="ledge">
        <div className="ledge__in ledge__in--who">
          <div>
            <h2 className="ledge__name" data-word>I am Aayush Raj.</h2>
            <p className="ledge__role" data-word>Product Designer and Design Engineer</p>
            <p className="ledge__text" data-word>
              Curiosity. Craft. Stubbornness. A refusal to ship anything I would
              not use myself. These are the things that turned a fifteen-year-old
              making YouTube thumbnails into a product designer building for
              millions of people.
            </p>
          </div>
          <div className="ledge__dots" data-word>
            <DotPortrait src="/about/portrait-dots.webp" label="Portrait of Aayush Raj, drawn in dots" />
          </div>
        </div>
      </div>

      <div className="ledge__stop" data-stop="ledge">
        <div className="ledge__in ledge__in--facts">
          <dl className="ledge__facts">
            {FACTS.map(([k, v]) => (
              <div key={k} data-word>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <ul className="ledge__studies">
            {FORMATION.map((f) => (
              <li key={f.place} data-word>
                <span>{f.year.replace(/^(\d+) —$/, "Since $1")}</span>
                <strong>{f.place}</strong>
                <span>{f.gave}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
