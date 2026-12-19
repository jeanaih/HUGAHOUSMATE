# Lexi (`lexi`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Girl)
- **Default Hair Style:** `wavy-long`
- **Default Outfit Style:** `pink-dress`
- **Skins Included:** 0

## 1. Profile Config (`src/game/config.ts` line 1346)
```ts
  {
    id: 'lexi',
    name: 'Lexi',
    primary: '#FBCFE8',
    stripe: '#F9A8D4',
    pants: '#FBCFE8',
    hair: '#4E3424',
    skin: '#FCE0CB',
    accent: '#FFFFFF',
    hairStyle: 'wavy-long',
    outfitStyle: 'pink-dress',
    bedId: 'girl-bed-l5',
    baseSpeed: 118,
    fleeSpeed: 256,
    jukeStrength: 0.48,
    jukeFreq: 2.9,
    fleeLines: ["You're too young for me!", "I'm too old for you!"],
    idleLines: ['Asan snacks?', 'So pretty!', 'Chika sa kitchen!'],
    hugLines: ['Aww, so sweet!', 'Goodnight! 💕', 'Thank you, Ronnie!'],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
_No shop skins yet._

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `4505`: `prof.outfitStyle === 'pink-dress' ||`
- Line `4513`: `: prof.outfitStyle === 'pink-dress' || prof.outfitStyle === 'pink-tube-dress'`
- Line `4530`: `prof.outfitStyle === 'pink-dress' ||`
- Line `4755`: `prof.outfitStyle === 'pink-dress' ||`
- Line `4802`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `4845`: `prof.hairStyle === 'wavy-long' ||`
- Line `5473`: `prof.outfitStyle === 'pink-dress' ||`
- Line `5522`: `} else if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `5641`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `6502`: `case 'wavy-long':`
- Line `6506`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `6881`: `case 'pink-dress': {`
- Line `7353`: `(prof.hairStyle === 'wavy-long' ||`
- Line `7432`: `} else if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `7775`: `prof.outfitStyle === 'pink-dress' ||`
- Line `7997`: `case 'wavy-long':`
- Line `8000`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `8501`: `case 'pink-dress': {`
- Line `9040`: `case 'pink-dress': {`

### `src/game/renderer.ts` — `wavy-long` (line 4802)
```ts
      if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {
        // Gehlee's layered Korean hush cut / wolf cut: lush multi-tiered feathered wings fanning past both shoulders
        ctx.beginPath();
        ctx.moveTo(20, 18);
        ctx.bezierCurveTo(12, 24, 9, 34, 13.5, 40.5);
        // Upper cheek flick
        ctx.quadraticCurveTo(11, 44, 8.5, 46);
        ctx.quadraticCurveTo(11.5, 47.5, 14.5, 47);
        // Mid shoulder flick
        ctx.quadraticCurveTo(11.5, 51, 9.5, 54);
        ctx.quadraticCurveTo(13.5, 55.5, 17, 54.5);
        // Lower feathery flick
        ctx.quadraticCurveTo(16, 58, 18, 60.5);
        ctx.quadraticCurveTo(23.5, 58.5, 29, 55.5);
        ctx.quadraticCurveTo(40, 57.5, 51, 55.5);
        ctx.quadraticCurveTo(56.5, 58.5, 62, 60.5);
        ctx.quadraticCurveTo(64, 58, 63, 54.5);
        ctx.quadraticCurveTo(66.5, 55.5, 70.5, 54);
        ctx.quadraticCurveTo(68.5, 51, 65.5, 47);
        ctx.quadraticCurveTo(68.5, 47.5, 71.5, 46);
        ctx.quadraticCurveTo(69, 44, 66.5, 40.5);
        ctx.bezierCurveTo(71, 34, 68, 24, 60, 18);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Inner curved strand creases emphasizing the feathered layers
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(18.5, 38);
        ctx.quadraticCurveTo(14.5, 43.5, 15, 46.5);
        ctx.moveTo(19, 47);
        ctx.quadraticCurveTo(16.5, 51.5, 17.5, 54.5);
        ctx.moveTo(61.5, 38);
```

### `src/game/renderer.ts` — `pink-dress` (line 4505)
```ts
      prof.outfitStyle === 'pink-dress' ||
      prof.outfitStyle === 'white-halter-dress' ||
      prof.outfitStyle === 'pink-tube-dress' ||
      prof.outfitStyle === 'gehlee-kpop-idol' ||
      prof.outfitStyle === 'nathan-papa-geng-geng';
    const shoeColor =
      prof.outfitStyle === 'nathan-papa-geng-geng'
        ? '#7C4A26'
        : prof.outfitStyle === 'pink-dress' || prof.outfitStyle === 'pink-tube-dress'
          ? '#FCE7F3'
          : prof.outfitStyle === 'rams-tee-jeans'
            ? '#FDE047'
            : prof.outfitStyle === 'red-hoodie-cross'
              ? '#B9504D'
              : '#F8FAFC';
    const sockColor = prof.outfitStyle === 'gehlee-kpop-idol' ? '#E0F2FE' : undefined;
    const legColor =
      prof.outfitStyle === 'gehlee-ball-night'
        ? '#F1F5F9'
        : bareLegs
          ? prof.skin
          : prof.pants;

    const sleeveless =
      prof.outfitStyle === 'patchwork-halter' ||
      prof.outfitStyle === 'pink-dress' ||
      prof.outfitStyle === 'gold-coord' ||
      prof.outfitStyle === 'white-halter-dress' ||
      prof.outfitStyle === 'pink-tube-dress' ||
      prof.outfitStyle === 'white-tank-pants' ||
      prof.outfitStyle === 'gehlee-ball-night' ||
      prof.outfitStyle === 'mikee-christmas-yoga';
    const sleeveColor = sleeveless ? prof.skin : prof.primary;
    const isChristmasYoga = prof.outfitStyle === 'mikee-christmas-yoga';
    const useYogaPose =
      isChristmasYoga && !hm.inBed && !hm.isSeated && !hm.onTreadmill && !hm.isLying;
    const squatBounceL = moving ? Math.max(0, Math.sin(hm.animTime * 12)) * 3 : 0;
    const squatBounceR = moving ? Math.max(0, -Math.sin(hm.animTime * 12)) * 3 : 0;
```

## 4. SVG Portrait Branches (`src/components/CharacterAvatar.tsx`)
- Line `264`: `{profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
- Line `282`: `) : (profile.hairStyle === 'wavy-long' ||`
- Line `519`: `{(profile.outfitStyle === 'pink-dress' ||`
- Line `549`: `) : profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
- Line `1053`: `profile.outfitStyle === 'pink-dress' ||`
- Line `1061`: `: profile.outfitStyle === 'pink-dress' ||`
- Line `1071`: `profile.outfitStyle === 'pink-dress' ||`
- Line `1091`: `{profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
- Line `1109`: `) : (profile.hairStyle === 'wavy-long' ||`
- Line `1531`: `{profile.outfitStyle === 'pink-dress' && (`
- Line `1710`: `{(profile.outfitStyle === 'pink-dress' ||`
- Line `1744`: `) : profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
