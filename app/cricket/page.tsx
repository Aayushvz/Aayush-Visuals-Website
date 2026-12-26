import CricketExperience from "@/components/cricket/CricketExperience";
import { pageMeta } from "@/lib/site";

/* bare title — the root layout's template appends " - Aayush Raj" */
const description =
  "Face one over in a free browser cricket game: six balls, a floodlit night and one shot to play. Built with canvas and Web Audio by Aayush Raj.";

/* the title used to be "Playground" back when this route was the only toy on
   the site. /playground is now the real hub, so this page takes the game's
   own name and stops competing with it in search results and tab titles. */
export const metadata = pageMeta({
  title: "Design Premier League, a Browser Cricket Game",
  description,
  path: "/cricket",
});

export default function CricketPage() {
  return <CricketExperience />;
}
