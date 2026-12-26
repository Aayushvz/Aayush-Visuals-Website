import type { Metadata } from "next";
import PlaygroundPageClient from "@/components/playground/PlaygroundPageClient";
import { OG_IMAGE } from "@/lib/site";

/* bare title - the root layout's template appends " - Aayush Raj" */
const description =
  "Experiments by Aayush Raj (Aayush Visuals): the creative things he has been working on, from small games to side projects, all inside one pixel city.";

export const metadata: Metadata = {
  title: "Experiments",
  description,
  alternates: { canonical: "/playground" },
  /* images repeated on purpose - a child openGraph replaces the parent's */
  openGraph: {
    title: "Experiments - Aayush Raj",
    description,
    url: "/playground",
    images: [OG_IMAGE],
  },
};

export default function PlaygroundPage() {
  return <PlaygroundPageClient />;
}
