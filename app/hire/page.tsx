import Navbar from "@/components/Navbar";
import MobileNav from "@/components/MobileNav";
import Cursor from "@/components/Cursor";
import Footer from "@/components/Footer";
import HomeContact from "@/components/HomeContact";
import JsonLd from "@/components/JsonLd";
import PageLink from "@/components/PageLink";
import { hireSchema } from "@/lib/schema";
import { EMAIL, pageMeta } from "@/lib/site";
import { OFFERS, QUESTIONS, STEPS } from "./hire.data";
import "./hire.css";

/*
  The page for somebody with a project rather than a job opening.

  It answers what a client asks, in the order they ask it: can you do this,
  show me, how does it work, what will it cost. Plain and quick on purpose:
  the case studies it links to are where the showing happens.
*/

const description =
  "Hire Aayush Raj (Aayush Visuals), a freelance product, UI/UX and brand designer in India who also builds websites. See the work, how it runs and what to send.";

export const metadata = pageMeta({
  title: "Freelance Product & UI/UX Designer in India",
  description,
  path: "/hire",
});

export default function HirePage() {
  return (
    <>
      <JsonLd graph={hireSchema(description, OFFERS, QUESTIONS)} />
      <Navbar />
      <MobileNav />
      <Cursor />

      {/* main is the stage and the footer its sibling: see WorkPageClient */}
      <div className="hpParallax">
        <main className="hpParallax__stage">
          <div className="hire">
            <header className="hire__head">
              <h1 className="hire__title">
                Freelance product and UI/UX designer<span className="hire__dot">.</span>
              </h1>
              <div className="hire__intro">
                <p>
                  I&rsquo;m Aayush Raj, and I work as Aayush Visuals. I design products, websites and
                  brands for startups, events and companies, from India, and I can build what I design.
                </p>
                <a className="hire__mail" href={`mailto:${EMAIL}`}>
                  {EMAIL}
                </a>
              </div>
            </header>

            <section className="hire__part" aria-labelledby="hire-what">
              <h2 id="hire-what">What you can hire me for</h2>
              <ul className="hire__offers">
                {OFFERS.map((o) => (
                  <li key={o.title} className="hire__offer">
                    <h3>{o.title}</h3>
                    <div>
                      <p>{o.text}</p>
                      <p className="hire__proof">
                        {o.proof.map(([name, id]) => (
                          <PageLink key={id} href={`/work/${id}`}>
                            {name}
                          </PageLink>
                        ))}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="hire__part" aria-labelledby="hire-how">
              <h2 id="hire-how">How a project runs</h2>
              <ol className="hire__steps">
                {STEPS.map((s) => (
                  <li key={s.title}>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section className="hire__part" aria-labelledby="hire-asked">
              <h2 id="hire-asked">Before you write</h2>
              <dl className="hire__asked">
                {QUESTIONS.map(({ q, a }) => (
                  <div key={q}>
                    <dt>{q}</dt>
                    <dd>{a}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
          <HomeContact />
        </main>
        <div aria-hidden data-anim-anchor="" />
        <div className="hpParallax__footerWrap">
          <Footer />
        </div>
      </div>
    </>
  );
}
