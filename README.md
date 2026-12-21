# Really Bad Christmas Crackers

One page. Click the cracker, get a terrible joke, wait 30 seconds for the punchline (or skip the wait).
A new cracker turns up after 2 minutes, or sooner if you ask for one.

## Add a joke

Open `public/jokes.js`, copy a line and change the words:

```js
["What do you call an old snowman?", "Water."],
```

Commit it to `main` and Netlify updates the site.

If you reword a **question**, it counts as a new joke and its scores start again.
Rewording a punchline is fine.

## Where things are

| File | What it does |
| --- | --- |
| `public/jokes.js` | All the jokes |
| `public/style.css` | Colours and layout. The colours are at the top |
| `public/app.js` | Timers, elves, Santa, sounds. What the elves say is at the top |
| `public/index.html` | The page and the drawings |
| `netlify/functions/rate.mjs` | Saves the scores out of 10 |

## Put it on Netlify

Import this repo as a new project and deploy. `netlify.toml` has all the settings, and
the score storage (Netlify Blobs) needs no setup.

## Try it on your computer

```
npm install
npx netlify-cli dev
```

`npm test` checks for duplicate jokes and broken lines.

## What gets remembered

The visitor's browser keeps the jokes they've heard, their sound setting and a random id.
Netlify stores that random id next to each score, so one browser gets one vote per joke.
There are no names, log-ins or cookies.
