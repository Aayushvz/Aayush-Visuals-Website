import Navbar from "@/components/Navbar";
import MobileNav from "@/components/MobileNav";
import Cursor from "@/components/Cursor";
import Footer from "@/components/Footer";
import HomeContact from "@/components/HomeContact";
import JsonLd from "@/components/JsonLd";
import PageLink from "@/components/PageLink";
import { articlesSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/site";
import { ARTICLES, longDate } from "./articles.data";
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
              <h1 className="art__title art__title--list">
                Articles<span className="art__dot">.</span>
              </h1>
              <p className="art__lead">
                What I learned from designing my own projects, and what I would do again.
              </p>
            </header>

            <ul className="art__list">
              {ARTICLES.map((a) => (
                <li key={a.slug}>
                  <PageLink className="art__row" href={`/articles/${a.slug}`}>
                    <h2>{a.title}</h2>
                    <p>{a.description}</p>
                    <time dateTime={a.date}>{longDate(a.date)}</time>
                  </PageLink>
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
