# Primo (`primo`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Boy)
- **Default Hair Style:** `primo-shaggy`
- **Default Outfit Style:** `red-hoodie-cross`
- **Skins Included:** 1

## 1. Profile Config (`src/game/config.ts` line 1506)
```ts
  {
    id: 'primo',
    name: 'Primo',
    primary: '#B9504D',
    stripe: '#993D3A',
    pants: '#33353A',
    hair: '#2D2421',
    skin: '#EAA977',
    accent: '#CBD5E1',
    hairStyle: 'primo-shaggy',
    outfitStyle: 'red-hoodie-cross',
    isNpc: true,
    bedId: 'boy-bed-l2',
    baseSpeed: 104,
    fleeSpeed: 104,
    jukeStrength: 0,
    jukeFreq: 1,
    fleeLines: [],
    idleLines: [
      'Kwela lang tayo bro!',
      'Content check muna!',
      'Ingat sa rules ah!',
      'Sup Ronnie! Kamusta?',
    ],
    hugLines: [],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
### Line 1800
```ts
  {
    id: 'primo-direk',
    housemateId: 'primo',
    name: 'Direk Primo',
    subtitle: 'Primo · Housemate Skin',
    description: 'Director fit: sleek black long-sleeve shirt & crisp white pants.',
    price: 5000,
    accent: '#334155',
    hair: '#2D2421',
    primary: '#1F2024',
    stripe: '#3F3F46',
    pants: '#F8FAFC',
    outfitAccent: '#FFFFFF',
    hairStyle: 'primo-shaggy',
    outfitStyle: 'black-longsleeve-white-pants',
  },
```

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `4517`: `: prof.outfitStyle === 'red-hoodie-cross'`
- Line `4669`: `} else if (prof.outfitStyle === 'black-longsleeve-white-pants') {`
- Line `5304`: `} else if (prof.outfitStyle === 'black-longsleeve-white-pants') {`
- Line `5567`: `} else if (prof.hairStyle === 'primo-shaggy' || prof.hairStyle === 'allen-curtain') {`
- Line `6040`: `if (prof.hairStyle === 'primo-shaggy') {`
- Line `6438`: `} else if (prof.outfitStyle === 'black-longsleeve-white-pants') {`
- Line `7003`: `case 'red-hoodie-cross': {`
- Line `7148`: `case 'black-longsleeve-white-pants': {`
- Line `7573`: `prof.hairStyle === 'primo-shaggy' ||`
- Line `7967`: `if (prof.hairStyle === 'primo-shaggy') {`
- Line `8367`: `case 'primo-shaggy':`
- Line `8609`: `case 'red-hoodie-cross': {`
- Line `8698`: `case 'black-longsleeve-white-pants': {`
- Line `9173`: `case 'red-hoodie-cross': {`
- Line `9324`: `case 'black-longsleeve-white-pants': {`

### `src/game/renderer.ts` — `primo-shaggy` (line 5567)
```ts
        } else if (prof.hairStyle === 'primo-shaggy' || prof.hairStyle === 'allen-curtain') {
          // Curtain parted waves
          ctx.moveTo(18, 28);
          ctx.bezierCurveTo(15, 13, 25, 4, 40, 6);
          ctx.bezierCurveTo(55, 4, 65, 13, 62, 28);
          ctx.quadraticCurveTo(55, 16, 44, 18);
          ctx.lineTo(40, 11);
          ctx.lineTo(35, 18);
          ctx.quadraticCurveTo(24, 16, 18, 28);
        } else if (prof.hairStyle === 'race-spiky-fade') {
          // Spiky textured top + faded sides
          ctx.moveTo(20, 28);
          ctx.lineTo(19, 17);
          ctx.lineTo(24, 11);
          ctx.lineTo(29, 7);
          ctx.lineTo(35, 10);
          ctx.lineTo(40, 5);
          ctx.lineTo(46, 10);
          ctx.lineTo(52, 7);
          ctx.lineTo(58, 13);
          ctx.lineTo(61, 18);
          ctx.lineTo(60, 28);
          ctx.quadraticCurveTo(54, 18, 48, 20);
          ctx.lineTo(43, 16);
          ctx.lineTo(38, 20);
          ctx.lineTo(33, 16);
          ctx.quadraticCurveTo(26, 18, 20, 28);
        } else if (prof.hairStyle === 'eugene-wolfcut') {
          // Messy wolf-cut bangs
          ctx.moveTo(18, 29);
          ctx.bezierCurveTo(15, 12, 25, 4, 40, 5);
          ctx.bezierCurveTo(55, 4, 65, 12, 62, 29);
          ctx.lineTo(55, 21);
          ctx.lineTo(49, 24);
          ctx.lineTo(44, 18);
          ctx.lineTo(39, 23);
          ctx.lineTo(34, 18);
          ctx.lineTo(27, 24);
```

### `src/game/renderer.ts` — `red-hoodie-cross` (line 4517)
```ts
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

    if (isBack) {
      if (useYogaPose) {
        // Wide squat legs from behind (patalikod) in festive patterned green leggings + sneakers
        if (!hm.isSeated) {
          ctx.save();
          ctx.translate(0, -squatBounceL);
          ctx.beginPath();
          ctx.moveTo(29, 64);
          ctx.quadraticCurveTo(18, 68, 19, 77);
          ctx.lineTo(23, 86);
          ctx.lineTo(31, 85);
```

## 4. SVG Portrait Branches (`src/components/CharacterAvatar.tsx`)
- Line `461`: `profile.outfitStyle === 'black-longsleeve-white-pants') && (`
- Line `1394`: `{profile.outfitStyle === 'black-longsleeve-white-pants' && <rect x="-5.4" y="10.8" width="6.8" height="2.4" fill="#3F3F4`
- Line `1444`: `{profile.outfitStyle === 'black-longsleeve-white-pants' && <rect x="-1.4" y="10.8" width="6.8" height="2.4" fill="#3F3F4`
- Line `1580`: `{profile.outfitStyle === 'red-hoodie-cross' && (`
- Line `1629`: `{profile.outfitStyle === 'black-longsleeve-white-pants' && (`
- Line `1824`: `) : profile.hairStyle === 'primo-shaggy' || profile.hairStyle === 'allen-curtain' ? (`
