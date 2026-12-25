import { EMAIL, TOPICS, PROJECTS, type Ask, type Topic } from "./knowledge.ts";
import { GLOSSARY } from "./more.ts";

/*
  How Shotsu answers. It runs entirely in the visitor's browser: no model,
  no server, no key. A question goes through these steps:

    1. tidy     lower case, slang and Hinglish into plain English, typos
                corrected against the words it knows
    2. split    "who is he and does he code?" is two questions
    3. small talk, private things, sums, the date
    4. topics   whichever one's keys fit best, answered from the angle the
                question asks for (when, how, why, who, with what...)
    5. memory   "why?" and "tell me more" are about the last topic
    6. a bridge for anything else: say plainly that it isn't something
                Shotsu knows, then to the nearest true thing about Aayush

  The one rule: it never makes up a fact about him. When it doesn't know,
  it says so and gives his email.
*/

export interface Memory {
  topic: string | null;
  /** the last project, for "what was the hardest part?" a little later */
  project: string | null;
  /** how many times each reply has been used, so wording varies */
  used: Record<string, number>;
  /** questions already answered, so they aren't offered again */
  asked: string[];
  /** what the visitor said to call them; kept in this page only */
  name?: string;
}

export interface Reply {
  text: string;
  next: string[];
  memory: Memory;
}

export const newMemory = (): Memory => ({ topic: null, project: null, used: {}, asked: [] });

/* ── 1. tidy ─────────────────────────────────────────────────── */

const PHRASES: [RegExp, string][] = [
  /* Hinglish */
  [/\b(usne|isne|unhone|inhone) (kya|kia)( kya| kia)? \w+( hai| h)?/g, "what has he built"],
  [/\b(kya|kia) (wo|woh|vo|ye|yeh) /g, "is he "],
  [/\b(aur|or) (batao|bata|btao|bolo|sunao)\b/g, "tell me more"],
  [/\bdescribe (him|aayush|ayush) in\b/g, "in"],
  [/\b(\w+) (?:ke|k) (?:baare|bare|bareme|baareme) ?(?:mein|me|mai)?( (?:batao|bataiye|bata|btao|bolo))?/g, "tell me about $1"],
  [/\b(tumhara|tera|aapka|apka) naam\b.*/g, "your name"],
  [/\b(kaun|kon) (hai|h|he)\b( ye| yeh)?( aayush| ayush)?/g, "who is aayush"],
  [/\b(ye|yeh|is) (web ?site|site|portfolio) (kaise|kese|kisne|kis ne) (ban\w+|bna\w+)( hai| h)?/g, "how was this site made"],
  [/\b(kya|kia) (karta|karte|krta|krte) (hai|h|hain|ho)\b/g, "what does he do"],
  [/\b(kahan|kaha|kidhar) (se|rehta|rehte|rahta)\b( hai| h| hain)?/g, "where is he based"],
  [/\b(kaisa|kaise|kese) (ho|hai|h|hain)\b/g, "how are you"],
  [/\b(kitne|kitna|kitni) (saal|sal|years?)\b/g, "how many years"],
  [/\b(kitne|kitna|kitni) (paise|paisa|charge|rupay|rupaye|lega|leta|lete)\b.*/g, "how much does he charge"],
  [/\b(kaise|kese) (contact|baat|milu|milun)\b.*/g, "how do i contact him"],
  [/\b(padhai|padhta|padhte|padta|college kaun)\b/g, "study"],
  [/\b(naukri|nokri)\b/g, "job"],
  [/\b(sabse )?(accha|acha|achha|best) (kaam|kam|project)\b/g, "best work"],
  [/\b(kaam|kam) (dikhao|dikha|batao)\b/g, "show me his work"],
  [/\b(batao|bataiye|bata do|bata|btao)\b/g, "tell me"],
  [/\b(shukriya|dhanyavaad|dhanyavad)\b/g, "thanks"],
  [/\b(namaste|namaskar|pranam)\b/g, "hello"],
  [/\b(kyun|kyu|kyon)\b/g, "why"],
  [/\b(kab)\b/g, "when"],
  [/\b(kaise|kese)\b/g, "how"],
  [/\b(kahan|kaha)\b/g, "where"],
  [/\b(uska|uski|uske|iska|iski|iske|unka|unki|unke|bhai ka)\b/g, "his"],
  [/\b(gaana|gaane|gana|gane)\b/g, "songs"],
  [/\b(kitab|kitabein)\b/g, "books"],
  [/\b(umar|umra)\b/g, "how old"],
  [/\b(shaadi|shadi)\b/g, "married"],
  [/\bcat person\b|\bdog person\b/g, "pet person"],
  [/\bexplain (it )?(to me )?like (i am|i'm|im) (5|five|a kid|a child)\b/g, "tell me"],
  /* contractions and shorthand */
  [/\bwhats\b|\bwhat's\b|\bwht\b|\bwat\b/g, "what is"],
  [/\bwhos\b|\bwho's\b/g, "who is"],
  [/\bhows\b|\bhow's\b/g, "how is"],
  [/\bwheres\b|\bwhere's\b/g, "where is"],
  [/\bhes\b|\bhe's\b/g, "he is"],
  [/\bcan't\b|\bcant\b/g, "can not"],
  [/n't\b/g, " not"],
  [/\bu\b|\bya\b/g, "you"],
  [/\bur\b/g, "your"],
  [/\br\b/g, "are"],
  [/\bpls\b|\bplz\b|\bplease\b|\bkindly\b/g, " "],
  [/\bthx\b|\bty\b|\btysm\b|\bthnx\b|\bthank you\b|\bthank u\b/g, "thanks"],
  [/\babt\b/g, "about"],
  [/\bbtwn\b|\bb\/w\b/g, "between"],
  [/\bn\b/g, "and"],
  [/\bdose\b/g, "does"],
  [/\btel\b/g, "tell"],
  [/\bprogrms?\b|\bprgrms?\b/g, "programs"],
  [/\bexp\b/g, "experience"],
  [/\bproj\b|\bprojs\b/g, "projects"],
  [/\bedu\b/g, "education"],
  [/\binfo\b/g, "about"],
  [/\bfav\b|\bfavs\b|\bfave\b/g, "favourite"],
  [/\bidk\b/g, "i do not know"],
  [/\b(ayush|aayus|aush|aayush raj|ayush raj|aayushs|aayush's|mr raj)\b/g, "aayush"],
  [/\b(him|his|he)self\b/g, "him"],
];

const flat = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2018\u2019]/g, "'");

export function tidy(s: string) {
  let q = ` ${flat(s)} `;
  for (const [re, to] of PHRASES) q = q.replace(re, to);
  return q
    .replace(/[^a-z0-9+#./&%*'-]+/g, " ")
    .replace(/(^|\s)['./-]+|['./-]+(?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/* ── words it knows ──────────────────────────────────────────── */

const COMMON =
  "a able about above across actually after again age ago all almost alone along already also always am an and another any anyone anything are around as ask at away back bad be because been before behind being best better between big bit both but by call came can care change close come could country day days did different do does doing done down each easy else end enough even ever every everyone everything far feel few find first five for four friend from full fun gave get gets getting give go goes going good got great guess had half happen happy hard has have having he hear heard hello help her here hey hi high him his hold home hope hour how i idea if in instead into is it its just keep kind know known large last late learn least leave left less let life light like line little live lives long look looks lot love made main make makes many may maybe me mean means might mind mine minute money month months more most much must my name near need never new next nice no nobody not nothing now number of off often oh ok okay old on once one only open or other our out over own part past people person place point possible pretty problem put question quick quite real really reason right same saw say says see seen seems send set several shall she should show side simple since six small so some someone something sometimes soon sorry sort start still stop such sure take talk tell ten than thanks that the their them then there these they thing things think this those though thought three through time to today together told tomorrow too took top true try turn two under until up upon us use used uses using very want wants was way we well went were what when where whether which while who whole whom whose why will win wish with without woman won word words work world would write wrong year years yes yesterday yet you young your weather food eat cook water cat dog bird fish car bike house room door money price phone number house city country state india indian football cricket sport sports math maths science history politics news joke poem story recipe capital president prime minister moon sun star stars space earth planet doctor health medicine sleep tired bored lonely sad angry cry die death god religion single wife husband girlfriend boyfriend dating bitcoin crypto stock stocks market trade python loop function bug translate weather rain cold hot summer winter morning night evening birthday party holiday travel trip train bus plane ocean river tree flower color colour red blue green black white meaning life universe scared blood group magnets quantum matter part style kind type team alone tool link detail details explain hardest toughest outcome process site page replace replacing pressure handle afraid favourite favorite".split(
    " "
  );

const VOCAB = new Set<string>();
const KNOWN = new Set<string>(COMMON);
for (const t of TOPICS) {
  for (const k of t.keys) for (const w of k.split(/[^a-z0-9+#]+/)) if (w.length > 3) VOCAB.add(w);
  for (const a of Object.values(t.a).flat()) for (const w of flat(a as string).split(/[^a-z]+/)) KNOWN.add(w);
}
VOCAB.forEach((w) => KNOWN.add(w));
VOCAB.add("aayush");

/** edits between two words, giving up past `max`; a swap counts as one */
function distance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2: number[] = [];
  let p1 = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      row[j] = Math.min(p1[j] + 1, row[j - 1] + 1, p1[j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], p2[j - 2] + 1);
    }
    if (Math.min(...row) > max) return max + 1;
    p2 = p1;
    p1 = row;
  }
  return p1[b.length];
}

function respell(word: string) {
  if (word.length < 4 || KNOWN.has(word) || /\d/.test(word)) return word;
  /* plurals and tenses of words it knows are fine as they are */
  if (KNOWN.has(word.replace(/(s|es|ed|ing|er|est|ly|d)$/, ""))) return word;
  const max = word.length > 7 ? 2 : 1;
  let best = word;
  let bestD = max + 1;
  for (const v of VOCAB) {
    if (v[0] !== word[0]) continue;
    const d = distance(word, v, max);
    if (d < bestD) {
      bestD = d;
      best = v;
    }
  }
  return best;
}

const correct = (q: string) => q.split(" ").map(respell).join(" ");

/* ── 4. topics ───────────────────────────────────────────────── */

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** words that name a topic but turn up in questions about others too */
const VAGUE = new Set(["case studies", "case study", "tell me something", ..."projects portfolio samples examples watch watches watching play plays read reads reading listen type ui ux web app apps business company clients highlight highlights scale queue feedback testing current story series apple research student".split(" ")]);
/** each key as a whole-word pattern; a single word also matches its plural */
const INDEX = TOPICS.map((t) => ({
  t,
  keys: t.keys.map((k) => ({
    k,
    re: new RegExp(`(?:^|[^a-z0-9])${esc(k)}(?:'?s)?(?=$|[^a-z0-9+#])`),
    /* longer phrases say more; a long single word says more than a short one */
    w: (k.split(/[\s-]+/).length * 2 + Math.min(k.length, 14) / 7) * (VAGUE.has(k) ? 0.45 : 1),
  })),
  hints: (t.hints ?? []).map((k) => new RegExp(`\\b${esc(k)}`)),
}));

function rank(q: string) {
  const out: { t: Topic; score: number; at: number }[] = [];
  for (const { t, keys, hints } of INDEX) {
    let score = 0;
    let at = Infinity;
    const hit: string[] = [];
    for (const { k, re, w } of keys) {
      const m = re.exec(q);
      if (!m) continue;
      at = Math.min(at, m.index);
      /* "best work" and "work" both matching shouldn't count twice */
      if (hit.some((h) => h.includes(k))) continue;
      hit.push(k);
      score += score ? w * 0.4 : w;
    }
    if (!score) continue;
    /* naming a project beats naming a kind of work */
    if (t.project || t.id === "kpmg" || t.id === "samadhan") score += 1.6;
    if (hints.some((h) => h.test(q))) score += 0.3;
    out.push({ t, score, at });
  }
  return out.sort((a, b) => b.score - a.score || a.at - b.at);
}

const ANGLES: [Ask, RegExp][] = [
  ["challenge", /\b(challeng\w*|hard(est)?|difficult\w*|problem|obstacle|struggle\w*|tough(est)?|tricky)\b/],
  ["result", /\b(result|results|outcome|impact|metrics?|numbers|success\w*|launch\w*|went live|is it live|perform\w*|score|marks|percentage|how many (people|users) (use|used|visit\w*|came|see|saw)|how many (users|visits|visitors))\b/],
  ["pick", /\b(recommend\w*|suggest\w*|should i (watch|read|play|listen|hear|see|start with|pick)|which one|to (watch|read|play|listen to) (tonight|today|now|next))\b/],
  ["role", /\b(his role|your role|role in|what (did|was) (he|you) (do|doing)|responsib\w*|contribut\w*|his part|part in)\b/],
  ["tools", /\b(tools?|stack|software|built with|made with|made in|tech|technolog\w*|which language)\b/],
  ["team", /\b(team|alone|solo|by himself|who else|how many people(?! (use|used|visit\w*|came|see|saw))|with whom|who did (he|you) work with|teammates?)\b/],
  ["when", /\b(when|what year|which year|how long|dates?|duration|timeline)\b/],
  ["why", /\b(why|reason|purpose|point of)\b/],
  ["how", /\b(how(?! (many|much|old|long))|process|approach|solution|solve[ds]?|work(ed)? out)\b/],
  ["link", /\b(link|url|visit|where can i (see|find|read|view)|open it|take me)\b/],
  ["more", /\b(more|detail\w*|elaborate|expand|go on|continue|deeper|anything else|what else|explain)\b/],
];

const angles = (q: string): Ask[] => ANGLES.filter(([, re]) => re.test(q)).map(([a]) => a);

/* ── words for a reply ───────────────────────────────────────── */

function pick(m: Memory, id: string, options: string[]) {
  const n = m.used[id] ?? 0;
  m.used[id] = n + 1;
  return options[n % options.length];
}

function answer(t: Topic, wants: Ask[], m: Memory, followUp: boolean): string {
  m.topic = t.id;
  if (t.project) m.project = t.id;
  for (const w of wants) {
    const v = w === "main" ? undefined : t.a[w];
    if (v) {
      m.used[`${t.id}:${w}`] = (m.used[`${t.id}:${w}`] ?? 0) + 1;
      return v;
    }
  }
  if (followUp) {
    /* asked for something about it that isn't written down */
    const unsaid = (["more", "how", "challenge", "result", "role", "tools", "why", "when"] as const).find(
      (k) => t.a[k] && !m.used[`${t.id}:${k}`]
    );
    const only = wants.length && !wants.includes("more");
    if (only && wants.includes("team") && t.a.role) return `He hasn't told me who else was on it. His part: ${t.a.role}`;
    if (unsaid) {
      m.used[`${t.id}:${unsaid}`] = 1;
      return only ? `I don't have that detail, but here's something close. ${t.a[unsaid]}` : t.a[unsaid]!;
    }
    return t.project
      ? `That's about all I know. The rest is in [the ${t.name} case study](${t.project.href}).`
      : `That's as much as I know about ${t.name}. For more, ask him at ${EMAIL}.`;
  }
  return pick(m, t.id, [t.a.main].flat());
}

/* ── lists: "any branding projects?" ─────────────────────────── */

const KINDS: [RegExp, string, string][] = [
  [/\b(logo|logos)\b/, "logo", "Logos"],
  [/\b(poster|posters)\b/, "poster", "Posters"],
  [/\b(3d)\b/, "3d", "3D"],
  [/\b(ai|artificial intelligence)\b/, "ai", "AI"],
  [/\b(fashion|clothing)\b/, "fashion", "Fashion"],
  [/\b(event|events|festivals?|fests)\b/, "event", "Events"],
  [/\b(hackathon)\b/, "hackathon", "From hackathons"],
  [/\b(startups?)\b/, "startup", "Startups"],
  [/\b(government|public sector|civic)\b/, "government", "Public services"],
  [/\b(anime)\b/, "anime", "Anime"],
  [/\b(sports?)\b/, "sports", "Sport"],
];

function listOf(q: string): string | null {
  const year = /\b(202[0-9])\b/.exec(q)?.[1];
  const asking = /\b(projects?|case stud\w+|work|works|examples?|made|make|create|created|designed|design|built|build|do|done)\b/.test(q);
  if (year && asking) {
    const l = PROJECTS.filter((p) => p.project!.year === year);
    if (l.length) return `From ${year}: ${join(l)}.`;
  }
  if (!/\b(projects|case studies|works|examples|which|any|list|all)\b/.test(q)) return null;
  for (const [re, tag, label] of KINDS) {
    if (!re.test(q)) continue;
    const l = PROJECTS.filter((p) => p.project!.tags.includes(tag));
    if (l.length) return `${label}: ${join(l)}.`;
  }
  if (/\b(list|all)\b.*\b(projects|works?|case studies)\b/.test(q)) return `Every one of them: ${join(PROJECTS)}.`;
  return null;
}

const join = (l: Topic[]) => {
  const s = l.map((p) => `[${p.name}](${p.project!.href})`);
  return s.length > 1 ? `${s.slice(0, -1).join(", ")} and ${s[s.length - 1]}` : s[0];
};

/* ── 3. small talk and private things ────────────────────────── */

const TALK: { id: string; re: RegExp; say: string[]; /** only when nothing else was asked */ alone?: boolean }[] = [
  {
    id: "care",
    re: /\b(kill myself|suicid\w*|want to die|end my life|self harm|hurt myself)\b/,
    say: ["I'm really sorry you're feeling this way. I'm only a small helper on a portfolio, but please talk to someone now: a person you trust, or your local emergency number. In India, Tele-MANAS is free on 14416, day and night. You matter more than anything on this page."],
  },
  { id: "bye", alone: true, re: /^(ok |okay )?(bye|goodbye|good bye|see you|see ya|cya|good night|gtg|alvida)\b/, say: [`Bye! If you think of something later, I'm in the corner. He's at ${EMAIL}.`, "See you. Come back and try the record player."] },
  { id: "thanks", alone: true, re: /^(ok |okay |cool |great )?(thanks|thank)\b/, say: ["Any time. Anything else about him?", "You're welcome. Ask me another if you like.", "Glad that helped."] },
  { id: "howareyou", re: /\b(how are you|how is it going|how do you do|hows life|what is up|what is good|wassup|sup|whatsup)\b/, say: ["Good, thanks. I live in an orb and talk about one person all day, so it's a simple life. What would you like to know about him?", "Doing well. Aayush is probably moving something two pixels to the left. What can I tell you?"] },
  { id: "hi", alone: true, re: /^(hi+|hey+|hello+|yo|hola|heya|howdy|good (morning|afternoon|evening)|greetings|salaam|salam|sup)\b( there| shotsu| bro| dude| sir| everyone| buddy| man)?$/, say: ["Hi! I'm Shotsu. I know a lot about Aayush: his work, how he got here, even what's on his bookshelf. What would you like to know?", "Hello again. What shall we talk about?", "Hey. Ask me anything about Aayush."] },
  { id: "who", re: /\b(who are you|what are you|your name|what is shotsu|who is shotsu|introduce yourself|about yourself|what can you do|what can i ask|what should i ask|how can you help|help me out|^help$|what do you know)\b/, say: ["I'm Shotsu. I sit in the corner of this site and answer questions about Aayush. Try his best work, how he got into design, what he's like to work with, or which games he plays.", "Shotsu, Aayush's assistant. Ask me about his projects, his experience, his skills, whether he's free, or something less serious like his favourite films."] },
  { id: "wrong", re: /\b(you are (wrong|lying|mistaken|incorrect)|you're (wrong|lying)|that is (wrong|not (true|right|correct|helpful|useful|what i asked))|that's (wrong|not (true|right|correct|helpful|useful|what i asked))|not helpful|wrong answer|did not answer|not what i asked|makes no sense|nonsense|i do not believe|do you lie|prove it|are you sure|is that true|really\?*$)/, say: ["Fair. I only repeat what's on this site and his resume, and I can miss the point of a question. Try putting it another way, or check it with him at " + EMAIL + ".", "Then let me try again. Give me a name or a topic, a project, his experience, his skills, and I'll be more exact. You can also check me against [his work](/work)."] },
  { id: "bot", re: /\b(powered by|are you (a |an )?(ai|bot|robot|human|real|person|chatgpt|gpt|claude|gemini|llm|alive|sentient|machine)|is this (a |an )?(ai|bot|human)|which model|what model|how do you work|who made you|who built you|who created you|are you aayush|am i talking to)\b/, say: ["I'm not Aayush and I'm not a person. I'm a small program that lives in this page and only knows what he's told me, so I can't look things up, and I won't make things up either. He built me along with the rest of the site.", "Just a program, and a small one. Everything I know was written down for me. For the real person, write to " + EMAIL + "."] },
  { id: "joke", re: /\b(joke|make me laugh|something funny|be funny)\b/, say: ["A designer walks into a bar, then asks if it could be moved a little to the left. Aayush says managing designers is harder than designing, so he'd know.", "Why did the designer cross the road? Someone said the other side had more white space. Aayush once made 41 posters in the same frame, so he'd have managed on this side.", "I asked Aayush for a joke. He sent three versions and a rationale."] },
  { id: "rude", re: /\b(stupid|dumb|idiot|useless|you suck|shut up|hate you|worst bot|trash|pathetic|fuck\w*|bitch|bullshit|chutiya|bakwas|bekar)\b/, say: ["Fair enough, I don't know everything. Try me on something specific, like what he did at KPMG, or go straight to him at " + EMAIL + ".", "I'll take that as feedback. Aayush says that's the job: make something, realise it looks terrible, fix it. What were you trying to find?"] },
  { id: "praise", alone: true, re: /\b(love (this|the|your) (site|website|portfolio|design|work)|(nice|great|cool|awesome|amazing|beautiful|good|lovely|sick|insane) (site|website|portfolio|work|design|job)|(this|site|website|portfolio|he) is (so |very |really |pretty )?(cool|awesome|amazing|beautiful|great|nice|good|sick|insane|brilliant)|impressive|well done|good job|good bot|you are (cool|great|smart|cute|funny|awesome))\b/, say: ["Thank you, that's kind. He'd like to hear it too: " + EMAIL + ". Have you opened [the boxes on the homepage](/) yet?", "I'll pass it on, in spirit. If you liked this, look at [CPGRAMS](/work/cpgrams) next."] },
  { id: "wow", alone: true, re: /^(omg|damn|whoa|woah|crazy|mad|fire|lit|bravo|superb|mast|zabardast|badhiya|kya baat( hai)?)$/, say: ["Right? Now open [the boxes on the homepage](/), if you haven't yet. The games one has a working Game Boy in it."] },
  { id: "ok", alone: true, re: /^(ok|okay|k|cool|nice|great|got it|i see|hmm+|alright|fine|yes|yeah|yep|sure|no|nope|nah|lol|haha\w*|interesting|wow|acha|accha|theek hai|thik hai)$/, say: ["Want to keep going? I can tell you about his best work, how he started, or whether he's free.", "There's plenty more. Ask about a project, or about the person."] },
  { id: "love", re: /\b(i love you|marry me|will you date|be my (girlfriend|boyfriend|valentine))\b/, say: ["I'm flattered, but I'm an orb. Let's stick to Aayush's work, which is also very good looking."] },
];

const PRIVATE =
  /\b(girlfriend|boyfriend|girl friend|boy friend|married|marriage|wife|relationship status|in a relationship|is (he|aayush) single|are you single|dating|crush|ex girlfriend|how old|his age|your age|age of aayush|what age|date of birth|dob|birthday|born|religion|religious|hindu|muslim|christian|caste|salary|how much does he earn|how much does he make|earns?|income|net worth|rich|phone number|mobile number|contact number|whatsapp|his number|your number|home address|his address|parents|father|mother|does he (drink|smoke)|believes? in god|siblings?|brother|sister|family|gay|straight|sexuality|height|weight|how tall|zodiac|horoscope|political|vote|voted)\b/;
/** "layover or cpgrams?", "compare riviera and gravitas" */
function versus(q: string, ranked: { t: Topic }[]): string | null {
  if (!/\b(or|vs|versus|compare|compared|comparison|better|difference|different)\b/.test(q)) return null;
  const [a, b] = ranked.filter((r) => r.t.project).map((r) => r.t);
  if (!a || !b) return null;
  const gist = (t: Topic) => {
    const text = [t.a.main].flat()[0].replace(/\s*\[(Read the case study|Have a look|See the case study|The full story is here)\]\([^)]*\)[^.]*\./g, "");
    return `• [${t.name}](${t.project!.href}), ${t.project!.year}. ${text.split(/(?<=[.!?])\s+(?=[A-Z])/).slice(0, 2).join(" ")}`;
  };
  const both = a.project!.tags.filter((x) => b.project!.tags.includes(x) && ["website", "product", "branding", "event", "app", "3d"].includes(x));
  const end = both.length ? `They share some ground, so see both.` : `They're different kinds of work, so it depends what you came for.`;
  return `${gist(a)}\n${gist(b)}\n${end}`;
}

const PRIVATE_SAY = [
  `That's his to tell, so I'll leave it. You could ask him yourself at ${EMAIL}. I'm better on what he makes and how he works.`,
  "I keep the private things private. Ask me about his work, how he got into design, or what's on his bookshelf instead.",
  "I'll skip that one. What I can tell you is what he's made, what he plays and when he's free to start.",
];

/* ── 6. bridges ──────────────────────────────────────────────── */

/** a subject that isn't Aayush, and the true thing about him nearest it */
const BRIDGES: { id: string; re: RegExp; say: string[]; topic?: string }[] = [
  { id: "code-help", topic: "code", re: /\b((write|fix|debug|solve|explain|give) (me )?(a |an |the |this |my |some )?(\w+ )?(code|function|program|script|loop|bug|error|query|regex|algorithm|component))|leetcode|binary search|linked list|for loop|center a div|centre a div|recursion|stack overflow\b/, say: ["I can't write code for you, I'm not that kind of helper. Aayush can: he builds in React, Next.js and Three.js, and his ticketing platform handled over 2 million requests."] },
  { id: "homework", topic: "education", re: /\b(homework|assignment|essay|exam|exams|jee|neet|physics|chemistry|biology|geography|history|science|theorem|photosynthesis|equation|calculus|algebra)\b/, say: ["You'd want a teacher for that. My one subject is Aayush, who is studying computer science at VIT Vellore with a CGPA of 8.23, so he knows the feeling."] },
  { id: "cricket", topic: "madegames", re: /\b(cricket|ipl|kohli|virat|dhoni|rohit|wicket|batsman|test match|world cup|bumrah|tendulkar|sachin|rcb|csk)\b/, say: ["I don't follow the scores. Aayush did build [a cricket game](/cricket), though: one over, six balls, all timing. See if you can clear the rope."] },
  { id: "boxing", topic: "mike-tyson-invitational", re: /\b(ufc|mma|muhammad ali|knockout|wrestling|wwe|fighter)\b/, say: ["I can't call a fight, but Aayush designed the site for one: [the Mike Tyson Invitational](/work/mike-tyson-invitational) in Las Vegas."] },
  { id: "sport", topic: "madegames", re: /\b(football|soccer|messi|ronaldo|basketball|nba|tennis|badminton|olympics|f1|formula 1|formula one|sport|sports|gym|workout|fitness|yoga|chess)\b/, say: ["Sport isn't my subject. The nearest Aayush gets on this site is [a cricket game he built](/cricket) and [a boxing event he designed for](/work/mike-tyson-invitational)."] },
  { id: "food", topic: "meal-maestro", re: /\b(food|eat|cook|cooking|dinner|lunch|breakfast|pizza|biryani|burger|restaurant|hungry|coffee|tea|chai|cake|diet|vegetarian|vegan|dish)\b/, say: ["I can't cook, but he's worked on the hard part, which is deciding. [Meal Maestro](/work/meal-maestro) plans your week and writes one grocery list for all of it.", "I don't know what he had for lunch. I do know he designed [Layover](/work/layover), which gets a meal to your airport gate before you board."] },
  { id: "travel", topic: "layover", re: /\b(travel|trip|vacation|holiday|hotel|flight|flights|plane|train|visit|tourist|goa|paris|dubai|passport|beach|mountains)\b/, say: ["I'm no travel agent. Aayush did design [Layover](/work/layover) though, so you'd at least eat well at the airport. He also won DevJams with Trove, an assistant for people travelling alone."] },
  { id: "weather", topic: "cat-operator-assistant", re: /\b(weather|rain|raining|temperature|forecast|sunny|snow|humid|umbrella)\b/, say: ["I can't see outside from in here. Oddly, he has designed for that: [the CAT Operator Assistant](/work/cat-operator-assistant) plans an excavator's jobs around the weather."] },
  { id: "politics", topic: "cpgrams", re: /\b(politic\w*|election|elections|modi|trump|biden|congress|bjp|prime minister|president|parliament|democracy|war|protest|vote|voting|tax|taxes|passport office|corruption|law)\b/, say: ["I stay out of politics. Aayush has done something practical about government, though: [the CPGRAMS chatbot](/work/cpgrams), which helps people file a complaint in 22 languages."] },
  { id: "money", topic: "layover", re: /\b(bitcoin|crypto|ethereum|stock|stocks|invest|investing|investment|share market|trading|salary of|average salary|forex|loan|gold price|mutual fund|rupee|dollar)\b/, say: ["I can't help with money, and you shouldn't take tips from an orb. For something nearer business, look at how he turned [Elevation Capital's research](/work/elevation-capital) on AI in startups into a website."] },
  { id: "health", topic: "a11y", re: /\b(headache|fever|sick|doctor|medicine|disease|cancer|covid|symptom|symptoms|pain|mental health|depressed|depression|anxiety|therapy)\b/, say: ["Please ask someone qualified about that. I only know one person's work. The part of it that's about care is [CPGRAMS](/work/cpgrams), designed for people whom ordinary forms leave out."] },
  { id: "space", topic: "moon-store", re: /\b(space|moon|mars|planet|planets|star|stars|galaxy|nasa|astronaut|rocket|black hole|universe|alien|aliens|earth|sun)\b/, say: ["A bit far out for me. The closest he's been is [Moon Store](/work/moon-store), a whole shop designed around one photograph of the moon. Interstellar is in his film box as well."] },
  { id: "animals", topic: "playground", re: /\b(dog|dogs|cats|puppy|kitten|animal|animals|bird|birds|lion|tiger|elephant|fish|frogs|pet|pets|snake)\b/, say: ["I don't know much about animals. He did make [a frog](/frog), though. It sits by a pond and has nowhere to be."] },
  { id: "cars", topic: "books", re: /\b(car|cars|bike|bikes|motorcycle|tesla|bmw|ferrari|porsche|truck|engine|driving)\b/, say: ["I can't drive. There's an Atlas of Car Design on his bookshelf, and the one vehicle he's built is [an excavator](/work/cat-operator-assistant), made entirely in code."] },
  { id: "fashion", topic: "fuzion", re: /\b(fashion|clothes|outfit|shoes|sneakers|nike|adidas|dress|shirt|style tips)\b/, say: ["I can't pick your outfit. He designed the identity for [Fuzion](/work/fuzion), a streetwear brand, and there's a book of old sneaker ads on his shelf."] },
  { id: "heroes", topic: "movies", re: /\b(batman|superman|avengers?|iron man|ironman|thor|hulk|joker|dc comics|superhero|superheroes|star wars|harry potter|game of thrones)\b/, say: ["Good taste. The Amazing Spider-Man, Iron Man and The Avengers are all in Aayush's film box, near the end of [the homepage](/)."] },
  { id: "phones", topic: "books", re: /\b(iphone|samsung|phone|phones|laptop|macbook|smartphone|gadget|elon|musk|google|microsoft|facebook|meta|amazon|openai)\b/, say: ["Not my area. If it's how good products get made that interests you, that's most of his bookshelf: Jony Ive, Dieter Rams and Braun."] },
  { id: "time", topic: "cpgrams", re: /\b((can|do) you (speak|know) (hindi|tamil|english|spanish|french|telugu|marathi|bengali)|translate|translation|in spanish|in french|in german|in japanese|say hello in|how do you say)\b/, say: ["I only manage English and a little Hinglish. Aayush designed something far better at this: [a chatbot that works in 22 languages](/work/cpgrams)."] },
  { id: "poem", topic: "posterfolio-vol2", re: /\b(poem|poetry|write a story|tell me a story|lyrics|rap|haiku|quote|motivate me|motivation)\b/, say: ["I'm not much of a writer. He has made [six posters about distance and silence](/work/posterfolio-vol2), each with its own piece of writing. That's as close to poetry as I can take you."] },
  { id: "feelings", topic: "playground", re: /\b(bored|boring|sad|lonely|tired|stressed|unhappy|bad day|heartbroken|cheer me up)\b/, say: ["Sorry to hear it. Go and sit by [the pond](/frog) for a minute. Aayush made it for no reason except that it's nice: a frog, some water, and no score."] },
  { id: "life", topic: "process", re: /\b(meaning of life|purpose of life|god|afterlife|philosophy of life|free will|consciousness|why are we here|happiness)\b/, say: ["Bigger than me, that one. Aayush's answer is about work, but it travels: make something, realise it looks terrible, fix it, repeat."] },
  { id: "designer", topic: "books", re: /\b(who invented|who discovered|who founded|who is the (ceo|founder|king|queen)|capital of|how many countries|tallest|largest|biggest|longest|population)\b/, say: ["A search engine will do better than me there. I've only studied one subject, and he's got [19 projects](/work) to be quizzed on."] },
];

/* subjects it has a bridge for are words it knows, so they don't get "corrected" */
for (const { re } of BRIDGES) for (const w of re.source.match(/[a-z]{3,}/g) ?? []) KNOWN.add(w);

const OPENERS = [
  (x: string) => `I can't help much with ${x}.`,
  (x: string) => `You've got me on ${x}.`,
  (x: string) => `Nobody ever taught me about ${x}.`,
];
const LANDINGS: { text: string; topic: string }[] = [
  { topic: "awards", text: "Ask me about something Aayush has won instead: a hackathon he took twice, or a Framer contest where he beat 500 others." },
  { topic: "playground", text: "If you came for a break, though, he's made [a cricket game](/cricket) that takes six balls to finish." },
  { topic: "deepfake", text: "The most scientific thing I can offer is his deepfake detector, which was right about nine times in ten on 140,000 images." },
  { topic: "cpgrams", text: "What I do know is how Aayush would treat a hard question: find where people give up, and start there. That's how [the CPGRAMS chatbot](/work/cpgrams) came about." },
  { topic: "process", text: "Aayush would probably build a quick version to find out. He says a prototype answers in an afternoon what a review argues about for a week." },
  { topic: "best", text: "I can tell you about a designer who also codes, though. [His work](/work) goes from a government chatbot to a boxing event in Las Vegas." },
  { topic: "journey", text: "If you like an odd story, here's a true one: Aayush became a designer because his parents wouldn't pay for game skins." },
];

const STOP = new Set(
  "he him she they we did been being what who when where why how is are was were do does did can could would should will the a an of to in on for and or me my you your i it that this tell about explain give show please make many much best some any there have has with from be know think which one if like get want need let us his her their really just".split(" ")
);

/** the subject of an off-topic question, for "I can't help much with ___" */
function subject(q: string) {
  const m = /^(?:can you |could you |do you know )?(?:what (?:is|are|was|were)|who (?:is|was|are)|tell me about|explain|describe|define|about)\s+(.+)$/.exec(q);
  const x = (m?.[1] ?? (q.split(" ").length === 1 && !STOP.has(q) ? q : "")).trim();
  return x && x.split(" ").length <= 5 && x.length < 40 && !/\b(you|your|my|me|i)\b/.test(x) ? x : null;
}

/** words from his trade that visitors ask about, in a sentence, then his */
const TERMS: { re: RegExp; say: string; topic: string }[] = [
  { topic: "apps", re: /^(what is|define|explain|what does) (a |an |the )?(ui ?\/? ?ux|ux|user experience|ux design)( mean)?$/, say: "UX is how it feels to get something done: what you see, in what order, and whether you finish. Aayush's best example is [CPGRAMS](/work/cpgrams), where six in ten people never finished the old form." },
  { topic: "apps", re: /^(what is|define|explain|what does) (a |an |the )?(ui|user interface|ui design)( mean)?$/, say: "UI is the part you touch: buttons, type, colour, spacing. On [Layover](/work/layover) Aayush made one small detail, the prep time, the loudest thing on every card, and the whole app made more sense." },
  { topic: "systems", re: /^(what is|what are|define|explain) (a |an |the )?design systems?$/, say: "It's a shared set of parts and rules, so a second screen costs less than the first and still matches. Aayush builds them so they hold together when a second team picks them up." },
  { topic: "code", re: /^(what is|define|explain|what does) (a |an |the )?design engineers?( do| mean)?$/, say: "Someone who designs a thing and then builds it for real. That's Aayush: he draws it in Figma and ships it in React and Three.js, so nothing gets lost on the way." },
  { topic: "pm", re: /^(what is|define|explain|what does) (a |an |the )?(product design|product designers?)( do| mean)?$/, say: "A product designer decides what something should do as well as how it looks. On [Layover](/work/layover) there was no product at all when Aayush joined, so he had to do both." },
];

/** small sums, because someone always tries */
function sum(q: string): string | null {
  const m = /(-?\d+(?:\.\d+)?)\s*(\+|-|\*|x|\/|plus|minus|times|multiplied by|divided by|into)\s*(-?\d+(?:\.\d+)?)/.exec(q);
  if (!m) return null;
  const a = +m[1];
  const b = +m[3];
  const o = m[2];
  const v = /\+|plus/.test(o) ? a + b : /^-$|minus/.test(o) ? a - b : /\/|divided/.test(o) ? a / b : a * b;
  if (!Number.isFinite(v)) return "You can't divide by zero, and Aayush can't design around it either. What else would you like to know?";
  return `${+v.toFixed(4)}. That's the end of my maths. Numbers I know better: 22 languages in one chatbot, 41 posters in one frame, and 19 projects on [the work page](/work).`;
}

function clock(q: string, now: Date): string | null {
  if (!/\b(what (is the )?(time|date|day)|what day is|time is it|today is|today's date|current time)\b/.test(q)) return null;
  const d = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const t = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `It's ${d}, ${t} where you are. The date that matters to me: Aayush is free full time from January to June 2027.`;
}

/* ── putting it together ─────────────────────────────────────── */

const ABOUT_HIM = /\b(he|him|his|aayush|you|your|yours|the designer|this guy|this person)\b/;
const POINTS_BACK = /\b(it|that|this|its|those|there|the project|this one|that one|same)\b/;
const DEFAULT_NEXT = ["Show me his best work", "How did he start?", "Is he available?", "What does he do for fun?"];

function one(raw: string, m: Memory, now: Date, alone: boolean): { text: string; next?: string[] } | null {
  const plain = tidy(raw);
  if (!plain) return null;
  const q = correct(plain);
  const words = q.split(" ").length;

  const talk = TALK.find((t) => t.re.test(plain) && (!t.alone || words <= 7));
  if (talk?.id === "care") return { text: talk.say[0], next: [] };

  const ranked = rank(q);
  const top = ranked[0];
  const wants = angles(q);

  /* a greeting on the front of a real question is just manners */
  const praised = talk?.id === "praise" && !/^(what|how|who|why|when|where|which)\b/.test(q);
  if (talk && !(talk.alone && top && !praised) && !(talk.id === "who" && top && top.score > 6)) {
    if (!alone && (talk.id === "hi" || talk.id === "ok" || talk.id === "thanks")) return null;
    return { text: pick(m, `talk:${talk.id}`, talk.say) };
  }
  const him = /\b(he|him|his|aayush)\b/.test(q);
  if (PRIVATE.test(q) && !(top && top.t.id === "rates") && (him || words <= 5)) return { text: pick(m, "private", PRIVATE_SAY), next: DEFAULT_NEXT };

  /* people say who they are; it's rude not to notice */
  const called = /^(?:hi |hey |hello )?(?:my name is|i am called|call me|this is|i am) ([a-z]{2,16})$/.exec(plain)?.[1];
  if (called && !KNOWN.has(called) && called !== "aayush") {
    m.name = called[0].toUpperCase() + called.slice(1);
    return { text: `Nice to meet you, ${m.name}. I'm Shotsu. Are you here to hire him, for a project, or just looking around?`, next: ["Is he available?", "Show me his best work", "What does he do for fun?"] };
  }
  const trade = /^(?:i am|i'm) (?:a|an|also a|also an) (?:\w+ )?(designer|developer|engineer|student|founder|client|teacher|manager|artist|writer|photographer|friend)$/.exec(plain)?.[1];
  if (trade)
    return /founder|client|manager/.test(trade)
      ? { text: `Then you're in the right place. Tell me what you're working on, or go straight to him at ${EMAIL}. If you'd like proof first, start with [CPGRAMS](/work/cpgrams).`, next: ["Is he available?", "Why should we hire him?", "Show me his best work"] }
      : { text: "Good company, then. You might like how things were made more than how they look: try his process, or how he built the boxes on [the homepage](/).", next: ["How does he work?", "How did he make the boxes?", "Give me advice to become a designer"] };
  if (/^i am aayush$/.test(plain)) return { text: "Then you know all of this already. Go and fix something by two pixels." };
  if (/\b(my name|who am i|remember me)\b/.test(plain))
    return { text: m.name ? `${m.name}. I'll remember it until you close this page, then it's gone.` : "You haven't told me yet. What should I call you?" };
  if (/^(?:hi |hey |hello )?(?:i am|i work|we are|i come|i'm) (?:from|at|with|for) \S+( \S+)?$/.test(plain) && !top?.t.project)
    return { text: `Good to have you here. If you're hiring, he's looking for product design and product roles, and he's free full time from January to June 2027. If you've only got a few minutes, start with [CPGRAMS](/work/cpgrams).`, next: ["Why should we hire him?", "Is he available?", "Show me his best work"] };
  if (/^(his )?(phone|number|mobile|phone number)$/.test(plain)) return { text: `I don't give out a number. Email is quickest: ${EMAIL}. The [contact page](/contact) works too.` };

  const maths = sum(plain) ?? clock(plain, now);
  if (maths) return { text: maths };

  const last = m.topic ? TOPICS.find((t) => t.id === m.topic) : undefined;
  const bridge = BRIDGES.find((b) => b.re.test(q));
  /* "do you know batman?" is a question for Shotsu, not about Aayush */
  const aboutHim = him || (ABOUT_HIM.test(q) && !/\b(do|can|could|will|would|have) you (know|heard|help|tell|explain|say|give|write|please)\b/.test(q));

  /* "why?", "and the team?", "what tools did he use for it?" */
  if (last && wants.length) {
    const bare = words <= 3 && !(top && top.score >= 4 && !["tools", "leadership", "process", "years"].includes(top.t.id));
    const pointsBack = POINTS_BACK.test(q) && (!top || (!top.t.project && top.score < 5.5)) && !bridge;
    const left = q.split(" ").filter((w) => !STOP.has(w) && !ANGLES.some(([, re]) => re.test(w)) && !/^(work|part|thing|matter|use|used|take|took|get|got)$/.test(w));
    const thin = !top && !bridge && words <= 8 && !left.length;
    if (bare || pointsBack || thin) {
      const can = (t?: Topic) => !!t && wants.some((w) => w !== "main" && t.a[w]);
      const project = PROJECTS.find((t) => t.id === m.project);
      const on = !can(last) && can(project) ? project! : last;
      return { text: answer(on, wants, m, true), next: on.next };
    }
  }

  const pair = versus(q, ranked);
  if (pair) return { text: pair, next: ["Show me his best work", "Which projects are live?"] };

  const term = [...GLOSSARY, ...TERMS].find((t) => t.re.test(plain) || t.re.test(q));
  if (term) {
    m.topic = term.topic;
    return { text: term.say, next: TOPICS.find((t) => t.id === term.topic)?.next };
  }

  /* "anything similar?" after a project: the ones that share most with it */
  const was = PROJECTS.find((t) => t.id === (last?.project ? last.id : m.project));
  if (was && /\b(similar|others? like|more like|like (this|that|it)|same kind|same type)\b/.test(q) && !top?.t.project) {
    const near = PROJECTS.filter((p) => p !== was && !p.id.startsWith(was.id))
      .map((p) => ({ p, n: p.project!.tags.filter((x) => was.project!.tags.includes(x)).length }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 3)
      .map((x) => x.p);
    return { text: `Closest to ${was.name}: ${join(near)}.`, next: near.map((p) => `Tell me about ${p.name}`) };
  }

  const list = listOf(q);
  if (list) return { text: list, next: ["Tell me about CPGRAMS", "Show me his best work"] };

  /* someone else's cricket, somebody's dinner: a bridge beats a weak match
     unless the question is plainly about him */
  if (bridge && (!top || (!aboutHim && !top.t.project && top.score < 5))) {
    m.topic = bridge.topic ?? m.topic;
    const t = TOPICS.find((x) => x.id === bridge.topic);
    let text = pick(m, `bridge:${bridge.id}`, him ? bridge.say.slice(-1) : bridge.say);
    /* "does he drink coffee?": own up, then keep the part that's true */
    if (him) text = `He hasn't told me that, so I won't guess. ${text.slice(text.indexOf(". ") + 2)}`;
    return { text, next: t?.next };
  }

  if (top) {
    /* "what tools did he use for CPGRAMS": the project wins, tools is the angle */
    const named = ranked.find((r) => r.t.project && r.score >= top.score * 0.45);
    const t = (named ?? top).t;
    /* the word that named the topic isn't also a question about it */
    const own = new Set<Ask>();
    if (["tools", "code"].includes(t.id)) own.add("tools");
    if (["leadership", "teamwork"].includes(t.id)) own.add("team");
    if (["process", "journey", "contact", "location", "years", "count", "site", "advice", "rates", "resume"].includes(t.id)) own.add("how");
    if (["whyhire"].includes(t.id)) own.add("why");
    /* "explain CPGRAMS" wants the whole of it, not one more detail */
    if (/\b(explain|understand)\b/.test(q)) own.add("more");
    /* "what did he do at KPMG?" wants the story, not a job title */
    if (!/\b(role|responsib|contribut|part)/.test(q)) own.add("role");
    if (["years", "journey"].includes(t.id)) own.add("when");
    if (["best", "count", "hire", "weakness"].includes(t.id)) (["challenge", "result", "role"] as const).forEach((x) => own.add(x));
    if (["skills", "experience"].includes(t.id)) (["how", "role", "challenge"] as const).forEach((x) => own.add(x));
    return { text: answer(t, wants.filter((w) => !own.has(w)), m, false), next: t.next };
  }

  if (!last && /^(tell me|show me|say)? ?(something )?more\b/.test(q)) {
    const about = TOPICS.find((t) => t.id === "about")!;
    return { text: answer(about, ["more"], m, false), next: about.next };
  }
  if (last && POINTS_BACK.test(q) && words <= 6) return { text: answer(last, ["more"], m, true), next: last.next };

  if (aboutHim) {
    return {
      text: pick(m, "unknown", [
        `I don't know that one, and I'd rather not guess about him. He'll answer if you ask: ${EMAIL}.`,
        `He hasn't told me that. Ask him at ${EMAIL}, or try me on his work, how he started or what he plays.`,
      ]),
      next: DEFAULT_NEXT,
    };
  }

  /* nothing at all to go on */
  if (!/[aeiouy]/.test(plain.replace(/[^a-z]/g, "")) || /^[a-z]*[bcdfghjklmnpqrstvwxz]{5}[a-z]*$/.test(plain) || (words === 1 && plain.length < 3)) {
    return { text: "I didn't catch that. You could ask what he's made, how he started or whether he's free.", next: DEFAULT_NEXT };
  }
  const x = subject(plain);
  /* start somewhere different for each question, then go round */
  m.used.land = (m.used.land ?? plain.length) + 1;
  const land = LANDINGS[m.used.land % LANDINGS.length];
  m.topic = land.topic;
  const open = x ? pick(m, "open", OPENERS.map((f) => f(x))) : "That's not one I can answer.";
  return { text: `${open[0].toUpperCase()}${open.slice(1)} ${land.text}`, next: TOPICS.find((t) => t.id === land.topic)?.next };
}

/** split "who is he? and does he code" into its questions */
function split(raw: string) {
  const bits = raw
    .split(/[?!;\n]+|\.(?=\s|$)|,?\s+(?:and|also|plus|aur)\s+(?=(?:what|whats|how|where|when|who|why|is|does|do|did|can|which|will|has|tell)\b)/i)
    .map((s) => s.trim())
    .filter((s) => /[a-z0-9]/i.test(s));
  return bits.length ? bits : [raw];
}

export function reply(question: string, memory: Memory = newMemory(), now = new Date()): Reply {
  const m: Memory = { topic: memory.topic, project: memory.project, used: { ...memory.used }, asked: [...memory.asked, tidy(question)], name: memory.name };
  const parts = split(question.slice(0, 600));
  const said: string[] = [];
  let next: string[] | undefined;
  for (const p of parts) {
    if (said.length === 3) break;
    const r = one(p, m, now, parts.length === 1);
    if (r && !said.includes(r.text)) {
      said.push(r.text);
      next = r.next ?? next;
    }
  }
  if (!said.length) said.push("Ask me anything about Aayush: what he's made, how he started, or whether he's free.");
  const fresh = [...(next ?? []), ...DEFAULT_NEXT].filter((n, i, l) => l.indexOf(n) === i && !m.asked.includes(tidy(n)));
  return { text: said.join("\n\n"), next: fresh.slice(0, 3), memory: m };
}
