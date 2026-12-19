# Eugene (`eugene`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Boy)
- **Default Hair Style:** `eugene-wolfcut`
- **Default Outfit Style:** `ringer-tee-denim`
- **Skins Included:** 0

## 1. Profile Config (`src/game/config.ts` line 1558)
```ts
  {
    id: 'eugene',
    name: 'Eugene',
    primary: '#FFFFFF',
    stripe: '#2B1B12',
    pants: '#314B6E',
    hair: '#2E2623',
    skin: '#F3BA8E',
    accent: '#4A6FA5',
    hairStyle: 'eugene-wolfcut',
    outfitStyle: 'ringer-tee-denim',
    isNpc: true,
    bedId: 'boy-bed-r1',
    baseSpeed: 108,
    fleeSpeed: 108,
    jukeStrength: 0,
    jukeFreq: 1,
    fleeLines: [],
    idleLines: [
      'Just chilling around the house.',
      'Hey man, how is it going?',
      'Need some fresh air outside.',
      'Love the vibe today!',
    ],
    hugLines: [],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
_No shop skins yet._

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `4663`: `} else if (prof.outfitStyle === 'ringer-tee-denim') {`
- Line `5285`: `} else if (prof.outfitStyle === 'ringer-tee-denim') {`
- Line `5594`: `} else if (prof.hairStyle === 'eugene-wolfcut') {`
- Line `6424`: `} else if (prof.outfitStyle === 'ringer-tee-denim') {`
- Line `7064`: `case 'ringer-tee-denim': {`
- Line `7562`: `} else if (prof.hairStyle === 'eugene-wolfcut') {`
- Line `8368`: `case 'eugene-wolfcut':`
- Line `8641`: `case 'ringer-tee-denim': {`
- Line `9236`: `case 'ringer-tee-denim': {`

### `src/game/renderer.ts` — `eugene-wolfcut` (line 5594)
```ts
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
          ctx.lineTo(23, 20);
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
```

### `src/game/renderer.ts` — `ringer-tee-denim` (line 4663)
```ts
          } else if (prof.outfitStyle === 'ringer-tee-denim') {
            ctx.fillStyle = INK;
            ctx.fillRect(ox + 0.6, 11.2, 6.8, 2.5);
          } else if (prof.outfitStyle === 'gehlee-kpop-idol') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(ox + 0.6, 10.8, 6.8, 2.6);
          } else if (prof.outfitStyle === 'black-longsleeve-white-pants') {
            ctx.fillStyle = '#3F3F46';
            ctx.fillRect(ox + 0.6, 10.8, 6.8, 2.4);
          } else if (prof.outfitStyle === 'gehlee-princess-pareh') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(ox + 2.8, 1, 2.4, 12);
            ctx.fillRect(ox + 0.8, 5, 6.4, 2.2);
            ctx.fillStyle = '#3B82F6';
            ctx.fillRect(ox + 0.8, 9.5, 6.4, 1.8);
          }
          if (prof.outfitStyle === 'gehlee-kpop-idol') {
            ctx.beginPath();
            ctx.ellipse(ox + 4, 15.8, 5.1, 4.6, 0, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.lineWidth = 1.9;
            ctx.strokeStyle = INK;
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(ox + 4, 15.5, 3.8, 0, Math.PI * 2);
            ctx.fillStyle = prof.skin;
            ctx.fill();
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }
          if (hm.isCooking && side === 1) {
            // Wooden spatula extending toward stove pan
            roundRectPath(ctx, ox + 2.5, 16, 3, 13, 1.5);
            ctx.fillStyle = '#A86E40';
            ctx.fill();
            ctx.lineWidth = 1.4;
```

## 4. SVG Portrait Branches (`src/components/CharacterAvatar.tsx`)
- Line `1392`: `{profile.outfitStyle === 'ringer-tee-denim' && <rect x="-5.4" y="10.5" width="6.8" height="2.5" fill="#2B1B12" />}`
- Line `1440`: `{profile.outfitStyle === 'ringer-tee-denim' && (`
- Line `1599`: `{profile.outfitStyle === 'ringer-tee-denim' && (`
- Line `1840`: `) : profile.hairStyle === 'eugene-wolfcut' ? (`
