import ContactPageClient from "@/components/contact/ContactPageClient";
import { pageMeta } from "@/lib/site";

const description =
  "Email or write to Aayush Raj (Aayush Visuals), a product and UI/UX designer in India, about a freelance project or a full-time design role.";

export const metadata = pageMeta({
  title: "Contact Aayush Raj - Freelance & Full-Time Designer",
  fullTitle: true,
  description,
  path: "/contact",
});

export default function ContactPage() {
  return <ContactPageClient />;
}
