// Eighteenth of December edition: four replies boosting @makefunai.
// Targets are its newest pool posts (AI Renamer, the JSONL event
// deduplicator bounty, Levla, and the stealth game bounty). Every
// target was liked before answering, and each answer carries
// make.fun or @makefunai with its own play code.
// Node 22 standard library only, no network. The program validates
// POSTS.json, copies it to the output folder with a small summary,
// and prints one line per post. Local run:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ADDRESS = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/(\d+)$/;

function fail(message: string): never {
  console.error(`boost entry refused: ${message}`);
  process.exit(1);
}

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

let data: unknown;
try {
  data = JSON.parse(readFileSync(join(botDir, "POSTS.json"), "utf8"));
} catch {
  fail("POSTS.json is not valid JSON");
}
const list = (data as { posts?: unknown }).posts;
if (!Array.isArray(list)) fail("POSTS.json needs a posts array");
if (list.length < 1 || list.length > 4) fail("list 1 to 4 posts, no more");

const posts = list.map((entry) => {
  if (typeof entry !== "string") fail("every post must be an address string");
  const match = ADDRESS.exec(entry);
  if (!match) fail(`not an x.com post address: ${entry}`);
  return { handle: match[1], id: BigInt(match[2]), url: entry };
});

const handles = [...new Set(posts.map((p) => p.handle.toLowerCase()))];
if (handles.length !== 1) fail("all posts must share one X account");
if (handles[0] === "makefunai") fail("the boosting account is never @makefunai itself");
if (new Set(posts.map((p) => p.id.toString())).size !== posts.length) fail("a post is listed twice");
for (let i = 1; i < posts.length; i++) {
  if (posts[i].id <= posts[i - 1].id) fail("keep the list oldest first");
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), JSON.stringify({ posts: posts.map((p) => p.url) }) + "\n");
const summary = {
  account: posts[0].handle,
  count: posts.length,
  // All four answers were direct replies in this edition: the new X web
  // UI reposts instantly and offers no quote menu, so replies carried it.
  kind: "direct replies to @makefunai pool posts",
  firstPostId: posts[0].id.toString(),
  lastPostId: posts[posts.length - 1].id.toString(),
  idSpan: (posts[posts.length - 1].id - posts[0].id).toString(),
};
writeFileSync(join(outputDir, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
console.log(`boost entry ready: ${summary.count} posts from @${summary.account}, id span ${summary.idSpan}`);
for (const post of posts) console.log(`- ${post.url}`);
