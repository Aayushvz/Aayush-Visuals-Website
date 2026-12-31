import Navbar from "@/components/Navbar";
import MobileNav from "@/components/MobileNav";
import Cursor from "@/components/Cursor";
import Footer from "@/components/Footer";
import HomeContact from "@/components/HomeContact";
import JsonLd from "@/components/JsonLd";
import { articlesSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/site";
import Poster from "./Poster";
import { ARTICLES } from "./articles.data";
import "./articles.css";

const description =
  "Articles by Aayush Raj on product and UI/UX design, written from his own projects: a government chatbot, a fest website, an excavator dashboard and an airport app.";

export const metadata = pageMeta({
  title: "Articles on Product & UI/UX Design",
  description,
  path: "/articles",
});

export default function ArticlesPage() {
  return (
    <>
      <JsonLd graph={articlesSchema(ARTICLES, description)} />
      <Navbar />
      <MobileNav />
      <Cursor />

      {/* main is the stage and the footer its sibling: see WorkPageClient */}
      <div className="hpParallax">
        <main className="hpParallax__stage">
          <div className="art">
            <header className="art__head">
              <h1 className="art__title">
                Articles<span className="art__dot">.</span>
              </h1>
              <p className="art__lead">
                What I learned from designing my own projects, and what I would do again.
              </p>
            </header>

            <ul className="posters">
              {ARTICLES.map((a, i) => (
                <li key={a.slug}>
                  <Poster article={a} above={i < 2} />
                </li>
              ))}
            </ul>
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
