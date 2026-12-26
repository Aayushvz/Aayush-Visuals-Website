/** Structured data for a page: the nodes built in lib/schema.ts. */
export default function JsonLd({ graph }: { graph: object[] }) {
  return (
    <script
      type="application/ld+json"
      /* authored here, not typed by a visitor; "<" is escaped all the same, so
         no text in it can ever close the tag */
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c"),
      }}
    />
  );
}
