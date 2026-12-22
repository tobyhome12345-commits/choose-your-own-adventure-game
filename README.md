# Bellwake

A top-down choose-your-own-adventure game made for phones. Chapter one: the island nobody leaves.

You wake up in a cave with a leaf in your hair, on an island nobody has ever left. There are three ways to escape, and plenty of puzzles in the way. Nobody tells you how they work: look closely, whack things, and see what changes. You can't break anything for good. What you do along the way gets written into your story.

## Playing

Open `index.html` in a browser. There is nothing to install or build.

| | Phone | Keyboard |
|---|---|---|
| Walk | drag anywhere | WASD or arrows |
| Run | drag further | hold Shift |
| Talk, pick up, whack | big yellow button | Space or E |
| Use a tool | white button | F |
| Swap tool | small button | Q |
| Map, bag | buttons at the top | M, I |

The game saves by itself in your browser.

## Changing things

| File | What's in it |
|---|---|
| `js/story.js` | everything anyone says, every choice, and the endings |
| `js/world.js` | the map: places, paths, where people and objects go |
| `js/people.js` | how characters, animals and icons are drawn |
| `js/art.js` | how trees, houses and objects are drawn |
| `js/ground.js` | how the grass, sand, snow and water are painted |
| `js/game.js` | the rules: moving, tools, cooking, Grumbles, secrets |
| `js/puzzle.js` | how the puzzles work and look (spoilers!). Where their pieces stand is in `js/world.js` |
| `js/guide.js` | item cards, name tags, and the optional guide (off unless you turn on "Guide me" in the Bag) |
| `js/main.js` | the screen, buttons, menus, saving and ending scenes |
| `js/core.js` | sound, music and maths helpers |

To change a conversation, find the character's name in `js/story.js`. `d.say('...')` makes them talk, and `d.ask('...', [['key', 'What the button says']])` gives the player a choice.

**One art rule:** if you can use it, pick it up, break it or burn it, it has a dark outline. Scenery doesn't.

**One puzzle rule:** the clue is always something you can see, right there. No instructions, no timers, no getting stuck. If you stand near a puzzle for about a minute, your character mutters something they've noticed, but never the answer.
