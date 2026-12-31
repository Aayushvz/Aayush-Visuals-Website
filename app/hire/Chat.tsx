"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/*
  The questions people send first, as the conversation they would have been.

  Tap one and it is sent; he types for a moment and the answer comes back.
  Every question and answer is in the page from the start, the ones not asked
  yet are only hidden, so nothing here depends on the script to exist.
*/

const TYPING = 750;

export default function Chat({ questions }: { questions: { q: string; a: string }[] }) {
  /* what has been asked, oldest first. Two are there already, to show how it goes */
  const [asked, setAsked] = useState([0, 1]);
  const [typing, setTyping] = useState(false);
  const thread = useRef<HTMLDListElement>(null);
  const height = useRef(0);
  const timer = useRef(0);
  const last = asked[asked.length - 1];

  useEffect(() => () => window.clearTimeout(timer.current), []);

  /* the thread is held at its foot, so a new message pushes the others up:
     start where they were and let them travel */
  useLayoutEffect(() => {
    const el = thread.current;
    if (!el) return;
    const now = el.offsetHeight;
    const grew = now - height.current;
    const first = !height.current;
    height.current = now;
    if (first || !grew || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate({ transform: [`translateY(${grew}px)`, "none"] }, { duration: 520, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }, [asked, typing]);

  const ask = (i: number) => {
    if (i === last) return;
    window.clearTimeout(timer.current);
    /* asked before: it moves down to be the latest again */
    setAsked((was) => [...was.filter((n) => n !== i), i]);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setTyping(true);
    timer.current = window.setTimeout(() => setTyping(false), TYPING);
  };

  const rest = questions.map((_, i) => i).filter((i) => !asked.includes(i));

  return (
    <div className="chat">
      <div className="chat__window hglass">
        <p className="chat__who">
          <img src="/about/avatar.webp" alt="" width={224} height={224} loading="lazy" />
          Aayush Raj
        </p>
        <div className="chat__view">
          <dl ref={thread} aria-live="polite">
            {[...rest, ...asked].map((i) => (
              <div key={i} hidden={!asked.includes(i)} className={i === last ? "is-last" : undefined}>
                <dt>{questions[i].q}</dt>
                <dd>
                  {typing && i === last ? (
                    <span className="chat__dots" aria-label="Aayush is typing">
                      <i />
                      <i />
                      <i />
                    </span>
                  ) : (
                    questions[i].a
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <ul className="chat__ask" aria-label="Questions to ask">
        {questions.map(({ q }, i) => (
          <li key={q}>
            <button type="button" className="hglass" aria-pressed={i === last} onClick={() => ask(i)}>
              {q}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
