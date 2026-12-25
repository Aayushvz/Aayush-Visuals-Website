import type { Metadata } from "next";
import PlaygroundPageClient from "@/components/playground/PlaygroundPageClient";
import { OG_IMAGE } from "@/lib/site";

/* bare title - the root layout's template appends " - Aayush Raj" */
const description =
  "A small pixel city by Aayush Raj (Aayush Visuals). Walk around it, play the games and open the projects behind the doors.";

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
