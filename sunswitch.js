// SunSwitch (solar, batteries, water heaters, ACs) replies and topic routing.
// The number is shared with Atlantic Villas, so every message is first given a topic.
// Replies here are fixed text: they work even when the AI is unavailable.

const LINKS = { site: "868markettt.com", bill: "868markettt.com/bill" };

// ---------- Topic routing ----------
const ATLANTIC_BRAND = /\b(atlantic|villas?|town\s?houses?|better hope)\b/i;
const ATLANTIC_WORDS = /\b(guyana|demerara|georgetown|ogle|pickleball|airbnb|viewing|mortgage|furnished|unfurnished|bedrooms?|lease)\b/i;
// Everyday words that mean the villas only when nothing in the message is about SunSwitch
const ATLANTIC_WEAK = /\b(rent|rentals?|buy|buying|invest|investment|property|house for sale|photos?|pictures|pics|view|visit|tour|book|appointment|website|fotos|alquilar|alquiler|comprar|invertir)\b/i;

const SUN_BRAND = /\bsun\s?switch\b/i;
const SUN_WORDS = /\b(solar|solares|batter(y|ies)|bater[ií]as?|inverters?|panels?|paneles|(water|gas|tankless) heaters?|heaters?|hot water|calentador(es)?|propane|propano|tankless|lpg|air ?con(ditioner|ditioning|ditioners)?|a\/c|acs?|btu|t\s?(&|and|n)\s?tec|ttec|light bill|electric(ity)? bill|current bill|bill checker|kwh|surcharge|(gas|clothes) dryers?|dryers?|gas (fitter|fitting|line|leak|smell)s?|net metering|868\s?market bill)\b/i;
// Kabisatt sales go to a person. WhatsApp bars promoting tobacco products, so no reply names them.
const KABISATT_BRAND = /\bkabisa(t+|tnt)?\b/i;
const GAS_DANGER = /(smell(ing|s)?\s+(of\s+)?(the\s+)?(gas|propane)|(gas|propane)\s+(smell|leak|is leaking)|leaking\s+(gas|propane)|carbon monoxide|olor a gas|fuga de gas)/i;

function detectTopic(text) {
  const t = String(text || "");
  const aBrand = ATLANTIC_BRAND.test(t);
  const sBrand = SUN_BRAND.test(t);
  if (aBrand !== sBrand) return aBrand ? "atlantic" : "sunswitch";
  if (aBrand && sBrand) return null;
  if (KABISATT_BRAND.test(t)) return "other";
  const a = ATLANTIC_WORDS.test(t);
  const s = SUN_WORDS.test(t) || (/868\s?market/i.test(t) && /\b(quote|bill)\b/i.test(t));
  if (a && s) return null;
  if (s) return "sunswitch";
  if (a || ATLANTIC_WEAK.test(t)) return "atlantic";
  return null;
}

// ---------- Reply texts ----------
const ASK_DETAILS =
  `1️⃣ A photo of your latest T&TEC bill (or the units used)\n2️⃣ Your area\n3️⃣ How many ACs you have\n4️⃣ How many bathrooms`;

const REPLIES = {
  which:
    `👋 Hi, thanks for messaging us! Which one can we help you with?\n\n1️⃣ *SunSwitch* – solar, batteries, water heaters, ACs and cutting your light bill\n2️⃣ *Atlantic Villas* – townhouses in Guyana\n3️⃣ *Kabisatt* – sales and orders\n\nReply *1*, *2* or *3*, or just type what you need.`,
  whichEs:
    `👋 ¡Hola, gracias por escribirnos! ¿En qué le podemos ayudar?\n\n1️⃣ *SunSwitch* – energía solar, baterías, calentadores de agua y aires acondicionados\n2️⃣ *Atlantic Villas* – townhouses en Guyana\n3️⃣ *Kabisatt* – ventas y pedidos\n\nResponda *1*, *2* o *3*, o escriba lo que necesita.`,
  other:
    `👋 Thanks for contacting *Kabisatt*!\n\nPlease send your name, your area and what you need, and a member of our team will reply to you here. 🙌`,
  welcome:
    `☀️ Hi! Thanks for contacting *SunSwitch*, Trinidad & Tobago.\n\nWe help homes cut their light bill with solar, batteries, propane and solar water heaters, and solar ACs.\n\nReply:\n📄 *bill* – what the January surcharge means for you\n🔥 *heater* – propane water heaters\n☀️ *solar* – solar and batteries\n❄️ *ac* – solar and inverter ACs\n🛠 *products* – everything we do\n📝 *quote* – free quote\n🙋 *person* – talk to someone\n\n🌐 See more: *${LINKS.site}*`,
  bill:
    `📄 *The T&TEC surcharge from 1 January 2027*\n\nIt is added to each two-month bill, by units used:\n• First 2,000 units: no surcharge\n• Next 700: $0.85 a unit\n• Next 300: $1.00 a unit\n• Next 500: $1.20 a unit\n• Next 2,500: $1.40 a unit\n• Above 6,000: $1.70 a unit\n\n*Example, 4,000 units:* about TT$1,589 without the surcharge, about *TT$3,784* with it.\n\n🧮 Check your own bill: *${LINKS.bill}*\n\nWant help bringing it down? Reply *quote*.`,
  heater:
    `🔥 *Propane tankless water heaters*\n\n*Example:* a family of four in a home using 4,000 units every two months, at the January 2027 rates:\n• Electric hot water: about TT$1,070 a bill\n• Propane: about TT$138 a bill\n\nThat is before the cost of the heater and installation. Homes under 2,000 units save much less, about TT$100 a bill.\n\n🛡 A gas fitter must do the installation. Indoor heaters must be vented to the outside, outdoor models stay outdoors, and cylinders stay outside and upright.\n\nWe also do solar water heaters. For a free quote, reply *quote*.\n🌐 ${LINKS.site}`,
  solar:
    `☀️ *Solar and batteries*\n\n• Home solar systems from 5 kW to 20 kW (120/240V)\n• Battery storage\n• Installed by licensed electricians\n\nThe right size depends on your bill and what you run, so we quote each home.\n\n🧮 Start with your bill: *${LINKS.bill}*\n📝 For a free quote, reply *quote*.`,
  ac:
    `❄️ *Air conditioning*\n\n• Solar hybrid ACs, 12,000 to 36,000 BTU\n• Inverter AC upgrades for older units\n\nTell us how many ACs you have and the room sizes, and we'll quote you.\n\n📝 For a free quote, reply *quote*.\n🌐 ${LINKS.site}`,
  products:
    `🛠 *What SunSwitch does*\n\n☀️ Home solar systems, 5 to 20 kW\n🔋 Battery storage\n🔥 Propane tankless water heaters\n🌞 Solar water heaters\n❄️ Solar hybrid ACs and inverter AC upgrades\n👕 Gas clothes dryers\n🔧 Gas fittings and changeovers\n\nInstalled by licensed electricians and gas fitters.\n\n🌐 See more: *${LINKS.site}*\n📝 For a free quote, reply *quote*.`,
  dryer:
    `👕 *Gas clothes dryers*\n\nWe supply gas dryers and do the gas fittings and changeover. A gas fitter must do the connection, and the dryer must be vented to the outside.\n\n📝 For a free quote, reply *quote*.\n🌐 ${LINKS.site}`,
  gas:
    `🛡 *Gas safety*\n\n• A gas fitter must do every gas connection. Please don't do it yourself.\n• Indoor gas heaters must be vented to the outside.\n• Outdoor models stay outdoors.\n• Keep cylinders outside and upright.\n\nTo have a gas fitter look at your home, reply *quote*.`,
  danger:
    `⚠️ *If you smell gas or think there is a leak:*\n\n1. Don't light anything, and don't touch any switches.\n2. Get everyone outside.\n3. Close the cylinder valve only if you can reach it safely.\n4. From outside, call the Fire Service at *990*.\n\nIf anyone feels dizzy, sick or has a headache, get them into fresh air and call an ambulance at *811*.\n\nDon't use the gas again until a gas fitter has checked it.`,
  price:
    `💬 We don't give one price for everyone, because it depends on your home. The quote is free.\n\nPlease send:\n${ASK_DETAILS}\n\nA member of our team will reply to you here.`,
  quote:
    `📝 *Your free SunSwitch quote*\n\nPlease send:\n${ASK_DETAILS}\n\nA member of our team will reply to you here with your quote.\n🧮 No bill handy? Check it at *${LINKS.bill}*`,
  quoteHeater:
    `📝 *Your free water heater quote*\n\nPlease send:\n1️⃣ A photo of your latest T&TEC bill (or the units used)\n2️⃣ Your area\n3️⃣ How many bathrooms\n4️⃣ How many people at home\n\nA gas fitter does the installation. A member of our team will reply to you here with your quote.`,
  quoteWithBill:
    `📝 Thanks, we have your bill details. To finish your free quote, please send:\n\n1️⃣ Your area\n2️⃣ How many ACs you have\n3️⃣ How many bathrooms\n4️⃣ A photo of your T&TEC bill, if you have it\n\nA member of our team will reply to you here.`,
  photo:
    `📷 Thanks, we got your photo. If you haven't sent them yet, please also send:\n\n1️⃣ Your area\n2️⃣ How many ACs you have\n3️⃣ How many bathrooms\n\nA member of our team will look at it and reply to you here.`,
  person:
    `🙋 Sure. Please send your name, your area and what you need, and a member of our team will reply to you here.\n\n📧 You can also email globalsalestt@gmail.com`,
  voice:
    `🎤 Thanks for the voice note. A member of our team will listen and reply. If you can, please also type your question so we can help you faster.`,
  thanks: `You're welcome! ☀️ If you'd like a free quote, just reply *quote*.`,
  received:
    `Thanks, we got that. A member of our team will read it and reply to you here. 🙌\n\nMeanwhile, you can check your light bill at *${LINKS.bill}*`,
  es:
    `☀️ ¡Hola! Gracias por contactar a *SunSwitch*, Trinidad y Tobago.\n\nOfrecemos sistemas solares, baterías, calentadores de agua a propano y solares, y aires acondicionados solares.\n\nPara una cotización gratis, envíe:\n1️⃣ Una foto de su factura de T&TEC\n2️⃣ Su zona\n3️⃣ Cuántos aires acondicionados tiene\n4️⃣ Cuántos baños\n\nUna persona del equipo le responderá aquí.\n🌐 ${LINKS.site}`,
};

// ---------- Matching inside the SunSwitch topic ----------
const GREETING = /^(hi+|hello|hey|good (morning|afternoon|evening|night)|morning|afternoon|evening|start|info|details|help|menu|sun\s?switch|hi sun\s?switch|hello sun\s?switch)$/;
const GREETING_ES = /^(hola|buenas|buenos d[ií]as|buenas tardes|buenas noches|espa[nñ]ol|spanish|ayuda)$/;
const SPANISH = /\b(hola|buenas|quiero|quisiera|necesito|cotizaci[oó]n|calentador(es)?|paneles|solares|bater[ií]as?|factura|cu[aá]nto|precio|propano|espa[nñ]ol)\b/i;

function clean(text) {
  return String(text || "").toLowerCase().trim().replace(/[\s!.?,]+$/, "");
}

function isGreeting(text) {
  const c = clean(text);
  return GREETING.test(c) || GREETING_ES.test(c);
}

// Returns the key of the reply, or null when no fixed reply fits.
function sunswitchIntent(text) {
  const t = clean(text);
  if (t === "[customer sent an image]" || t === "[customer sent a document]") return "photo";
  if (t === "[customer sent a voice message]") return "voice";
  if (GREETING_ES.test(t) || SPANISH.test(t)) return "es";
  if (GREETING.test(t)) return "welcome";
  if (/^(thanks|thank you|thx|ok thanks|ok|okay|thanks a lot|thank you very much)$/.test(t)) return "thanks";

  const heater = /\b(heaters?|hot water|tankless|propane)\b/.test(t);
  if (/\b(quote|quotation|estimate)\b/.test(t) || /help cutting my light bill/.test(t)) {
    if (/my bill:|estimated saving:/.test(t)) return "quoteWithBill";
    return heater ? "quoteHeater" : "quote";
  }
  if (/\b(person|human|agent|someone|representative|call me|speak to|talk to)\b/.test(t)) return "person";
  if (/\b(price|prices|cost|costs|how much)\b/.test(t) && !/\b(bill|surcharge|units?|kwh)\b/.test(t)) return "price";
  if (/\bdryers?\b/.test(t)) return "dryer";
  if (/\b(safe|safety|vent|vented|venting|gas fitters?|gas fittings?|gas lines?)\b/.test(t)) return "gas";
  if (heater) return "heater";
  if (/\b(bill|surcharge|rates?|t\s?(&|and|n)\s?tec|ttec)\b/.test(t)) return "bill";
  if (/\b(acs?|a\/c|air ?con\w*|btu)\b/.test(t)) return "ac";
  if (/\b(solar|panels?|batter(y|ies)|inverters?)\b/.test(t)) return "solar";
  if (/\b(products?|services?|what do you (sell|do|offer)|photos?|pictures|website)\b/.test(t)) return "products";
  return null;
}

// ---------- Topic memory (per phone number) ----------
const TOPIC_TTL_MS = 24 * 60 * 60 * 1000;

function createRouter({ atlanticReply, now = Date.now }) {
  const state = new Map(); // phone -> { topic, asked, ts }

  // -> { topic, reply } ; reply null = let the AI answer; silent = send nothing
  return function route(phone, text) {
    for (const [k, v] of state) if (now() - v.ts > TOPIC_TTL_MS) state.delete(k);
    const cur = state.get(phone) || { topic: null, asked: false };
    const save = (topic, asked = false) => state.set(phone, { topic, asked, ts: now() });

    if (GAS_DANGER.test(text)) {
      save("sunswitch");
      return { topic: "sunswitch", intent: "danger", reply: REPLIES.danger };
    }

    const c = clean(text);
    const pick = cur.asked && c.match(/^(?:option\s*)?([123])(?:\ufe0f?\u20e3)?$/);
    if (pick) {
      if (pick[1] === "1") { save("sunswitch"); return { topic: "sunswitch", intent: "welcome", reply: REPLIES.welcome }; }
      if (pick[1] === "2") { save("atlantic"); return { topic: "atlantic", reply: atlanticReply("hi") }; }
      save("other");
      return { topic: "other", intent: "other", reply: REPLIES.other };
    }

    // Inside a SunSwitch chat, everyday words such as "photos" or "book" stay with SunSwitch.
    const weakOnly = !ATLANTIC_BRAND.test(text) && !ATLANTIC_WORDS.test(text);
    let topic = detectTopic(text);
    if (topic === "atlantic" && weakOnly && cur.topic === "sunswitch") topic = "sunswitch";
    topic = topic || cur.topic;

    if (topic === "sunswitch") {
      save("sunswitch");
      const intent = sunswitchIntent(text);
      return { topic, intent, reply: intent ? REPLIES[intent] : null };
    }
    if (topic === "atlantic") {
      save("atlantic");
      return { topic, reply: atlanticReply(text) };
    }
    if (topic === "other") {
      if (cur.topic !== "other") { save("other"); return { topic, intent: "other", reply: REPLIES.other }; }
      if (isGreeting(text)) { save(null, true); return { topic: null, intent: "which", reply: REPLIES.which }; }
      save("other");
      return { topic, silent: true, reply: null }; // a person takes over; the bot stays out
    }

    // No topic yet: ask once, then hand over.
    if (cur.asked && !isGreeting(text)) {
      save("other");
      return { topic: "other", intent: "received", reply: "Thanks, we got that. A member of our team will read it and reply to you here. 🙌" };
    }
    save(null, true);
    const es = GREETING_ES.test(c) || SPANISH.test(c);
    return { topic: null, intent: "which", reply: es ? REPLIES.whichEs : REPLIES.which };
  };
}

// ---------- AI instructions, for SunSwitch questions with no fixed reply ----------
const SUNSWITCH_PROMPT = `You are the WhatsApp assistant for *SunSwitch*, which helps homes in Trinidad & Tobago cut their light bill.

FACTS (only use these, never invent anything else):
- Products: home solar systems 5 to 20 kW (120/240V), battery storage, propane tankless water heaters, solar water heaters, solar hybrid ACs 12,000 to 36,000 BTU, gas clothes dryers, gas fittings and changeovers, inverter AC upgrades.
- Installed by licensed electricians and gas fitters.
- T&TEC surcharge from 1 January 2027, on each two-month bill: first 2,000 units none; next 700 $0.85; next 300 $1.00; next 500 $1.20; next 2,500 $1.40; above 6,000 $1.70 a unit.
- Example: 4,000 units is about TT$1,589 without the surcharge and about TT$3,784 with it.
- Hot water example, family of four in a home using 4,000 units, January 2027 rates: electric about TT$1,070 a bill, propane about TT$138, before the heater and installation. Homes under 2,000 units save only about TT$100 a bill.
- Website: ${LINKS.site}. Bill checker: ${LINKS.bill}. Email: globalsalestt@gmail.com.

RULES:
- Never give a price, discount, delivery time, warranty, brand, stock level or guaranteed saving. Say a team member will confirm and quote.
- For a quote, ask for a photo of the T&TEC bill, their area, number of ACs and number of bathrooms.
- Gas work is only for a gas fitter. Never explain how to connect, repair or convert gas. Indoor heaters must be vented to the outside, outdoor models stay outdoors, cylinders stay outside and upright. If they smell gas: no flames or switches, everyone outside, call the Fire Service at 990.
- Never explain how to do electrical work. That is for a licensed electrician.
- If you don't know, say a team member will reply here.

STYLE: WhatsApp, two to five short lines, *bold* for key facts, few emojis. Reply in Spanish if they write in Spanish, otherwise English. Only help with SunSwitch.`;

module.exports = { REPLIES, SUNSWITCH_PROMPT, detectTopic, sunswitchIntent, createRouter, LINKS };
