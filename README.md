# Word for That

A visual dictionary that helps people understand the words of a field before they build something with AI.

**Open it: [wordforthat.dev](https://wordforthat.dev)**

You know what you want, but not what it is called. "I press jump at the edge and he just falls" has a name: coyote time. Each page explains one word with a short definition, a figure to play with and a prompt to copy. There are eight topics: game dev, game design, UI, animation, visual effects, video editing, programming and sound.

## Help

Suggest a word, fix a text, or write a page. You do not need to know how to code: [CONTRIBUTING.md](CONTRIBUTING.md) goes step by step.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.23.4 or later.

- `npm install`, then `npm run dev`, and open http://localhost:4321
- `npm test`: rules, prompt, search and demo maths, and that an invalid file stops the build (about 45 seconds)
- `npm run check`: types
- `npm run build`: writes the site to `dist`
- `npm run test:browser`: builds, then checks every page at 1280 and 390 px (needs `npx playwright install chromium` once, and takes many minutes)

## Where things are

- `src/content`: the words and the topics
- `src/demos`: the figures, with [their guide](src/demos/lib/README.md)
- `src/pages`: the pages of the site, made with [Astro](https://astro.build)
- `docs/specs/2026-12-30-pilot.md`: what the site is and why

## Going back

Every change on `main` goes to the live site. When one breaks something, there are two ways back:

- Open the pull request on GitHub and click "Revert". That makes a new pull request: merge it, and the live site changes when the checks and the deploy finish.
- To go back at once, run `npx wrangler rollback`. It asks for access to the Cloudflare account. Then revert the pull request too, or the next deploy brings the problem back.

## Licenses

The code is under the [MIT license](LICENSE). The texts and drawings are under [CC BY 4.0](LICENSE-content.md): use them and give credit to "Word for That, https://wordforthat.dev". The fonts have [their own license](src/fonts/LICENSE.md).
