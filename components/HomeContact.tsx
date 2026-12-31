"use client";

import { useCallback, useState } from "react";
import PageLink from "./PageLink";

/*
  The contact section at the foot of every page.

  The ask on the left, and on the right the form, on a pane of frosted glass
  with two things standing behind it: Shotsu, the site's mascot, looking over
  the top edge at whichever field is being filled in, and a paper plane, which
  leaves when the message does.

  Nothing is blurred by the browser. Whatever stands behind the pane is there
  twice: clear in .hcs__room, which has a hole where the pane is, and already
  blurred in .hcs__haze, which only exists inside it. The two move as one.
*/

const EMAIL = "aayushvisuals@gmail.com";

const LINKS = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/aayushvz" },
  { label: "Behance", href: "https://www.behance.net/AAYUSHVISUALS" },
  { label: "GitHub", href: "https://github.com/Aayushvz" },
];

function Plane({ soft }: { soft?: boolean }) {
  return (
    <span className="hcs__plane">
      {/* sync: see app/hire/GlassObject.tsx */}
      <img
        src={soft ? "/contact/plane-soft.webp" : "/contact/plane.webp"}
        alt=""
        width={soft ? 90 : 720}
        height={soft ? 90 : 720}
        suppressHydrationWarning
        loading="lazy"
        decoding="sync"
      />
    </span>
  );
}

export default function HomeContact() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [copied, setCopied] = useState(false);

  const copyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  }, []);

  return (
    <section className="hc hcs" id="contact" aria-labelledby="contact-heading" suppressHydrationWarning>
      <div className="hcs__inner">
        <div className="hcs__left">
          <h2 className="hcs__heading" id="contact-heading">
            Open to product design roles.
          </h2>
          <p className="hcs__tagline">
            I&rsquo;m looking for full-time Product Design and UI/UX roles, and I take on
            freelance projects too. If your team is hiring, drop me a message. If you have
            a project, see{" "}
            <PageLink href="/hire">
              what you can hire me for
            </PageLink>
            . I also write about{" "}
            <PageLink href="/articles">
              how&nbsp;I&nbsp;design
            </PageLink>
            .
          </p>

          <button type="button" className="hcs__copy" onClick={copyEmail}>
            <span className="hcs__copyMail">{EMAIL}</span>
            <span className="hcs__copyTag" aria-live="polite">
              {copied ? "Copied" : "Copy"}
            </span>
          </button>

          <ul className="hcs__links" aria-label="Elsewhere">
            {LINKS.map((l) => (
              <li key={l.label}>
                <a href={l.href} target="_blank" rel="noreferrer">
                  {l.label}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M7 17 17 7M9 7h8v8" />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="hcs__right" data-status={status}>
          <div className="hcs__room" aria-hidden>
            <Plane />
            <div className="cbMascot hcs__mascot">
              <span className="cbMascot__ears" />
              <span className="cbMascot__body">
                <span className="cbMascot__eye cbMascot__eye--l" />
                <span className="cbMascot__eye cbMascot__eye--r" />
                <span className="cbMascot__shine" />
              </span>
            </div>
          </div>

          <div className="hcs__haze" aria-hidden>
            <Plane soft />
            <span className="hcs__blob" />
          </div>

          <span className="hcs__paw hcs__paw--l" aria-hidden />
          <span className="hcs__paw hcs__paw--r" aria-hidden />

          <form
            className="hcs__form"
            action="https://formsubmit.co/ajax/aayushvisuals@gmail.com"
            method="POST"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              setStatus("sending");
              try {
                const res = await fetch(form.action, {
                  method: "POST",
                  headers: { "Content-Type": "application/json", Accept: "application/json" },
                  body: JSON.stringify(Object.fromEntries(new FormData(form))),
                });
                if (res.ok) {
                  setStatus("sent");
                  form.reset();
                  setTimeout(() => setStatus("idle"), 3000);
                } else {
                  setStatus("error");
                }
              } catch {
                setStatus("error");
              }
            }}
          >
            <input type="hidden" name="_captcha" value="false" />
            <input type="hidden" name="_template" value="table" />
            <div className="hcs__row">
              <label className="hcs__field">
                <span>Name</span>
                <input type="text" name="name" autoComplete="name" required />
              </label>
              <label className="hcs__field">
                <span>Email</span>
                <input type="email" name="email" autoComplete="email" required />
              </label>
            </div>
            <label className="hcs__field hcs__field--long">
              <span>Message</span>
              <textarea name="message" placeholder="A role, a project or a question" required />
            </label>
            <button className="hcs__send" type="submit" disabled={status === "sending"}>
              {status === "sent"
                ? "Message sent"
                : status === "sending"
                  ? "Sending..."
                  : status === "error"
                    ? "Try again"
                    : "Send message"}
              {status !== "sent" ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              ) : null}
            </button>
            <p className="hcs__note" role="status">
              {status === "error" ? `That did not go through. Try again, or write to ${EMAIL}.` : null}
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
