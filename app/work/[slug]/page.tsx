import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { articleFor } from "@/app/articles/articles.data";
import { PROJECTS } from "@/components/projects/projectData";
import CaseStudyPage from "@/components/projects/case/CaseStudyPage";
import JsonLd from "@/components/JsonLd";
import { caseStudySchema } from "@/lib/schema";
import { pageMeta, snippet } from "@/lib/site";

export async function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = PROJECTS.find((p) => p.id === slug);
  if (!project) return {};

  /* "Fuzion Branding Case Study", unless that is more than a result can show */
  const long = `${project.title} - ${project.category} Case Study`;
  return pageMeta({
    title: long.length <= 52 ? long : `${project.title} - ${project.category}`,
    /* the opening paragraph says what it is, for whom, and what he did */
    description: snippet(project.lead ?? project.description),
    path: `/work/${project.id}`,
    type: "article",
    /* the project's own artwork beats the generic card when a case study
       link is shared directly */
    image: { url: project.cover, alt: `${project.title} — case study` },
  });
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = PROJECTS.find((p) => p.id === slug);
  if (!project) notFound();

  const article = articleFor(project.id);

  return (
    <>
      <JsonLd graph={caseStudySchema(project)} />
      <CaseStudyPage
        project={project}
        article={article && { title: article.title, href: `/articles/${article.slug}` }}
      />
    </>
  );
}
