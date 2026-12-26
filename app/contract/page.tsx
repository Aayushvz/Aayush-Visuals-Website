import ContractGenerator from "@/components/contract/ContractGenerator";
import { pageMeta } from "@/lib/site";

/* bare title - the root layout's template appends " - Aayush Raj" */
const description =
  "A free contract generator for freelancers. Fill in a form, watch the full service agreement take shape, and download it as a PDF, Word file or Markdown.";

export const metadata = pageMeta({
  title: "Free Freelance Contract Generator, PDF & Word",
  description,
  path: "/contract",
});

export default function ContractPage() {
  return <ContractGenerator />;
}
