import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import MobileNav from "@/components/MobileNav";
import Cursor from "@/components/Cursor";
import Footer from "@/components/Footer";
import HomeContact from "@/components/HomeContact";
import JsonLd from "@/components/JsonLd";
import PageLink from "@/components/PageLink";
import { IMAGE_DIMS } from "@/components/projects/imageDims";
import { PROJECTS } from "@/components/projects/projectData";
import { articleSchema } from "@/lib/schema";
import { PERSON_NAME, pageMeta } from "@/lib/site";
import { ARTICLES, longDate, type Block } from "../articles.data";
import "../articles.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

const find = (slug: string) => {
  const article = ARTICLES.find((a) => a.slug === slug);
  const project = article && PROJECTS.find((p) => p.id === article.project);
  return article && project ? { article, project } : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = find((await params).slug);
  if (!found) return {};
  const { article, project } = found;
  return pageMeta({
    title: article.title,
    description: article.description,
    path: `/articles/${article.slug}`,
    type: "article",
    image: { url: project.cover, alt: `${project.title}, from the case study` },
  });
}

/** the text of a block, with [words](/path) turned into links */
function Text({ children }: { children: string }) {
  return children.split(/(\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    return link ? (
      <PageLink key={i} href={link[2]}>
        {link[1]}
      </PageLink>
    ) : (
      part
    );
  });
}

function Piece({ block }: { block: Block }) {
  if ("p" in block) return <p><Text>{block.p}</Text></p>;
  if ("h" in block) return <h2>{block.h}</h2>;
  if ("list" in block)
    return (
      <ul>
        {block.list.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  const [width, height] = IMAGE_DIMS[block.img] ?? [];
  return (
    <figure>
      <img src={block.img} alt={block.alt} width={width} height={height} loading="lazy" decoding="async" />
      {block.note ? <figcaption>{block.note}</figcaption> : null}
    </figure>
  );
}

export default async function ArticlePage({ params }: Props) {
  const found = find((await params).slug);
  if (!found) notFound();
  const { article, project } = found;

  return (
    <>
      <JsonLd graph={articleSchema(article, project.cover)} />
      <Navbar />
      <MobileNav />
      <Cursor />

      {/* main is the stage and the footer its sibling: see WorkPageClient */}
      <div className="hpParallax">
        <main className="hpParallax__stage">
          <article className="art">
            <header className="art__head">
              <h1 className="art__title">{article.title}</h1>
              <p className="art__by">
                By <PageLink href="/about">{PERSON_NAME}</PageLink>,{" "}
                <time dateTime={article.date}>{longDate(article.date)}</time>
              </p>
            </header>

            <div className="art__body">
              {article.body.map((block, i) => (
                <Piece key={i} block={block} />
              ))}
            </div>

            <nav className="art__more" aria-labelledby="art-more">
              <h2 id="art-more">More articles</h2>
              <ul>
                {ARTICLES.filter((a) => a !== article).map((a) => (
                  <li key={a.slug}>
                    <PageLink href={`/articles/${a.slug}`}>{a.title}</PageLink>
                  </li>
                ))}
              </ul>
            </nav>
          </article>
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
