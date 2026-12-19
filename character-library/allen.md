# Allen (`allen`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Boy)
- **Default Hair Style:** `allen-curtain`
- **Default Outfit Style:** `brown-bomber-tee`
- **Skins Included:** 1

## 1. Profile Config (`src/game/config.ts` line 1584)
```ts
  {
    id: 'allen',
    name: 'Allen',
    primary: '#9C6B49',
    stripe: '#262629',
    pants: '#33353A',
    hair: '#2F2724',
    skin: '#F3BC92',
    accent: '#262629',
    hairStyle: 'allen-curtain',
    outfitStyle: 'brown-bomber-tee',
    isNpc: true,
    bedId: 'boy-bed-r2',
    baseSpeed: 110,
    fleeSpeed: 110,
    jukeStrength: 0,
    jukeFreq: 1,
    fleeLines: [],
    idleLines: [
      'Anong tawag sa maliit na tsunami? Tsunano! 😆',
      'Anong tawag sa puyat na kape? De-kape-nated! 🤣',
      'Anong tawag sa gulay na galit? Bad-ong! 😂',
      'Anong tawag sa isdang rapper? Lapu-lapu-lapu!',
    ],
    hugLines: [],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
### Line 1784
```ts
  {
    id: 'allen-kalbo',
    housemateId: 'allen',
    name: 'Allen Kalbo',
    subtitle: 'Allen · Housemate Skin',
    description: 'Clean bald head shine with crisp black t-shirt & dark trousers.',
    price: 8000,
    accent: '#1F2024',
    hair: '#F3BC92',
    primary: '#1F2024',
    stripe: '#111215',
    pants: '#33353A',
    outfitAccent: '#FFFFFF',
    hairStyle: 'allen-bald',
    outfitStyle: 'black-tee-pants',
  },
```

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `5504`: `if (prof.hairStyle === 'allen-bald') {`
- Line `5567`: `} else if (prof.hairStyle === 'primo-shaggy' || prof.hairStyle === 'allen-curtain') {`
- Line `7086`: `case 'brown-bomber-tee': {`
- Line `7128`: `case 'black-tee-pants': {`
- Line `7373`: `if (prof.hairStyle === 'allen-bald') {`
- Line `7574`: `prof.hairStyle === 'allen-curtain' ||`
- Line `7990`: `ctx.fillStyle = prof.hairStyle === 'allen-bald' ? prof.skin : prof.hair;`
- Line `8359`: `case 'allen-bald': {`
- Line `8369`: `case 'allen-curtain':`
- Line `8656`: `case 'brown-bomber-tee': {`
- Line `8685`: `case 'black-tee-pants': {`
- Line `9260`: `case 'brown-bomber-tee': {`
- Line `9304`: `case 'black-tee-pants': {`

### `src/game/renderer.ts` — `allen-curtain` (line 5567)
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

### `src/game/renderer.ts` — `brown-bomber-tee` (line 7086)
```ts
      case 'brown-bomber-tee': {
        roundRectPath(ctx, 28.5, 48, 23, 19, 6);
        ctx.fillStyle = '#9C6B49';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#262629';
        ctx.fillRect(45.5, 49, 5.5, 17);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(45.5, 49, 5.5, 17);
        roundRectPath(ctx, 29, 65, 22, 10, 4);
        ctx.fillStyle = '#33353A';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.stroke();
        break;
      }
      case 'white-tank-pants': {
        roundRectPath(ctx, 30, 47, 20, 6, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        roundRectPath(ctx, 29.5, 48, 21, 18, 5);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(46, 47.5, 5, 0.15, Math.PI * 0.85);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.stroke();
        roundRectPath(ctx, 29, 64, 22, 11, 4);
        ctx.fillStyle = '#2D333F';
        ctx.fill();
```

## 4. SVG Portrait Branches (`src/components/CharacterAvatar.tsx`)
- Line `460`: `{(profile.outfitStyle === 'black-tee-pants' ||`
- Line `532`: `{profile.hairStyle === 'allen-bald' ? (`
- Line `1607`: `{profile.outfitStyle === 'brown-bomber-tee' && (`
- Line `1622`: `{profile.outfitStyle === 'black-tee-pants' && (`
- Line `1723`: `{profile.hairStyle === 'allen-bald' ? (`
- Line `1824`: `) : profile.hairStyle === 'primo-shaggy' || profile.hairStyle === 'allen-curtain' ? (`
