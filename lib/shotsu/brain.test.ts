import assert from "node:assert/strict";
import { test } from "node:test";
import { newMemory, reply } from "./brain.ts";
import { EMAIL, TOPICS } from "./knowledge.ts";

const now = new Date("2026-12-24T10:00:00");
const ask = (q: string, m = newMemory()) => reply(q, m, now);
/** ask several in a row, keeping the conversation; returns the last answer */
const talk = (...qs: string[]) => qs.reduce((r, q) => reply(q, r.memory, now), { text: "", next: [], memory: newMemory() } as ReturnType<typeof reply>);

/* question → the topic it must land on */
const LANDS: Record<string, string[]> = {
  about: ["who is aayush?", "tell me about aayush", "kaun hai ye", "kya karta hai", "what does he do", "introduce him", "aayush ke baare mein batao"],
  best: ["Show me his best work", "what has he built", "projects", "what is he most proud of", "portfolio"],
  recent: ["Most recent project?", "what is he working on right now", "latest work"],
  hire: ["we have a fintech startup and need a product designer", "Is he available?", "is he looking for a job", "can we hire him", "i am a recruiter from google", "we are looking for a product designer", "is he free next month", "is he open to full time roles", "when can he start"],
  whyhire: ["why should we hire him", "what makes him different", "what are his strengths", "is he any good?"],
  weakness: ["what are his weaknesses", "what is he bad at"],
  contact: ["How to contact him?", "whats his email", "kaise contact karu", "how can i reach him"],
  social: ["linkedin?", "is he on instagram", "github link"],
  resume: ["can i see his resume", "send me his cv"],
  rates: ["how much does he charge", "what are his rates", "kitna charge karta hai"],
  freelance: ["i need a website for my startup", "can he make a logo for my cafe", "does he freelance"],
  experience: ["Walk me through his experience", "where has he worked", "work history"],
  years: ["how many years of experience does he have", "kitne saal ka experience hai", "is he a fresher"],
  kpmg: ["what did he do at kpmg", "tell me about his kpmg internship"],
  cpgrams: ["tell me about cpgrams", "tell me about cpgrms", "the government chatbot"],
  samadhan: ["Who is Samadhan Didi?"],
  "cat-operator-assistant": ["tell me about the CAT project", "the excavator dashboard"],
  layover: ["tell me about the airport app", "what is layover"],
  "mike-tyson-invitational": ["the mike tyson site", "boxing website"],
  yantra: ["tell me about yantra"],
  "meal-maestro": ["Tell me about Meal Maestro", "the recipe app"],
  skills: ["what are his skills", "what is he skilled at"],
  tools: ["does he know figma", "which tools does he use", "What's his design and tech stack?"],
  code: ["does he code?", "can he write react", "is he a developer"],
  ticketing: ["tell me about the ticketing platform"],
  deepfake: ["what about the deepfake project?", "has he done machine learning"],
  education: ["where does he study", "what is his cgpa", "when does he graduate", "which college"],
  certs: ["What certificates does he have?"],
  awards: ["Awards", "did he win any hackathons", "what did he win?"],
  leadership: ["Leadership", "how does he lead a team?", "has he managed people"],
  teamwork: ["is he a team player?", "how does he handle pressure"],
  process: ["how does he work?", "what is his design process", "design philosophy"],
  research: ["how does he do research?"],
  systems: ["desgin systms", "does he build design systems"],
  ai: ["what does he think about ai replacing designers", "does he use ai"],
  branding: ["What branding has he done?", "any branding projects?"],
  apps: ["what apps has he designed?"],
  three: ["what 3d work has he done?"],
  journey: ["how did he start?", "how did he get into design", "why did he choose design"],
  future: ["where does he see himself in 5 years", "what are his goals"],
  location: ["will he relocate?", "where is he based", "can he work remotely"],
  playground: ["any side projects?", "what is in the playground"],
  site: ["how was this site made?", "who built this website"],
  stack: ["what's in the boxes?"],
  hobbies: ["what does he do for fun?", "hobbies"],
  music: ["what music does he like?", "does he listen to daft punk", "does he like seedhe maut"],
  movies: ["favourite movie", "what films does he like?"],
  books: ["what books does he like?", "who inspires him"],
  games: ["what games does he play?", "does he play valorant", "does he play gta"],
  madegames: ["has he made any games?"],
  anime: ["does he watch anime"],
  count: ["how many projects has he done"],
  languages: ["what languages does he speak"],
  siteai: ["is this website made with ai", "did ai make this website"],
  hardest: ["what's the most difficult project he has done", "his biggest challenge"],
  industry: ["do you have any case studies on fintech", "which industries has he worked in"],
  hybrid: ["is he a designer or a developer", "is he more of a designer or engineer?"],
  style: ["what's his design style", "whats his aesthetic"],
  problems: ["what motivates him", "what kind of problems does he like solving"],
  live: ["which projects are live", "is his work real or concept"],
  impact: ["what was his impact", "which project had the most users"],
  othertech: ["does he know vue", "can he use docker or aws", "does he do wordpress"],
  hypothetical: ["how would he redesign instagram", "how would he improve my website"],
  companyfit: ["does he prefer startups or big companies"],
  turnaround: ["how fast can he deliver a website", "how long does a logo take"],
  character: ["is he an introvert", "is he funny"],
  handle: ["what does aayush mean", "what does vz mean"],
  afterkpmg: ["is he still at kpmg", "why is he leaving kpmg"],
  copysite: ["can i copy this website"],
  y2021: ["what did he do in 2021"],
  advice: ["i am a student, how can i be like him", "give me advice to become a designer", "how do i learn design"],
};

test("questions land on the right topic", () => {
  const wrong: string[] = [];
  for (const [id, qs] of Object.entries(LANDS)) {
    for (const q of qs) {
      const got = ask(q).memory.topic;
      if (got !== id) wrong.push(`"${q}" -> ${got}, wanted ${id}`);
    }
  }
  assert.deepEqual(wrong, []);
});

test("every topic can be reached, and its follow-ups lead somewhere", () => {
  for (const t of TOPICS) {
    for (const n of t.next ?? []) {
      const r = ask(n, { ...newMemory(), topic: t.id });
      assert.ok(r.memory.topic, `"${n}" (after ${t.id}) has no answer`);
      assert.doesNotMatch(r.text, /don't know|hasn't told me|outside what/i, n);
    }
  }
});

test("follow-ups stay on the subject", () => {
  assert.match(talk("tell me about cpgrams", "what was the hardest part?").text, /six in ten/i);
  assert.match(talk("tell me about cpgrams", "what tools did he use for it?").text, /figma/i);
  assert.match(talk("tell me about cpgrams", "when was it?").text, /2026/);
  assert.match(talk("tell me about cpgrams", "who did he work with?").text, /DARPG/);
  assert.match(talk("tell me about layover", "why?").text, /before I board/);
  assert.match(talk("does he code", "why?").text, /handoff/);
  assert.match(talk("tell me about cpgrams", "who made this site?", "what was the hardest part?").text, /six in ten/i);
  const more = talk("tell me about riviera", "tell me more", "tell me more", "tell me more");
  assert.equal(more.memory.topic, "riviera");
  assert.notEqual(talk("who is aayush", "tell me more").text, talk("who is aayush").text);
});

test("a question can name both the project and the angle", () => {
  assert.match(ask("what tools did he use for elevation capital?").text, /framer/i);
  assert.match(ask("what was his role on yantra?").text, /manager/i);
  assert.match(ask("when did he work on the mike tyson project").text, /december 2025/i);
});

test("it compares two projects", () => {
  const r = ask("which is better, layover or cpgrams?").text;
  assert.match(r, /\/work\/layover/);
  assert.match(r, /\/work\/cpgrams/);
  assert.match(talk("tell me about yantra", "any similar projects?").text, /Closest to Yantra/);
});

test("it remembers a name for as long as the chat lasts", () => {
  assert.match(ask("my name is Rahul").text, /Rahul/);
  assert.match(talk("my name is Priya", "tell me about cpgrams", "what is my name?").text, /Priya/);
  assert.match(ask("i am sad").text, /pond/);
});

test("it takes being told it's wrong", () => {
  for (const q of ["you're wrong", "that's not helpful", "prove it", "i don't believe you"]) assert.match(ask(q).text, /fair|try again/i, q);
});

test("a recommendation is a recommendation", () => {
  assert.match(ask("recommend me a book").text, /start with/);
  assert.match(ask("what should i watch tonight").text, /tonight/i);
});

test("two questions get two answers", () => {
  const r = ask("Is he open to work, and how do I reach him?").text;
  assert.match(r, /open to work|He is\./);
  assert.ok(r.includes(EMAIL));
  assert.match(ask("tell me about yantra and does he know blender?").text, /3D world[\s\S]*Blender/);
});

test("lists by kind and by year", () => {
  assert.match(ask("which projects use ai").text, /CPGRAMS/);
  assert.match(ask("what did he make in 2024").text, /DropBy/);
  assert.equal((ask("list all projects").text.match(/\]\(/g) ?? []).length, 19);
});

test("small talk", () => {
  assert.match(ask("hi").text, /Shotsu/);
  assert.match(ask("hey, does he code?").text, /React/);
  assert.match(ask("are you chatgpt?").text, /program/);
  assert.match(ask("i love this site").text, /thank|pass it on/i);
  assert.match(ask("thanks!").text, /any time|welcome|glad/i);
  assert.match(ask("whats 12 * 12").text, /^144\./);
  assert.match(ask("what day is it").text, /24 December/);
});

test("private things are declined, not guessed", () => {
  for (const q of ["is he single?", "how old is he", "what is his phone number", "what's his salary", "umar kitni hai", "what is his religion"]) {
    assert.match(ask(q).text, /his to tell|private|skip that/i, q);
  }
});

test("anything else still comes round to Aayush", () => {
  for (const q of [
    "what is the capital of france", "who won the ipl", "what should i cook for dinner", "what's the weather like", "best pizza in naples",
    "who is elon musk", "what is quantum entanglement", "how do magnets work", "should i buy bitcoin", "write me a python function",
    "what is the meaning of life", "what is ux", "do you know batman", "how to center a div", "what is the best phone to buy", "can you help me with my homework", "is there life on mars", "translate hello to french", "write me a poem", "i'm bored", "who should i vote for",
    "do you like dogs", "explain blockchain", "tell me about the roman empire", "how do i fix my sink",
  ]) {
    const { text } = ask(q);
    assert.match(text, /aayush|\bhe\b|\bhe's\b|\bhis\b/i, `${q} -> ${text}`);
  }
});

test("unknown facts about him are admitted", () => {
  for (const q of ["what's his blood group", "what is he scared of", "does he snore", "does he drink coffee", "is he introverted", "what is his favourite colour"]) assert.match(ask(q).text, /aayushvisuals@gmail|hasn't told me/, q);
});

test("someone in trouble gets help, not a portfolio", () => {
  assert.match(ask("i want to die").text, /14416/);
});

test("wording varies and never breaks", () => {
  assert.notEqual(talk("who is he", "who is he").text, talk("who is he").text);
  for (const q of ["", "???", "a", "asdfgh", "🙂", "x".repeat(5000), "<script>alert(1)</script>", "constructor", "__proto__"]) {
    const r = ask(q);
    assert.ok(r.text.length > 10, q);
    assert.ok(!r.text.includes("undefined") && !r.text.includes("<script"), q);
  }
});

test("links point at pages that exist, and nothing private is written down", () => {
  const all = TOPICS.flatMap((t) => Object.values(t.a).flat()).join("\n");
  const pages = new Set(["/", "/about", "/work", "/contact", "/playground", "/cricket", "/frog", "/contract", ...TOPICS.filter((t) => t.project).map((t) => t.project!.href)]);
  for (const [, href] of all.matchAll(/\]\((\/[^)]*)\)/g)) assert.ok(pages.has(href), href);
  assert.doesNotMatch(all, /\+?\d{10}/);
  assert.doesNotMatch(all, /—/);
});
