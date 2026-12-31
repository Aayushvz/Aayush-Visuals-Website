import Navbar from "@/components/Navbar";
import MobileNav from "@/components/MobileNav";
import Cursor from "@/components/Cursor";
import Footer from "@/components/Footer";
import HomeContact from "@/components/HomeContact";
import JsonLd from "@/components/JsonLd";
import { toCard } from "@/components/projects/card";
import { PROJECTS } from "@/components/projects/projectData";
import { hireSchema } from "@/lib/schema";
import { EMAIL, pageMeta } from "@/lib/site";
import { OFFERS, QUESTIONS, STEPS } from "./hire.data";
import Boards from "./Boards";
import Chat from "./Chat";
import GlassObject from "./GlassObject";
import soft from "./soft.json";
import "./hire.css";

/*
  The page for somebody with a project rather than a job opening.

  It answers what a client asks, in the order they ask it: can you do this,
  show me, how does it work, what will it cost. Each part shows its answer
  rather than telling it: the person, the work itself, one project growing
  from an email into a site, and the questions as a conversation.
*/

const pictureOf = (id: string) => {
  const project = PROJECTS.find((p) => p.id === id);
  if (!project) throw new Error(`/hire points at a case study that is not there: ${id}`);
  return toCard(project).deck;
};

/* what stands behind him, under glass */
const BEHIND = ["cpgrams", "mike-tyson-invitational", "layover"];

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
            <header className="hire__head" data-anim-scope="">
              <h1 className="hire__title">Freelance product and UI/UX designer.</h1>
              <div className="hire__intro">
                <p>
                  I&rsquo;m Aayush Raj, and I work as Aayush Visuals. I design products, websites and
                  brands for startups, events and companies, from India, and I can build what I design.
                </p>
                <a className="hire__mail" href={`mailto:${EMAIL}`}>
                  {EMAIL}
                </a>
              </div>
              <div className="hire__scene">
                <span className="hire__disc" aria-hidden />
                {BEHIND.map((id) => (
                  <span key={id} className="hire__tile" aria-hidden>
                    <img src={pictureOf(id)} alt="" />
                  </span>
                ))}
                <img
                  className="hire__me"
                  src="/about/aayush.webp"
                  alt="Aayush Raj, smiling, arms crossed, in glasses and a black jacket"
                  width={1100}
                  height={1652}
                  fetchPriority="high"
                />
              </div>
            </header>

            <section className="hire__part" aria-labelledby="hire-what">
              <h2 id="hire-what">What you can hire me for</h2>
              <Boards
                boards={OFFERS.map(({ title, text, proof, board }) => ({
                  title,
                  text,
                  ...board,
                  work: proof.map(([name, id]) => ({ id, name, src: pictureOf(id), soft: soft[id as keyof typeof soft] })),
                }))}
              />
            </section>

            <section className="hire__part hire__how" aria-labelledby="hire-how">
              <h2 id="hire-how">How a project runs</h2>
              <ol className="stairs">
                {STEPS.map((s) => (
                  <li key={s.title} className={`stair stair--${s.object}`}>
                    <GlassObject name={s.object} />
                    <div className="hglass">
                      <h3>{s.title}</h3>
                      <p>{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="hire__part hire__ask" aria-labelledby="hire-asked">
              <div className="hire__asked">
                <h2 id="hire-asked">Before you write</h2>
                <img src="/hire/talk.webp" alt="" width={720} height={720} loading="lazy" decoding="sync" />
              </div>
              <Chat questions={QUESTIONS} />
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
