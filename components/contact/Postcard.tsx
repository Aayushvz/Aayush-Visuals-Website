"use client";

import { useEffect, useRef, useState } from "react";
import { CONTACT_EMAIL, letter, mailto } from "./letter";

/*
  The contact form, as a postcard: the letter on the left, the stamp and who
  it is from on the right. Nothing here can post it by itself, so sending
  hands it to the visitor's own mail app, already written, and says so.
*/

/* the time in India, for the postmark; empty until the page is running, since
   the server has no business guessing */
function useIndiaTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setTime(fmt.format(new Date()));
      timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    };
    tick();
    return () => clearTimeout(timer);
  }, []);
  return time;
}

export default function Postcard() {
  const time = useIndiaTime();
  const [step, setStep] = useState<"writing" | "leaving" | "gone">("writing");
  const [copied, setCopied] = useState(false);
  const [text, setText] = useState({ name: "", email: "", about: "", message: "" });
  const wrap = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLParagraphElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { if (step === "gone") note.current?.focus({ preventScroll: true }); }, [step]);

  const field = (key: keyof typeof text) => ({
    id: `c-${key}`,
    name: key,
    value: text[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setText((t) => ({ ...t, [key]: e.target.value })),
  });

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (step !== "writing") return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setStep(still ? "gone" : "leaving");
    timers.current.push(window.setTimeout(() => {
      setStep("gone");
      window.location.href = mailto(text);
    }, still ? 0 : 1250));
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(letter(text));
      setCopied(true);
      timers.current.push(window.setTimeout(() => setCopied(false), 2000));
    } catch {
      window.location.href = mailto(text);
    }
  };

  /* the card leans a little towards the mouse, and lies flat to be written on */
  const lean = (e: React.PointerEvent) => {
    const el = wrap.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--lx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    el.style.setProperty("--ly", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const flat = () => {
    wrap.current?.style.setProperty("--lx", "0");
    wrap.current?.style.setProperty("--ly", "0");
  };

  return (
    <div className="postcard" ref={wrap} data-step={step} onPointerMove={lean} onPointerLeave={flat}>
      <div className="postcard__lean">
        <div className="postcard__card" inert={step !== "writing"}>
          <form className="postcard__back" onSubmit={send}>
            <label className="postcard__dear" htmlFor="c-message">
              Dear Aayush,
            </label>
            <textarea
              {...field("message")}
              className="postcard__message"
              required
              maxLength={1500}
              placeholder="Tell me about the role, the team and what you are building."
            />

            <div className="postcard__post" aria-hidden>
              <svg className="postcard__mark" viewBox="0 0 200 110">
                <circle cx="54" cy="55" r="49" />
                <circle cx="54" cy="55" r="35" />
                <path d="M103 27q12-9 24 0t24 0 24 0 24 0M106 46q12-9 24 0t24 0 24 0 22 0M106 65q12-9 24 0t24 0 24 0 22 0M103 84q12-9 24 0t24 0 24 0 24 0" />
                <text x="54" y="53">{time.split(" ")[0]}</text>
                <text x="54" y="69" className="postcard__markPlace">INDIA</text>
              </svg>
              <span className="postcard__stamp">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/about/portrait-stamp.webp" alt="" width={800} height={884} draggable={false} />
              </span>
            </div>

            <div className="postcard__from">
              <div className="postcard__line">
                <label htmlFor="c-name">From</label>
                <input {...field("name")} type="text" required maxLength={80} autoComplete="name" placeholder="Your name" />
              </div>
              <div className="postcard__line">
                <label htmlFor="c-email">Reply to</label>
                <input {...field("email")} type="email" required maxLength={120} autoComplete="email" placeholder="you@mail.com" />
              </div>
              <div className="postcard__line">
                <label htmlFor="c-about">About</label>
                <input {...field("about")} type="text" maxLength={120} placeholder="A role, or just hi" />
              </div>
              <button type="submit" className="postcard__send">
                Send it
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </form>

          <div className="postcard__front" aria-hidden>
            <span>hello</span>
          </div>
        </div>
      </div>

      {step === "gone" && (
        <div className="postcard__note">
          <p ref={note} tabIndex={-1}>
            Your letter is open in your mail app.<br />Press send there and it comes straight to me.
          </p>
          <div className="postcard__noteRow">
            <button type="button" onClick={() => setStep("writing")}>Back to the card</button>
            <button type="button" onClick={copy}>
              <span aria-live="polite">{copied ? "Copied" : "Copy the letter instead"}</span>
            </button>
          </div>
          <p className="postcard__noteSmall">
            No mail app? Copy it and send it to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </p>
        </div>
      )}
    </div>
  );
}
