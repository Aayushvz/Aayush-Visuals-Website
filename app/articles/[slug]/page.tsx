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
import { articleSchema } from "@/lib/schema";
import { PERSON_NAME, pageMeta } from "@/lib/site";
import Contents from "../Contents";
import Poster, { PosterFace } from "../Poster";
import { ARTICLES, shareImageOf, type Block } from "../articles.data";
import "../articles.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

const find = (slug: string) => ARTICLES.find((a) => a.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = find((await params).slug);
  if (!article) return {};
  return pageMeta({
    title: article.title,
    description: article.description,
    path: `/articles/${article.slug}`,
    type: "article",
    image: { url: shareImageOf(article), alt: `Cover artwork for "${article.title}"` },
  });
}

const idOf = (heading: string) => heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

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
  if ("h" in block) return <h2 id={idOf(block.h)}>{block.h}</h2>;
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
  const article = find((await params).slug);
  if (!article) notFound();
  const headings = article.body.flatMap((b) => ("h" in b ? [{ id: idOf(b.h), text: b.h }] : []));

  return (
    <>
      <JsonLd graph={articleSchema(article)} />
      <Navbar />
      <MobileNav />
      <Cursor />

      {/* main is the stage and the footer its sibling: see WorkPageClient */}
      <div className="hpParallax">
        <main className="hpParallax__stage">
          <article className="art">
            <header
              className={`poster poster--top poster--${article.poster.type}`}
              style={{ "--color": article.poster.color } as React.CSSProperties}
            >
              <PosterFace article={article} as="h1" above>
                <span>
                  By <PageLink href="/about">{PERSON_NAME}</PageLink>
                </span>
              </PosterFace>
            </header>

            <div className="art__read">
              <Contents items={headings} />
              <div className="art__body">
                {article.body.map((block, i) => (
                  <Piece key={i} block={block} />
                ))}
              </div>
            </div>

            <section className="art__more" aria-labelledby="art-more">
              <h2 id="art-more">More articles</h2>
              <ul className="posters posters--more">
                {ARTICLES.filter((a) => a !== article).slice(0, 3).map((a) => (
                  <li key={a.slug}>
                    <Poster article={a} as="h3" />
                  </li>
                ))}
              </ul>
            </section>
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
