# Bellwake

A top-down choose-your-own-adventure game made for phones. Chapter one: the island nobody leaves.

You wake up in a cave with a leaf in your hair, on an island nobody has ever left. There are three ways to escape. Pick a plan, follow the golden trail, or ignore it and go exploring. What you do along the way gets written into your story.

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
| Goals | tap the goal bar | G |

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
| `js/guide.js` | goals, the golden trail, name tags and item cards |
| `js/main.js` | the screen, buttons, menus, saving and ending scenes |
| `js/core.js` | sound, music and maths helpers |

To change a conversation, find the character's name in `js/story.js`. `d.say('...')` makes them talk, and `d.ask('...', [['key', 'What the button says']])` gives the player a choice.
