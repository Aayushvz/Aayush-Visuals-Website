import type { Topic } from "./knowledge.ts";

/*
  More of what visitors ask, kept apart from knowledge.ts so neither file
  runs on for ever. The same rule holds: only what this site or his resume
  says, and "I don't know" for the rest.
*/

const EMAIL = "aayushvisuals@gmail.com";

export const MORE: Topic[] = [
  {
    id: "hybrid",
    name: "whether he's a designer or an engineer",
    keys: ["designer or a developer", "designer or developer", "designer or engineer", "designer or an engineer", "design or code", "design or development", "design or engineering", "developer or designer", "developer or a designer", "engineer or designer", "engineer or a designer", "more of a designer", "more of a developer", "both design and code", "design and code", "design and develop", "jack of all trades"],
    a: {
      main: [
        "A designer first, and one who can build what he draws. The roles he wants are product design, and the code is why his designs survive being made. On [Elevation Capital](/work/elevation-capital) and [Mike Tyson Invitational](/work/mike-tyson-invitational) he did both jobs himself.",
      ],
      why: "He puts it this way: \"I build the thing so nothing gets lost in the handoff.\"",
    },
    next: ["Does he code?", "Show me his best work"],
  },
  {
    id: "style",
    name: "his design style",
    keys: ["design style", "his style", "style of design", "visual style", "aesthetic", "aesthetics", "taste", "signature", "minimalist", "minimal", "maximalist", "look and feel", "kind of design", "type of design"],
    a: {
      main: [
        "He doesn't have one house look, and the work shows it: [Mike Tyson](/work/mike-tyson-invitational) is all forge and smoke, [Fuzion](/work/fuzion) is warm and quiet, [Elevation Capital](/work/elevation-capital) is nearly all numbers. What repeats is the discipline. Few colours, one thing allowed to be loud, and a reason for it.",
      ],
      how: "He sets limits early. 65% near black and never more than 10% teal on Mike Tyson. One cyan for all of Gravitas. One red across [six posters](/work/posterfolio-vol2).",
      why: "Because, as he says, design that ignores the constraint is decoration.",
    },
    next: ["How does he work?", "What branding has he done?", "What inspires him?"],
  },
  {
    id: "problems",
    name: "the problems he likes",
    keys: ["kind of problems", "problems does he like", "problems does he solve", "type of problems", "what problems", "what motivates", "motivates him", "motivation behind", "what drives him", "drives him", "what excites", "excites him", "loves about design", "love about design", "like about design", "likes about design", "enjoy about design", "enjoys about design", "why does he love"],
    a: {
      main: [
        "The ones where people are quietly giving up. Six in ten never finished the [CPGRAMS](/work/cpgrams) form. Travellers couldn't tell if food would arrive before boarding, which became [Layover](/work/layover). He finds the point where someone sighs and closes the tab, and starts there.",
      ],
      more: "He says he used to love making things look good, and now he's \"equally obsessed with how things work, why they work and whether they can work better\".",
      why: "When CPGRAMS went live he finally saw real people use something he'd made. His words: \"Slightly terrifying. Mostly exciting.\"",
    },
    next: ["Tell me about CPGRAMS", "How does he work?"],
  },
  {
    id: "dislikes",
    name: "what bothers him in design",
    keys: ["hate", "hates", "dislike", "dislikes", "annoy", "annoys", "annoys him", "pet peeve", "pet peeves", "bad design", "bothers him", "cannot stand"],
    a: {
      main: "Design that forgets who it's for. He got into UX by asking \"why is this button here?\" and \"why does this website make me angry?\", and he still thinks about the person who is angry before the page even loads.",
    },
    next: ["How does he work?", "What inspires him?"],
  },
  {
    id: "live",
    name: "which projects are live",
    keys: ["which projects are live", "projects are live", "is live", "are live", "live projects", "live project", "live link", "live links", "live site", "live sites", "live website", "live version", "real or concept", "real projects", "real project", "real clients", "real work", "real users", "actually launched", "actually shipped", "shipped", "in production", "launched", "went live", "concept or real", "just concepts", "fake projects", "only concepts"],
    a: {
      main: [
        "Plenty of it is real and out in the world. [Mike Tyson Invitational](https://mike-tyson-invitational-3821139c156afc7.webflow.io/), [the Elevation Capital report](https://stateofaiadoption.elevationcapital.com/), [Layover](https://mylayover.in/) and [Yantra](https://yantra-xi.vercel.app/) can all be opened right now, and the first version of the CPGRAMS chatbot went live in 2026. The concepts say so: [CAT Operator Assistant](/work/cat-operator-assistant) and [Solo Leveling](/work/solo-leveling) are two.",
      ],
    },
    next: ["Which project had the most users?", "Tell me about CPGRAMS"],
  },
  {
    id: "impact",
    name: "what his work changed",
    keys: ["impact", "his impact", "most users", "most visits", "most visitors", "most popular", "most successful", "results", "business results", "measurable", "roi", "conversion", "what did it change", "made a difference", "show me numbers", "his numbers", "real numbers"],
    a: {
      main: [
        "The numbers he can point to:\n• [Riviera](/work/riviera): 500K+ visits, and brand recall up 35% in a year.\n• The ticketing platform: 65,000+ people per fest and over 2 million requests.\n• [Yantra](/work/yantra): 100K+ visits.\n• E-Cell: registrations up 22% under his design team.\n• [Layover](/work/layover): funded, with airport pilots being discussed.",
      ],
    },
    next: ["Tell me about Riviera", "Tell me about the ticketing platform", "Which projects are live?"],
  },
  {
    id: "studentwork",
    name: "student work and client work",
    keys: ["student project", "student projects", "college project", "college projects", "client project", "client projects", "client work", "self initiated", "academic project", "academic projects", "paid work", "paid projects"],
    a: {
      main: "A mix, and it's easy to tell apart. For clients and companies: [CPGRAMS](/work/cpgrams) with KPMG, [Mike Tyson Invitational](/work/mike-tyson-invitational), [Elevation Capital](/work/elevation-capital), [Fuzion](/work/fuzion) and [DropBy](/work/dropby). At VIT: [Riviera](/work/riviera), [Gravitas](/work/gravitas), [Yantra](/work/yantra) and [Futurepreneurs](/work/futurepreneurs). Those served huge crowds, so \"student\" undersells them.",
    },
    next: ["Which projects are live?", "Who has he worked with?"],
  },
  {
    id: "turnaround",
    name: "how long his projects take",
    keys: ["how fast", "how quickly", "how quick", "turnaround", "how long does", "how long would", "how long will", "delivery time", "time to deliver", "how many days", "how many weeks", "how soon can he deliver", "take to design", "take to build", "take to make"],
    a: {
      main: [
        `It depends on the size, but here are real ones. The ten-page [Mike Tyson](/work/mike-tyson-invitational) site ran from December to February, against a date nobody could move. The [CPGRAMS](/work/cpgrams) chatbot was designed over June and July. For yours, tell him what it is and when it's due: ${EMAIL}.`,
      ],
    },
    next: ["What does he charge?", "Is he available?"],
  },
  {
    id: "othertech",
    name: "tools that aren't on his list",
    keys: ["vue", "angular", "svelte", "redux", "docker", "kubernetes", "aws", "azure", "gcp", "firebase", "supabase", "mongodb", "graphql", "wordpress", "shopify", "wix", "squarespace", "php", "laravel", "django", "flask", "flutter", "swift", "swiftui", "kotlin", "rust", "ruby", "unity", "unreal", "unreal engine", "cinema 4d", "c4d", "spline", "rive", "lottie", "gsap", "jquery", "bootstrap", "unit tests", "unit testing", "devops", "node js", "nodejs", "indesign", "coreldraw", "davinci", "procreate"],
    a: {
      main: [
        `That one isn't on the list he gave me, so I won't claim it for him. What is on it: React, Next.js, TypeScript, Three.js, Tailwind, Python, Java, C++, SQL and Go, plus Figma, Framer, Webflow and Blender. If it matters for the job, ask him at ${EMAIL}.`,
      ],
    },
    next: ["Does he code?", "What tools does he use?"],
  },
  {
    id: "otherservices",
    name: "other kinds of work",
    keys: ["make a pitch deck", "design a pitch deck", "packaging", "packaging design", "illustration", "illustrations", "illustrator work", "photography", "photographer", "pitch deck", "pitch decks", "presentation", "presentations", "seo", "copywriting", "social media posts", "book cover", "business card", "business cards", "brochure", "flyer", "interior design", "tattoo", "nft"],
    a: {
      main: `I can't point to an example of that here, so I'd ask him directly: ${EMAIL}. The nearest things on this site are print and merch for [Gravitas](/work/gravitas-showcase), forty-one [posters](/work/posterfolio), and brand identities like [Fuzion](/work/fuzion).`,
    },
    next: ["What branding has he done?", "Does he freelance?"],
  },
  {
    id: "seefiles",
    name: "seeing his files",
    keys: ["figma file", "figma files", "his files", "source files", "see his code", "his code", "code samples", "code sample", "his repo", "his repos", "repository", "repositories", "open source", "opensource", "process work", "wireframes"],
    a: {
      main: `His code is on [GitHub](https://github.com/Aayushvz). The case studies on [the work page](/work) show how each design got there, not just the last screen. For the Figma files themselves you'd have to ask him: ${EMAIL}.`,
    },
    next: ["Show me his best work", "How does he work?"],
  },
  {
    id: "copysite",
    name: "using this site",
    keys: ["copy this", "copy this website", "copy this site", "copy the site", "copy your", "steal this", "use this template", "clone this", "buy this template", "sell this template", "download this site", "make the same website", "same website", "site like this", "website like this", "portfolio like this"],
    a: {
      main: `It isn't a template, it's his own, so please take ideas and not the whole thing. If you'd like something like it for yourself, he does take on that kind of work: ${EMAIL}.`,
    },
    next: ["How was this site made?", "What does he charge?"],
  },
  {
    id: "sitemake",
    name: "how the boxes were made",
    keys: ["make the boxes", "made the boxes", "build the boxes", "built the boxes", "make the 3d boxes", "boxes made", "boxes built", "3d boxes", "game boy made", "turntable", "make the game boy"],
    a: {
      main: "In code, with Three.js. The shapes, the leather, the cloth and the metal corners are all drawn by the page, and you can spin each box with your finger or mouse. The record player, the tickets and the Game Boy are built the same way: made here, not downloaded.",
      why: "A list of hobbies is easy to skip. A box you can open isn't.",
    },
    next: ["What's in the boxes?", "What other 3D work has he done?"],
  },
  {
    id: "sitefast",
    name: "how this site runs",
    keys: ["site responsive", "website responsive", "work on mobile", "works on mobile", "mobile friendly", "site fast", "website fast", "fast is this", "site performance", "page speed", "fps", "site slow", "site is slow", "website is slow", "laggy", "lagging"],
    a: {
      main: `It's made for phones as much as for big screens, and several parts, the boxes included, have their own phone version. If something looks wrong on yours, he'd want to know: ${EMAIL}.`,
    },
    next: ["How was this site made?", "What's in the boxes?"],
  },
  {
    id: "sitefont",
    name: "the look of this site",
    keys: ["font on this", "font is this", "which font", "what font", "font does this", "font used", "typeface", "why purple", "why the purple", "why is it purple", "purple"],
    a: {
      main: "The main typeface is Aeonik, a clean sans with a bit of character. The purple is all over his own brand. I never got the official reason for it, but you'd know one of his pages from across the room.",
    },
    next: ["How was this site made?", "What branding has he done?"],
  },
  {
    id: "handle",
    name: "his name",
    keys: ["aayushvz", "aayush vz", "vz", "vz mean", "aayush visuals", "why visuals", "aayush mean", "name mean", "meaning of his name", "meaning of aayush", "pronounce", "his full name", "full name", "surname", "last name"],
    a: {
      main: "His full name is Aayush Raj. Aayush Visuals is the name he works under, and \"aayushvz\" is the short form you'll see on his profiles. Aayush comes from the Sanskrit word for life. You say it AH-yoosh.",
    },
    next: ["Who is Aayush?", "How did he start?"],
  },
  {
    id: "voice",
    name: "the voice side of CPGRAMS",
    keys: ["voice input", "voice intake", "speech", "speak to it", "22 languages", "which ministry", "ministries", "right ministry", "multilingual", "regional languages", "indian languages"],
    a: {
      main: "You talk, in any of 22 languages, and [the CPGRAMS chatbot](/work/cpgrams) writes the complaint, works out which of 90+ ministries should get it, and shows you what it understood before anything is sent. I don't have the full list of languages here.",
      why: "Many of the people who need it most would rather speak than type, and may not read English or Hindi.",
    },
    next: ["Tell me about CPGRAMS", "Who is Samadhan Didi?"],
  },
  {
    id: "hypothetical",
    name: "how he'd take on something new",
    keys: ["how would he design", "how would he redesign", "how would he improve", "how would he approach", "how would he build", "how would he fix", "how would he solve", "would he redesign", "would he improve", "would he change about", "redesign instagram", "redesign whatsapp", "redesign my", "first 30 days", "first 90 days", "first week", "first month"],
    a: {
      main: [
        `I can't answer for him, but I know how he starts. Find the person having the worst time with it, and the moment they give up. Work out what the screen doesn't need. Then build a rough version quickly and watch someone use it. That's what he did on [CPGRAMS](/work/cpgrams). It's a great thing to ask him yourself: ${EMAIL}.`,
      ],
    },
    next: ["How does he work?", "How does he do research?"],
  },
  {
    id: "companyfit",
    name: "startups or big companies",
    keys: ["startups or", "startup or", "big companies", "big company", "corporate", "large company", "enterprise", "ok with startups", "fit in a startup", "work at a startup", "company does he prefer", "kind of company", "type of company", "ideal company", "ideal role", "ideal team", "agency", "in house"],
    a: {
      main: "He's done both ends. [Layover](/work/layover) was a startup with no product and no rules, so he made them. [CPGRAMS](/work/cpgrams) was KPMG and a government department, with 90+ ministries involved. I don't know which he'd pick, but neither would be new to him.",
    },
    next: ["Tell me about Layover", "What did he do at KPMG?", "Is he available?"],
  },
  {
    id: "seniority",
    name: "how senior he is",
    keys: ["senior role", "good for a senior role", "good for a senior", "senior designer", "junior role", "junior designer", "entry level", "mid level", "lead role", "lead designer", "level is he", "too junior", "still a student", "just a student", "only a student", "enough experience"],
    a: {
      main: "On paper he graduates in 2027. In practice he has designed a government service, led teams of 75 and 100+, and taken a startup from nothing to four products. I'd judge him by [the work](/work), then talk to him about the level.",
    },
    next: ["How does he lead a team?", "Show me his best work", "Is he available?"],
  },
  {
    id: "character",
    name: "what he's like",
    keys: ["introvert", "extrovert", "introverted", "extroverted", "is he funny", "sense of humour", "sense of humor", "is he smart", "is he nice", "is he kind", "is he cool", "is he shy", "is he friendly", "describe his personality", "his personality", "is he arrogant", "is he serious", "easy to work with"],
    a: {
      main: `I only know him from his work and how he writes, so ask someone who's had lunch with him. On the page he's dry and doesn't take himself too seriously. This is the man who describes his teenage self as "every responsible teenager", then explains he was playing games all day. Read [his story](/about) and decide, or write to him at ${EMAIL}.`,
    },
    next: ["What does he do for fun?", "How did he start?"],
  },
  {
    id: "compareteams",
    name: "what people say about his work",
    keys: ["users say", "user feedback", "clients say", "people think", "reaction", "reactions", "response from users"],
    a: {
      main: "I don't have quotes from users, so I won't invent any. What I have is what they did: 500K+ visits to [Riviera](/work/riviera), 65,000+ people buying fest tickets through a platform he worked on, and third place for [Meal Maestro](/work/meal-maestro) at a design-a-thon.",
    },
    next: ["Which projects are live?", "What did he win?"],
  },
  {
    id: "learning",
    name: "what he's learning",
    keys: ["learning now", "learning these days", "currently learning", "is he learning", "he learning", "want to learn", "wants to learn", "upskilling"],
    a: {
      main: `He hasn't told me what's on his list this month. Judging by the newest things here, it's building real 3D in the browser: [the excavator](/work/cat-operator-assistant) and the boxes on [the homepage](/) are both recent. For the real answer, ask him: ${EMAIL}.`,
    },
    next: ["What is he working on now?", "What 3D work has he done?"],
  },
  {
    id: "platforms",
    name: "freelance platforms",
    keys: ["fiverr", "upwork", "freelancer com", "toptal", "contra", "99designs"],
    a: {
      main: `Not that I know of. Going straight to him is easier anyway: ${EMAIL}, or the [contact page](/contact).`,
    },
    next: ["Does he freelance?", "What does he charge?"],
  },
  {
    id: "abroad",
    name: "working outside India",
    keys: ["work permit", "work visa", "work from london", "work in london", "work in the us", "work in usa", "work in europe", "work in canada", "work in dubai", "work in germany", "work from us", "outside india", "overseas", "international", "night shift", "night shifts", "us hours", "working hours", "different time zones"],
    a: {
      main: `He's in India, and I don't know about permits or hours, so please ask him: ${EMAIL}. Working for people far away isn't new, though. [Mike Tyson Invitational](/work/mike-tyson-invitational) was for an event in Las Vegas.`,
    },
    next: ["Is he available?", "Where is he based?"],
  },
  {
    id: "afterkpmg",
    name: "whether he's still at KPMG",
    keys: ["still at kpmg", "still working at kpmg", "still work at kpmg", "leaving kpmg", "leave kpmg", "left kpmg", "after kpmg"],
    a: {
      main: "He isn't there now. It was a summer internship, June to July 2026, and it ended with the first version of [the CPGRAMS chatbot](/work/cpgrams) going live. Since then he's been finishing his degree and looking for a product design or product role.",
    },
    next: ["Is he available?", "Tell me about CPGRAMS"],
  },
  {
    id: "beforekpmg",
    name: "what came before KPMG",
    keys: ["before kpmg", "prior to kpmg"],
    a: {
      main: "Layover, mostly: he took it from an idea to four products across 2025. At the same time he was running the design for [Riviera](/work/riviera) with 100+ people, heading design at E-Cell, and building the [Mike Tyson Invitational](/work/mike-tyson-invitational) site. It was a full year.",
    },
    next: ["Tell me about Layover", "Tell me about Riviera"],
  },
  {
    id: "y2020",
    name: "2020",
    keys: ["2020"],
    a: { main: "Lockdown. He was making gaming videos, wanted new skins, and his parents weren't going to pay for them. So he learned Photoshop and sold thumbnails, posters and banners to YouTubers. That's how all of this began." },
    next: ["What did he do in 2021?", "What games does he play?"],
  },
  {
    id: "y2021",
    name: "2021",
    keys: ["2021"],
    a: { main: "The year it got real. He tried motion graphics, branding and visual design, and took on freelance clients, a few well-known YouTubers among them. He calls it learning design the hard way: make something, realise it looks terrible, fix it, repeat." },
    next: ["What did he do in 2022?", "What about his motion work?"],
  },
  {
    id: "y2022",
    name: "2022",
    keys: ["2022"],
    a: { main: "The year he stopped asking \"does it look good?\" and started asking why things work. He got into UI/UX by wondering things like \"why is this button here?\" and \"why does this website make me angry?\". A year later he was at VIT, doing it seriously." },
    next: ["Where does he study?", "Walk me through his experience"],
  },
  {
    id: "aijob",
    name: "whether AI could do his job",
    keys: ["take his job", "ai take", "better than chatgpt", "better than ai", "better than claude", "need a designer when", "why not just use ai"],
    a: { main: "It can draw a screen faster than he can. It can't sit with someone who gave up on a form and work out why. He uses AI for the first half and keeps the second for himself." },
    next: ["Does he use AI?", "How does he work?"],
  },
  {
    id: "oneline",
    name: "Aayush in a line",
    keys: ["3 words", "three words", "one word", "five words", "one line", "one liner", "one sentence", "in a sentence", "single sentence"],
    a: { main: ["In three words: designs, then builds. In one line: a product designer who codes, still at university, whose chatbot for the Government of India is already live.", "One line: he finds the point where people give up on something, redesigns it, and then writes the code."] },
    next: ["Who is Aayush?", "Show me his best work"],
  },
  {
    id: "favcolour",
    name: "his favourite colour",
    keys: ["favourite colour", "favourite color", "favorite color", "favorite colour", "favourite font", "favorite font", "favourite typeface"],
    a: { main: "He hasn't told me, but look around. The site is purple and it's set in Aeonik, so I'd put my money there. On client work he lets the project choose: burnt orange for [Mike Tyson](/work/mike-tyson-invitational), one electric cyan for [Gravitas](/work/gravitas-showcase)." },
    next: ["What's his design style?", "What branding has he done?"],
  },
  {
    id: "report",
    name: "feedback on the site",
    keys: ["give you feedback", "give feedback", "give him feedback", "some feedback", "a suggestion", "report a bug", "found a bug", "is broken", "not working", "does not work", "typo", "spelling mistake"],
    a: { main: `Please do. I can't pass it on from here, so send it to ${EMAIL}. A screenshot and the kind of phone or browser you're on helps him fix it faster.` },
    next: ["How was this site made?"],
  },
  {
    id: "whylook",
    name: "why look around here",
    keys: ["worth my time", "why should i care", "should i care", "why should i look", "worth looking", "worth a look", "why am i here", "what is this place", "what is this page", "what can i do here", "what should i look at", "quick tour", "give me a tour", "tour", "in a hurry", "in 30 seconds", "in one minute", "in a minute"],
    a: {
      main: "Two minutes? Open [CPGRAMS](/work/cpgrams): a government form that six in ten people gave up on, turned into a chat you can speak to in 22 languages. Five? Add [Mike Tyson Invitational](/work/mike-tyson-invitational). Got a coffee? Go to the boxes on [the homepage](/), open the games one, then play [his cricket game](/cricket).",
    },
    next: ["Show me his best work", "Who is Aayush?", "What's in the boxes?"],
  },
];

/** things from his trade people ask me to explain: said plainly, then his own
    example, so it's still about him */
export const GLOSSARY: { re: RegExp; say: string; topic: string }[] = [
  { topic: "apps", re: /\b(diff\w*|compare|vs|versus)\b.*\b(ui|ux)\b.*\b(ui|ux)\b|\bui (vs|or|and) ux\b.*\b(difference|mean)|^ui (vs|or) ux$/, say: "UX is whether you can get the thing done. UI is what you touch while doing it. On [Layover](/work/layover), knowing people fear missing their flight is UX. Making the prep time the biggest thing on every card is UI. Aayush does both." },
  { topic: "tools", re: /^(what is|define|explain|what does) figma( do)?$/, say: "Figma is where most interfaces get drawn these days, in the browser, with the whole team in the same file. Aayush does most of his design there. He says it became \"a place where I overthink everything\"." },
  { topic: "tools", re: /^(what is|define|explain|what does) (framer|webflow)( do)?$/, say: "It's a tool for designing a website and publishing it without writing all the code by hand. Aayush built [Elevation Capital](/work/elevation-capital) in Framer and [Mike Tyson Invitational](/work/mike-tyson-invitational) in Webflow." },
  { topic: "three", re: /^(what is|define|explain|what does) (three\.?js|three js|webgl)( do)?$/, say: "It's how you draw real 3D inside a web page. The stack of boxes on [the homepage](/) uses it, and so does the world you walk into on [Yantra](/work/yantra)." },
  { topic: "code", re: /^(what is|define|explain|what does) (react|next\.?js|next js|typescript)( do)?$/, say: "It's part of the kit for building modern websites out of small reusable pieces. This one is made with Next.js, React and TypeScript, by Aayush." },
  { topic: "research", re: /^(what is|what are|define|explain) (a |an |the )?(user research|usability test(ing|s)?|user interviews?|(user )?personas?|user journeys?|journey maps?)$/, say: "Finding out what people really do, before or after you design for them. Aayush did twelve interviews and 140 survey responses for [Meal Maestro](/work/meal-maestro), and learned that cooking wasn't the hard part. Deciding was." },
  { topic: "process", re: /^(what is|what are|define|explain) (a |an |the )?(prototypes?|prototyping|wireframes?|wireframing|mvp|design sprints?|design thinking)$/, say: "It's a way of finding out you're wrong while it's still cheap: make a rough version, put it in front of someone, learn, repeat. Aayush says a prototype answers in an afternoon what a review argues about for a week." },
  { topic: "a11y", re: /^(what is|define|explain) (accessibility|a11y|wcag|inclusive design)$/, say: "Making something everyone can use, including people who can't see it well, read it easily or type into it. [CPGRAMS](/work/cpgrams) is Aayush's clearest case: you can just speak, in 22 languages." },
  { topic: "branding", re: /^(what is|define|explain) (branding|a brand|brand identity|visual identity|a logo)$/, say: "It's how you recognise something before you've read its name. For [Gravitas](/work/gravitas-showcase) Aayush got there with near-black and one cyan, across everything from ID cards to the entrance gate." },
  { topic: "best", re: /^(what is|define|explain) (a )?(case study|ux case study|portfolio)$/, say: "It's the story of a project: what was wrong, what was tried, what shipped. Aayush has 19 of them on [the work page](/work). [CPGRAMS](/work/cpgrams) is a good first one." },
  { topic: "branding", re: /^(what is|define|explain) (typography|kerning|white ?space|negative space|colou?r theory|a grid|grids|visual hierarchy|hierarchy)$/, say: "It's one of the quiet things that decide whether a page feels right. Aayush practised it on [forty-one posters](/work/posterfolio) in the same frame, where type, spacing and contrast were all he could change." },
];
