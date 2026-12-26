import JsonLd from "@/components/JsonLd";
import { PROJECTS } from "@/components/projects/projectData";
import WorkPageClient from "@/components/work/WorkPageClient";
import { WORKS } from "@/components/work/worksData";
import { workSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/site";

const description =
  "Case studies by Aayush Raj (Aayush Visuals): product design, UI/UX, websites and brands, for the Mike Tyson Invitational, CPGRAMS, Layover and more.";

export const metadata = pageMeta({
  title: "UI/UX, Product & Brand Design Portfolio",
  description,
  path: "/work",
});

export default function WorkPage() {
  return (
    <>
      <JsonLd graph={workSchema(PROJECTS, description)} />
      <WorkPageClient works={WORKS} />
    </>
  );
}
