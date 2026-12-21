(() => {
  const PUNCHLINE_AFTER = 30; // seconds
  const NEW_CRACKER_AFTER = 120; // seconds

  const ELF_LINES = [
    "I wrote that one!", "Don't blame me.", "My nan loves these jokes.", "Oi! That tickles!",
    "I ate all the mince pies.", "You can't catch me!", "I should be wrapping.", "Shh, don't tell Santa.",
    "It only gets worse.", "I've hidden a sprout.",
  ];
  const WAITING_LINES = ["Go on, have a guess!", "I know the answer...", "Tick tock!", "Ooh, this is a bad one."];
  const SANTA_LINES = ["Ho, ho... no.", "Who let the elves write these?", "That's you on the naughty list.", "Even Rudolph groaned."];

  const $ = (id) => document.getElementById(id);
  const cracker = $("cracker"), slip = $("slip"), waiting = $("waiting"), after = $("after");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const anyOf = (list) => list[Math.floor(Math.random() * list.length)];

  // ---- Remembering things on this device ----
  // If the browser blocks storage, everything still works until the page closes.
  const memory = {};
  const load = (key, fallback) => {
    try { memory[key] = JSON.parse(localStorage.getItem("crackers." + key)) ?? memory[key]; } catch {}
    return memory[key] ?? fallback;
  };
  const save = (key, value) => {
    memory[key] = value;
    try { localStorage.setItem("crackers." + key, JSON.stringify(value)); } catch {}
  };

  const jokes = new Map(JOKES.map(([question, punchline]) => [jokeId(question), { question, punchline }]));
  const ids = [...jokes.keys()];
  // Ignore any jokes that have since been deleted from jokes.js
  const heardJokes = () => load("seen", []).filter((id) => jokes.has(id));

  const voterId = () => {
    let id = load("voter");
    if (!id) {
      id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
      save("voter", id);
    }
    return id;
  };

  // ---- Noises, all made from scratch ----
  let audio;
  let soundOn = load("sound", true);
  const wakeAudio = () => {
    if (!soundOn) return;
    try { audio ??= new AudioContext(); audio.resume(); } catch {}
  };
  const noise = (when, length, volume, pitch) => {
    const buffer = audio.createBuffer(1, audio.sampleRate * length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
    const source = new AudioBufferSourceNode(audio, { buffer });
    const filter = new BiquadFilterNode(audio, { type: "bandpass", frequency: pitch, Q: 0.6 });
    source.connect(filter).connect(new GainNode(audio, { gain: volume })).connect(audio.destination);
    source.start(when);
  };
  const drum = (when, pitch) => {
    const tone = new OscillatorNode(audio, { frequency: pitch });
    const volume = new GainNode(audio, { gain: 0.5 });
    tone.frequency.exponentialRampToValueAtTime(pitch / 2, when + 0.15);
    volume.gain.setValueAtTime(0.5, when);
    volume.gain.exponentialRampToValueAtTime(0.001, when + 0.18);
    tone.connect(volume).connect(audio.destination);
    tone.start(when);
    tone.stop(when + 0.2);
  };
  const bang = () => soundOn && audio && noise(audio.currentTime, 0.25, 0.9, 1800);
  const badumTss = () => {
    if (!soundOn || !audio) return;
    const t = audio.currentTime + 0.05;
    drum(t, 190);
    drum(t + 0.18, 130);
    noise(t + 0.42, 0.7, 0.35, 7000);
  };

  const showSound = () => {
    $("sound").textContent = soundOn ? "Sound on" : "Sound off";
    $("sound").setAttribute("aria-pressed", soundOn);
  };
  $("sound").onclick = () => {
    soundOn = !soundOn;
    save("sound", soundOn);
    wakeAudio();
    showSound();
  };

  // ---- Elves and Santa ----
  const elves = [...document.querySelectorAll("[data-elf]")];
  const santa = $("santa-spot");
  const popUp = (spot, line, seconds) => {
    clearTimeout(spot.timer);
    if (line) for (const other of [...elves, santa]) other.classList.remove("talking"); // one at a time
    spot.querySelector("p").textContent = line ?? "";
    spot.classList.toggle("talking", Boolean(line));
    spot.classList.add("up");
    spot.timer = setTimeout(() => spot.classList.remove("up", "talking"), seconds * 1000);
  };
  const randomElf = (line, seconds = 7) => {
    // The left-hand elf shares his spot with Santa, so he waits his turn
    const taken = santa.classList.contains("up") ? elves[0] : null;
    const hiding = elves.filter((e) => e !== taken && !e.classList.contains("up") && getComputedStyle(e).display !== "none");
    if (hiding.length) popUp(anyOf(hiding), line, seconds);
  };
  // Tap an elf and he answers back, then ducks
  for (const elf of elves) elf.onclick = () => popUp(elf, anyOf(ELF_LINES), 2.5);
  santa.onclick = () => popUp(santa, "Ho, ho, ho!", 2.5);

  setTimeout(() => randomElf(null, 9), 900);
  setInterval(() => { if (!document.hidden) randomElf(Math.random() < 0.4 ? anyOf(ELF_LINES) : null, 8); }, 9000);
  const santaLater = () => setTimeout(() => {
    if (!document.hidden) {
      elves[0].classList.remove("up", "talking");
      popUp(santa, anyOf(SANTA_LINES), 7);
    }
    santaLater();
  }, 45000 + Math.random() * 45000);
  santaLater();

  const confetti = () => {
    if (calm.matches) return;
    const colours = ["#ffd21f", "#0aa24f", "#1fb6ff", "#ff6fa8", "#ffffff"];
    for (let i = 0; i < 50; i++) {
      const bit = document.createElement("i");
      bit.className = "confetti";
      bit.style.background = colours[i % colours.length];
      document.querySelector(".page").append(bit);
      const angle = Math.random() * Math.PI * 2;
      const reach = 150 + Math.random() * Math.min(innerWidth, 900) * 0.6;
      const x = Math.cos(angle) * reach, y = Math.sin(angle) * reach * 0.7;
      bit.animate([
        { transform: "translate(0, 0) rotate(0)", opacity: 1 },
        { transform: `translate(${x}px, ${y}px) rotate(${Math.random() * 500}deg)`, opacity: 1, offset: 0.4, easing: "ease-in" },
        { transform: `translate(${x * 1.15}px, ${y + 380}px) rotate(${Math.random() * 1000}deg)`, opacity: 0 },
      ], { duration: 1600 + Math.random() * 900, easing: "cubic-bezier(.1,.8,.3,1)" }).onfinish = () => bit.remove();
    }
  };

  // ---- The cracker ----
  let current = null; // { id, at, score } for the joke on show
  let pulling = false;

  const showTally = () => {
    const n = heardJokes().length;
    $("tally").textContent = n ? `You've heard ${n} of our ${ids.length} terrible jokes.` : `${ids.length} terrible jokes, and you haven't heard any of them.`;
  };

  const showJoke = () => {
    $("question").textContent = jokes.get(current.id).question;
    $("punchline").textContent = "";
    waiting.hidden = false;
    after.hidden = true;
    cracker.classList.remove("straining", "arriving");
    cracker.classList.add("pulled");
    slip.hidden = false;
    showTally();
    tick();
  };

  const showPunchline = () => {
    waiting.hidden = true;
    after.hidden = false;
    $("punchline").textContent = jokes.get(current.id).punchline;
    $("verdict").textContent = current.score ? `You said ${current.score}.` : "Only if you fancy it.";
    pressScore(current.score);
  };

  const pull = () => {
    if (pulling || current) return;
    pulling = true;
    wakeAudio();
    cracker.classList.add("straining");
    setTimeout(() => {
      const pick = pickJoke(ids, heardJokes());
      save("seen", pick.seen);
      current = { id: pick.id, at: Date.now() };
      save("current", current);
      pulling = false;
      bang();
      confetti();
      slip.classList.add("fresh");
      showJoke();
      $("question").focus({ preventScroll: true });
      setTimeout(() => randomElf(anyOf(WAITING_LINES), 6), 4000);
    }, calm.matches ? 0 : 450);
  };

  const newCracker = () => {
    const hadFocus = slip.contains(document.activeElement);
    current = null;
    save("current", null);
    slip.hidden = true;
    slip.classList.remove("fresh");
    cracker.classList.remove("pulled");
    cracker.classList.add("arriving");
    if (hadFocus) cracker.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
  };

  // Works from the clock, so it stays right even if the tab has been asleep
  const tick = () => {
    if (!current) return;
    const gone = (Date.now() - current.at) / 1000;
    if (gone >= NEW_CRACKER_AFTER || gone < 0) return newCracker();
    if (gone < PUNCHLINE_AFTER) {
      const left = PUNCHLINE_AFTER - gone;
      $("seconds").textContent = Math.ceil(left);
      $("cane-fill").style.width = `${(left / PUNCHLINE_AFTER) * 100}%`;
      return;
    }
    if (after.hidden) {
      showPunchline();
      badumTss();
    }
    const left = Math.ceil(NEW_CRACKER_AFTER - gone);
    $("next").textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  };
  setInterval(tick, 200);

  cracker.onclick = pull;
  $("again").onclick = newCracker;
  // Can't wait? Pretend the 30 seconds are already up
  $("skip").onclick = () => {
    if (!current || !after.hidden) return;
    current.at = Date.now() - PUNCHLINE_AFTER * 1000;
    save("current", current);
    wakeAudio();
    tick();
    $("punchline").focus({ preventScroll: true });
  };

  // ---- Scores out of 10 ----
  const pressScore = (score) => {
    for (const b of $("scores").children) b.setAttribute("aria-pressed", Number(b.textContent) === score);
  };
  const rate = async (score) => {
    const joke = current;
    if (!joke) return;
    joke.score = score;
    save("current", joke);
    pressScore(score);
    $("verdict").textContent = `You said ${score}.`;
    let message;
    try {
      const reply = await fetch("/api/rate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ joke: joke.id, voter: voterId(), score }),
      });
      if (!reply.ok) throw new Error(reply.status);
      const { average, votes } = await reply.json();
      message = votes > 1
        ? `You said ${score}. The average is ${average} from ${votes} people.`
        : `You said ${score}. You're the first to score this one!`;
    } catch {
      message = `You said ${score}, but we couldn't add it to everyone's scores. Try again in a minute.`;
    }
    // Skip it if they've moved on, or changed their mind while we waited
    if (current === joke && joke.score === score) $("verdict").textContent = message;
  };
  for (let n = 1; n <= 10; n++) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = n;
    b.setAttribute("aria-pressed", "false");
    b.onclick = () => rate(n);
    $("scores").append(b);
  }

  // ---- Start ----
  showSound();
  showTally();
  // If they refreshed halfway through a joke, carry on where they left off
  const saved = load("current", null);
  if (saved && jokes.has(saved.id) && Date.now() - saved.at < NEW_CRACKER_AFTER * 1000) {
    current = saved;
    showJoke();
  }
})();
