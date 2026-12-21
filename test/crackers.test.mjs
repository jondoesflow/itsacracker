import test from "node:test";
import assert from "node:assert/strict";
import "../public/shared.js";
import "../public/jokes.js";
import handler, { recordVote } from "../netlify/functions/rate.mjs";

const { JOKES, jokeId, pickJoke } = globalThis;
const ids = JOKES.map(([q]) => jokeId(q));

test("every joke has a question and a punchline, with no duplicates", () => {
  for (const joke of JOKES) {
    assert.equal(joke.length, 2, `Check this joke: ${joke}`);
    assert.ok(joke.every((s) => typeof s === "string" && s.trim()), `Check this joke: ${joke}`);
  }
  assert.equal(new Set(ids).size, JOKES.length, "Two jokes have the same question");
  const lines = JOKES.map(([, p]) => p.toLowerCase());
  assert.deepEqual(lines.filter((p, i) => lines.indexOf(p) !== i), [], "Two jokes have the same punchline");
});

test("nobody hears a repeat until they've heard them all", () => {
  let seen = [];
  const heard = [];
  for (let i = 0; i < ids.length; i++) {
    const r = pickJoke(ids, seen);
    heard.push(r.id);
    seen = r.seen;
  }
  assert.equal(new Set(heard).size, ids.length);
  const next = pickJoke(ids, seen);
  assert.notEqual(next.id, heard.at(-1));
  assert.deepEqual(next.seen, [next.id]);
});

const fakeStore = () => {
  const keys = new Set();
  return {
    set: async (k) => void keys.add(k),
    delete: async (k) => void keys.delete(k),
    list: async ({ prefix }) => ({ blobs: [...keys].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }),
  };
};

test("votes average, and changing your mind replaces your vote", async () => {
  const s = fakeStore();
  assert.deepEqual(await recordVote(s, "j", "a", 10), { average: 10, votes: 1 });
  assert.deepEqual(await recordVote(s, "j", "b", 5), { average: 7.5, votes: 2 });
  assert.deepEqual(await recordVote(s, "j", "a", 1), { average: 3, votes: 2 });
  assert.deepEqual(await recordVote(s, "other", "a", 4), { average: 4, votes: 1 });
});

test("nonsense votes are refused", async () => {
  const voter = "a".repeat(32);
  const send = (body) => handler(new Request("http://x/api/rate", { method: "POST", body }));
  for (const b of [
    "not json", "null",
    JSON.stringify({ joke: "nope", voter, score: 5 }),
    JSON.stringify({ joke: ids[0], voter: "x/y", score: 5 }),
    JSON.stringify({ joke: ids[0], voter, score: 11 }),
    JSON.stringify({ joke: ids[0], voter, score: "5" }),
  ]) assert.equal((await send(b)).status, 400, b);
});
