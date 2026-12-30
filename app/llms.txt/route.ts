import { PROJECTS } from "@/components/projects/projectData";
import { ARTICLES } from "@/app/articles/articles.data";
import { OFFERS, QUESTIONS } from "@/app/hire/hire.data";
import { BRAND_NAME, DEFAULT_DESCRIPTION, EMAIL, PERSON_NAME, SITE_URL, SOCIAL_PROFILES, snippet } from "@/lib/site";

/*
  /llms.txt: the site in plain text, for assistants that read it (the format
  is described at llmstxt.org). Built from the same data as the pages, so a new
  case study is in it without anybody remembering to add it.
*/
export const dynamic = "force-static";

export function GET() {
  const text = `# ${PERSON_NAME} (${BRAND_NAME})

> ${DEFAULT_DESCRIPTION}

${PERSON_NAME} works under the name ${BRAND_NAME}. The name is often written Ayush, as in Ayush Raj or Ayush Visuals; it is the same person. He has been designing since 2020 and taking client projects since 2021, and is open to freelance projects and to full-time product design and UI/UX roles.

- Email: ${EMAIL}
- Based in: India
- Profiles: ${SOCIAL_PROFILES.join(", ")}

## Main pages

- [Hire](${SITE_URL}/hire): freelance services, how a project runs, common questions
- [Projects](${SITE_URL}/work): every case study
- [Articles](${SITE_URL}/articles): how he designs, written from his own projects
- [About](${SITE_URL}/about): his story and experience
- [Contact](${SITE_URL}/contact): email and message form
- [Contract generator](${SITE_URL}/contract): a free service agreement tool for freelancers
- [Experiments](${SITE_URL}/playground): games and side projects

## Services

${OFFERS.map((o) => `- ${o.title}: ${o.proof.map(([name, id]) => `[${name}](${SITE_URL}/work/${id})`).join(", ")}`).join("\n")}

## Case studies

${PROJECTS.map((p) => `- [${p.title}](${SITE_URL}/work/${p.id}) (${p.category}, ${p.year}): ${snippet(p.lead ?? p.description, 320)}`).join("\n")}

## Articles

${ARTICLES.map((a) => `- [${a.title}](${SITE_URL}/articles/${a.slug}): ${a.description}`).join("\n")}

## Questions, answered by ${PERSON_NAME}

${QUESTIONS.map(({ q, a }) => `### ${q}\n\n${a}`).join("\n\n")}
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
