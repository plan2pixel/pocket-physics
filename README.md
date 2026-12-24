# Pocket Physics

Eight hands-on physics experiments for kids, made for [Tinkerbin](https://tinkerbin.co.uk).

Each one follows the same loop: **guess** what will happen, **try it** by dragging, tapping and changing things, beat the **challenge**, then read a short **explanation** with the key words.

| Experiment | Topic | School year (England) |
| --- | --- | --- |
| 🪶 Drop Zone | Gravity and air resistance, falling on the Moon and Jupiter | Year 5 |
| 🚗 Slippery Slope | Friction on ice, wood and carpet | Year 5 |
| ⚖️ Seesaw | Levers and moments (force × distance) | Years 5 to 8 |
| 🛟 Sink or Float? | Density and upthrust in water, salty water and oil | Year 7 |
| 💦 Squirt Tank | Water pressure grows with depth | Year 8 |
| 💡 Light It Up | Complete circuits, series and parallel bulbs | Years 4 and 6 |
| 〰️ Dimmer Wire | Resistance, wire length and thickness, V = I × R | Years 8 and 9 |
| 🧲 Magnet Hunt | Magnetic materials, attract and repel | Year 3 |

Play it at **https://plan2pixel.github.io/pocket-physics/**

## Runs anywhere

- No sign-in, no server, no pop-ups. Everything is drawn in the page, so it works inside a sandboxed iframe.
- Fits phones upright, landscape and the 16:9 Tinkerbin player.
- Progress is saved in `localStorage`. Sound waits for your first tap and has a mute button.
- Pause with the ❚❚ button, P or Esc. It also pauses when you switch tabs.

## Develop

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check and build to dist/
```

Built with Vite and TypeScript, with no other runtime libraries. Each experiment is one file in `src/exp/`.

MIT licence.
