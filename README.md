# Word for That

**A visual dictionary for vibe coding. Learn what things are called before you ask an AI to build them.**

**[Open the dictionary: wordforthat.dev](https://wordforthat.dev)** · [Em português](https://wordforthat.dev/pt-br)

[![You say "I press jump at the edge and he just falls." The word is coyote time: a short window after walking off a ledge when the jump still counts. In the animation a small coyote runs off a ledge: with coyote time the late jump works, and without it the coyote falls.](docs/images/coyote-time.gif)](https://wordforthat.dev/game-dev/coyote-time)

You know what you want, but not what it is called. So you describe it, the AI guesses, and you try again. When you know the word, you can ask for exactly that, and it is easier to see when the answer is wrong.

The streamer xQc asked Lauren Tan ([poteto](https://x.com/poteto)), who works on Grok Bot, what had made building with AI easier. Part of the answer: "go and learn the words that game developers use" ([watch the clip](https://www.youtube.com/shorts/3kG8SR3fH3M)). This dictionary is a place to do that, and not only for games.

## What is inside

[![The eight topics, each with a small drawing: game dev, game design, UI, animation, visual effects, video editing, programming and sound.](docs/images/topics.png)](https://wordforthat.dev)

More than 180 words in eight topics:

| Topic | Some of its words |
| --- | --- |
| [Game dev](https://wordforthat.dev/game-dev) | [Coyote time](https://wordforthat.dev/game-dev/coyote-time), [Delta time](https://wordforthat.dev/game-dev/delta-time), [Invincibility frames](https://wordforthat.dev/game-dev/invincibility-frames), [Raycast](https://wordforthat.dev/game-dev/raycast) |
| [Game design](https://wordforthat.dev/game-design) | [Core loop](https://wordforthat.dev/game-design/core-loop), [Dominant strategy](https://wordforthat.dev/game-design/dominant-strategy), [Permadeath](https://wordforthat.dev/game-design/permadeath), [Turn-based combat](https://wordforthat.dev/game-design/turn-based-combat) |
| [UI](https://wordforthat.dev/ui) | [Modal](https://wordforthat.dev/ui/modal), [Toast](https://wordforthat.dev/ui/toast), [Empty state](https://wordforthat.dev/ui/empty-state), [Focus ring](https://wordforthat.dev/ui/focus-ring) |
| [Animation](https://wordforthat.dev/animation) | [Ease out](https://wordforthat.dev/animation/ease-out), [Keyframe](https://wordforthat.dev/animation/keyframe), [Stagger](https://wordforthat.dev/animation/stagger), [Squash and stretch](https://wordforthat.dev/animation/squash-and-stretch) |
| [Visual effects](https://wordforthat.dev/visual-effects) | [Bloom](https://wordforthat.dev/visual-effects/bloom), [Rim light](https://wordforthat.dev/visual-effects/rim-light), [Motion blur](https://wordforthat.dev/visual-effects/motion-blur), [Dithering](https://wordforthat.dev/visual-effects/dithering) |
| [Video editing](https://wordforthat.dev/video-editing) | [J-cut](https://wordforthat.dev/video-editing/j-cut), [Match cut](https://wordforthat.dev/video-editing/match-cut), [Speed ramp](https://wordforthat.dev/video-editing/speed-ramp), [Rack focus](https://wordforthat.dev/video-editing/rack-focus) |
| [Programming](https://wordforthat.dev/programming) | [Idempotent](https://wordforthat.dev/programming/idempotent), [Debounce](https://wordforthat.dev/programming/debounce), [Race condition](https://wordforthat.dev/programming/race-condition), [Webhook](https://wordforthat.dev/programming/webhook) |
| [Sound](https://wordforthat.dev/sound) | [Ducking](https://wordforthat.dev/sound/ducking), [Reverb](https://wordforthat.dev/sound/reverb), [Low-pass filter](https://wordforthat.dev/sound/low-pass-filter), [Clipping](https://wordforthat.dev/sound/clipping) |

On a page you find:

- a definition in plain words, and what people say when they do not know the word yet
- for most words, a figure you can play with: turn the effect off and on, and often change its strength
- a prompt to copy, and what to watch out for
- the sources

It is free, and there is nothing to sign up for.

## Add a word

Is there a word missing, or a mistake in a text? You do not need to know how to code. [CONTRIBUTING.md](CONTRIBUTING.md) goes step by step, from telling us about a mistake to writing a page. For the translation, there is [a guide in Portuguese](CONTRIBUTING.pt-BR.md).

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.23.4 or later.

- `npm install`, then `npm run dev`, and open http://localhost:4321
- `npm test`: checks the rules, the prompts, the search and the maths of the figures (about 45 seconds)
- `npm run check`: types
- `npm run build`: writes the site to `dist`
- `npm run test:browser`: builds, then checks every page at 1280 and 390 px (needs `npx playwright install chromium` once, and takes many minutes)

## Where things are

- `src/content`: the words and the topics
- `src/demos`: the figures, with [their guide](src/demos/lib/README.md)
- `src/pages`: the pages of the site, made with [Astro](https://astro.build)
- [`docs/specs/2026-12-30-pilot.md`](docs/specs/2026-12-30-pilot.md): what the site is and why
- [`docs/going-back.md`](docs/going-back.md): what to do when a change breaks the live site

## Licenses

The code is under the [MIT license](LICENSE). The texts and drawings are under [CC BY 4.0](LICENSE-content.md): use them and give credit to "Word for That, https://wordforthat.dev". The fonts have [their own license](src/fonts/LICENSE.md).
