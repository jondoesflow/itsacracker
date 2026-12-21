import { getStore } from "@netlify/blobs";
import "../../public/shared.js";
import "../../public/jokes.js";

const jokeIds = new Set(globalThis.JOKES.map(([question]) => globalThis.jokeId(question)));

const bad = (message) => Response.json({ error: message }, { status: 400 });

// Each vote is its own entry, "joke/voter/score", so two people voting at
// the same moment can never overwrite each other.
export async function recordVote(store, joke, voter, score) {
  const mine = `${joke}/${voter}/`;
  const key = mine + score;
  await store.set(key, "1");

  const { blobs } = await store.list({ prefix: `${joke}/` });
  const old = blobs.filter((b) => b.key.startsWith(mine) && b.key !== key);
  await Promise.all(old.map((b) => store.delete(b.key)));

  const scores = blobs.filter((b) => !b.key.startsWith(mine)).map((b) => Number(b.key.split("/")[2]));
  scores.push(score);
  const average = scores.reduce((a, b) => a + b, 0) / scores.length;
  return { average: Math.round(average * 10) / 10, votes: scores.length };
}

export default async (req, context) => {
  let body;
  try {
    body = await req.json();
  } catch {
    return bad("Expected JSON");
  }
  const { joke, voter, score } = body ?? {};
  if (!jokeIds.has(joke)) return bad("Unknown joke");
  if (typeof voter !== "string" || !/^[a-f0-9]{32}$/.test(voter)) return bad("Bad voter id");
  if (!Number.isInteger(score) || score < 1 || score > 10) return bad("Score must be 1 to 10");

  // Test deploys get their own scores, so they never touch the real ones.
  const live = context?.deploy?.context === "production";
  const store = getStore({ name: live ? "votes" : "votes-test", consistency: "strong" });
  return Response.json(await recordVote(store, joke, voter, score));
};

export const config = {
  path: "/api/rate",
  method: "POST",
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowLimit: 30, windowSize: 60 },
};
