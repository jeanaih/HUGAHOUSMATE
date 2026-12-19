# Anthony (`anthony`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Boy)
- **Default Hair Style:** `anthony-part`
- **Default Outfit Style:** `white-tank-pants`
- **Skins Included:** 0

## 1. Profile Config (`src/game/config.ts` line 1610)
```ts
  {
    id: 'anthony',
    name: 'Anthony',
    primary: '#F8FAFC',
    stripe: '#CBD5E1',
    pants: '#2D333F',
    hair: '#2B2320',
    skin: '#E5A170',
    accent: '#FFFFFF',
    hairStyle: 'anthony-part',
    outfitStyle: 'white-tank-pants',
    isNpc: true,
    bedId: 'boy-bed-r3',
    baseSpeed: 114,
    fleeSpeed: 114,
    jukeStrength: 0,
    jukeFreq: 1,
    fleeLines: [],
    idleLines: [
      'Time to hit the weights, bro! 💪',
      "No days off, let's get a pump!",
      "What's good, Ronnie?",
      'Easy reps today, man!',
    ],
    hugLines: [],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
_No shop skins yet._

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `4534`: `prof.outfitStyle === 'white-tank-pants' ||`
- Line `5606`: `} else if (prof.hairStyle === 'anthony-part') {`
- Line `7105`: `case 'white-tank-pants': {`
- Line `7575`: `prof.hairStyle === 'anthony-part'`
- Line `8370`: `case 'anthony-part': {`
- Line `8669`: `case 'white-tank-pants': {`
- Line `9280`: `case 'white-tank-pants': {`

### `src/game/renderer.ts` — `anthony-part` (line 5606)
```ts
        } else if (prof.hairStyle === 'anthony-part') {
          // Middle-parted hair with loose front strand
          ctx.moveTo(19, 28);
          ctx.bezierCurveTo(17, 13, 27, 4, 40, 6);
          ctx.bezierCurveTo(53, 4, 63, 13, 61, 28);
          ctx.quadraticCurveTo(56, 17, 49, 17);
          ctx.quadraticCurveTo(50, 23, 46, 26);
          ctx.quadraticCurveTo(46, 19, 41, 16);
          ctx.lineTo(40, 11);
          ctx.lineTo(37, 16);
          ctx.quadraticCurveTo(26, 16, 19, 28);
        } else if (prof.hairStyle === 'gehlee-kpop-buns') {
          // Parted blonde idol bangs + lifted roots
          ctx.moveTo(18, 29);
          ctx.bezierCurveTo(15.5, 12.5, 25.5, 3.5, 40, 5);
          ctx.bezierCurveTo(54.5, 3.5, 64.5, 12.5, 62, 29);
          ctx.quadraticCurveTo(57, 17, 42, 16);
          ctx.lineTo(40, 11);
          ctx.lineTo(38, 16);
          ctx.quadraticCurveTo(23, 17, 18, 29);
        } else {
          ctx.moveTo(19, 28);
          ctx.bezierCurveTo(16, 13, 26, 5, 40, 5);
          ctx.bezierCurveTo(54, 5, 64, 13, 61, 28);
          ctx.quadraticCurveTo(55, 18, 46, 19);
          ctx.quadraticCurveTo(40, 14, 34, 19);
          ctx.quadraticCurveTo(25, 18, 19, 28);
        }
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Soft cheek-framing curtain bangs & layered side locks
        if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {
          ctx.fillStyle = prof.hair;
          ctx.strokeStyle = INK;
```

### `src/game/renderer.ts` — `white-tank-pants` (line 4534)
```ts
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
          ctx.beginPath();
          ctx.arc(22.5, 78, 1.2, 0, Math.PI * 2);
          ctx.fill();
```

## 4. SVG Portrait Branches (`src/components/CharacterAvatar.tsx`)
- Line `1072`: `profile.outfitStyle === 'white-tank-pants' ||`
- Line `1614`: `{profile.outfitStyle === 'white-tank-pants' && (`
- Line `1848`: `) : profile.hairStyle === 'anthony-part' ? (`
