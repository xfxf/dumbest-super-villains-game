# Villain Brawl

**[Play Villain Brawl on GitHub Pages](https://xfxf.github.io/dumbest-super-villains-game/)** · Desktop browser · One keyboard · One or two players

This is a test of **Astra 6.3's capabilities**, made just for fun.

[![Villain Brawl. A decorated polar bear faces a deeply worried pig in broken sunglasses.](docs/title.png)](https://xfxf.github.io/dumbest-super-villains-game/)

> The USA is producing the dumbest super villains.

Once upon a time, a villain needed a mountain fortress and a private army. These days a rented corner of Silicon Valley will do. Pick a side and settle it on the roof of the Capitol.

All ten combatants are fictional animal and machine caricatures. Their dossiers contain political satire, absurd inventions, dark humour and strong language.

## Pick a fight

- **1P Arcade** · Defeat all five rivals in a shuffled ladder. Pick a perk between bouts. The fifth rival gets boss health and bonus hype. A continue keeps your perks and resets your score. The high score lives in your browser.
- **2P Versus** · Take turns choosing fighters. Mirror matches are welcome. Rematch to keep a running set score.
- **Chaos** · Grab falling gruel for health, bailouts for hype, a big head for extra damage or red tape to slow your rival. Press **C** at fighter select to turn drops off.
- **Instant Regret** · Press **I** at a perk or results screen for a half-speed replay of the deciding round's last four seconds.

Press **1** or **2** on the title screen. Use the arrows and **Enter** to pick a fighter. In Arcade, **T** cycles through Intern, Henchman and Psychopath. **D** opens dossiers from the title and **R** opens the highlighted fighter's file at selection.

## Controls

| Action | Player 1 | Player 2 |
| --- | --- | --- |
| Move / double-tap to dash | A, D | ←, → |
| Jump | W | ↑ |
| Guard / timed parry | S | ↓ |
| Jab | J | Numpad 1 or comma |
| Launch kick | K | Numpad 2 or period |
| Special / super | L | Numpad 3 or slash |
| Throw | J + K | Both attack keys |
| Rant | U | Numpad 0 or right Shift |

**H** opens the move guide. **Esc** pauses or backs out. **M** toggles audio and **F** toggles fullscreen. Some keyboards drop keys when several are held at once. Try the alternate bindings for Player 2 if that happens.

First to two rounds wins. After 60 seconds the fighter with more HP wins the round. A draw awards neither fighter a point.

Try a jab up close, then tap kick as it connects. Cancel the launcher into your special. The special normally takes 2.7 seconds to recharge. At 100 hype, it becomes a super and ignores the cooldown. Finish a rant for 40 hype or take 70% extra damage if someone interrupts you. Guard in the five ticks before impact to parry. Throw opponents who refuse to stop blocking.

## The cast

| The Old Guard | Signature move | USA's Dumbest | Signature move |
| --- | --- | --- | --- |
| Vladimaw Pootin | Bear Force One | Don Porkleone | Market Crash |
| Vlad the Inhaler | High Stakes | Elongated Tusk | Panel Recall |
| Adolf Howler | Bunker Buster | Scam Altcoin | Token Gruel |
| Cleopaintra | Asp Kisser | Mark Suckerbug | Terms Accepted |
| Napawleon | Nine Lives | Jeff Bozos | Same Day Pain |

## Run locally

Open [docs/index.html](docs/index.html) in a modern desktop browser, or serve the folder with `python -m http.server 8000 --directory docs` and open [localhost](http://localhost:8000/). No install or build step. Run `node --test tests/combat.cjs` for the combat suite.

The simulation runs at 60 Hz. Canvas draws jointed fighters and effects over illustrated stages. Web Audio synthesizes the music and impacts. The browser keeps replay frames in memory. GitHub Pages serves the public game from `main` under `/docs`. The [source repository](https://github.com/xfxf/dumbest-super-villains-game) and game are both public.

Original artwork was made with the built-in image generator. [Art prompts](ART.md) document the asset sources. Press Start 2P, Teko and Chakra Petch are bundled locally with their SIL Open Font Licenses.

