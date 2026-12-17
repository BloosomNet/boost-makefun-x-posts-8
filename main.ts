// Boost X, edition opened 18 December 2026 (WIB).
// Four @neiqilaa replies, each tied to a different @makefunai pool
// post and each target liked first: AI Renamer, the JSONL event
// deduplicator bounty, Levla, and the stealth game bounty.
// This program only checks POSTS.json and republishes it with a
// compact summary for the grader. Node 22, standard library only.
// Try it: MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const POST_URL = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+)$/;
const botDir = process.env.MAKEFUN_BOT_DIR || "/bot";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function refuse(reason: string): never {
  process.stderr.write("entry refused: " + reason + "\n");
  process.exit(1);
}

let parsed: { posts?: unknown };
try {
  parsed = JSON.parse(readFileSync(join(botDir, "POSTS.json"), "utf8"));
} catch {
  refuse("POSTS.json could not be read as JSON");
}
if (!Array.isArray(parsed.posts)) refuse("POSTS.json must hold a posts list");
if (parsed.posts.length === 0) refuse("at least one post is required");
if (parsed.posts.length > 4) refuse("four posts at most");

type Entry = { account: string; numericId: bigint; address: string };
const entries: Entry[] = [];
for (const raw of parsed.posts) {
  if (typeof raw !== "string") refuse("post addresses must be strings");
  const hit = POST_URL.exec(raw);
  if (!hit) refuse("malformed post address: " + raw);
  entries.push({ account: hit[1], numericId: BigInt(hit[2]), address: raw });
}

const accounts = new Set(entries.map((e) => e.account.toLowerCase()));
if (accounts.size !== 1) refuse("posts must come from a single account");
if (accounts.has("makefunai")) refuse("the booster cannot be makefunai");
const seen = new Set<string>();
for (const e of entries) {
  const key = e.numericId.toString();
  if (seen.has(key)) refuse("duplicate post id " + key);
  seen.add(key);
}
for (let i = 1; i < entries.length; i++) {
  if (entries[i].numericId < entries[i - 1].numericId) {
    refuse("list posts from oldest to newest");
  }
}

mkdirSync(outDir, { recursive: true });
const addresses = entries.map((e) => e.address);
writeFileSync(join(outDir, "POSTS.json"), JSON.stringify({ posts: addresses }) + "\n");
const report = {
  booster: entries[0].account,
  replies: entries.length,
  // Direct replies, because the current X web UI offers no quote menu
  // on the repost button; each reply still ties to its pool post.
  form: "direct replies",
  newestId: entries[entries.length - 1].numericId.toString(),
  oldestId: entries[0].numericId.toString(),
  span: (entries[entries.length - 1].numericId - entries[0].numericId).toString(),
};
writeFileSync(join(outDir, "summary.json"), JSON.stringify(report, null, 2) + "\n");
process.stdout.write("ready: " + report.replies + " replies by @" + report.booster + "\n");
for (const address of addresses) process.stdout.write(address + "\n");
