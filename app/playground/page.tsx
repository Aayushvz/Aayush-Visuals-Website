import PlaygroundPageClient from "@/components/playground/PlaygroundPageClient";
import { pageMeta } from "@/lib/site";

/* bare title - the root layout's template appends " - Aayush Raj" */
const description =
  "Experiments by Aayush Raj (Aayush Visuals): small browser games, free tools and side projects, all inside one pixel city you can walk around.";

export const metadata = pageMeta({
  title: "Design Experiments, Games & Free Tools",
  description,
  path: "/playground",
});

export default function PlaygroundPage() {
  return <PlaygroundPageClient />;
}
