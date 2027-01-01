# Figures: rules and parts

A figure is one file in `src/demos`. It draws with the parts of this folder. Look here before you draw something new, and import only what you use.

## How to add one

1. Say in an issue what the figure will show, as [CONTRIBUTING.md](../../../CONTRIBUTING.md#4-add-a-figure) asks.
2. Create `src/demos/<id>.ts`. It exports `meta` and `create`, as `types.ts` explains. `anticipation.ts` is a good one to read first.
3. Put `demo: <id>` in the file of the word. For a slider, add `control` too and write `{value}` in the `prompt`: see `src/content/terms/game-design/cooldown.yaml`. The page then shows the slider, its number and the prompt by itself.
4. Add the tests of its rule to `tests/unit/<topic>.test.ts`.
5. Look at it with `npm run dev`: on a wide and a narrow screen, with the effect on and off, and at the smallest and the biggest value.
6. Check its page in a real browser. Run `npx playwright install chromium` once. Then run `npm run build`, and the tests of only your word: `npx playwright test -g game-design/cooldown`. GitHub runs all the others on your pull request.

If you need a new part, add it to `lib/<topic>.ts` and to the section of your topic below. Every figure uses the general files ("Parts for every figure" below), so change one of them only when there is no other way, and say so in your pull request.

## Rules for every figure

- It explains the definition without the text beside it. A person who does not know the word sees what is with it and what is without it.
- White background, black lines, the coyote where a character is needed. Yellow marks only the effect being taught or its measure. With the effect off, nothing is yellow. Text is always black.
- The still tells the whole story by itself: it is what people see on the topic page, with reduced motion and before playing.
- The control changes the figure visibly at every step. At its minimum and maximum nothing is cut and no label touches a line or another label, from 320 to 1920 px wide.
- The line under the figure says what is happening at this value, in plain words, with the number. With the effect off, it says what goes wrong. Figure, line, number and prompt agree at every value.
- What is shown slower or faster than real life says so.
- One short movement per play, never in a loop. Sound only after a click.
- A pure function of time (`timeline` in `src/demos/lib/shared.ts`), as in the figures that exist. The rule of each figure (positions, counts, volumes) is an exported function with a unit test.
- An effect of light cannot be seen on white paper, so its scene may be dark, as in `bloom.ts`. Labels stay outside the dark frame, in black.

## Words

- The button (`replay` in `meta`) says "Replay", or "Play with sound" when it plays sound. It gets words of its own only when the page has a second way to play that it must be told apart from, or when it does something a replay does not: `coyote-time.ts` ("Replay the late jump": the reader can play too, and this button never repeats the reader's own jump), `procedural-generation.ts` ("Build again": each press builds two new levels) and `screen-shake.ts` ("Set off the bomb": nothing plays before). The list is in `tests/unit/demos.test.ts`.
- The coyote is "it", never "he". People and guards can be "he" or "she".
- A minus is "−", not a hyphen. `pageValue` writes it.

## Units

`pen` is what `draw` receives. There are two units:
- **World units** are the units of the drawing. Positions, boxes and line widths use them. `pen.W` and `pen.H` are the size of the drawing: 640 by 400, or 460 by 340 when the figure is narrower than 430 CSS pixels. `pen.small` is true for the second one.
- **CSS pixels** are what the reader sees. The `size` of a label uses them, so a text has the same size on every screen.

`pen.moving` is false in the still.

`pen.px` is how many world units fit in one CSS pixel. It changes with the width of the figure:
- A label is `size * px` world units tall. Leave that much space for it, not `size`.
- `px` is 1.65 on a page 320 pixels wide. It is 1.49 in a figure 430 pixels wide, where `small` is false. So a test of `small` alone does not find every place where texts are big: use `px` for the space around a text.
- `readable` and `fitted` use both units: they return a `size` in CSS pixels, but the `room` of `fitted` and the result of `textWidth` are in world units.
- A control in px means pixels on the screen, so draw `value * px` world units, as `screen-shake.ts` does.

If a value that a reader sees can reach 1,000, write it with `pageValue` of `src/lib/prompt.ts`, in a label and in the line of text: `pageValue(1200, { unit: 'ms' })` gives "1,200 ms". The page uses it for the slider and the prompt, so the texts agree. For a plain count, the unit is `none`. A value that always stays below 1,000 can be written by hand, as in `${value} px`: the text is the same. A result with decimals needs `pageValue` too, or it can end in 0.30000000000000004.

Time has two forms too:
- `timeStrip`, `markedPiece`, `marker` and `measure` take places: an x in world units. Turn the seconds into an x first. With the effect off, give `timeStrip` a `to` that is the same as `from`.
- `soundRow` and `soundBars` take seconds. In the still, nothing is playing: `now` of `soundRow` is `undefined`, and `played` of `soundBars` is left out, so no bar is faint.

The usual place, for a figure with the ground and a strip of time below it: the ground at `H - 104`, the strip at `H - 40` from `40` to `W - 40`, and its label 20 above the strip. See `anticipation.ts`.

## Parts for every figure

`shared.ts`: the base.
- `timeline`: runs a figure: the still, the play, the size and the on/off switch.
- `pen.line`, `pen.label`, `pen.ground`, `pen.hero`: a line through points, a text, the ground, the coyote. Lines get thicker in a small figure, and yellow lines are thicker than black ones.
- `drawHero`: the coyote without a pen. Use it only when there is no `timeline`.
- `INK`, `SUN`, `ZONE`: black for lines and text, yellow for the effect, pale yellow for an area of the effect.
- `GREY`, `LIGHT_GREY`: grey for what is past or only there to compare, pale grey for scenery and simple blocks. Do not add other greys for these two.
- `thickness`: the width of a line that gets thicker in a small figure. `pen.line`, `box` and `ring` already use it.
- `clamp`, `mix`, `glide`: keep a number between two others, go from one number to another, start and end a movement softly.
- `hop`: how high a jump or an arc is at each part of its way.
- `sizeCanvas`, `NARROW`: the size of the canvas and the width where the small drawing starts. `timeline` already uses them.
- `labelFont`: the font of `pen.label`, to measure a text.
- `blurred`: a blurred drawing, kept in a canvas of its own (`paper`). It uses the figure as scratch paper, so call it first. It gives back a function that puts the drawing in its place. See `depth-of-field.ts`.

Who sets `globalAlpha` puts it back: set it to 1 after the faded part, or draw between `save` and `restore`. A part of the lib multiplies what is already there (`c.globalAlpha *= alpha`), so that it also fades inside something that fades.

`types.ts`: what a figure file must export.

`shapes.ts`: simple shapes.
- `Box`: the type of a rectangle: `x`, `y`, `w`, `h`.
- `box`: a filled rectangle, with or without a border and round corners. `pen.line` makes yellow lines thicker, but `box` and `ring` do not: give a yellow border more width, as `markedBox` does.
- `markedBox`: a box in yellow: this is the effect.
- `outline`: only the border of a box, drawn with `pen.line`.
- `dot`: a filled circle.
- `ring`: the border of a circle, which can be dashed. For a circle with a border, draw a `dot` and then a `ring`.
- `rays`: short lines around a point, for a hit, an explosion or a light.
- `flag`: a flag on a pole, a goal or a checkpoint. Its cloth points left.
- `spikes`: three black spikes on the ground.

`time.ts`: time under a figure.
- `timeStrip`: the strip of time: a line, the yellow piece where the effect happens, and, only while playing, the marker of the moment. The figure writes its own label.
- `markedPiece`, `marker`: the yellow piece and the marker alone, for a strip that has more in it.
- `measure`: a length of time: a line with a short mark at each end.

`arrow.ts`: `arrow`, a line through points that ends in an open head. The line can be dashed. The head grows with the width of the line. On a curve, give `from`, a point further back, so that the head follows the curve.

`text.ts`: texts that must fit.
- `readable`: a text size that people can read on a phone and on a big screen.
- `textWidth`: how wide a label is.
- `fitted`: the biggest size at which a text fits in a space.

`pointer.ts`: the mouse.
- `pointer`: a mouse pointer. Give it the places that do something when pressed: over them it is a hand, everywhere else an arrow.
- `pressPoint`: where its tip goes to press a button.
- `pointerAt`: where the pointer is at a moment, on its way from stop to stop.
- `clickMark`: three short lines that show a click on a button.

`bomb.ts`: `bomb`, a round bomb that stands on the ground.

## Parts for one topic

`sound.ts`: sound as bars.
- `soundRow`: one sound over the whole width, with the marker of the moment.
- `timeX`: where a second lies in that row.
- `soundBar`: one bar, for a figure that places its bars itself.
- `levelBars`: bars that stand on a line, with their level before and after. What was added is yellow, what was taken away is pale yellow. For anything that turns a sound up or down.
- `landing`: the level of steps that land at given moments.
- `steady`: the height of the bars of a sound that stays about equally loud.
- `toneRows`: one sound as five waves, from the low part at the bottom to the high part at the top (`PARTS`, in Hz). `gain` says how much of each is left, `before` how much was there. For filters and EQ.
- `toneSpace`, `beforeAfter`: the places in a figure with these waves, and the two lengths below them: the sound as it was, then changed. `SPAN`, `CLOSE`, `CLOSING` are its times.
- `drum`, `cymbal`, `truck`: what makes a low sound, a high sound and a rumble, to stand beside the waves.
- `tree`, `bird`: a place with a sound of its own. The bird sits on a branch of the tree and can call.

`audio.ts`: `soundPlayer`, which plays music, a second song, a voice, a noise, a beat (a low drum and a high cymbal), a rumble, a clean chord, wind, a sharp S (`ess`), birds, or one plain note (`tone`) whose pitch can change (`pitch`, in Hz). `lowpass` removes the high part of all of it, `highpass` the low part, and `tilt` turns one up and the other down. `clip` pushes the sound over a limit and cuts off what does not fit. `echo` repeats the sound, and `pan` places it to the right. No sound files.

`video.ts`: video editing.
- `frame`: a frame of video. What is inside is cut at its border.
- `waiting`: the place of a picture whose turn has not come yet, for a figure that shows its pictures one after the other.
- `mountain`, `sun`: the pictures of shot 1 and shot 2.
- `soundBars`: bars of sound on a track, between two moments.
- `playhead`: the mark of the moment that is on the screen.
- `splitCut`: a small screen above a picture track and a sound track, for a cut where the sound changes before or after the picture. `shots` says which shot is seen and heard.
- `talker`: the coyote talks to the camera inside a frame.
- `measureDown`: a height: a line from top to bottom with a short mark at each end.
- `tune`, `talk`: how loud a tune or a voice is, for `soundBars`.
- `view`: a scene seen through a frame. The `Camera` says what is in the middle and how wide it sees, so it can move, come closer or lean to one side (`lean`, in degrees). Lines keep their width.
- `desert`: the scene for `view`: the coyote on the ground, looking at a mountain. `land` is the same without him.
- `placed`: a scene drawn at any place and size, without a frame. `view` uses it.
- `house`, `panes`: the front of a house, and a window with four panes. Give them the pen of `view` or `placed`.
- `cameraMove`: what a camera sees at the start and now, above the same place from above. For a camera that turns or travels. `seenFrom` is the rule for both parts: what is inside the cone on the plan is in the picture. `stones` are short lines on the ground that pass by.

`ui.ts`: app screens.
- `appWindow`: an empty app window. It returns the area of the page inside it.
- `button`, `buttonSize`: a button, and its size around its text.
- `greyLines`: lines of text as grey bars, to fill a page.
- `checkRow`: one row of a list, with a square to tick.
- `closeMark`: the X that closes a panel.
- `dim`: the dark layer over a page that waits.
- `scrollBar`: the scroll bar of a page, with where it was at the start.
- `gone`: a dashed place with a short text, for what is no longer there.
- `turningCircle`: the circle that turns during a wait. Yellow only in Spinner.

`visual-effects.ts`: one picture for the effects that lie on top of a picture.
- `scene`: the coyote, two rows of hills and a sun, in a frame of any size. Draw it plain, then add the effect.
- `SUN_RGB`: `SUN` as three numbers, for a figure that writes its dots itself, as `dissolve.ts` does.
- `LAYERS`: its layers from far to near. Give `scene` a function to change one layer, or to put something between two: `scene(pen, at, (draw, layer) => ...)`. What you draw after the last one, `coyote`, lies on the whole picture and is cut at its border, as in `vignette.ts`.
- `layers`: the same layers one by one, without the frame, for an effect that needs each layer alone.
- `copyTo`: copies a whole canvas to a `paper`.
- `apart`: draws a thing in a canvas of its own, as it is or as one flat shape in one color. `putBack` draws it, also moved or pale. See `hit-flash.ts`.
- `chance`: a number from 0 to 1 that looks random, but is always the same for the same `n`.
- `SPOT`: where the coyote stands, as parts of the frame.
- `NIGHT`, `PALE`, `DIM`: the dark of a scene at night, its lines, and the lines of what is further away.
- `nightHero`: the coyote for a dark scene, with light lines. With darker `lines` he almost disappears.

`game-design.ts`: things from games.
- `drawCoin`: a coin.
- `drawSword`: a sword in three sizes (`SWORDS`).
- `drawChest`: a chest: closed, open and empty (grey, with its lid up) or open with a sword in it.
- `drawFireball`: a fireball that flies to the right.
- `drawHeart`: a heart, for life.
- For a faded sword, heart, fireball or enemy, give the color `GREY`. With an alpha, the places where lines cross are darker. The enemy is `drawEnemy` in `game-dev.ts`.
- `climb`, `climbTime`: he jumps from step to step, and the seconds it takes.

`animation.ts`: how the speed of a movement changes, and a coyote with moving parts.
- `copies`: a thing and its copies at equal moments, on the ground, with a mark under it for each. `STEPS` is how many moments; a figure whose copies overlap asks for fewer.
- `moments`: the line of a strip of time with the same moments.
- `speedCurve`: the speed over a strip of time, with its labels. It comes from the same rule that places the copies. `speedAt` gives one speed.
- `bentHero`: the coyote with some parts moved, such as the ears, the tail or the chest, and with his eye open or shut. The figure says where each point goes (`Bend`).

`programming.ts`: how code behaves.
- `eventLines`, `drawEventLines`: two lines of time with a name each: what happens above, what the code does below. The first gives the places, the second draws.
- `waitZone`: the time in which the code waits, in pale yellow over both lines. Draw it before the lines.
- `action`: a dot on the lower line: the code acts.
- `appAndServer`, `drawAppAndServer`: an app, a server, and the ways of the request and the answer between them. The first gives the places, the second draws the two boxes and their names. Both boxes can be taller, something can lie behind the lines of the server, and the server can have another name.
- `message`: a request or an answer on its way: an arrow that grows, with its text above. To stop it earlier, give it a shorter way. Yellow and thicker when the message is the effect.
- `appSays`: what the app shows, in one or two short lines.
- `appWaits`: three dots in the window of the app, while it waits.
- `cross`: this one failed or was refused.
- `drawTable`, `tableRow`, `rowBox`: a database table with the names of its columns, one row (also outside the table), and the place of a row. One column can be yellow.
- `twoTasks`, `taskLine`: two tasks that want the same thing at the same time, each on its own line of time, with the thing between them. The first gives the places, the second draws one line, dashed while the task waits. For race condition and lock.

`game-dev.ts`: movement in a game.
- `trail`: the path of a movement between two moments.
- `clearOf`: where a path has to end so that it does not run through the coyote.
- `drawEnemy`: a round enemy, or a guard. It can be pressed down, look hurt, or be a grey copy of a past moment.
- `hitMarks`: three short lines over an enemy that was hit.
- `drawPiece`: what is drawn on one square of a level: grass, ground, brick or ladder.
- `swordsman`: the coyote with the big sword. `HILT` and `HOLD` say where the blade starts.

`coyote-sim.ts`: the movement of the coyote time figure. Only that figure uses it.
