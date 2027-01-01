/* Who is only looking at a link to draw a preview of it? Every word on this list stands in the user agent of such an app, never in the one of a person's browser.
   iMessage says facebookexternalhit, Facebot and Twitterbot all at once, Signal says WhatsApp/2, Messages on Android just GoogleMessages (since January 2026), Google Classroom Google Web Preview. People inside Instagram, Snapchat, Facebook, Discord or TikTok are people: they come
   as "Instagram 312", "Snapchat/12", "FBAN/FBAV" and go on to the game. A phone called Cubot is a person too, so "bot" does not count after a u.
   vercel.json has the same list as PATTERN: every letter big and small, and free on both sides, so it does not matter how Vercel compares. tests/invite/unit.mjs watches that they stay the same. */
const WORDS = ["[^u]bot", "facebookexternalhit", "facebookcatalog", "meta-external", "whatsapp", "snap url preview", "skypeuripreview", "crawl", "spider", "preview service", "link preview", "linkpreview", "slack-imgproxy", "cardyb", "iframely", "embedly", "vkshare", "mastodon", "google-", "googleother", "googlemessages", "google web preview", "mediapartners", "cfnetwork", "okhttp", "dalvik", "curl", "python", "axios", "node-fetch", "go-http"];
export const isApp = ua => new RegExp(WORDS.join("|"), "i").test(String(ua || ""));
export const SOURCE = WORDS.join("|");
export const PATTERN = ".*(" + WORDS.map(w => w.replace(/[a-z]/g, c => "[" + c.toUpperCase() + c + "]").replace("[^[Uu]]", "[^Uu]")).join("|") + ").*";
/* The same for the pages everybody can find (api/card.js): only what draws a preview in a chat or a feed. No search engine is on it, they get the page itself (Googlebot, bingbot, Applebot and friends),
   and no "bot" in general, so the names stand here one by one. iMessage says facebookexternalhit and Twitterbot, Signal says WhatsApp, Messages on Android says GoogleMessages, older ones and small chat apps come as okhttp or Dalvik. */
const CHATS = ["facebookexternalhit", "facebot", "facebookcatalog", "meta-external", "twitterbot", "whatsapp", "discordbot", "slackbot", "slack-imgproxy", "telegrambot", "linkedinbot", "redditbot", "snap url preview", "skypeuripreview", "groupmebot", "pinterestbot", "kakaotalk-scrap", "line-poker", "mastodon", "cardyb", "iframely", "embedly", "vkshare", "google-pagerenderer", "googlemessages", "google web preview", "link preview", "linkpreview", "cfnetwork", "okhttp", "dalvik"];
export const isChat = ua => new RegExp(CHATS.join("|"), "i").test(String(ua || ""));
export const CHAT = CHATS.join("|");
export const CHAT_PATTERN = ".*(" + CHATS.map(w => w.replace(/[a-z]/g, c => "[" + c.toUpperCase() + c + "]")).join("|") + ").*";
