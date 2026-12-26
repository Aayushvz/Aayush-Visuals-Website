import PondExperience from "@/components/pond/PondExperience";
import { pageMeta } from "@/lib/site";

/* bare title - the root layout's template appends " - Aayush Raj" */
const description =
  "A hand-drawn pixel-art pond. Catch coding bugs, watch it bloom and let a frog hop the lily pads. No score, no timer, no way to lose. By Aayush Raj.";

export const metadata = pageMeta({
  title: "Lotus Pond, a Pixel Art Frog Diorama",
  description,
  path: "/frog",
});

export default function FrogPage() {
  return (
    <>
      {/* the pond is all canvas, so its name is only here for screen readers
          and search engines */}
      <h1 className="srOnly">Lotus Pond</h1>
      <PondExperience />
    </>
  );
}
