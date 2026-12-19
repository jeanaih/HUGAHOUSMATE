# Lorelaine (`lorelaine`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Girl)
- **Default Hair Style:** `braid-waves`
- **Default Outfit Style:** `shirt-tie`
- **Skins Included:** 0

## 1. Profile Config (`src/game/config.ts` line 1301)
```ts
  {
    id: 'lorelaine',
    name: 'Lorelaine',
    primary: '#F8FAFC',
    stripe: '#334155',
    pants: '#374151',
    hair: '#4B3222',
    skin: '#FAD3B6',
    accent: '#CBD5E1',
    hairStyle: 'braid-waves',
    outfitStyle: 'shirt-tie',
    bedId: 'girl-bed-l3',
    baseSpeed: 116,
    fleeSpeed: 254,
    jukeStrength: 0.42,
    jukeFreq: 2.7,
    fleeLines: ['Ayan na sya!', 'Wait lang!', 'Oh nooo!'],
    idleLines: [
      'Higa muna saglit~',
      'Nap mode muna!',
      'Duet tayo mamaya? 🎶',
      'Charge social battery~',
    ],
    hugLines: ['Goodnight! 💕', 'So sweet mo!', 'Aww, hug back!'],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
_No shop skins yet._

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `4745`: `} else if (prof.outfitStyle === 'shirt-tie') {`
- Line `4963`: `} else if (prof.hairStyle === 'braid-waves') {`
- Line `5463`: `} else if (prof.outfitStyle === 'shirt-tie') {`
- Line `6605`: `case 'braid-waves': {`
- Line `6846`: `case 'shirt-tie': {`
- Line `7355`: `prof.hairStyle === 'braid-waves' ||`
- Line `7768`: `} else if (prof.outfitStyle === 'shirt-tie') {`
- Line `8084`: `case 'braid-waves': {`
- Line `8479`: `case 'shirt-tie': {`
- Line `9003`: `case 'shirt-tie': {`

### `src/game/renderer.ts` — `braid-waves` (line 4963)
```ts
      } else if (prof.hairStyle === 'braid-waves') {
        ctx.beginPath();
        ctx.moveTo(19, 21);
        ctx.bezierCurveTo(14, 30, 14, 45, 17.5, 55.5);
        ctx.quadraticCurveTo(24, 58, 31, 55.5);
        ctx.quadraticCurveTo(40, 57, 49, 55.5);
        ctx.quadraticCurveTo(56, 58, 62.5, 55.5);
        ctx.bezierCurveTo(66, 45, 66, 30, 61, 21);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#9A6B3B';
        ctx.fillRect(19, 49, 10, 5.5);
        ctx.fillRect(51, 49, 10, 5.5);
      } else if (prof.hairStyle === 'straight-long') {
        ctx.beginPath();
        ctx.moveTo(19, 21);
        ctx.bezierCurveTo(16, 32, 16, 46, 17.5, 57.5);
        ctx.quadraticCurveTo(25, 59.5, 40, 58.5);
        ctx.quadraticCurveTo(55, 59.5, 62.5, 57.5);
        ctx.bezierCurveTo(64, 46, 64, 32, 61, 21);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'blonde-ponytail') {
        ctx.beginPath();
        ctx.ellipse(21, 31, 9.5, 17, 0.35, 0, Math.PI * 2);
        ctx.fillStyle = '#DFC487';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
```

### `src/game/renderer.ts` — `shirt-tie` (line 4745)
```ts
      } else if (prof.outfitStyle === 'shirt-tie') {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(19, 34, 3.8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(61, 34, 3.8, 0, Math.PI * 2);
        ctx.stroke();
      } else if (
        prof.outfitStyle === 'pink-dress' ||
        prof.outfitStyle === 'gold-coord' ||
        prof.outfitStyle === 'tee-khaki'
      ) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(19, 33, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(61, 33, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (prof.hairStyle === 'race-spiky-fade') {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(60.5, 35.5, 2.7, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Back of head + full back hair
      this.drawHousemateBackHair(ctx, prof);
      ctx.restore();
    } else if (isSide) {
      this.drawHousemateSideView(
```

## 4. SVG Portrait Branches (`src/components/CharacterAvatar.tsx`)
- Line `323`: `{profile.hairStyle === 'braid-waves' && (`
- Line `435`: `{profile.outfitStyle === 'shirt-tie' && (`
- Line `513`: `{profile.outfitStyle === 'shirt-tie' && (`
- Line `1157`: `{profile.hairStyle === 'braid-waves' && (`
- Line `1518`: `{profile.outfitStyle === 'shirt-tie' && (`
- Line `1704`: `{profile.outfitStyle === 'shirt-tie' && (`
