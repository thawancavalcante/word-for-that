# How to help

*[Em português: como corrigir ou criar uma tradução](CONTRIBUTING.pt-BR.md)*

Thank you for helping. You do not need to write code for the first three ways. They go from the easiest to the hardest:

1. [Suggest a word](#1-suggest-a-word): a form with three questions.
2. [Fix a text](#2-fix-a-text): a few clicks on GitHub.
3. [Add a word, with text only](#3-add-a-word-with-text-only): one file.
4. [Add a figure](#4-add-a-figure): this one needs code.

Do you speak Portuguese? You can also help with [the translation](#the-site-in-portuguese).

You need a free GitHub account. GitHub uses three words that may be new to you:

- **Issue**: a message that everybody can read and answer, about an idea or a mistake.
- **Fork**: your own copy of the project. You can change it and break nothing.
- **Pull request**: you ask to bring the changes of your copy into the site. Somebody reads them first.

## 1. Suggest a word

[Open the form](https://github.com/thawancavalcante/word-for-that/issues/new?template=word.yml). It asks for the word, its topic, and what you would say if you did not know the word. That is all.

A good word for this site can be shown with a simple picture, a sound or two short pieces of code. "Coyote time" can. "Game balance" is too wide.

## 2. Fix a text

1. Open the page of the word on [wordforthat.dev](https://wordforthat.dev) and click "Edit this entry on GitHub" at the end.
2. GitHub asks to make a fork. Say yes.
3. Change the text. [Every field of the file](#every-field) is explained below.
4. Click "Commit changes", then "Propose changes", then "Create pull request".

You would rather only tell us? [Report the mistake](https://github.com/thawancavalcante/word-for-that/issues/new?template=mistake.yml).

## 3. Add a word, with text only

A word is one text file. It does not need a figure: somebody can add one later.

First, search for the word on the site and in the [open pull requests](https://github.com/thawancavalcante/word-for-that/pulls), so that two people do not write the same one.

### Where the file goes

`src/content/terms/<topic>/<word>.yaml`

- `<topic>` is one of these folders: `game-dev`, `game-design`, `ui`, `animation`, `visual-effects`, `video-editing`, `programming`, `sound`. For a new topic, open an issue first.
- `<word>` is the name in lower case letters, with hyphens in place of spaces. It becomes the address of the page.

So "Fast travel" in game design is `src/content/terms/game-design/fast-travel.yaml`, and its page is `/game-design/fast-travel`.

### An example to copy

This is a complete file. Copy it and change every line:

```yaml
name: Fast travel
kind: noun
definition: A way to jump straight to a place you have already found.
says:
  - Walking back takes forever.
  - Players cross the same empty road ten times.
  - I want them to skip the trip to town.
search: [teleport on the map, go back to an old area quickly, pick a place on the map and appear there]
prompt: >-
  Add **fast travel** to the map: the player picks a place that they have already
  found, and appears there. Do not allow it during a fight. Show the places that
  they have not found yet in gray.
adjust:
  - The world feels small? Ask for fewer places to travel to.
  - Still too much walking? Ask for more places, closer together.
watch:
  - { title: Empty roads, text: "If players can skip every road, they miss what you put along the way." }
  - { title: An easy escape, text: "If it works during a fight, players leave as soon as they start to lose." }
related:
  - { name: Checkpoint }
  - { name: Gating }
sources:
  - https://en.wikipedia.org/wiki/Glossary_of_video_game_terms
```

The spaces at the start of a line matter: keep them as they are here. Put a text between "quotes" when it has a colon, or when it is inside `{ }` and has a comma.

### Every field

| Field | What to write | Needed? |
|---|---|---|
| `name` | The word, with a capital only at the start: "Fast travel" | yes |
| `kind` | `noun`, `verb` or `adjective` | yes |
| `aliases` | Other names for the same thing: `[grace period]` | no |
| `definition` | What it is, in one plain sentence | yes |
| `says` | 2 to 5 things that a person says when they need the word and do not know it. The page calls this "You might say" | yes |
| `search` | More ways to say it. The search finds them, and the page does not show them | no |
| `prompt` | What to ask an AI for, in a few short sentences. Put the word between two asterisks on each side: `**fast travel**` | yes |
| `adjust` | 1 or 2 lines: what the person notices, then what to ask for. The page calls this "To change it later" | no, but please try |
| `watch` | What can go wrong: a short `title`, and a `text` of one or two sentences. At least one | yes |
| `origin` | Where the name comes from, if that helps to remember it | no |
| `related` | Up to three other words. If a word has no page yet, explain it: `{ name: Open world, text: One big map that you can explore freely. }` | no |
| `sources` | Links that start with `https://`, to the pages where you checked what you wrote | at least one for a new word |
| `code` | Two short pieces of code, `without` and `with`, for an idea that code shows best. See `src/content/terms/programming/idempotent.yaml` | no |
| `control`, `demo` | Only for a word with a figure. See [Add a figure](#4-add-a-figure) | no |

### How to write

- **Write from scratch.** Never copy a text from another glossary, a site or a book, not even with a few words changed. Read, close the page, and explain it in your own words.
- **Give a source for the definition, and for each number and fact.** For the definition, it is a page that uses the word in the same sense. Call a value "typical" only when a source says so. Open the page before you cite it.
- **Never use the word itself in `says`**, or one of its `aliases`. The reader does not know it yet.
- **One plain sentence for the definition.** Somebody who has never heard the word must understand it.
- **Keep it short.** On a computer, everything from the name to the button that copies the prompt has to fit on the first screen, and a check measures it. Safe lengths: 70 letters for the definition, 3 phrases of 55 in `says`, and 250 for the prompt. Use everyday words, and explain a technical word if you need one.
- **Do not promise that a prompt gives a better answer.** The site teaches words.
- Use American spelling ("gray", "color"), and a comma in numbers from 1,000 up.

### Put it in the list

`src/content/topics.yaml` lists the words of each topic, in sections. Add the name at the end of the section where it fits, written exactly as in your file. For the example, in `game-design`:

```yaml
    - { name: Progress, terms: [Core loop, Progression, Skill tree, Gating, Fast travel] }
```

If you forget this, nothing breaks: the word shows under "More" at the end of its topic.

### Send it from the browser

1. Open the [folder of the words](https://github.com/thawancavalcante/word-for-that/tree/main/src/content/terms) and click the folder of your topic.
2. Click "Add file", then "Create new file". GitHub asks to make a fork. Say yes.
3. Type the name of the file, like `fast-travel.yaml`, and paste your text.
4. Click "Commit changes", then "Propose changes", then "Create pull request".
5. In the message, say in which section the word belongs, and we add it to the list. You can also do it yourself: open your fork, choose the branch of your pull request, and edit `src/content/topics.yaml` there.

Or work on your computer, as explained [below](#check-it-at-home).

## 4. Add a figure

A figure is a small program that draws on the page, so it takes longer. [Open an issue](https://github.com/thawancavalcante/word-for-that/issues/new/choose) first and say what it will show. Then nobody does the same work twice, and you hear early if the idea fits.

Then read [the guide of the figures](src/demos/lib/README.md). It has the rules, the steps and the parts that are ready to use.

## The site in Portuguese

The site is also in Brazilian Portuguese, at [wordforthat.dev/pt-br](https://wordforthat.dev/pt-br). To fix or add a translation, follow [the guide in Portuguese](CONTRIBUTING.pt-BR.md).

**You only write English?** Then you do not have to touch the Portuguese files:

- A new word shows in Portuguese as a link to your English page, until somebody translates it.
- When you change an English text, its translation is only marked as old, and we update it.
- Sometimes a check stops with an error about a file in `src/content/pt-br`: for example, you added a second line to `watch`, and the translation has one. Say so in the pull request, and we do the Portuguese part.

Another language? [Open an issue](https://github.com/thawancavalcante/word-for-that/issues/new/choose) first. A new language is work for a long time, so we decide about it together.

## Check it at home

You do not have to do this for a text: GitHub runs the same checks on your pull request, and also opens each page in a browser. But it lets you see your page before you send it.

You need [Git](https://git-scm.com/downloads) and [Node.js](https://nodejs.org) 22.23.4 or later. On GitHub, click "Fork" at the top of the project. Then type this in a terminal, with your GitHub name in place of `YOUR-NAME`:

```
git clone https://github.com/YOUR-NAME/word-for-that
cd word-for-that
npm install
npm run dev
```

Open http://localhost:4321 and go to your page, like http://localhost:4321/game-design/fast-travel. To stop, press Ctrl+C.

Before you send it, run these three. Each one ends without an error when all is well:

```
npm run check
npm test
npm run build
```

Start with `npm run check`: if a file has a mistake, it gives the file, the field and the reason. For example: `says.0: contains "fast travel", the word the reader does not know yet`. Lists count from 0, so `says.0` is the first phrase. `npm run build` finds the other mistakes, like a name that is used twice.

Two tests of `npm test` are about the search:

- **"every phrase in the term files finds its own term first"**: one of your phrases finds another word first, or takes the place of a phrase of another word. The message shows the phrase and the word it found. Say your phrase in `says` or `search` in another way.
- **"held-out phrases find their term"**: change nothing, neither its phrases nor your text. Say in the pull request that it failed, and we look at the search. Its list "not first" is only a measurement, and it is always there.

The build can also show lines that start with `[content]`. They are advice, not errors. "Check the spelling if it should have one" is fine for a word in `related` that has no page yet.

To send it, save your work in a branch (a line of changes with its own name) and push it to your fork. Then open your fork on GitHub and click "Compare & pull request".

```
git switch -c fast-travel
git add src/content
git commit -m "feat: add fast travel"
git push -u origin fast-travel
```

## What happens next

- The checks run by themselves. On your first pull request, they wait until we start them. A red cross means that something needs a fix: click "Details" to read what. You can ask for help right there.
- [Thawan Cavalcante](https://github.com/thawancavalcante) reads every pull request and decides what goes in. He may ask for a change or edit a text. He may also say no, and then he says why.
- After he accepts it, your change goes to the site.

## Be kind

Everybody is welcome here, also people who are new to GitHub, to English or to the subject. Talk about the work, not about the person, and expect good intentions. Insults, harassment and spam are removed, and whoever goes on with them is blocked. If somebody treats you badly, use "Report content" in the menu of the comment.

## Licenses

When you send a change, you say that it is your own work and that others may use it under the licenses of this project: [MIT](LICENSE) for code, and [CC BY 4.0](LICENSE-content.md) for texts and drawings. Both let anyone use your work if they keep the credit. You stay the author of what you wrote.
