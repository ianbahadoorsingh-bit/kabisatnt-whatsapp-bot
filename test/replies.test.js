// Runs without contacting WhatsApp or the AI: both are replaced with fakes.
const test = require("node:test");
const assert = require("node:assert");
const Module = require("node:module");
const { execFileSync } = require("node:child_process");
const path = require("node:path");

process.env.WHATSAPP_TOKEN = "test";
process.env.WHATSAPP_PHONE_NUMBER_ID = "1";
delete process.env.BOT_MODE;
process.env.DASHBOARD_PASSWORD = "pw";

const sent = [];
let ai = async () => ({ content: [{ type: "thinking", thinking: "x" }, { type: "text", text: "AI reply" }] });
const aiCalls = [];
const realLoad = Module._load;
Module._load = function (id, ...rest) {
  if (id === "axios") return { post: async (url, body) => { sent.push(body); return { data: {} }; }, get: async (url) => (/graph/.test(url) ? { data: { url: "https://media.test/f", mime_type: "image/jpeg" } } : { data: Buffer.from("JPG") }) };
  if (id === "@anthropic-ai/sdk") return class { constructor() { this.messages = { create: async (a) => { aiCalls.push(JSON.parse(JSON.stringify(a))); return ai(a); } }; } };
  return realLoad.call(this, id, ...rest);
};
const bot = require("../index.js");
const { REPLIES, createRouter, detectTopic } = require("../sunswitch.js");

// The version live on Railway today (commit 9e35256), for comparison
function liveVersion() {
  const src = execFileSync("git", ["show", "9e35256:index.js"], { cwd: path.join(__dirname, ".."), encoding: "utf8" })
    // Rent changed on 23 Dec 2026; everything else must still match
    .replace("US$4,000 per month furnished, or US$3,500 per month unfurnished", () => "US$3,800 per month furnished, or US$3,000 per month unfurnished")
    .replace("Furnished: *US$4,000/month*", () => "Furnished: *US$3,800/month*").replace("Unfurnished: *US$3,500/month*", () => "Unfurnished: *US$3,000/month*")
    .replace(/app\.listen\(PORT[\s\S]*$/, "module.exports={q:handleAtlanticQuickCommand,m:handleMarketQuickCommand,SYSTEM_PROMPT,VOICE_ADDENDUM};");
  const m = new Module(path.join(__dirname, "..", "live.js"));
  m.filename = path.join(__dirname, "..", "live.js");
  m.paths = Module._nodeModulePaths(path.join(__dirname, ".."));
  m._compile(src, m.filename);
  return m.exports;
}
const live = liveVersion();
const route = (msgs) => { const r = createRouter({ atlanticReply: bot.handleAtlanticQuickCommand }); return msgs.map((m) => r("1", m)); };
const one = (m) => route([m])[0];

const ATLANTIC_COMMANDS = ["townhouse", "townhouses", "atlantic villas", "guyana", "photos", "photo", "pictures", "pics", "website", "fotos", "viewing", "view", "visit", "tour", "book", "appointment", "rent", "rental", "rentals", "for rent", "alquilar", "alquiler", "Rent!", "VIEWING"];
const GENERIC = ["hi", "hello", "hey", "good morning", "good afternoon", "good evening", "start", "info", "details", "hola", "buenas", "buenos dias", "buenos días", "buenas tardes", "buenas noches", "español", "espanol", "spanish", "help", "menu", "ayuda"];

test("Atlantic replies, prompt and voice text are the same as the live version", () => {
  for (const m of [...ATLANTIC_COMMANDS, ...GENERIC, "buy", "how much"]) assert.strictEqual(bot.handleAtlanticQuickCommand(m), live.q(m), m);
  for (const m of [...GENERIC, "post", "vip", "buy", "publicar"]) assert.strictEqual(bot.handleMarketQuickCommand(m), live.m(m), m);
  assert.strictEqual(bot.SYSTEM_PROMPT, live.SYSTEM_PROMPT);
  assert.strictEqual(bot.VOICE_ADDENDUM, live.VOICE_ADDENDUM);
});
test("Atlantic commands sent cold get the live reply", () => {
  for (const m of ATLANTIC_COMMANDS) assert.deepStrictEqual([one(m).topic, one(m).reply], ["atlantic", live.q(m)], m);
});
test("inside an Atlantic chat every command gets the live reply", () => {
  for (const m of [...ATLANTIC_COMMANDS, ...GENERIC, "buy", "how much is it"]) {
    const r = route(["Atlantic Villas", m])[1];
    assert.deepStrictEqual([r.topic, r.reply], ["atlantic", live.q(m)], m);
  }
});
test("Atlantic questions go to the Atlantic AI", () => {
  for (const m of ["buy", "I want to invest in Guyana", "How many bedrooms?", "Is it furnished?", "I saw the ad for the townhouses", "Does the townhouse have AC?"])
    assert.deepStrictEqual([one(m).topic, one(m).reply], ["atlantic", null], m);
});
test("website texts reach the right SunSwitch reply", () => {
  const cases = {
    "Hi SunSwitch, I'd like a quote.": "quote",
    "Hi SunSwitch, I'd like a quote for home solar systems.": "quote",
    "Hi SunSwitch, I'd like a quote for battery storage.": "quote",
    "Hi SunSwitch, I'd like a quote for gas clothes dryers.": "quote",
    "Hi SunSwitch, I'd like a quote.\nMy bill: about 4000 kWh per two months\nPlan: solar\nEstimated saving: TT$900": "quoteWithBill",
    "Hi SunSwitch, I'd like a quote for a propane water heater.": "quoteHeater",
    "Hi SunSwitch, I'd like a quote for a propane water heater.\nMy bill: about 4000 units every two months. People at home: 4. Estimated saving: TT$930": "quoteWithBill",
    "Hi, I checked my T&TEC bill on 868Market and I'd like a free solar quote.": "quote",
    "Hi, I used the 868Market bill checker and I'd like a quote to cut my light bill.": "quote",
    "Hi, I used the 868Market bill checker and I'd like help cutting my light bill.": "quote",
    "Hi SunSwitch, I saw you on 868Market and I'd like a free quote.": "quote",
    "I saw you on 868Market and I'd like a free quote": "quote",
  };
  for (const [m, i] of Object.entries(cases)) assert.deepStrictEqual([one(m).topic, one(m).intent, one(m).reply], ["sunswitch", i, REPLIES[i]], m);
});
test("typed SunSwitch questions", () => {
  const cases = {
    "How much is a solar system?": "price", "price of water heater": "price", "my light bill is too high": "bill",
    "what is the surcharge": "bill", "how much will my T&TEC bill be": "bill", "Do you have propane heaters?": "heater",
    "solar panels": "solar", "batteries for power outage": "solar", "solar AC 18000 BTU": "ac", "gas dryer": "dryer",
    "do you have a gas fitter": "gas", "I smell gas in my kitchen": "danger", "my gas is leaking": "danger",
    "energía solar para mi casa, quiero paneles": "es", "I want to buy a water heater": "heater",
  };
  for (const [m, i] of Object.entries(cases)) assert.deepStrictEqual([one(m).topic, one(m).intent], ["sunswitch", i], m);
});
test("menu words work inside SunSwitch", () => {
  for (const [m, i] of Object.entries({ bill: "bill", heater: "heater", solar: "solar", ac: "ac", products: "products", quote: "quote", person: "person", photos: "products", hi: "welcome", thanks: "thanks", "[Customer sent an image]": "photo", "[Customer sent a voice message]": "voice" }))
    assert.strictEqual(route(["sunswitch", m])[1].intent, i, m);
});
test("unclear messages are asked once, then 1, 2 or 3", () => {
  for (const m of [...GENERIC, "Afternoon", "I wanted cigarettes"]) assert.strictEqual(one(m).intent, "which", m);
  assert.strictEqual(one("hola").reply, REPLIES.whichEs);
  assert.strictEqual(route(["hi", "1"])[1].reply, REPLIES.welcome);
  assert.strictEqual(route(["hi", "2"])[1].reply, live.q("hi"));
  assert.strictEqual(route(["hi", "3"])[1].reply, REPLIES.other);
  assert.strictEqual(route(["hi", "3", "need 2 cases"])[2].silent, true);
  assert.strictEqual(route(["hi", "I wanted cigarettes"])[1].intent, "received");
  assert.strictEqual(route(["hi", "solar"])[1].intent, "solar");
  assert.strictEqual(one("1").intent, "which");
});
test("customers can switch between the two, and the topic lapses after a day", () => {
  const r = route(["solar", "tell me about Atlantic Villas", "solar again"]);
  assert.deepStrictEqual(r.map((x) => x.topic), ["sunswitch", "atlantic", "sunswitch"]);
  let t = 0; const rt = createRouter({ atlanticReply: () => null, now: () => t });
  rt("1", "solar"); t = 25 * 3600e3; assert.strictEqual(rt("1", "hi").intent, "which");
  assert.strictEqual(detectTopic("sunswitch or atlantic villas?"), null);
});
test("replies fit in one WhatsApp message and quote no product price", () => {
  for (const [k, v] of Object.entries(REPLIES)) { assert.ok(v.length < 1500, k); assert.ok(!/globalappsai/.test(v), k); }
});

test("through the real webhook", async (t) => {
  const server = bot.app.listen(0); t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/webhook`;
  const hit = async (from, msg) => {
    const n = sent.length;
    await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ object: "whatsapp_business_account", entry: [{ changes: [{ value: { contacts: [{ profile: { name: "T" } }], messages: [{ from, ...msg }] } }] }] }) });
    await new Promise((r) => setTimeout(r, 60));
    return sent.slice(n).map((b) => b.text.body);
  };
  const text = (b) => ({ type: "text", text: { body: b } });
  assert.deepStrictEqual(await hit("a", text("Hi SunSwitch, I'd like a quote.")), [REPLIES.quote]);
  assert.deepStrictEqual(await hit("a", { type: "image", image: { id: "123" } }), [REPLIES.photo]);
  assert.deepStrictEqual(await hit("a", text("Chaguanas, 3 and 2")), ["AI reply"]);
  assert.match(aiCalls.at(-1).system, /SunSwitch/); assert.strictEqual(aiCalls.at(-1).messages[0].role, "user");
  assert.strictEqual(aiCalls.at(-1).model, "claude-sonnet-5-6");
  assert.deepStrictEqual(await hit("b", text("I want to invest in Guyana")), ["AI reply"]);
  assert.strictEqual(aiCalls.at(-1).system, live.SYSTEM_PROMPT);
  ai = async () => { throw new Error("credit balance is too low"); };
  assert.deepStrictEqual(await hit("a", text("Arima now")), [REPLIES.received]);
  assert.match((await hit("b", text("Any units left in Guyana?")))[0], /trouble right now/);
  assert.deepStrictEqual(await hit("c", text("hi")), [REPLIES.which]);
  const base = url.replace("/webhook", ""), auth = { headers: { Authorization: "Basic " + Buffer.from("admin:pw").toString("base64") } };
  assert.strictEqual((await fetch(base + "/media/123")).status, 401);
  assert.strictEqual(await (await fetch(base + "/media/123", auth)).text(), "JPG");
  assert.strictEqual((await (await fetch(base + "/api/messages", auth)).json()).chats.find((c) => c.phone === "a").messages.find((m) => m.mediaId).mediaId, "123");
  assert.match(await (await fetch(base + "/dashboard", auth)).text(), /href="\/media\/'/);
  await hit("c", text("3"));
  assert.deepStrictEqual(await hit("c", text("two cases please")), []);
});

test("Kabisatt is option 3 and goes to a person", () => {
  assert.match(REPLIES.which, /3️⃣ \*Kabisatt\*/);
  for (const k of ["which", "whichEs", "other"]) assert.doesNotMatch(REPLIES[k], /vape|cigar|tobacco/i);
  for (const m of ["Hi KABISA! Good afternoon", "Kabisatt", "KABISATNT order"]) assert.strictEqual(route([m])[0].reply, REPLIES.other, m);
  const r = route(["hi", "3", "2 boxes please", "hi", "1"]);
  assert.strictEqual(r[1].reply, REPLIES.other);
  assert.strictEqual(r[2].silent, true);
  assert.strictEqual(r[3].intent, "which");
  assert.strictEqual(r[4].intent, "welcome");
});
