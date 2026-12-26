import { EMAIL } from "@/lib/site";

/*
  The words on /hire. The page, its structured data and /llms.txt all read
  from here, so what a visitor, a search engine and an assistant are told is
  the same thing.

  Everything here is already evidenced by a case study or by Shotsu's
  knowledge file. Do not add a client, a number or a price that is not.
*/

export type Offer = {
  title: string;
  text: string;
  /** the work that proves it: name and case study id */
  proof: [name: string, id: string][];
};

export const OFFERS: Offer[] = [
  {
    title: "Product design",
    text: "Apps and tools taken from a rough idea to screens an engineer can build: research, user flows, interface and prototype. I have done it for a government service and for a startup that began with nothing.",
    proof: [["CPGRAMS", "cpgrams"], ["Layover", "layover"], ["CAT Operator Assistant", "cat-operator-assistant"]],
  },
  {
    title: "UI/UX design",
    text: "For a product that exists but loses people. I find the step where they give up, work out why, and redesign the interface around it.",
    proof: [["Gravitas", "gravitas"], ["Meal Maestro", "meal-maestro"], ["Moon Store", "moon-store"]],
  },
  {
    title: "Website design and development",
    text: "Sites for launches, events and reports, designed and built by the same person in Framer, Webflow or React. You get a working site, not a file to hand to somebody else.",
    proof: [["Mike Tyson Invitational", "mike-tyson-invitational"], ["Elevation Capital", "elevation-capital"], ["Yantra", "yantra"]],
  },
  {
    title: "Brand identity",
    text: "Logo, colour, type and the rules that hold them together, tested at the sizes they will really be used.",
    proof: [["Fuzion", "fuzion"], ["DropBy", "dropby"], ["Association of Indian Universities", "aiu"]],
  },
  {
    title: "Graphic and motion design",
    text: "Posters, event graphics, print, merchandise and motion, for one launch or for a whole festival.",
    proof: [["Posterfolio", "posterfolio"], ["Gravitas Identity", "gravitas-showcase"], ["Posterfolio Vol 2", "posterfolio-vol2"]],
  },
];

export const STEPS = [
  { title: "Tell me about it", text: "Email me what you are making, who it is for and the date it has to be ready. A few lines are enough." },
  { title: "Get a straight answer", text: "I will tell you honestly whether I am the right person for it. If I am, you get a price for your project." },
  { title: "See it early", text: "I build a rough version quickly, so we can judge something real before the details are drawn." },
  { title: "Get the finished thing", text: "Design files, a working build, or both, depending on what you need." },
];

export const QUESTIONS = [
  {
    q: "Is Aayush Raj available for freelance work?",
    a: `Yes. I have taken on client projects since 2021: websites, brand identities, product design and motion. I am also open to full-time product design and UI/UX roles. Write to ${EMAIL} for current dates.`,
  },
  {
    q: "How much does a project cost?",
    a: `It depends on the size of the work and the deadline, so I price each project after hearing about it. Send a few lines to ${EMAIL} and I will reply with a number.`,
  },
  {
    q: "How long does a project take?",
    a: "The ten-page Mike Tyson Invitational website ran from December to February. The CPGRAMS chatbot was designed over June and July. Smaller work takes less.",
  },
  {
    q: "Do you only design, or do you build too?",
    a: "Both. I design in Figma and build in Framer, Webflow, or React and Next.js. This website is my own design and code.",
  },
  {
    q: "Where are you based, and do you work with clients abroad?",
    a: "I am in India, and yes: the Mike Tyson Invitational is a boxing event in Las Vegas.",
  },
  {
    q: "Is it Aayush or Ayush?",
    a: "Aayush, with a double a. It is often written Ayush, so if you were looking for Ayush Visuals, Ayush Raj the designer or Ayush Designs, you may well be looking for me. Aayush Visuals is the name I work under.",
  },
];
