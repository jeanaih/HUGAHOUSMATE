# Victoria (`victoria`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Girl)
- **Default Hair Style:** `high-side-ponytail`
- **Default Outfit Style:** `white-halter-dress`
- **Skins Included:** 0

## 1. Profile Config (`src/game/config.ts` line 1431)
```ts
  {
    id: 'victoria',
    name: 'Victoria',
    primary: '#FFFFFF',
    stripe: '#E2E8F0',
    pants: '#FFFFFF',
    hair: '#2D2320',
    skin: '#EAA874',
    accent: '#FBBF24',
    hairStyle: 'high-side-ponytail',
    outfitStyle: 'white-halter-dress',
    bedId: 'girl-bed-r4',
    baseSpeed: 117,
    fleeSpeed: 254,
    jukeStrength: 0.37,
    jukeFreq: 2.4,
    fleeLines: ['Ayan na sya!', 'Catch me first!', 'Wait lang!'],
    idleLines: [
      'Upo muna dito~',
      'Chika time sa sofa!',
      'Sing tayo mamaya~ 🎶',
      'Good vibes~',
    ],
    hugLines: ['Aray ko poh!'],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
_No shop skins yet._

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `4506`: `prof.outfitStyle === 'white-halter-dress' ||`
- Line `4532`: `prof.outfitStyle === 'white-halter-dress' ||`
- Line `4725`: `if (prof.outfitStyle === 'white-halter-dress') {`
- Line `5001`: `} else if (prof.hairStyle === 'high-side-ponytail') {`
- Line `5425`: `if (prof.outfitStyle === 'white-halter-dress') {`
- Line `5535`: `} else if (prof.hairStyle === 'high-side-ponytail') {`
- Line `6645`: `case 'high-side-ponytail': {`
- Line `6948`: `case 'white-halter-dress': {`
- Line `7583`: `} else if (prof.hairStyle === 'high-side-ponytail') {`
- Line `7752`: `if (prof.outfitStyle === 'white-halter-dress') {`
- Line `8133`: `case 'high-side-ponytail': {`
- Line `8564`: `case 'white-halter-dress': {`
- Line `9112`: `case 'white-halter-dress': {`

### `src/game/renderer.ts` — `high-side-ponytail` (line 5001)
```ts
      } else if (prof.hairStyle === 'high-side-ponytail') {
        // High sweeping ponytail on left side + tan hair tie
        ctx.beginPath();
        ctx.moveTo(27, 13);
        ctx.bezierCurveTo(10, 6, 4, 28, 12, 48);
        ctx.quadraticCurveTo(21, 52, 27, 42);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(24, 15, 4.5, 2.6, -0.45, 0, Math.PI * 2);
        ctx.fillStyle = '#D7B98E';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (prof.hairStyle === 'bob') {
        ctx.beginPath();
        ctx.moveTo(19, 21);
        ctx.bezierCurveTo(15, 28, 15.5, 38, 19.5, 43.5);
        ctx.quadraticCurveTo(26, 45, 40, 44.5);
        ctx.quadraticCurveTo(54, 45, 60.5, 43.5);
        ctx.bezierCurveTo(64.5, 38, 65, 28, 61, 21);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'pixie-part' || prof.hairStyle === 'mikee-christmas-yoga') {
        // Soft tapered pixie-bob nape framing behind the neck
        ctx.beginPath();
        ctx.moveTo(20, 23);
        ctx.bezierCurveTo(16.5, 30, 17, 38, 22, 42);
        ctx.quadraticCurveTo(30, 43.5, 40, 43);
```

### `src/game/renderer.ts` — `white-halter-dress` (line 4506)
```ts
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
- Line `357`: `{profile.hairStyle === 'high-side-ponytail' && (`
- Line `421`: `{profile.outfitStyle === 'white-halter-dress' && (`
- Line `497`: `{profile.outfitStyle === 'white-halter-dress' && (`
- Line `541`: `) : profile.hairStyle === 'high-side-ponytail' ? (`
- Line `1054`: `profile.outfitStyle === 'white-halter-dress' ||`
- Line `1063`: `profile.outfitStyle === 'white-halter-dress' ||`
- Line `1069`: `profile.outfitStyle === 'white-halter-dress' ||`
- Line `1191`: `{profile.hairStyle === 'high-side-ponytail' && (`
- Line `1559`: `{profile.outfitStyle === 'white-halter-dress' && (`
- Line `1688`: `{profile.outfitStyle === 'white-halter-dress' && (`
- Line `1791`: `) : profile.hairStyle === 'high-side-ponytail' ? (`
