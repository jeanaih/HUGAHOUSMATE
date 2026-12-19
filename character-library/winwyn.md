# Winwyn (`winwyn`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Girl)
- **Default Hair Style:** `bob`
- **Default Outfit Style:** `gold-coord`
- **Skins Included:** 0

## 1. Profile Config (`src/game/config.ts` line 1406)
```ts
  {
    id: 'winwyn',
    name: 'Winwyn',
    primary: '#D4A738',
    stripe: '#B88921',
    pants: '#D4A738',
    hair: '#35251E',
    skin: '#F7CCA9',
    accent: '#FEF3C7',
    hairStyle: 'bob',
    outfitStyle: 'gold-coord',
    bedId: 'girl-bed-r3',
    baseSpeed: 120,
    fleeSpeed: 258,
    jukeStrength: 0.44,
    jukeFreq: 2.6,
    fleeLines: ['Ayan na sya!', 'Too fast!', 'Wooooh!'],
    idleLines: [
      'Luto muna si Mama Wyn! 🍳',
      'Kumain na ba lahat?',
      'Kitchen check!',
      'Kain na mga anak!',
    ],
    hugLines: ['So sweet, Ronnie!', 'Goodnight!', 'Love the hug! 💕'],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
_No shop skins yet._

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `4531`: `prof.outfitStyle === 'gold-coord' ||`
- Line `4756`: `prof.outfitStyle === 'gold-coord' ||`
- Line `5020`: `} else if (prof.hairStyle === 'bob') {`
- Line `5474`: `prof.outfitStyle === 'gold-coord' ||`
- Line `6665`: `case 'bob': {`
- Line `6935`: `case 'gold-coord': {`
- Line `7357`: `prof.hairStyle === 'bob' ||`
- Line `7776`: `prof.outfitStyle === 'gold-coord' ||`
- Line `8153`: `case 'bob': {`
- Line `8551`: `case 'gold-coord': {`
- Line `9098`: `case 'gold-coord': {`

### `src/game/renderer.ts` — `bob` (line 5020)
```ts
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
        ctx.quadraticCurveTo(50, 43.5, 58, 42);
        ctx.bezierCurveTo(63, 38, 63.5, 30, 60, 23);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'nathan-headband') {
        // Low curly back bun + yellow bandana tie tail on left
        ctx.beginPath();
        ctx.ellipse(21, 39, 7, 8, 0.25, 0, Math.PI * 2);
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
```

### `src/game/renderer.ts` — `gold-coord` (line 4531)
```ts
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
          ctx.lineTo(28, 76);
          ctx.quadraticCurveTo(30, 72, 35, 72);
          ctx.closePath();
          ctx.fillStyle = '#2E7D4F';
          ctx.fill();
          ctx.lineWidth = 2.3;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(24, 73, 1.2, 0, Math.PI * 2);
          ctx.arc(26.5, 81.5, 1.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#EF4444';
```

## 4. SVG Portrait Branches (`src/components/CharacterAvatar.tsx`)
- Line `378`: `{profile.hairStyle === 'bob' && (`
- Line `520`: `profile.outfitStyle === 'gold-coord' ||`
- Line `1064`: `profile.outfitStyle === 'gold-coord'`
- Line `1212`: `{profile.hairStyle === 'bob' && (`
- Line `1553`: `{profile.outfitStyle === 'gold-coord' && (`
- Line `1711`: `profile.outfitStyle === 'gold-coord' ||`
