# Lans (`lans`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Girl)
- **Default Hair Style:** `straight-long`
- **Default Outfit Style:** `tee-khaki`
- **Skins Included:** 0

## 1. Profile Config (`src/game/config.ts` line 1386)
```ts
  {
    id: 'lans',
    name: 'Lans',
    primary: '#FFFFFF',
    stripe: '#E2E8F0',
    pants: '#D6C3A5',
    hair: '#2E221D',
    skin: '#F9D1B4',
    accent: '#FDE68A',
    hairStyle: 'straight-long',
    outfitStyle: 'tee-khaki',
    bedId: 'girl-bed-r2',
    baseSpeed: 114,
    fleeSpeed: 248,
    jukeStrength: 0.3,
    jukeFreq: 2.0,
    fleeLines: ['Ayan na sya!', 'Wag po!', 'Wait lang!'],
    idleLines: ['This is Lans', 'Smile lang lagi!'],
    hugLines: ['Goodnight! 💕', 'So sweet mo!', 'Aww, thanks!'],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
_No shop skins yet._

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `4757`: `prof.outfitStyle === 'tee-khaki'`
- Line `4980`: `} else if (prof.hairStyle === 'straight-long') {`
- Line `5475`: `prof.outfitStyle === 'tee-khaki'`
- Line `6621`: `case 'straight-long': {`
- Line `6922`: `case 'tee-khaki': {`
- Line `7356`: `prof.hairStyle === 'straight-long' ||`
- Line `7777`: `prof.outfitStyle === 'tee-khaki'`
- Line `8102`: `case 'straight-long': {`
- Line `8538`: `case 'tee-khaki': {`
- Line `9084`: `case 'tee-khaki': {`

### `src/game/renderer.ts` — `straight-long` (line 4980)
```ts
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
```

### `src/game/renderer.ts` — `tee-khaki` (line 4757)
```ts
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
        ctx,
        hm,
        prof,
        time,
        moving,
        swing,
        legDeg,
        isEmbracing,
        embraceSqueeze,
        legColor,
        shoeColor,
        sockColor,
```

## 4. SVG Portrait Branches (`src/components/CharacterAvatar.tsx`)
- Line `336`: `{profile.hairStyle === 'straight-long' && (`
- Line `521`: `profile.outfitStyle === 'tee-khaki') && (`
- Line `1170`: `{profile.hairStyle === 'straight-long' && (`
- Line `1547`: `{profile.outfitStyle === 'tee-khaki' && (`
- Line `1712`: `profile.outfitStyle === 'tee-khaki') && (`
