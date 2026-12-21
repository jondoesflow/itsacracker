// Used by both the page and the scores function, so they agree on joke ids.

// A joke's id comes from its question, so adding or moving jokes never mixes up the scores.
globalThis.jokeId = (question) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < question.length; i++) {
    h = Math.imul(h ^ question.charCodeAt(i), 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
};

// Pick a random joke this visitor hasn't heard. Once they've heard them all,
// start again, but never give the same joke twice in a row.
globalThis.pickJoke = (ids, seen, random = Math.random) => {
  const heard = new Set(seen);
  let pool = ids.filter((id) => !heard.has(id));
  const startedAgain = pool.length === 0;
  if (startedAgain) {
    const last = seen[seen.length - 1];
    pool = ids.filter((id) => id !== last);
    if (!pool.length) pool = ids;
  }
  const id = pool[Math.floor(random() * pool.length)];
  return { id, seen: startedAgain ? [id] : [...seen, id] };
};
