# Race (`race`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Boy)
- **Default Hair Style:** `race-spiky-fade`
- **Default Outfit Style:** `white-sweatshirt-cross`
- **Skins Included:** 0

## 1. Profile Config (`src/game/config.ts` line 1532)
```ts
  {
    id: 'race',
    name: 'Race',
    primary: '#F8FAFC',
    stripe: '#E2E8F0',
    pants: '#33353A',
    hair: '#2D2522',
    skin: '#ECA978',
    accent: '#CBD5E1',
    hairStyle: 'race-spiky-fade',
    outfitStyle: 'white-sweatshirt-cross',
    isNpc: true,
    bedId: 'boy-bed-l3',
    baseSpeed: 102,
    fleeSpeed: 102,
    jukeStrength: 0,
    jukeFreq: 1,
    fleeLines: [],
    idleLines: [
      'Wait... what was I thinking?',
      '*tulala mode* ...oh hey!',
      'Just zoning out for a bit.',
      'Bro, I totally spaced out.',
    ],
    hugLines: [],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
_No shop skins yet._

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `4770`: `} else if (prof.hairStyle === 'race-spiky-fade') {`
- Line `5488`: `} else if (prof.hairStyle === 'race-spiky-fade') {`
- Line `5576`: `} else if (prof.hairStyle === 'race-spiky-fade') {`
- Line `7038`: `case 'white-sweatshirt-cross': {`
- Line `7548`: `if (prof.hairStyle === 'race-spiky-fade') {`
- Line `7605`: `if (prof.hairStyle === 'race-spiky-fade') {`
- Line `7786`: `} else if (prof.hairStyle === 'race-spiky-fade') {`
- Line `8271`: `case 'race-spiky-fade': {`
- Line `8628`: `case 'white-sweatshirt-cross': {`
- Line `9206`: `case 'white-sweatshirt-cross': {`

### `src/game/renderer.ts` — `race-spiky-fade` (line 4770)
```ts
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
        sleeveColor,
        useYogaPose,
        squatBounceL,
        squatBounceR,
      );
    } else {
      // Front rendering
      if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {
        // Gehlee's layered Korean hush cut / wolf cut: lush multi-tiered feathered wings fanning past both shoulders
        ctx.beginPath();
        ctx.moveTo(20, 18);
        ctx.bezierCurveTo(12, 24, 9, 34, 13.5, 40.5);
        // Upper cheek flick
```

### `src/game/renderer.ts` — `white-sweatshirt-cross` (line 7038)
```ts
      case 'white-sweatshirt-cross': {
        roundRectPath(ctx, 28.5, 48, 23, 19, 6);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(47, 48);
        ctx.lineTo(48, 57);
        ctx.moveTo(45.5, 54);
        ctx.lineTo(50, 54);
        ctx.stroke();
        roundRectPath(ctx, 43, 49, 3.6, 4.5, 1);
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        roundRectPath(ctx, 29, 65, 22, 10, 4);
        ctx.fillStyle = '#33353A';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'ringer-tee-denim': {
        roundRectPath(ctx, 29, 48, 22, 17, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(46, 47.5, 4.5, 0.25, Math.PI * 0.85);
        ctx.stroke();
```

## 4. SVG Portrait Branches (`src/components/CharacterAvatar.tsx`)
- Line `1590`: `{profile.outfitStyle === 'white-sweatshirt-cross' && (`
- Line `1832`: `) : profile.hairStyle === 'race-spiky-fade' ? (`
