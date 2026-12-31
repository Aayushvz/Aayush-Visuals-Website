/*
  The articles, newest first. The pages, their structured data, the sitemap
  and /llms.txt all read from here, so a new one needs nothing else.

  Same rule as hire.data.ts: every fact here is already in a case study. Where
  a number was a target, or a project has not launched, the article says so.

  Text may carry links: [the words](/work/cpgrams).
*/

export type Block =
  | { p: string }
  | { h: string }
  | { list: string[] }
  | { img: string; alt: string; note?: string };

export type Article = {
  slug: string;
  title: string;
  /** for the search result and the list: about 150 characters */
  description: string;
  /** the day it went up, YYYY-MM-DD */
  date: string;
  /** the case study it comes from */
  project: string;
  /** its poster: the photograph in public/articles/<slug>.webp (see
      scripts/article-art/covers.py) runs into this colour, under ink or white type */
  poster: { color: string; type: "ink" | "white" };
  body: Block[];
};

export const ARTICLES: Article[] = [
  {
    slug: "cpgrams-voice-chatbot",
    title: "How I designed a voice chatbot for CPGRAMS in 22 languages",
    description:
      "Designing a government chatbot for people who may not read: why it never asks for a language or a ministry, speaks every answer, and checks before it files.",
    date: "2026-12-29",
    project: "cpgrams",
    poster: { color: "#f47b20", type: "ink" },
    body: [
      { p: "CPGRAMS is the website where people in India complain to the central government. About twenty lakh complaints go through it every year, and an officer has to answer each one within 30 to 60 days." },
      { p: "In the summer of 2026 I was a product design intern at KPMG India, working on a chatbot that sits on top of it. You say what went wrong, in any of 22 languages, and it fills in the complaint for you. I designed the conversation from the first screen to the last. Here is how it came together, and what I would pass on to anybody designing for people who find reading hard." },
      { h: "The system worked. The form did not." },
      { p: "Once a complaint is in, CPGRAMS does its job. Getting it in was the trouble. The form had fifteen fields, in English or Hindi only. The second question asked which of more than ninety ministries your problem belonged to, before you had said what the problem was. There was a CAPTCHA, and a session that expired without telling you. Six in ten people who started never finished." },
      { p: "The people who most need to complain to a government are often the ones least able to fill in that form. That became the brief: keep the system, replace the door." },
      { h: "Start with what you cannot change" },
      { p: "Two things were fixed before I drew anything. The government's list of ministries and categories had to stay as it was, and I could not assume the person using this could read. Those two facts ruled out most of the obvious ideas:" },
      { list: [
        "A cleaner form is still a reading test.",
        "A language menu has to be read before it can help you.",
        "An app has to be installed, which is a lot to ask on a 2G phone.",
      ] },
      { p: "What was left was a conversation, with voice as the main way in. Writing down what you cannot change is dull work, but it saves you weeks of designing things that were never possible." },
      { img: "/projects/cpgrams/voice-02.webp", alt: "The CPGRAMS chatbot home screen: a large microphone in the centre labelled Press to Speak, a chat history rail on the left and a text input along the bottom.", note: "One screen, one obvious thing to press." },
      { h: "Never ask what you can work out" },
      { p: "The chatbot does not ask for your language. You press the microphone and talk, and it switches to the language it heard. It does not ask for the ministry either. It works that out from what you said and shows you its answer at the end." },
      { p: "Every question you remove is one fewer place to give up. If the software can find the answer, asking for it only moves the work onto the person." },
      { h: "Small choices that decide who can use it" },
      { p: "You press the microphone once to start and once to stop. Holding a button down, the way chat apps do it, is hard with a tremor or arthritis, and people over 60 file more complaints here than anybody else." },
      { p: "Every reply is spoken as well as written. If you let somebody talk because they cannot read, and then answer them in text, you have helped them halfway and left them there." },
      { p: "And there is always something happening on screen. On a weak connection, silence looks like failure, so the chatbot says what it is doing: listening, detecting the language, finding the ministry." },
      { h: "Show what you understood before you act" },
      { p: "This files a legal complaint with somebody's name on it. Doing that silently would have been quicker to use and wrong. So the words appear while you speak, you can correct them by voice or by typing, and nothing is sent until you have seen the summary and agreed to it." },
      { img: "/projects/cpgrams/voice-06.webp", alt: "The CPGRAMS editable transcript with Samadhan Didi pointing at it and a note saying mistakes can be edited here, beside a submit control.", note: "Samadhan Didi points at the text and says it can be changed." },
      { p: "It can still be wrong. When it picks the wrong place for a complaint, one tap sends it up to the Central Authority, and you do not have to start again." },
      { h: "Familiar beat clever" },
      { p: "I wanted something cleaner than a government website. What worked was keeping the parts people already knew, like the menu on the left, the account in the corner and the typing box at the bottom, and spending the effort on the microphone. The saffron and the emblem stayed too, because people do not hand a complaint to something that looks unofficial." },
      { h: "What I would tell you to try" },
      { list: [
        "Write down what cannot change, and let it rule ideas out early.",
        "Count your questions. For each one, ask if the software could answer it.",
        "If people can talk to it, make it talk back.",
        "Before it acts for somebody, show them what it is about to do.",
        "Decide what happens when it is wrong, and design that screen too.",
      ] },
      { p: "The chatbot is live at cpgramsaichatbot.com. I do not have usage numbers to share, as those sit with the department. Every screen, on desktop and phone, is in [the CPGRAMS case study](/work/cpgrams)." },
    ],
  },
  {
    slug: "college-fest-website-design",
    title: "How to design a college fest website with 200+ events",
    description:
      "What I learned redesigning the Gravitas site for VIT Vellore: ask who is visiting first, keep filters open, add a wishlist, and give the homepage one job.",
    date: "2026-12-29",
    project: "gravitas",
    poster: { color: "#0b5049", type: "white" },
    body: [
      { p: "Gravitas is the techno-management fest at VIT Vellore. It has more than 200 events over three days, and its website is where students find them and sign up. I designed the 2025 site with the Gravitas'25 Design and Print team." },
      { p: "The old site had everything on it, and that was the problem. If you are building a site for a fest, a conference or anything with a long list of events, this is what I would do again." },
      { h: "Know which number you are after" },
      { p: "The old site was never short of visitors. People came, scrolled and left without registering. So more traffic would not have helped, and neither would a louder homepage. The job was to get a student from two hundred events down to one." },
      { p: "Find out which step is losing people before you redesign anything. It changes what you spend your time on." },
      { h: "Ask who they are before what they want" },
      { p: "Most sites open with an email and a password. This one first asks if you are a VIT student or an external participant. That one tap does a lot:" },
      { list: [
        "The form only shows fields you can answer. A student never sees a box for their organisation.",
        "The events and prices that do not apply to you are gone before you start looking.",
        "Nobody has to find a filter to get a list that fits them.",
      ] },
      { img: "/projects/gravitas/auth-affiliation.webp", alt: "The Gravitas sign-in screen asking the user to select their affiliation, with VIT Vellore Student and External Participants options beside a retro-tech control panel illustration.", note: "The first question on the site." },
      { p: "The biggest cut to the list came from this question. The filters came second." },
      { h: "Keep the filters open" },
      { p: "Nobody filters a list this long once. You pick a category, look, change the price, look again. So the filters sit beside the list and stay there, where a button that hides them would add a tap every time." },
      { p: "Category, price and team size are the three things students turn up already knowing. Each event card then shows the time, date, team size and price on its face, because those decide if you can go at all." },
      { img: "/projects/gravitas/events-filters.webp", alt: "The Gravitas events page with a left filter rail for event type, price range and date, beside a searchable list of events." },
      { h: "Give a maybe somewhere to go" },
      { p: "Students do not register the moment they see something. They ask their friends, check the timetable and come back. On the old site there was no way to save an event, so coming back meant searching again." },
      { p: "The new one has a wishlist, and it is the first tab in your profile, ahead of the things you have bought. What somebody still means to do is a better reason to return than a receipt." },
      { h: "Let the homepage do one job" },
      { p: "Everybody on a fest team wants their thing on the homepage. That is how the old one filled up. Ours has the name, the dates and two buttons: Events and Merch. A moving strip underneath keeps the noise of a fest without getting in the way of the buttons." },
      { h: "Fix the dead ends" },
      { p: "Error pages, loading screens and empty lists used to end the visit. Now each of them leads back into the fest. They are easy to forget because nobody asks for them, and on a busy registration day a lot of people see them." },
      { h: "What happened" },
      { p: "Across the fest, the site had more than 2 million visits, over 77,000 new users and more than 40,000 event registrations. The last number is the one the redesign was for." },
      { h: "A checklist for your fest site" },
      { list: [
        "Decide which number has to go up. It is probably registrations.",
        "Find the one question that removes the most events for each visitor, and ask it first.",
        "Put time, date, team size and price on every card.",
        "Keep filters visible, and let people save an event for later.",
        "Give the homepage two buttons at most.",
        "Design the error, loading and empty screens before launch week.",
      ] },
      { p: "The screens are in [the Gravitas case study](/work/gravitas). If you are planning a fest or an event site, [here is what you can hire me for](/hire)." },
    ],
  },
  {
    slug: "excavator-cab-dashboard-design",
    title: "Designing a dashboard for an excavator cab",
    description:
      "Lessons from a hackathon concept for Caterpillar operators: start from the seat, use bigger and fewer controls, lock the screen while moving, and admit doubt.",
    date: "2026-12-29",
    project: "cat-operator-assistant",
    poster: { color: "#1c1c1b", type: "white" },
    body: [
      { p: "An excavator records a lot about itself: fuel, temperatures, pressure, hours. The person driving it sees very little of that in a form they can use." },
      { p: "At a hackathon in 2026 I designed and built a concept for that person: a tablet in the cab that turns the machine's data into five screens. It is a concept, not something Caterpillar sells, but it runs, and it taught me how different a dashboard gets when nobody is sitting at a desk." },
      { h: "Start from the seat" },
      { p: "Most machine dashboards are made for the office and then squeezed into the cab. My first drafts went the same way. They had neat tinted cards and looked like any other dashboard, so I threw them out." },
      { p: "Then I wrote down what an operator asks during a shift. Am I on pace? Is the machine safe? What is next? Each screen answers one of those. Anything that does not help with the answer does not belong on that screen." },
      { h: "Design for gloves and a quick look" },
      { p: "An operator wears gloves, has a joystick in each hand and looks away from the site for a moment at a time. So:" },
      { list: [
        "The most important number is the largest thing on the screen.",
        "Every button is sized for a gloved hand.",
        "Status is red, amber or green, and means the same thing everywhere.",
        "Night mode has its own dark colours, to keep glare down in a dark cab.",
      ] },
      { h: "Draw the machine" },
      { p: "Machine health is usually a table of readings and fault codes. Here it is a 3D excavator, with each part coloured by its condition. A red boom takes no reading. Tap it and you see what is wrong and if you should call the mechanic." },
      { img: "/projects/cat-operator-assistant/home-fault.webp", alt: "The home screen with the boom and hydraulics fault open: leaking boom cylinder, low pump pressure, hot hydraulic oil and a call-the-mechanic instruction.", note: "A fault on the boom, as the operator would see it." },
      { p: "There was no model to download, so I drew the excavator in code with Three.js. That turned out to help: every part is separate, so any one of them can change colour by itself." },
      { h: "Know when to show almost nothing" },
      { p: "While the machine is moving, every screen shrinks to one strip: the current job, the seatbelt, Report and SOS. The best thing a dashboard can do at that moment is send your eyes back to the site." },
      { img: "/projects/cat-operator-assistant/moving-lock.webp", alt: "The moving lock: the screen dimmed to a compact strip with the current job, minutes left, belt state, Report and SOS." },
      { p: "The seatbelt works the same way. The engine stays locked until the operator has signed in and the belt is on. The rule is built into starting the shift, so there is no poster to ignore." },
      { h: "Expect the signal to drop" },
      { p: "Building sites have bad signal, and that is where accidents happen. An incident report saves to the tablet first and syncs later. Holding SOS for a second and a half stops the machine, alerts the supervisor and keeps the last 60 seconds of machine data." },
      { h: "Say how sure you are" },
      { p: "The app guesses how long each job will take. On five tasks its average error was 2.4%, against 13.2% for a fixed plan. That sounds great until you know that those are the same five tasks it learned from. So the screen says exactly that." },
      { p: "The estimate is also shown as a range, next to how close the past ones were. If an operator catches one number overselling itself, they will stop trusting the rest of the tablet." },
      { h: "Compare people with themselves" },
      { p: "Pace, fuel and waiting time are measured against the operator's own usual numbers, with no ranking. The fleet manager sees it the same way, so the talk that follows is about somebody's week and not their place in a table." },
      { h: "If you are designing for a cab, a kitchen or a ward" },
      { list: [
        "List the questions people ask while working. Give each its own screen.",
        "Test with the gloves, the glare or the mess that will really be there.",
        "Decide what disappears when attention has to be somewhere else.",
        "Save on the device first.",
        "Put the doubt on the screen, next to the number.",
      ] },
      { p: "All five screens and the fleet view are in [the CAT Operator Assistant case study](/work/cat-operator-assistant)." },
    ],
  },
  {
    slug: "airport-food-app-design",
    title: "Designing an airport app: why time matters more than price",
    description:
      "How Layover went from a food app to an answer to one question, will I make my flight, and what changed on the cards, the login and the restaurant's screen.",
    date: "2026-12-29",
    project: "layover",
    poster: { color: "#f0d5a0", type: "ink" },
    body: [
      { p: "Layover is an app for the hours you spend stuck in an airport. You pick your terminal, see which restaurants are open, and order food before you walk over. I was the lead product designer from the start, when there was nothing but the idea." },
      { p: "I was asked for a food app. It took a while to see that hungry people in airports have a different question from hungry people at home." },
      { h: "The real question" },
      { p: "At home, you compare prices and photos. In a terminal, you look at the clock. Is it open? How far is it? Will I be back before boarding? Travellers were not struggling to order. They could not tell how long it would take." },
      { p: "Once that was written down, most arguments about the screens ended by themselves." },
      { h: "What it changed" },
      { list: [
        "The preparation time became the loudest thing on every restaurant card.",
        "Get Directions got the same weight as Order Now, because food you cannot reach in time is worth nothing.",
        "The pier took the place of the street address.",
        "Vegetarian and non-vegetarian moved out of a filter menu and into the header, since for many Indian travellers that comes first.",
        "After you order, the biggest thing on the screen is how many minutes are left.",
      ] },
      { img: "/projects/layover/order.webp", alt: "Layover's outlet directory, with Get Directions and Order now on every card, beside an Order Confirmed screen showing a twenty-minute ready timer, the itemised order and a map.", note: "The list on the left answers how far and how long. The order on the right only counts down." },
      { h: "Ask for the login last" },
      { p: "The first structure was eleven clicks deep, for somebody holding a bag and watching a departure board. Part of that was signing up. Nobody in an airport wants an account. They want a sandwich." },
      { p: "So the account moved to the checkout, where money makes it necessary. Everything before that can be browsed by a stranger. The sign-up screen went through thirteen versions before I accepted that the best place for it was later." },
      { p: "One question does come first and cannot be skipped: which airport, and which terminal. It looks like a barrier. But until the app knows that, nothing it shows you is true." },
      { h: "The person in the kitchen has the same problem" },
      { p: "The traveller wants to know how long. The restaurant wants to know how many. They are twenty metres apart with nothing between them, so the app needed a second side: a screen for the counter." },
      { p: "It uses the same brand and looks like the opposite. The traveller's app is dark and warm, for a phone in a dim terminal. The restaurant's is light and plain, for somebody standing under a tube light with their hands full. A new order sits alone at the top, and Accept and Reject are the two biggest buttons on the page." },
      { img: "/projects/layover/vendor-orders.webp", alt: "The Layover vendor dashboard: a single incoming order card with large Accept and Reject buttons above a grid of order cards marked Ready or Delivered with live timers.", note: "The restaurant's side: one new order at a time, and a timer on the rest." },
      { h: "Show the whole bill" },
      { p: "Travellers expect to be overcharged in airports. So the item total, the tax, the platform fee and the tax on that fee are all visible before the pay button. Hiding one line would have cost more trust than the line was worth." },
      { h: "Where it is now" },
      { p: "The company raised money on this work and is talking to Indian airports about a pilot. It has not launched to the public, so I have no usage numbers, and I would rather say that than make some up." },
      { h: "Questions to ask of your own app" },
      { list: [
        "What is the person worried about while they use this? It may not be the thing you sell.",
        "Is the answer to that worry the biggest thing on the screen?",
        "How far can a stranger get before you ask them to sign up?",
        "Who is on the other side of the button, and what do they need to know?",
      ] },
      { p: "The website, the app, the restaurant's portal and the admin console are all in [the Layover case study](/work/layover)." },
    ],
  },
];

/** the article written from a case study, if there is one */
export const articleFor = (project: string) => ARTICLES.find((a) => a.project === project);

export const coverOf = (a: Article) => `/articles/${a.slug}.webp`;
export const shareImageOf = (a: Article) => `/articles/${a.slug}-share.webp`;

/** at 220 words a minute, which is about how fast people read a screen */
export const readingMinutes = (a: Article) =>
  Math.round(a.body.map((b) => ("p" in b ? b.p : "h" in b ? b.h : "list" in b ? b.list.join(" ") : "")).join(" ").split(/\s+/).length / 220);

export const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
