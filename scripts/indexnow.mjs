/*
  Tells Bing (and the other IndexNow search engines) which pages to fetch
  again. Google does not take part: use Search Console for that. Run it after a
  deploy that changed what the pages say:

    node scripts/indexnow.mjs            every page in the live sitemap
    node scripts/indexnow.mjs /hire      only these

  The key is public by design. It is served from /<key>.txt, which is how the
  search engine knows the request comes from whoever runs the site.
*/
const SITE = "https://aayushvisuals.com";
const KEY = "60f1ac645411ef0462c8a01009b0079f";

const only = process.argv.slice(2);
const xml = only.length ? "" : await (await fetch(`${SITE}/sitemap.xml`)).text();
const urlList = only.length ? only.map((p) => SITE + p) : [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);

const live = await fetch(`${SITE}/${KEY}.txt`);
if (!live.ok || (await live.text()).trim() !== KEY) {
  console.error("The key file is not live yet. Deploy first, then run this again.");
  process.exit(1);
}

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
});
console.log(`${res.status} ${res.statusText}: ${urlList.length} pages sent`);
if (!res.ok) process.exit(1);
