# Bela (`bela`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Girl)
- **Default Hair Style:** `blonde-ponytail`
- **Default Outfit Style:** `white-jumpsuit`
- **Skins Included:** 0

## 1. Profile Config (`src/game/config.ts` line 1366)
```ts
  {
    id: 'bela',
    name: 'Bela',
    primary: '#F8FAFC',
    stripe: '#CBD5E1',
    pants: '#F1F5F9',
    hair: '#78563A',
    skin: '#FAD3B6',
    accent: '#FDE68A',
    hairStyle: 'blonde-ponytail',
    outfitStyle: 'white-jumpsuit',
    bedId: 'girl-bed-r1',
    baseSpeed: 115,
    fleeSpeed: 252,
    jukeStrength: 0.36,
    jukeFreq: 2.3,
    fleeLines: ['Ayan na sya!', 'No hugs yet!', 'Speed run!'],
    idleLines: ['Game on!', 'Tara!', 'Task time!'],
    hugLines: ['So sweet!', 'Goodnight, Ronnie!', 'Sweet naman!'],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
_No shop skins yet._

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `4993`: `} else if (prof.hairStyle === 'blonde-ponytail') {`
- Line `5830`: `if (prof.hairStyle === 'blonde-ponytail') {`
- Line `6635`: `case 'blonde-ponytail': {`
- Line `6906`: `case 'white-jumpsuit': {`
- Line `7657`: `if (prof.hairStyle === 'blonde-ponytail') {`
- Line `8117`: `case 'blonde-ponytail': {`
- Line `8523`: `case 'white-jumpsuit': {`
- Line `9067`: `case 'white-jumpsuit': {`

### `src/game/renderer.ts` — `blonde-ponytail` (line 4993)
```ts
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
```

### `src/game/renderer.ts` — `white-jumpsuit` (line 6906)
```ts
      case 'white-jumpsuit': {
        roundRectPath(ctx, 29, 48, 22, 27, 6);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(41, 53, 7, 6);
        ctx.beginPath();
        ctx.moveTo(29, 62);
        ctx.lineTo(51, 62);
        ctx.stroke();
        break;
      }
      case 'tee-khaki': {
        roundRectPath(ctx, 29, 48, 22, 17, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 29, 63, 22, 12, 4);
        ctx.fillStyle = '#D6C3A5';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'gold-coord': {
        roundRectPath(ctx, 29.5, 51, 21, 13, 4);
        ctx.fillStyle = '#D4A738';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 29, 65, 22, 10, 4);
        ctx.fillStyle = '#C99B2B';
```

## 4. SVG Portrait Branches (`src/components/CharacterAvatar.tsx`)
- Line `345`: `{profile.hairStyle === 'blonde-ponytail' && (`
- Line `671`: `{profile.hairStyle === 'blonde-ponytail' && (`
- Line `1179`: `{profile.hairStyle === 'blonde-ponytail' && (`
- Line `1539`: `{profile.outfitStyle === 'white-jumpsuit' && (`
- Line `1921`: `{profile.hairStyle === 'blonde-ponytail' && (`
