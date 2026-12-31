# The Shattered Crown

An illustrated investigation adventure with 18 locations, five recovered memories, three ending themes and an alternative unbinding route.

## Playing

Tap or click the rings in the picture, or use the list beside it. Everything in the picture is also in the list, so nothing depends on finding a small spot. The result of every action appears at the top of the story, next to the picture.

- **Phone:** picture on top, story and actions below, tools at the bottom edge.
- **PC:** picture and story on the left, actions on the right. Arrows or N/S/E/W/U/D travel, M opens the map, J the journal, I the pack, L looks around again, ? gives a hint, Esc closes.
- **Map:** the realm seen from above. Places you know can be tapped to travel; the rest is under fog.
- **Journeys:** three can be saved side by side in one browser. Nothing is replaced without asking. A checkpoint before the finale lets the last chapter be replayed.

## Story

- The journey opens in the burned village and is played, not read. You choose what to do about Mira, trapped under the beams, before Aldric speaks to you.
- What you did there, and how you answer people later, changes who helps you, what they say, and the epilogue.
- The journal's Evidence page holds the clues you have found. Choose two that belong together to draw a conclusion. Enough conclusions let you face Aldric with what he did. The game can be finished without them.

## Puzzles

The clues to a puzzle are never all in one place, and a sequence is judged only when it is complete, so guessing step by step does not work. `PUZZLES` in `story.mjs` holds the answers.

- **Shrine:** six signs, three rings. The bark in the woods and Aldric's star charts each give half of the rule.
- **Crystal Cavern:** the gate's runes give the lines of a song, and the pipes in the mine give the notes.
- **Sunken Temple:** three linked wheels. Two marks are on the slab, and the third stands in the marsh. A rope tied to the pickaxe is another way across.
- **Shadow Vale:** the stones in the order the places burned, or the compass, once it is out of your hand.
- **Pyraxis:** three questions. The answers come from clues and from conclusions drawn in the journal. A bad answer sends you back to the pass. He can be threatened instead, which costs the shield.

Every place has three hints, and the last one gives the answer.

## Typed commands

Off by default. Turn them on in Settings, or press `/` on a keyboard. `parser.mjs` turns a line such as "tie rope to pickaxe" or "ask Yarrow about the shield" into the same actions the buttons use. Endings cannot be typed.

## Reasons to come back

`secrets.mjs` holds nine hidden scenes, fourteen achievements and the rules for the book that remembers them. There are seven endings (their text is in `story.mjs`): three beside the bound Crown, one that never binds it, one for a traveller whom everybody trusts, one with Aldric's own chalk, and one at the inn. What has been found is kept in the browser across all three journeys, and finishing a journey changes the start of the next one. The Discoveries page gives a hint for each thing still missing.

## Structure

- `dialogue.mjs` holds the greetings, topics and replies of everyone you can talk to, and when each one is offered.
- `data.js` holds the original text, `story.mjs` the revised descriptions, evidence, memories and mechanisms.
- `engine.mjs` owns the journey's state and its rules, with no page, timer or storage code.
- `saves.mjs` keeps the three journeys. Slot 1 uses the storage names from before slots existed, so older saves carry on.
- `art.mjs` decides which pictures match the current state and where things can be tapped. `weather.mjs` draws embers, snow and mist. `audio.mjs` plays the recordings, and `sounds.mjs` decides which one belongs to a place or an event.
- `game.js`, `index.html` and `style.css` are the page.

## Pictures

Every picture is our own 3D model, rendered to a file. The models are Python code in `art-source/`: `kit.py` (materials, trees, stonework, lights), `people.py` (the characters), `scenes.py` (the 18 places, the cover and the map) and `render.py`.

A place is rendered once as you first find it. Each change (an item taken, a gate opened, somebody arriving) is a small transparent patch over it. Rendering also writes `art/index.mjs`, which records where each object sits in its picture.

```sh
pip install bpy numpy pillow
cd games/textadventure/art-source
python render.py scene ancient_shrine   # one place; no name renders all
python render.py portrait aldric-kind   # one face
python render.py index                  # update art/index.mjs afterwards
```

The game itself needs none of this.

## Sound

Every place has its own ambience, every region its own music, and the endings have theirs. Nothing is downloaded before the first tap, and each file is fetched only when it is first needed. Effects and music have separate volumes in Settings.

The files in `sound/` were made with ElevenLabs from the descriptions in `sound-source/make.py`. Making new ones costs credits; `process` only trims and levels, and is free. The credit line in Settings should stay, because some ElevenLabs plans require it for music.

```sh
export ELEVENLABS_API_KEY=...
python games/textadventure/sound-source/make.py generate village   # one sound; it is never made twice
python games/textadventure/sound-source/make.py process village
```

## Run and verify

Serve the repository using its normal static server and open `/games/textadventure/`. There is no game-specific build step or dependency installation.

From the repository root:

```sh
node games/textadventure/tests/engine.test.mjs
node games/textadventure/tests/audio.test.mjs
node games/textadventure/tests/art.test.mjs
node games/textadventure/tests/saves.test.mjs
node games/textadventure/tests/parser.test.mjs
node games/textadventure/review/audit.mjs
```

Engine coverage includes all 24 orders of collecting shards 2–5, each of the three endings, both choices in the opening, connecting clues early, late or never, the unbound release, four dragon branches, his bad answers, both temple solutions from every wheel position, optional tool omissions, knight assistance, save restoration after every action in the route fixture, partial mechanisms, reachability, safe dialogue, terminal guards, hint limits and content references. Audio tests check that nothing loads before a tap, that quick travel leaves only the last place sounding, muting, missing files, and that every sound has a file and every file is used.

Art tests check that every place, patch and face has its file, that everything a traveller can act on can be tapped, and that tap targets do not overlap on a phone. Save tests cover older saves, three separate journeys, damaged data and blocked storage.

Parser tests cover ordinary sentences, puzzles typed in one line, and nonsense.

The historical findings are in `GAMEPLAY_REVIEW.md`. Journeys and endings stay in this browser; there is no cloud synchronization.
