/*
  Everything Shotsu knows about Aayush, and how it says it.

  Written from his resumes and this site. If a fact changes, change it
  here; if a visitor asks something Shotsu should have known, add it here
  and put the question in brain.test.ts.

  Deliberately left out: the phone number. The public way to reach him is
  the site email and the contact page. Where sources disagree on years of
  experience, answers say when he started (2020) and leave the sum alone.

  A topic has `keys` (words or phrases that name it), and answers by what
  was asked: `main` on its own, then the more pointed ones. Several
  versions of `main` are used in turn.
*/

import { MORE } from "./more.ts";

export type Ask = "main" | "more" | "when" | "role" | "team" | "tools" | "result" | "challenge" | "why" | "how" | "link" | "pick";

export interface Topic {
  id: string;
  /** how to say it in a sentence */
  name: string;
  keys: string[];
  /** weaker evidence: counts, but never decides on its own */
  hints?: string[];
  a: { main: string | string[] } & Partial<Record<Exclude<Ask, "main">, string>>;
  /** questions worth offering next */
  next?: string[];
  project?: { href: string; tags: string[]; year: string };
}

export const EMAIL = "aayushvisuals@gmail.com";
const CONTACT = `${EMAIL} or the [contact page](/contact)`;

const project = (
  id: string,
  name: string,
  year: string,
  tags: string[],
  keys: string[],
  a: Topic["a"],
  next?: string[]
): Topic => ({
  id,
  name,
  keys,
  a: { link: `Here it is: [the ${name} case study](/work/${id}).`, when: `That was ${year}.`, ...a },
  next,
  project: { href: `/work/${id}`, tags, year },
});

export const PROJECTS: Topic[] = [
  project(
    "cpgrams",
    "CPGRAMS",
    "2026",
    ["product", "ai", "chatbot", "government", "mobile", "research"],
    ["cpgrams", "grievance", "grievances", "complaint chatbot", "government chatbot", "government project", "darpg", "govtech", "citizens"],
    {
      main: [
        "CPGRAMS is how people in India complain to the government: twenty lakh grievances a year, 90+ ministries and a 15-field form. Aayush designed the chatbot that sits on top of it. You say what went wrong in any of 22 languages, and it works out the ministry and files it for you. [Read the case study](/work/cpgrams).",
        "It's the one with the biggest reach: a chatbot for the Government of India's grievance system, designed during his KPMG internship. It listens in 22 languages, finds the right ministry on its own and shows you what it understood before anything is filed. [The full story is here](/work/cpgrams).",
      ],
      challenge: "Six in ten people who started the old form never finished it. It asked them to pick one of 90+ ministries, in English or Hindi only, behind a CAPTCHA and a session that quietly expired. The people who needed the system most were the least able to use it.",
      how: "He stopped redesigning the form and put a translation layer over it. Same ministries, same categories, same deadlines, but the software deals with the complexity instead of the citizen. Voice does most of the work, and there's always a review step before filing.",
      role: "He was the Product Design Intern at KPMG India, and he owned the conversation end to end: the journeys, voice intake, the review step, the 22-language interface and the mascot, Samadhan Didi.",
      why: "Because a system can work perfectly and still have a door nobody can open. The chatbot is a better door.",
      result: "The first version went live in 2026. After years of making things inside Figma, it was the first time he watched real people across the country use something he designed.",
      team: "It was delivered with KPMG India for DARPG, the department that runs CPGRAMS. Aayush owned the conversational design.",
      tools: "Figma, mostly, along with a lot of conversation design and prototyping.",
      when: "June to July 2026, during his KPMG internship.",
      more: "One detail he cares about: Samadhan Didi, a lip-synced animated mascot, made for people with low digital or legal literacy. Being talked to by someone friendly is easier than being handed a form.",
    },
    ["Who is Samadhan Didi?", "What did he do at KPMG?", "What was the hardest part?"]
  ),
  project(
    "cat-operator-assistant",
    "CAT Operator Assistant",
    "2026",
    ["product", "dashboard", "3d", "hackathon", "code", "recent"],
    ["cat", "caterpillar", "operator assistant", "excavator", "cab dashboard", "heavy machine", "heavy machinery", "construction"],
    {
      main: [
        "CAT Operator Assistant is a concept tablet for people who drive Caterpillar excavators. It turns data the machine already records into five screens you can read at a glance: jobs, safety, training, machine health and a live 3D view. He designed it and built the front end. [See the case study](/work/cat-operator-assistant).",
      ],
      challenge: "An operator makes dozens of decisions an hour with almost nothing to go on. The day's jobs live in their head and the gauges only get read once something breaks.",
      how: "He designed for the cab first and the office second. Every screen answers one question, the most important number is always the biggest thing on it, and every target is sized for a gloved hand.",
      role: "All of it: the interaction design, every screen, the 3D excavator (built in code, no downloaded model) and the job-time estimator.",
      tools: "Plain HTML, CSS and JavaScript, with Three.js for the excavator.",
      when: "2026, at a hackathon. It's his most recent project here.",
      result: "It's a concept, so there are no field numbers. You can try the working build from [the case study](/work/cat-operator-assistant).",
    },
    ["Does he code?", "What other 3D work has he done?"]
  ),
  project(
    "layover",
    "Layover",
    "2025",
    ["product", "startup", "mobile", "app", "branding", "research"],
    ["layover", "airport", "lounge", "flight", "flights", "boarding", "pnr", "travel app"],
    {
      main: [
        "Layover makes airport waiting time useful. Enter a terminal or a PNR and you can see what's open now, order a meal to your gate or book a lounge seat. Aayush took it from nothing to four products: the site, the app, the restaurant portal and the admin console. [Read the case study](/work/layover).",
      ],
      challenge: "An airport is full of food and lounges, and you still can't tell what's open, how far it is, or whether you'll make it back before boarding.",
      how: "He treated it as a time problem, not a food problem. Once that clicked, prep time became the loudest thing on every card, and the QR code stopped being about payment and became a way to skip the queue.",
      role: "Lead product designer from zero: research, competitor analysis, structure and 20+ screens, all the way to engineering handoff.",
      result: "It got funded, and pilot talks are under way with Indian airports. The site is up at [mylayover.in](https://mylayover.in/).",
      tools: "Figma, with a lot of prototyping.",
      when: "He worked on it across 2025 and into 2026.",
      why: "The question behind it was simple: will my order arrive before I board?",
    },
    ["What was the hardest part?", "What other apps has he designed?"]
  ),
  project(
    "mike-tyson-invitational",
    "Mike Tyson Invitational",
    "2026",
    ["website", "branding", "event", "code", "sports"],
    ["mike tyson", "tyson", "boxing", "invitational", "las vegas", "iron forge", "fighters"],
    {
      main: [
        "He designed and built the ten-page site for the first Mike Tyson Invitational, an amateur boxing event in Las Vegas. It had to sell tickets, sign up fighters, win over sponsors and take donations, and look like it had been running for years. [Read the case study](/work/mike-tyson-invitational).",
      ],
      challenge: "Two moods that hate each other. The idea was an iron forge meeting modern tech, and if you turn both up you get a mess with a fire filter over it. Then four different audiences all land on the same homepage.",
      how: "He rationed it with numbers: 65% near black, 25% smelting orange, never more than 10% cold teal. Once the split was a number, he could check a screen against it instead of arguing about it.",
      role: "He led the design end to end, from the visual direction and design system to all ten pages, and built it in Webflow.",
      tools: "Webflow, Figma and motion work.",
      when: "December 2025 to February 2026, against a fixed launch date.",
      result: "It's live, all ten pages of it. [Have a look at the real thing](https://mike-tyson-invitational-3821139c156afc7.webflow.io/).",
    },
    ["What other websites has he built?", "Who has he worked with?"]
  ),
  project(
    "riviera",
    "Riviera",
    "2026",
    ["website", "branding", "event", "leadership"],
    ["riviera", "vit festival", "college fest", "cultural fest", "fest"],
    {
      main: [
        "Riviera is VIT Vellore's week-long festival and one of the biggest student fests in India. Aayush was Design Manager. He led the identity and the website, with a team of 100+ people across UI/UX, brand and web. [Read the case study](/work/riviera).",
      ],
      challenge: "Put every event on the homepage and it turns into a directory. Hide them and the festival looks smaller than it is.",
      how: "He split the jobs. The homepage carries the energy, and underneath sits a structure that holds dozens of events for anyone who goes looking.",
      role: "Design Manager: the identity, the platform's interface and the team making all of it.",
      result: "500K+ visits with no critical UX failures, and brand recall went up 35% on the year before.",
      team: "More than 100 people across UI/UX, brand and web.",
      tools: "Framer, Figma and motion.",
      when: "September 2025 to February 2026.",
    },
    ["How does he lead a team?", "What about Gravitas?"]
  ),
  project(
    "gravitas",
    "Gravitas",
    "2025",
    ["website", "event", "product"],
    ["gravitas", "gravitas website", "tech fest", "techno management"],
    {
      main: [
        "Gravitas is VIT's tech fest: 200+ events in three days. The old site was a wall of text that everyone saw the same way. He redesigned it so it asks who you are first, then shows the events that fit. [Read the case study](/work/gravitas), or see [the identity](/work/gravitas-showcase).",
      ],
      challenge: "A first-year looking for a beginner workshop and a final-year hunting for a hackathon got identical pages, in the same order, with no way to narrow them.",
      how: "Role-based sign-in filters the list the moment you arrive. Then come category, price and team-size filters, and a wishlist for the maybes.",
      role: "Web designer, working with the Gravitas '25 Design and Print team on sign-in, the catalogue, filters and the profile.",
      tools: "Figma and Illustrator.",
      result: "The new site carries 200+ events across three days, and he also worked on the engineering side of the ticketing platform behind the fests.",
    },
    ["Tell me about the ticketing platform", "What about Riviera?"]
  ),
  project(
    "gravitas-showcase",
    "Gravitas identity",
    "2025",
    ["branding", "print", "event", "leadership"],
    ["gravitas identity", "gravitas branding", "gravitas logo", "id cards", "entrance gate"],
    {
      main: "He was design coordinator for the graVITas '25 identity: logo, website, merchandise, ID cards, print, hoardings and even the entrance gate, held together by one dark ground and a single cyan. [Have a look](/work/gravitas-showcase).",
      challenge: "One fest, hundreds of pieces and many hands, each piece on its own deadline.",
      how: "Fewer rules. Near-black plus one electric cyan, so you recognise a piece before you've read it.",
      result: "It covered a fest with 250+ events and 30,000+ attendees.",
      role: "Design coordinator across identity, web and print.",
    }
  ),
  project(
    "elevation-capital",
    "Elevation Capital",
    "2025",
    ["website", "ai", "code", "dataviz"],
    ["elevation", "elevation capital", "ai adoption report", "adoption report", "venture", "vc", "investors report"],
    {
      main: "Elevation Capital had good research on how Indian startups use AI, in a PDF almost nobody was going to finish. He rebuilt it as a site where the numbers are the interface. [Read the case study](/work/elevation-capital).",
      challenge: "86% of founders planned to spend more on AI and 85% of engineering teams already ran it in production. Buried in a forty-page document, none of that lands.",
      how: "Each finding gets its own moment on screen, so you reach the conclusion by moving through it. It stays readable on a phone, and the team can update it themselves.",
      result: "It's live, and it's their real report. [Open it here](https://stateofaiadoption.elevationcapital.com/).",
      role: "Design engineer: he designed it and built it, including the charts and the motion.",
      tools: "Built natively in Framer, designed in Figma.",
    },
    ["Does he code?", "What other websites has he built?"]
  ),
  project(
    "yantra",
    "Yantra",
    "2026",
    ["website", "3d", "event", "code", "leadership"],
    ["yantra", "3d website", "3d environment", "3d web"],
    {
      main: "Yantra is VIT's week of tech events and hackathons. Instead of a page that reads like a timetable, the front door is a 3D world you walk into, with one sign-up portal underneath. [Read the case study](/work/yantra).",
      role: "Manager. He led a team of 30+ to design and ship it.",
      how: "It was tuned for cheap phones and weak networks, because that's what most visitors had.",
      result: "100K+ visits, and you can still [walk into it](https://yantra-xi.vercel.app/).",
      tools: "Next.js, Three.js, Blender, Tailwind, and PostHog to see how people used it.",
      team: "30+ people, led by Aayush.",
    },
    ["What other 3D work has he done?", "Does he code?"]
  ),
  project(
    "dropby",
    "DropBy",
    "2024",
    ["branding", "app"],
    ["dropby", "drop by", "radar ping", "social discovery"],
    {
      main: "DropBy is an app for people who want to see other people without performing it. It rewards showing up, not posting. He rebuilt its identity around the app's own radar ping. [Read the case study](/work/dropby).",
      challenge: "Every touchpoint looked like a different app, and nothing in the writing sounded like a person.",
      how: "The ping became the brand: the logo, the layouts and the campaign are the same gesture at different sizes, in one loud blue.",
      role: "Brand designer with Crestic Era: identity, logo, colour, design system and the launch campaign.",
      tools: "Figma, Illustrator and Photoshop.",
      team: "He did it with Crestic Era.",
    },
    ["What other branding has he done?"]
  ),
  project(
    "fuzion",
    "Fuzion",
    "2025",
    ["branding", "fashion"],
    ["fuzion", "streetwear", "clothing brand", "americana", "wear the legacy"],
    {
      main: "Fuzion is a vintage-modern streetwear brand. The idea is inside the word itself: \"fuz\" is upright, \"ion\" turns italic, same typeface, same weight. [Read the case study](/work/fuzion).",
      challenge: "Lean retro and it reads as a throwback. Lean modern and the heritage disappears.",
      how: "Two typefaces with opposite jobs, Zodiak for class and Switzer for restraint, and four colours led by burnt sienna.",
      role: "Brand designer, with the studio Crestic Era.",
      tools: "Figma and Illustrator.",
    },
    ["What other branding has he done?"]
  ),
  project(
    "meal-maestro",
    "Meal Maestro",
    "2025",
    ["product", "app", "mobile", "ai", "research", "hackathon"],
    ["meal maestro", "meal planning", "meal planner", "recipe", "recipes", "grocery", "groceries", "cooking app", "food app"],
    {
      main: "Meal Maestro is a meal-planning app built on one finding: the hard part isn't cooking, it's deciding. Tell it what you like and what's in your kitchen, and it gives you a week of recipes with one grocery list. [Read the case study](/work/meal-maestro).",
      challenge: "\"By the time I'm home, I've got no decisions left in me.\" Most food apps answer that with more options, at seven in the evening.",
      how: "Twelve interviews and 140 survey responses over five weeks, then a design where the app plans for you instead of teaching you to plan.",
      result: "It took 3rd place at GDG's Design-a-thon.",
      role: "UI and product designer, from research to the core flows.",
      tools: "Figma.",
    },
    ["How does he do research?", "What other apps has he designed?"]
  ),
  project(
    "futurepreneurs",
    "Futurepreneurs",
    "2024",
    ["website", "event"],
    ["futurepreneurs", "futurepreneur", "business simulation"],
    {
      main: "Futurepreneurs 10.0 is E-Cell VIT's big business simulation. Its site gets read once, fast, on a phone, so he led with the countdown and let the copy follow. [Read the case study](/work/futurepreneurs).",
      how: "The clock is the first thing on the page, five dates share one visual system, and one accent colour does the work of ten.",
      tools: "Framer, so the team could keep changing it right up to the morning of the event.",
      role: "Web designer for E-Cell VIT.",
    }
  ),
  project(
    "posterfolio",
    "Posterfolio",
    "2025",
    ["poster", "graphic", "print"],
    ["posterfolio", "poster", "posters", "poster design"],
    {
      main: "Posterfolio is forty-one posters, all in the same 4:5 frame: startup teardowns, launches, covers, merch. Fixing the format left only composition, type and contrast to get right. [Have a look](/work/posterfolio). There's also [a second volume](/work/posterfolio-vol2) of six, about distance and silence.",
      how: "He judged every poster small before judging it large. If the idea didn't survive the thumbnail, he rebuilt it instead of making the type bigger.",
      tools: "Photoshop, Illustrator and Figma.",
      why: "Practice. One rectangle, forty-one subjects, and no way to fix anything by changing the shape of the page.",
    },
    ["How did he start designing?"]
  ),
  project(
    "posterfolio-vol2",
    "Posterfolio Vol. 2",
    "2025",
    ["poster", "graphic"],
    ["posterfolio 2", "posterfolio vol", "volume two", "second volume", "typographic posters"],
    { main: "Six typographic posters on distance, silence and the kinds of hurt that don't announce themselves. Each has its own short piece of writing, and the whole set runs on one red, one near-black and a single grey. [Have a look](/work/posterfolio-vol2).", tools: "Photoshop, Illustrator and Figma." }
  ),
  project(
    "aiu",
    "Association of Indian Universities",
    "2024",
    ["branding", "logo"],
    ["aiu", "association of indian universities", "indian universities", "seal"],
    {
      main: "He redesigned the seal of the Association of Indian Universities, which has been around since 1925. Same building, same open book, same meaning, but it now holds up as a tiny app icon as well as a stamp. [Read the case study](/work/aiu).",
      how: "He added weight instead of simplifying, then tested it at 100, 50, 30 and 25 pixels to find the real minimum size.",
      challenge: "A century-old seal that only worked at the size it was drawn.",
      tools: "Figma and Illustrator.",
    }
  ),
  project(
    "ip-tt-cell",
    "IP-TT Cell",
    "2024",
    ["branding", "logo"],
    ["ip tt", "iptt", "ip-tt", "ip cell", "intellectual property", "technology transfer", "sthambh", "patents"],
    {
      main: "VIT's IP and Technology Transfer Cell protects what the university invents. He designed an identity for it: one pillar, a Sthambh, built out of the letters I, P and TT. [Read the case study](/work/ip-tt-cell).",
      role: "Brand designer. It was a first-round direction for selection.",
      tools: "Figma.",
    }
  ),
  project(
    "moon-store",
    "Moon Store",
    "2023",
    ["ui", "ecommerce", "fashion", "website", "mobile"],
    ["moon store", "moonstore", "lunarlook", "ecommerce", "e commerce", "online store", "shopping"],
    {
      main: "Moon Store is a fashion storefront designed around a single photograph of the moon. Its LunarLook tool lets you pick a garment's fabric, quality and style before you buy. [Read the case study](/work/moon-store).",
      how: "The moon sits behind every step at the same scale, on near-black, so the clothes are the only colour in the room.",
      tools: "Figma.",
    }
  ),
  project(
    "solo-leveling",
    "Solo Leveling",
    "2023",
    ["ui", "anime", "website", "concept"],
    ["solo leveling", "solo levelling", "anime project", "anime site", "manga site"],
    {
      main: "A concept site for fans of Solo Leveling: episodes, manga, news and merch in one place. It points you to where the series really streams instead of pretending to host it. [Have a look](/work/solo-leveling).",
      why: "It was self-directed. Everything a fan cares about lives on a different site, and he wanted to see what one place could feel like.",
      tools: "Figma.",
    }
  ),
];

export const FACTS: Topic[] = [
  {
    id: "samadhan",
    name: "Samadhan Didi",
    keys: ["samadhan", "samadhan didi", "didi", "mascot", "animated mascot"],
    a: {
      main: "Samadhan Didi is the face of [the CPGRAMS chatbot](/work/cpgrams), an animated, lip-synced mascot Aayush designed. She's there for people who aren't used to forms or legal language. It's easier to tell a person what went wrong than to fill in 15 fields.",
    },
    next: ["Tell me about CPGRAMS", "What did he do at KPMG?"],
  },
  {
    id: "about",
    name: "Aayush",
    keys: ["who is aayush", "who is he", "who is this guy", "who is this", "who is this person", "who is aayush raj", "about aayush", "about him", "about yourself", "introduce", "introduction", "intro", "bio", "summary", "tell me about aayush", "what does he do", "what he does", "what does aayush do", "what do you do", "describe him", "describe aayush", "elevator pitch", "in short", "tldr", "overview", "profile", "background"],
    a: {
      main: [
        "Aayush Raj is a product designer and design engineer from India. He designs digital products and then builds them, which is a rarer mix than it should be. He's studying computer science at VIT Vellore, and recently designed a 22-language grievance chatbot for the Government of India at KPMG.",
        "Short version: he designs products and writes the code for them too. He started in 2020 making YouTube thumbnails to pay for game skins, and by 2026 he was designing a government chatbot at KPMG. Computer science student by day, designer the rest of the time.",
      ],
      more: "He has led design teams of 75 and 100+ people, won four design and hackathon titles, and has 19 projects on this site. [The about page](/about) tells the story properly, in his own words.",
      link: "The [about page](/about) has the whole story.",
    },
    next: ["Show me his best work", "How did he start?", "Is he available?"],
  },
  {
    id: "best",
    name: "his best work",
    keys: ["best work", "best project", "best projects", "top projects", "favourite project", "favorite project", "proudest", "proud of", "highlight", "highlights", "projects", "portfolio", "case studies", "case study", "his work", "show me his work", "what can i see", "what has he worked on", "what has he done", "what has he made", "what has he built", "worked on", "notable", "impressive", "examples", "samples", "sample work", "which project should i see", "where should i start", "must see", "see more", "see everything"],
    hints: ["work", "project", "built", "made", "designed"],
    a: {
      main: [
        "If you only have ten minutes, open these three. [CPGRAMS](/work/cpgrams), a 22-language chatbot for the Government of India. [Layover](/work/layover), an airport app taken from nothing to four products. And [Mike Tyson Invitational](/work/mike-tyson-invitational), a ten-page site for a boxing event in Las Vegas. The rest are on [the work page](/work).",
        "Start with [CPGRAMS](/work/cpgrams), because it's live and used by real citizens. For craft, see [Elevation Capital](/work/elevation-capital), a report turned into a website. For something with a bit of theatre, [Yantra](/work/yantra). Everything else is on [the work page](/work).",
      ],
      more: "There are 19 projects in all: products, websites, brand identities and posters. Tell me what you're after, say branding, apps or 3D, and I'll point you to the right ones.",
      link: "All of it is on [the work page](/work).",
      why: "I'd pick CPGRAMS because it went live. People who struggle with forms can now just say what's wrong.",
    },
    next: ["Tell me about CPGRAMS", "What branding has he done?", "What apps has he designed?"],
  },
  {
    id: "recent",
    name: "what he's doing now",
    keys: ["recent", "latest", "newest", "most recent project", "latest project", "currently", "right now", "these days", "nowadays", "current role", "what is he doing", "what is he working on", "working on now", "up to"],
    a: {
      main: "His newest project is the [CAT Operator Assistant](/work/cat-operator-assistant), a tablet for excavator drivers that he designed and coded at a hackathon. Before that came the summer at KPMG, designing [the CPGRAMS chatbot](/work/cpgrams). He's also finishing his computer science degree at VIT.",
    },
    next: ["Tell me about the CAT project", "What did he do at KPMG?", "Is he available?"],
  },
  {
    id: "hire",
    name: "working with him",
    keys: ["hire", "hiring", "we are hiring", "i am a recruiter", "i am recruiting", "looking for a product designer", "looking for a designer", "looking for a ux designer", "looking for a ui designer", "looking for someone", "need a product designer", "need a ux designer", "need a ui designer", "is he free", "free next", "free now", "free to start", "available", "availability", "open to work", "open for work", "looking for a job", "looking for work", "looking for a role", "full time", "fulltime", "full-time", "part time", "internship", "intern for us", "join us", "join our", "job", "vacancy", "opening", "opportunity", "opportunities", "recruit", "recruiter", "notice period", "start date", "when can he start", "how soon", "can he start", "free to work", "work with him", "work with us", "work together", "collaborate", "collaboration", "collab", "position", "what roles", "what kind of role", "what role is he looking for"],
    hints: ["role", "work"],
    a: {
      main: [
        `Yes, he's open to work. He's looking for full-time roles in product design or product management, and he's free full time from January to June 2027 for an internship. The quickest way to reach him is ${CONTACT}.`,
        `He is. Product design and product management roles, full time. For an internship, he's free from January to June 2027, and he's happy to move to Bengaluru. Write to him at ${CONTACT}.`,
      ],
      when: "He's free full time from January to June 2027 for an internship, and he's open to full-time roles too. He graduates in 2027. For exact dates, ask him directly at " + CONTACT + ".",
      why: "Because you get one person who can research a problem, design the answer and build it, and who has already done that for a government, a startup and a boxing event with a fixed date.",
      how: `Email him at ${EMAIL} with a line about the role and the team. The [contact page](/contact) works too.`,
      link: "[Contact page](/contact).",
    },
    next: ["Why should we hire him?", "Will he relocate?", "Show me his best work"],
  },
  {
    id: "whyhire",
    name: "why hire him",
    keys: ["why should we hire", "why should i hire", "why hire him", "why hire aayush", "why him", "why aayush", "what makes him different", "what makes him special", "stand out", "stands out", "unique", "different from other designers", "superpower", "strength", "strengths", "strongest", "good at", "best at", "is he good", "is he any good", "worth hiring", "what can he bring", "end to end", "value", "usp", "convince me", "sell him"],
    a: {
      main: [
        "Three reasons. He designs and builds, so nothing gets lost in handoff. He has worked where mistakes are expensive: a government service, a fest with 500K+ visits, a boxing event with a fixed date. And he has led teams of 75 and 100+ people while doing it.",
        "Most designers hand over a file. Aayush can hand over the working thing. He also starts from the awkward part of a problem, the slow network or the angry user, and works outwards. See [CPGRAMS](/work/cpgrams) for what that looks like.",
      ],
      more: "Add to that a computer science degree in progress, four competition wins, and this website, which is his own design down to me.",
    },
    next: ["What are his weaknesses?", "Is he available?", "How does he work?"],
  },
  {
    id: "weakness",
    name: "his weak spots",
    keys: ["weakness", "weaknesses", "bad at", "worst at", "flaw", "flaws", "improve on", "areas of improvement", "fail", "failed", "failure", "failures", "mistake", "mistakes", "struggle with", "red flag", "red flags", "downside"],
    a: {
      main: "He'd be the best person to answer that honestly. What I can tell you is how he describes his start: make something, realise it looks terrible, fix it, repeat. He also admits that Figma \"became a place where I overthink everything\". Ask him in an interview, it's a good question.",
    },
    next: ["What are his strengths?", "How does he work?"],
  },
  {
    id: "contact",
    name: "how to reach him",
    keys: ["contact", "email", "support him", "e mail", "mail", "mail id", "reach him", "reach out", "get in touch", "in touch", "message him", "talk to him", "speak to him", "connect with him", "dm", "write to him", "call him", "book a call", "schedule", "meeting", "meet him"],
    a: {
      main: [
        `Email is best: ${EMAIL}. There's also the [contact page](/contact), and he's on [LinkedIn](https://www.linkedin.com/in/aayushvz).`,
        `Write to ${EMAIL}, or use the [contact page](/contact) if you'd rather fill something in. A line about what you need is enough to start.`,
      ],
      link: "Here: [contact page](/contact).",
    },
    next: ["Is he available?", "What's his LinkedIn?"],
  },
  {
    id: "social",
    name: "where to find him online",
    keys: ["linkedin", "linked in", "github", "git hub", "behance", "instagram", "insta", "social", "socials", "social media", "twitter", "dribbble", "online profiles", "follow him"],
    a: {
      main: "He's on [LinkedIn](https://www.linkedin.com/in/aayushvz), [GitHub](https://github.com/Aayushvz), [Behance](https://www.behance.net/AAYUSHVISUALS) and [Instagram](https://www.instagram.com/aayush.visuals).",
    },
    next: ["How do I contact him?"],
  },
  {
    id: "resume",
    name: "his resume",
    keys: ["resume", "cv", "curriculum vitae", "download resume", "biodata"],
    a: {
      main: `There's no resume to download here, but you can ask him for one at ${EMAIL}. I can give you the short version now: KPMG India, Layover, Mike Tyson Invitational and Riviera, with a computer science degree from VIT in 2027.`,
    },
    next: ["Walk me through his experience", "What are his skills?"],
  },
  {
    id: "rates",
    name: "what he charges",
    keys: ["rate", "rates", "charge", "charges", "price", "pricing", "cost", "costs", "fee", "fees", "budget", "quote", "how much for", "expensive", "affordable", "salary expectation", "expected salary", "expected ctc", "ctc"],
    a: {
      main: `That depends on the work, and he'd want to hear about it first. Send a few lines on what you need and by when to ${EMAIL} and he'll come back with a number.`,
    },
    next: ["Does he freelance?", "Show me his best work"],
  },
  {
    id: "freelance",
    name: "freelance work",
    keys: ["freelance", "freelancer", "freelancing", "contract work", "side gig", "commission", "design my", "make my", "build my", "redesign my", "need a website", "need a logo", "need a designer", "i need a", "make me a", "build me a", "design me a", "make a logo", "make a website", "build a website", "help with my website", "help with my brand", "help with my app", "help with my product", "help me with my website", "help me with my brand", "help me with my app", "help me with my product", "can he make", "can he design", "can he build", "for my company", "for my startup", "for my business"],
    a: {
      main: [
        `He has been taking on client projects since 2021: websites, brand identities, product design and motion. Tell him what you're making and when you need it at ${EMAIL}, and he'll tell you honestly if he's the right person.`,
        `That's his kind of work. He's done websites like [Mike Tyson Invitational](/work/mike-tyson-invitational) and identities like [Fuzion](/work/fuzion). Send the details to ${EMAIL} and take it from there.`,
      ],
      how: `Start with an email to ${EMAIL}: what it is, who it's for, and the date it has to be ready.`,
    },
    next: ["What does he charge?", "What branding has he done?"],
  },
  {
    id: "experience",
    name: "his experience",
    keys: ["experience", "work experience", "work history", "career", "where has he worked", "worked at", "companies", "company", "employer", "employers", "jobs", "previous roles", "past roles", "internships", "professional", "clients", "worked with", "who has he worked with", "industry experience", "walk me through"],
    a: {
      main: [
        "The recent stretch:\n• KPMG India, product design intern, 2026. The CPGRAMS chatbot.\n• Mike Tyson Invitational, UI/UX designer, 2025 to 2026.\n• Riviera, design manager, 2025 to 2026. A team of 100+.\n• Layover, product designer, 2025 to 2026. From zero to one.\nHe has also headed design at E-Cell VIT, and worked with Elevation Capital, Canvas & Co. and the studio Crestic Era.",
      ],
      when: "He started designing in 2020, took on clients from 2021, and has been in product design since 2023.",
      more: "Before those he was at Canvas & Co. in 2024 as a product designer and creative strategist, and he was making thumbnails for YouTubers in 2020.",
    },
    next: ["What did he do at KPMG?", "How does he lead a team?", "How many years of experience?"],
  },
  {
    id: "years",
    name: "how long he's been designing",
    keys: ["how many years", "years of experience", "how long has he", "how long has he been", "since when", "how experienced", "yoe", "fresher", "junior", "senior", "beginner"],
    a: {
      main: "He started in 2020 with thumbnails and posters, moved into client work in 2021 and product design from 2023. So it's been a while, and he's done it alongside a computer science degree.",
    },
    next: ["How did he start?", "Walk me through his experience"],
  },
  {
    id: "kpmg",
    name: "KPMG",
    keys: ["kpmg", "consulting", "big four", "big 4", "summer intern"],
    a: {
      main: "In the summer of 2026 he was a product design intern at KPMG India, in the GovTech team. He owned the design of [the CPGRAMS chatbot](/work/cpgrams): voice intake, forms that fill themselves, a review step, and cases sent to the right ministry, in 22 languages.",
      when: "June to July 2026.",
      role: "Product design intern, owning the conversational experience end to end.",
      result: "The first version of the chatbot went live.",
      more: "He also designed Samadhan Didi there, an animated mascot who speaks to people who aren't comfortable with forms or legal language.",
    },
    next: ["Tell me about CPGRAMS", "What was the hardest part?"],
  },
  {
    id: "skills",
    name: "his skills",
    keys: ["skill", "skills", "skilled", "skilled at", "skillset", "skill set", "expertise", "expert", "specialise", "specialize", "speciality", "specialty", "capable", "abilities", "competencies", "what can he do", "services", "what does he offer", "offerings"],
    a: {
      main: [
        "Three sides to it. Design: product and UI/UX, design systems, research, branding and motion. Code: React, Next.js, Three.js, TypeScript and Python. Product: strategy, requirements, roadmaps and metrics. He's strongest where the first two meet.",
      ],
      tools: "Figma and Framer for design, React and Next.js for building, After Effects and Premiere for motion.",
    },
    next: ["What tools does he use?", "Does he code?", "Show me his best work"],
  },
  {
    id: "tools",
    name: "his tools",
    keys: ["tool", "tools", "prototyping", "prototype with", "design with", "software", "apps does he use", "figma", "framer", "webflow", "photoshop", "illustrator", "adobe", "after effects", "premiere", "blender", "sketch", "xd", "miro", "notion", "canva", "design and tech stack", "design stack"],
    a: {
      main: "Design happens in Figma, Framer and Photoshop. He builds in VS Code with React and TypeScript, moves things in After Effects and Framer Motion, and models in Blender when a project needs 3D. He's used Webflow too, for [Mike Tyson Invitational](/work/mike-tyson-invitational).",
      why: "He'd call the tool a footnote. What matters is whether the thing works.",
    },
    next: ["Does he code?", "How does he work?"],
  },
  {
    id: "code",
    name: "his engineering side",
    keys: ["code", "coding", "coder", "program", "programming", "programmer", "developer", "development", "engineer", "engineering", "design engineer", "front end", "frontend", "front-end", "backend", "back end", "full stack", "react", "next js", "nextjs", "next.js", "javascript", "typescript", "python", "java", "c++", "golang", "go lang", "sql", "tailwind", "html", "css", "tech stack", "technical", "software engineer", "dsa", "databases", "can he build"],
    a: {
      main: [
        "He does, properly. React, Next.js, TypeScript and Three.js on the front end, with Python, Java, C++, SQL and Go from his computer science degree. He built this site, and worked on a ticketing platform that serves 65,000+ people per fest.",
        "Yes. It's half of what he does. He writes React, Next.js and Three.js, and his engineering projects include a ticketing platform with 2M+ requests and a deepfake detector trained on 140,000 images.",
      ],
      why: "So nothing gets lost in the handoff. As he puts it, a prototype answers in an afternoon what a review argues about for a week.",
      tools: "React, Next.js, TypeScript, Three.js, Tailwind and Framer Motion, plus Python, Java, C++, SQL and Go.",
    },
    next: ["How was this site made?", "Tell me about the ticketing platform", "What about the deepfake project?"],
  },
  {
    id: "ticketing",
    name: "the ticketing platform",
    keys: ["ticketing", "ticketing platform", "checkout", "ticket platform", "flash sale", "payment gateway", "scale", "high traffic", "queue"],
    a: {
      main: "It sells tickets for Riviera and Gravitas: 65,000+ users per fest and more than 2 million requests, with almost no downtime. A queue sits in front of the payment gateways, so a flash sale doesn't take checkout down with it.",
      tools: "Next.js, Go and SQL.",
      challenge: "Everyone turns up in the same minute. The queue spreads that spike out so payments keep working.",
    },
    next: ["Does he code?", "Tell me about Gravitas"],
  },
  {
    id: "deepfake",
    name: "the deepfake detector",
    keys: ["deepfake", "deep fake", "dsffn", "machine learning", "ml", "neural network", "pytorch", "research paper", "computer vision", "forgery", "data science", "deep learning"],
    a: {
      main: "DSFFN is his deepfake detector. It looks at each image twice, once as pixels and once as frequencies, because fakes that fool one often slip up in the other. Trained and tested on 140,000 images, it reached 90.12% accuracy and 98.01% AUC.",
      tools: "Python, PyTorch and EfficientNet-B0.",
      result: "90.12% accuracy, 98.01% AUC, and 74.52% on datasets it had never seen, which is the harder test.",
    },
    next: ["Does he code?", "Where does he study?"],
  },
  {
    id: "education",
    name: "his education",
    keys: ["education", "study", "what he studies", "he studies", "studied", "studying", "student", "college", "university", "school", "degree", "vit", "vellore", "btech", "b tech", "graduate", "graduation", "graduating", "cgpa", "gpa", "grades", "marks", "percentage", "major", "academics", "academic", "class x", "class xii", "12th", "10th", "qualification", "qualifications", "computer science", "semester", "which year is he in", "what year is he in", "final year", "drop out", "dropped out", "dropout"],
    a: {
      main: [
        "He's doing a B.Tech in Computer Science at VIT Vellore, 2023 to 2027, with a CGPA of 8.23. Design he taught himself first, then learned properly along the way.",
      ],
      when: "He started at VIT in 2023 and graduates in 2027.",
      why: "In his words, it taught him how software is actually built, which is why his handoffs survive contact with engineering.",
      more: "Before that he scored 85% in Class XII and 96% in Class X. He also has the Google UX Design certificate, and one in generative AI from IBM.",
      result: "CGPA 8.23 so far, 85% in Class XII and 96% in Class X.",
    },
    next: ["What certificates does he have?", "Does he code?", "What did he win?"],
  },
  {
    id: "certs",
    name: "his certificates",
    keys: ["certificate", "certificates", "certification", "certifications", "certified", "course", "courses", "google ux", "ibm", "watsonx", "isro"],
    a: {
      main: "Three: the Google UX Design Certificate, Generative AI with IBM watsonx, and Geodata Processing using Python from ISRO.",
    },
    next: ["Where does he study?"],
  },
  {
    id: "awards",
    name: "his awards",
    keys: ["award", "awards", "win", "wins", "won", "winner", "winning", "hackathon", "hackathons", "hexathon", "devjams", "dev jams", "no code nexus", "nexus", "prize", "prizes", "competition", "competitions", "achievement", "achievements", "accomplishment", "accomplishments", "recognition", "designathon", "design a thon", "trove", "v rent", "vrent", "bright mint", "gdg"],
    a: {
      main: [
        "First place at Hexathon 2026, Google Developer Group's design competition. Two wins at DevJams, their hackathon, with a campus rental marketplace called V-Rent and a solo-travel assistant called Trove. And No Code Nexus 2025 by Framer and Designare, first out of 500+.",
      ],
      more: "[Meal Maestro](/work/meal-maestro) also took 3rd at GDG's Design-a-thon.",
      when: "Hexathon was 2026 and No Code Nexus was 2025. DevJams he has won twice.",
    },
    next: ["Tell me about Meal Maestro", "Tell me about his leadership"],
  },
  {
    id: "leadership",
    name: "how he leads",
    keys: ["leadership", "lead", "leads", "led", "leader", "manage", "manages", "managed", "manager", "management experience", "mentor", "mentored", "head of design", "e cell", "ecell", "e-cell", "entrepreneurship cell", "team size", "how big a team", "people management", "makeathon", "lead a team", "led a team", "team lead"],
    a: {
      main: [
        "A lot, for a student. Head of Design at E-Cell VIT with 75+ designers, Design Manager for Riviera with 100+ people, and manager of a 30+ person team on Yantra. He also ran two editions of Makeathon in five months.",
      ],
      result: "At E-Cell, registrations grew 22% and social reach 30% under his design team. At Riviera, brand recall went up 35%.",
      how: "He hasn't written down a leadership theory. He did say that managing designers is sometimes harder than designing itself, which sounds like someone who has done it.",
      when: "E-Cell from May 2025 to April 2026, Riviera from September 2025 to February 2026, and Yantra in 2026.",
    },
    next: ["Tell me about Riviera", "Is he a team player?"],
  },
  {
    id: "teamwork",
    name: "working in a team",
    keys: ["team player", "teamwork", "work in a team", "works in a team", "team work", "communication", "communicate", "feedback", "criticism", "conflict", "stakeholder", "stakeholders", "collaborative", "culture fit", "personality", "with engineers", "with developers", "handoff", "what is he like", "nice person", "work ethic", "deadline", "deadlines", "pressure"],
    a: {
      main: "Most of his work has been in teams, from small hackathon groups to 100+ people at Riviera, with engineers, marketing and clients in the room. He speaks both design and code, which removes most of the usual arguments. On pressure: Mike Tyson Invitational had a launch date nobody could move, and he had to design around that.",
    },
    next: ["How does he lead a team?", "How does he work?"],
  },
  {
    id: "process",
    name: "how he works",
    keys: ["process", "design process", "approach", "how does he work", "how does he design", "workflow", "method", "methodology", "philosophy", "design philosophy", "principles", "beliefs", "believe in", "mindset", "how does he think", "way of working", "how does he start a project", "how does he solve"],
    a: {
      main: [
        "Three habits. He starts with the constraint: the bad network, the language, the person who's angry before the page loads. He builds early, because a prototype answers in an afternoon what a review argues about for a week. And he designs systems, so the second screen costs a fraction of the first.",
      ],
      more: "One more line of his: \"The cheapest screen is the one you talked yourself out of.\"",
      why: "\"I would rather be wrong in code than right in a slide.\" His words.",
    },
    next: ["How does he do research?", "Tell me about CPGRAMS", "What inspires him?"],
  },
  {
    id: "research",
    name: "how he does research",
    keys: ["user research", "research", "interviews", "user interviews", "usability", "usability testing", "survey", "surveys", "testing", "ab testing", "a/b", "data driven", "metrics", "user testing", "personas"],
    a: {
      main: "He talks to people, then changes the design because of it. Meal Maestro came out of 12 interviews and 140 survey responses. CPGRAMS came from asking why six in ten people never finished the form. His view: research is only worth the hours if it changes what gets made.",
    },
    next: ["Tell me about Meal Maestro", "Tell me about CPGRAMS"],
  },
  {
    id: "systems",
    name: "design systems",
    keys: ["design system", "design systems", "component library", "tokens", "design tokens", "style guide", "consistency", "components"],
    a: {
      main: "It's one of the things he does most: token libraries that still hold together when a second team picks them up. Good naming, clear rules, and the discipline to keep the exceptions out. [Mike Tyson Invitational](/work/mike-tyson-invitational) and [Layover](/work/layover) both run on systems he built.",
    },
    next: ["How does he work?"],
  },
  {
    id: "a11y",
    name: "accessibility",
    keys: ["accessibility", "accessible", "wcag", "a11y", "inclusive", "screen reader", "disability", "disabled", "low literacy", "colour blind", "color blind"],
    a: {
      main: "[CPGRAMS](/work/cpgrams) is the best example. It had to work for people who don't read English or Hindi, who aren't used to forms, and who'd rather speak than type. That's where the 22 languages, voice input and Samadhan Didi come from. He also works to WCAG.",
    },
    next: ["Tell me about CPGRAMS"],
  },
  {
    id: "ai",
    name: "AI in his work",
    keys: ["ai", "artificial intelligence", "llm", "genai", "generative ai", "chatgpt", "claude", "gemini", "ai tools", "does he use ai", "replace designers", "ai replace", "vibe coding", "conversational ux", "voice ux", "prompt"],
    a: {
      main: "He designs for it and uses it. [CPGRAMS](/work/cpgrams) is an AI chatbot for citizens, and his deepfake detector goes at it from the other side. His take is that a model is a material with real edges, not a feature you bolt onto a form.",
      tools: "Claude, NotebookLM and Antigravity are in his kit, for thinking and building.",
    },
    next: ["Tell me about CPGRAMS", "What about the deepfake project?"],
  },
  {
    id: "branding",
    name: "his branding work",
    keys: ["branding", "brand", "brand identity", "brands", "logo", "logos", "identity", "visual identity", "graphic design", "graphics", "typography", "type", "fonts", "colour palette", "merch", "merchandise"],
    a: {
      main: "A good handful: [Fuzion](/work/fuzion) for a streetwear label, [DropBy](/work/dropby) for a social app, the [AIU](/work/aiu) seal, a pillar built out of letters for [IP-TT Cell](/work/ip-tt-cell), and the whole [graVITas '25 identity](/work/gravitas-showcase) right up to the entrance gate.",
    },
    next: ["Tell me about Fuzion", "Tell me about DropBy", "What about his posters?"],
  },
  {
    id: "apps",
    name: "his app work",
    keys: ["app", "apps", "mobile", "mobile app", "mobile apps", "ios", "android", "application", "applications", "product design", "ui ux", "ui/ux", "ux", "ui", "ux design", "ui design", "interface", "dashboard", "dashboards"],
    a: {
      main: "For products, see [Layover](/work/layover), the airport app with four sides to it, [CPGRAMS](/work/cpgrams), the government chatbot, [CAT Operator Assistant](/work/cat-operator-assistant), a dashboard for excavators, and [Meal Maestro](/work/meal-maestro), a meal planner.",
    },
    next: ["Tell me about Layover", "Tell me about the CAT project"],
  },
  {
    id: "websites",
    name: "his websites",
    keys: ["website", "websites", "web design", "web", "landing page", "landing pages", "sites", "web designer", "webpage"],
    a: {
      main: "Plenty: [Mike Tyson Invitational](/work/mike-tyson-invitational), [Elevation Capital](/work/elevation-capital), [Riviera](/work/riviera), [Gravitas](/work/gravitas), [Yantra](/work/yantra) and [Futurepreneurs](/work/futurepreneurs). And the one you're on.",
    },
    next: ["How was this site made?", "Tell me about Elevation Capital"],
  },
  {
    id: "three",
    name: "his 3D work",
    keys: ["3d", "three d", "three js", "threejs", "three.js", "webgl", "3d work", "3d models", "blender work"],
    a: {
      main: "[Yantra](/work/yantra) is a 3D world you walk into, and the [CAT Operator Assistant](/work/cat-operator-assistant) has an excavator built entirely in code. This site has some too: the mark on the homepage and the stack of boxes near the end of it are both live 3D.",
    },
    next: ["How was this site made?", "Tell me about Yantra"],
  },
  {
    id: "motion",
    name: "his motion work",
    keys: ["motion", "motion graphics", "animation", "animations", "animate", "animated", "motion design", "video editing", "video editor", "videos"],
    a: {
      main: "Motion is where he spent 2021, making graphics for clients and YouTubers in After Effects and Premiere. These days most of it lives in the browser: Framer Motion, Three.js, and most of what moves on this page.",
    },
    next: ["How was this site made?", "How did he start?"],
  },
  {
    id: "pm",
    name: "his product management side",
    keys: ["product management", "product manager", "pm", "product strategy", "roadmap", "prd", "prds", "strategy", "go to market", "gtm", "kpi", "prioritisation", "prioritization", "business", "agile", "scrum"],
    a: {
      main: "He's open to product roles too. He has done strategy, requirements, prioritisation and competitor analysis, most of all on [Layover](/work/layover), where there was no product yet and someone had to decide what it was. Asked about strategy, he'd say it's being honest about what shouldn't get built.",
    },
    next: ["Tell me about Layover", "Is he available?"],
  },
  {
    id: "journey",
    name: "how he got here",
    keys: ["how did he start", "how did he learn", "who taught him", "how did he begin", "how did he get into", "get into design", "got into design", "started designing", "start designing", "began designing", "journey", "his story", "story", "origin", "why design", "why did he choose design", "why did he become", "became a designer", "first job", "first design", "first client", "first project", "thumbnail", "thumbnails", "youtube", "youtuber", "youtubers", "lockdown", "beginnings", "childhood", "his childhood", "about his childhood", "inspired him to"],
    a: {
      main: [
        "Lockdown, 2020. He wanted skins and characters in his games, and his parents did not believe in investing in his gaming career. So he learned Photoshop and sold thumbnails and posters to YouTubers. The plan was to buy skins. The side effect was that he liked designing.",
      ],
      more: "In 2021 he took on real clients. In 2022 he got curious about why designs work, asking things like \"why does this website make me angry?\". Then VIT in 2023, leading teams, a startup in 2025 and KPMG in 2026. [The about page](/about) has it year by year.",
      why: "Money for game skins, honestly. He stayed because he got more interested in how things work than how they look.",
      when: "2020, during lockdown.",
      link: "It's all on [the about page](/about).",
    },
    next: ["What games does he play?", "Walk me through his experience"],
  },
  {
    id: "future",
    name: "what's next for him",
    keys: ["future", "what is next", "next for him", "goal", "goals", "five years", "5 years", "five year plan", "dream job", "dream company", "aspiration", "aspirations", "ambition", "ambitions", "plans", "next step", "where does he see himself", "looking for next"],
    a: {
      main: "He says he doesn't really have a perfect five-year plan. He wants to keep making interesting things, breaking them a little, fixing them, and seeing where that takes him. The nearer plan is clear: a product design or product role, and graduating in 2027.",
    },
    next: ["Is he available?", "How did he start?"],
  },
  {
    id: "location",
    name: "where he's based",
    keys: ["where is he based", "based in", "location", "located", "which city", "what city", "which country", "where is he from", "where does he live", "hometown", "timezone", "time zone", "nationality", "indian", "remote", "work remotely", "work from home", "wfh", "onsite", "on site", "hybrid", "relocate", "relocation", "bengaluru", "bangalore", "move to", "visa", "sponsorship", "abroad"],
    a: {
      main: `He's in India, studying in Vellore, and he's happy to move to Bengaluru for the right role. For anywhere else, or for remote work, ask him: ${EMAIL}.`,
    },
    next: ["Is he available?", "How do I contact him?"],
  },
  {
    id: "playground",
    name: "his side projects",
    keys: ["playground", "side project", "side projects", "experiment", "experiments", "for fun", "personal project", "personal projects", "cricket game", "design premier league", "dpl", "lotus pond", "frog", "pond", "invoice", "invoice generator", "contract generator", "contract tool", "free tool", "free tools", "mini game", "minigame", "pixel city", "arcade"],
    a: {
      main: [
        "He makes small things for the fun of it. The biggest is [a pixel city](/playground) you can walk around, with seven games behind its doors. There's also [a cricket game](/cricket) where you face one over, [a pixel pond](/frog) with a frog and nothing to do, and two tools for freelancers: an invoice maker and [a contract generator](/contract). They're all free.",
      ],
      link: "Try [the city](/playground), [the cricket game](/cricket), [the pond](/frog) or [the contract tool](/contract).",
    },
    next: ["What games does he play?", "What does he do for fun?"],
  },
  {
    id: "site",
    name: "this website",
    keys: ["this site", "this website", "this portfolio", "how was this made", "how is this made", "how was this site made", "how was this site built", "built this site", "made this site", "made this website", "who made this", "who built this", "who designed this", "what is this site built with", "site made with", "source code", "template", "your website", "his website", "his site"],
    a: {
      main: "Aayush designed and built it with Next.js, React and Three.js. No template. The boxes, the record player, the Game Boy and the mark on the homepage were all made for this site, and he's been reworking it for a long while.",
      tools: "Next.js, React, TypeScript, Three.js and Framer Motion.",
    },
    next: ["Does he code?", "What's in the boxes?"],
  },
  {
    id: "siteai",
    name: "how AI was used here",
    keys: ["made with ai", "built with ai", "made by ai", "built by ai", "ai make this", "ai made this", "ai build this", "ai generated", "ai-generated", "did ai", "did claude", "did chatgpt", "use ai to make this", "use ai for this", "vibe coded"],
    a: {
      main: "He uses AI tools when he builds, Claude among them, and this site is no exception. The design, the direction and the many rounds of \"no, make it better\" are his.",
    },
    next: ["Does he code?", "How does he work?"],
  },
  {
    id: "hardest",
    name: "his hardest project",
    keys: ["hardest project", "most difficult project", "difficult project", "toughest project", "most challenging", "challenging project", "biggest challenge", "hardest thing", "most complex", "complex project", "longest project", "took the longest"],
    a: {
      main: "He hasn't ranked them for me. Going by the problem, I'd say [CPGRAMS](/work/cpgrams): 90+ ministries, 22 languages, and people who may never have filled in a form online. Going by the amount, [Layover](/work/layover), where he designed four products that all had to work together.",
    },
    next: ["Tell me about CPGRAMS", "Tell me about Layover"],
  },
  {
    id: "industry",
    name: "fields he's worked in",
    keys: ["fintech", "banking", "healthcare", "health tech", "healthtech", "edtech", "saas", "b2b", "b2c", "insurance", "real estate", "logistics", "industry", "industries", "domain", "domains", "sector", "sectors"],
    a: {
      main: "The fields on this site are government services, air travel, live events, sport, fashion, venture capital, universities and heavy machinery. If yours isn't there, he hasn't shown it here, but nothing on that list looks like anything else on it.",
    },
    next: ["Show me his best work", "How does he do research?"],
  },
  {
    id: "stack",
    name: "the boxes on the homepage",
    keys: ["boxes", "the boxes", "curiosity stack", "the stack", "record player", "bookshelf", "book shelf", "game boy", "gameboy", "movie ticket", "off the clock"],
    a: {
      main: "They're near the end of [the homepage](/): one box each for music, books, films and games. Click one and it opens. There's a record player that plays previews, a shelf of books you can page through, a film ticket and a Game Boy.",
    },
    next: ["What music does he like?", "What books does he like?", "What films does he like?"],
  },
  {
    id: "hobbies",
    name: "what he does for fun",
    keys: ["hobby", "hobbies", "do for fun", "does he do for fun", "free time", "spare time", "outside work", "outside of work", "interests", "interested in", "what does he like", "what does he enjoy", "passion", "passions", "passionate", "weekend", "weekends", "fun fact", "fun facts", "interesting fact", "something interesting", "something fun", "something nobody knows", "tell me a secret", "tell me something", "surprise me", "random fact", "for relaxation", "unwind"],
    a: {
      main: [
        "Music, films, design books and games, and there's a box for each on [the homepage](/). He also builds small things for no good reason, like [a pond with a frog in it](/frog).",
        "Fun fact: his design career exists because his parents wouldn't pay for game skins. He learned Photoshop to earn the money himself.",
        "Fun fact: he once put forty-one posters in exactly the same frame, just to see what he'd do when he couldn't change the shape. [Here they are](/work/posterfolio).",
      ],
    },
    next: ["What music does he like?", "What games does he play?", "What films does he like?"],
  },
  {
    id: "music",
    name: "his music",
    keys: ["music", "song", "songs", "playlist", "listen", "listens", "listening", "artist", "artists", "band", "bands", "album", "albums", "singer", "spotify", "the weeknd", "weeknd", "kanye", "kanye west", "adele", "seedhe maut", "justin bieber", "bieber", "post malone", "rap", "hip hop", "daft punk", "soundtrack", "vinyl"],
    a: {
      main: "The Weeknd, Kanye West, Adele, Seedhe Maut, Justin Bieber and Post Malone. \"Cry For Me\", \"All of the Lights\", \"Set Fire to the Rain\", \"Raat Ki Rani\", \"Baby\" and \"Sunflower\" are all in his box. You can play previews on the record player near the end of [the homepage](/).",
      pick: "Put on \"Raat Ki Rani\" by Seedhe Maut if it's late, or \"All of the Lights\" if it isn't. Both are in his record box near the end of [the homepage](/), and you can listen right there.",
    },
    next: ["What films does he like?", "What books does he like?"],
  },
  {
    id: "movies",
    name: "his films",
    keys: ["movie", "movies", "film", "films", "cinema", "watch", "watches", "watching", "director", "blade runner", "shawshank", "ramayana", "amazing spider man", "avengers", "iron man", "interstellar", "nolan", "netflix", "tv show", "tv shows", "series", "actor", "actress", "bollywood", "hollywood"],
    a: {
      main: "Six on his list: The Amazing Spider-Man, The Shawshank Redemption, Iron Man, The Avengers, Blade Runner 2049 and Ramayana. Each one is a ticket in his box on [the homepage](/).",
      pick: "Tonight? The Avengers if you've got company, The Shawshank Redemption if you want to feel something, and Blade Runner 2049 if the screen is big and the lights are off. All three are in his box on [the homepage](/).",
      why: "Half the box is superheroes, and you'll find Spider-Man on this site more than once.",
    },
    next: ["What games does he play?", "What music does he like?"],
  },
  {
    id: "books",
    name: "his books",
    keys: ["book", "books", "reading", "reads", "read", "author", "authors", "favourite book", "favorite book", "library", "inspiration", "inspirations", "inspires", "inspired by", "influences", "influence", "role model", "role models", "idol", "idols", "admire", "admires", "look up to", "looks up to", "favourite designer", "favorite designer", "dieter rams", "jony ive", "steve jobs", "apple", "bruno munari", "helvetica", "braun"],
    a: {
      main: "Dieter Rams, Jony Ive and Bruno Munari take up most of the shelf, next to books on Helvetica, Braun, Leica and car design. There's also The Making of Prince of Persia, a diary of building a game. You can open them on [the homepage](/).",
      pick: "From his shelf, start with Design as Art by Bruno Munari: short, funny, and it makes you look at spoons differently. If you like games, take The Making of Prince of Persia. Both are in the books box on [the homepage](/).",
      why: "They're nearly all about people who cared about details most users never notice.",
    },
    next: ["How does he work?", "What music does he like?"],
  },
  {
    id: "games",
    name: "his games",
    keys: ["game", "games", "gaming", "gamer", "play", "plays", "video game", "video games", "playstation", "ps5", "xbox", "nintendo", "zelda", "elden ring", "vice city", "san andreas", "detroit", "become human", "red dead", "rdr", "valo", "spider man", "spiderman", "marvel", "skins", "valorant", "bgmi", "pubg", "minecraft", "gta", "free fire", "fortnite", "esports"],
    a: {
      main: "GTA VI, GTA V, Vice City, San Andreas, BGMI, Valorant, Detroit: Become Human and Red Dead Redemption are on his Game Boy, near the end of [the homepage](/). Games are also how he got into design: he sold thumbnails to pay for skins.",
      pick: "From his Game Boy: Detroit: Become Human if you've got an evening, Red Dead Redemption if you've got a month, BGMI if you've got three friends. Or play the one [he made](/cricket). It takes six balls.",
      why: "Partly fun, partly study. A good game teaches you its rules without a manual, and that's what an interface is trying to do.",
    },
    next: ["Has he made any games?", "How did he start?"],
  },
  {
    id: "madegames",
    name: "the games he's made",
    keys: ["made any games", "made a game", "built a game", "built any games", "game development", "game dev", "game he made", "games he made", "his game", "play his game"],
    a: { main: "One, and it's a cricket game. You face a single over, six balls, and it's all about timing the swing. [Go and play it](/cricket). He's also made [a pixel pond](/frog), but there's no way to win that one." },
    next: ["What games does he play?", "What are his other side projects?"],
  },
  {
    id: "anime",
    name: "anime",
    keys: ["anime", "manga", "naruto", "one piece", "luffy", "zoro", "sasuke", "dragon ball", "attack on titan", "demon slayer", "jujutsu", "goku", "weeb", "otaku"],
    a: {
      main: "Look at the pictures beside his story on [the about page](/about) and you'll have your answer: Luffy, Naruto, Sasuke and Zoro are all there. He also designed [a concept site for Solo Leveling](/work/solo-leveling).",
    },
    next: ["Tell me about Solo Leveling", "What games does he play?"],
  },
  {
    id: "count",
    name: "how much work there is",
    keys: ["how many projects", "number of projects", "how many case studies", "how many websites", "how many clients", "how much work", "stats", "numbers", "statistics"],
    a: {
      main: "There are 19 projects on [the work page](/work). In numbers: 22 languages in one chatbot, 500K+ visits on one festival site, 41 posters in one series, and teams of up to 100+.",
    },
    next: ["Show me his best work"],
  },
  {
    id: "startup",
    name: "startups",
    keys: ["startup", "startups", "founding designer", "founding", "founder", "zero to one", "0 to 1", "early stage", "own company", "entrepreneur", "entrepreneurship", "crestic", "crestic era", "canvas and co", "canvas & co"],
    a: {
      main: "He was the founding product designer at a college startup, [Layover](/work/layover): no product, no design system, and, as he puts it, no magical \"make it good\" button. Before that he was at Canvas & Co. in 2024, and he's done brand work with the studio Crestic Era.",
    },
    next: ["Tell me about Layover", "Tell me about his leadership"],
  },
  {
    id: "languages",
    name: "languages",
    keys: ["what languages does he speak", "languages does he speak", "speak hindi", "speak english", "speak tamil", "mother tongue", "spoken languages", "which languages"],
    a: {
      main: `I don't have a list of the languages he speaks, so I won't guess. I do know he designed a chatbot that works in 22 of them, which is [CPGRAMS](/work/cpgrams). If you meant code: JavaScript, TypeScript, Python, Java, C++, SQL and Go.`,
    },
    next: ["Tell me about CPGRAMS", "Does he code?"],
  },
  {
    id: "references",
    name: "references",
    keys: ["reference", "references", "testimonial", "testimonials", "review", "reviews", "recommendation", "recommendations", "what do people say", "vouch", "background check"],
    a: {
      main: `I don't have any quotes to show you. Ask him for references at ${EMAIL}. His [LinkedIn](https://www.linkedin.com/in/aayushvz) is worth a look first.`,
    },
    next: ["Who has he worked with?"],
  },
  {
    id: "advice",
    name: "advice from his story",
    keys: ["advice", "tips", "become a designer", "become a product designer", "be a designer", "be like him", "like aayush", "how do i become", "how can i become", "how to become", "how do i learn", "how to learn design", "learn design", "learn figma", "learn ui", "getting started in design", "beginner designer", "should i learn", "portfolio tips"],
    a: {
      main: "His own route was: make something, realise it looks terrible, fix it, repeat. He sold thumbnails before he knew what UX was, then did the Google UX certificate, worked in college design teams, and learned to code. If you want one habit to copy, he judges a design small before he judges it large.",
    },
    next: ["How did he start?", "How does he work?"],
  },
];

export const TOPICS: Topic[] = [...PROJECTS, ...FACTS, ...MORE];
