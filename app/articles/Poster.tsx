import PageLink from "@/components/PageLink";
import { coverOf, longDate, readingMinutes, type Article } from "./articles.data";

/*
  An article as a poster: its title set straight onto its own colour, over
  its own artwork. The same thing is a card in the list and the top of the
  article it opens, so the page somebody lands on is the card they pressed.
*/

type Props = {
  article: Article;
  /** the heading: h1 only at the top of the article itself */
  as?: "h1" | "h2" | "h3";
  /** what stands under the title, when it is more than the date */
  children?: React.ReactNode;
  /** in the first screen: fetch the artwork straight away */
  above?: boolean;
};

export function PosterFace({ article, as: Heading = "h2", children, above }: Props) {
  return (
    <>
      <div className="poster__text">
        <Heading className="poster__title">{article.title}</Heading>
        <p className="poster__meta">
          {children}
          <time dateTime={article.date}>{longDate(article.date)}</time>
          <span>{readingMinutes(article)} min read</span>
        </p>
      </div>
      {/* decoration: everything it says, the title says */}
      <span className="poster__art">
        <img
          src={coverOf(article)}
          alt=""
          width={1600}
          height={1689}
          loading={above ? "eager" : "lazy"}
          fetchPriority={above ? "high" : undefined}
          decoding="async"
        />
      </span>
    </>
  );
}

export default function Poster({ article, ...face }: Props) {
  return (
    <PageLink
      className={`poster poster--${article.poster.type}`}
      style={{ "--color": article.poster.color } as React.CSSProperties}
      href={`/articles/${article.slug}`}
    >
      <PosterFace article={article} {...face} />
      <span className="poster__go" aria-hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 17 17 7M8.5 7H17v8.5" />
        </svg>
      </span>
    </PageLink>
  );
}
