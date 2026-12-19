# PBB House — Character Library (Copy Only)

This folder contains **individual reference copies** of all **18 chibi characters**, including their exact profile data, **all shop skins**, and their Canvas/SVG rendering branch pointers from `src/`.

> **Important:** The live game does **not** import from `/character-library/`. It still reads from `src/game/config.ts`, `src/game/renderer.ts`, and `src/components/CharacterAvatar.tsx`.

## How to Use This Folder
1. Open any character file below to inspect or redesign their colors, hair, outfit, or skins.
2. To **add a new skin**, append a `HousemateSkin` block inside that character file.
3. To **add a new character**, create a new `<id>.md` copy using one of the existing files as a template.
4. Once ready, tell the assistant which file(s) you updated and ask to apply them into `src/`.

## All 18 Characters

| ID | Name | Group | Skins | File |
| --- | --- | --- | ---: | --- |
| `ronnie` | Ronnie | Special Cast (Hugger / Playable) | 1 | [`ronnie.md`](./ronnie.md) |
| `jeo` | Jeo | Special Cast (Guard / Mop Cleaner) | 2 | [`jeo.md`](./jeo.md) |
| `gehlee` | Gehlee | Housemate (Girl) | 3 | [`gehlee.md`](./gehlee.md) |
| `mikee` | Mikee | Housemate (Girl) | 1 | [`mikee.md`](./mikee.md) |
| `lorelaine` | Lorelaine | Housemate (Girl) | 0 | [`lorelaine.md`](./lorelaine.md) |
| `daniela` | Daniela | Housemate (Girl) | 0 | [`daniela.md`](./daniela.md) |
| `lexi` | Lexi | Housemate (Girl) | 0 | [`lexi.md`](./lexi.md) |
| `bela` | Bela | Housemate (Girl) | 0 | [`bela.md`](./bela.md) |
| `lans` | Lans | Housemate (Girl) | 0 | [`lans.md`](./lans.md) |
| `winwyn` | Winwyn | Housemate (Girl) | 0 | [`winwyn.md`](./winwyn.md) |
| `victoria` | Victoria | Housemate (Girl) | 0 | [`victoria.md`](./victoria.md) |
| `yza` | Yza | Housemate (Girl) | 0 | [`yza.md`](./yza.md) |
| `nathan` | Nathan | Housemate (Boy) | 1 | [`nathan.md`](./nathan.md) |
| `primo` | Primo | Housemate (Boy) | 1 | [`primo.md`](./primo.md) |
| `race` | Race | Housemate (Boy) | 0 | [`race.md`](./race.md) |
| `eugene` | Eugene | Housemate (Boy) | 0 | [`eugene.md`](./eugene.md) |
| `allen` | Allen | Housemate (Boy) | 1 | [`allen.md`](./allen.md) |
| `anthony` | Anthony | Housemate (Boy) | 0 | [`anthony.md`](./anthony.md) |

_Total skins copied: 10_
