# Gehlee (`gehlee`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Girl)
- **Default Hair Style:** `wavy-long`
- **Default Outfit Style:** `cardigan-jeans`
- **Skins Included:** 3

## 1. Profile Config (`src/game/config.ts` line 1256)
```ts
  {
    id: 'gehlee',
    name: 'Gehlee',
    primary: '#E12D39',
    stripe: '#B91C1C',
    pants: '#3E5C82',
    hair: '#4A3123',
    skin: '#FAD2B4',
    accent: '#E2E8F0',
    hairStyle: 'wavy-long',
    outfitStyle: 'cardigan-jeans',
    bedId: 'girl-bed-l1',
    baseSpeed: 112,
    fleeSpeed: 248,
    jukeStrength: 0.34,
    jukeFreq: 2.2,
    fleeLines: ['JEOWAHH'],
    idleLines: [
      'Dito na nanaman ang araw na ayaw~ 🎶',
      'Annyeong! 💕',
      'Practice ng choreo!',
      'Good vibes!',
    ],
    hugLines: ['So sweet, Ronnie!', 'Goodnight! 💕', 'Aww, thank you!'],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
### Line 1704
```ts
  {
    id: 'gehlee-kpop-idol',
    housemateId: 'gehlee',
    name: 'Gehlee Kpop Idol',
    subtitle: 'Gehlee · Gold Skin',
    description: 'Light yellow-white blonde buns, pink crop hoodie & cat-paw mittens.',
    price: 10000,
    accent: '#EC4899',
    hair: '#FCF7D5',
    primary: '#FCE7F3',
    stripe: '#F9A8D4',
    pants: '#FCE7F3',
    outfitAccent: '#E0F2FE',
    hairStyle: 'gehlee-kpop-buns',
    outfitStyle: 'gehlee-kpop-idol',
  },
```

### Line 1720
```ts
  {
    id: 'gehlee-princess-pareh',
    housemateId: 'gehlee',
    name: 'Gehlee Princess Pareh',
    subtitle: 'Gehlee · Gold Skin',
    description: 'Blue backwards cap, open plaid flannel, GEHLEE tee & denim jeans.',
    price: 10000,
    accent: '#2563EB',
    hair: '#4A3123',
    primary: '#93C5FD',
    stripe: '#FFFFFF',
    pants: '#3E5C82',
    outfitAccent: '#1D4ED8',
    hairStyle: 'gehlee-princess-cap',
    outfitStyle: 'gehlee-princess-pareh',
  },
```

### Line 1736
```ts
  {
    id: 'gehlee-ball-night',
    housemateId: 'gehlee',
    name: 'Gehlee Ball Night',
    subtitle: 'Gehlee · Gold Gala Skin',
    description: 'Sheer bow updo, sparkly silver gown, rainbow shawl & open-back blue drape.',
    price: 10000,
    accent: '#0284C7',
    hair: '#272220',
    primary: '#F1F5F9',
    stripe: '#BAE6FD',
    pants: '#7094B8',
    outfitAccent: '#FBCFE8',
    hairStyle: 'gehlee-ball-night',
    outfitStyle: 'gehlee-ball-night',
  },
```

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `1883`: `const gehlee = housemates.find((h) => h.profile.id === 'gehlee' && !h.hugged && h.inPrivateRoom === null);`
- Line `4508`: `prof.outfitStyle === 'gehlee-kpop-idol' ||`
- Line `4520`: `const sockColor = prof.outfitStyle === 'gehlee-kpop-idol' ? '#E0F2FE' : undefined;`
- Line `4522`: `prof.outfitStyle === 'gehlee-ball-night'`
- Line `4535`: `prof.outfitStyle === 'gehlee-ball-night' ||`
- Line `4666`: `} else if (prof.outfitStyle === 'gehlee-kpop-idol') {`
- Line `4672`: `} else if (prof.outfitStyle === 'gehlee-princess-pareh') {`
- Line `4679`: `if (prof.outfitStyle === 'gehlee-kpop-idol') {`
- Line `4735`: `} else if (prof.outfitStyle === 'gehlee-ball-night') {`
- Line `4802`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `4845`: `prof.hairStyle === 'wavy-long' ||`
- Line `4847`: `prof.hairStyle === 'gehlee-princess-cap' ||`
- Line `4864`: `} else if (prof.hairStyle === 'gehlee-ball-night') {`
- Line `4932`: `} else if (prof.hairStyle === 'gehlee-kpop-buns') {`
- Line `5192`: `prof.outfitStyle === 'gehlee-ball-night' ? prof.skin : activeLegColor,`
- Line `5202`: `prof.outfitStyle === 'gehlee-kpop-idol' && !moving && !hm.isScared && !hm.isLying && !hm.isSeated`
- Line `5238`: `if (prof.outfitStyle === 'gehlee-ball-night') {`
- Line `5301`: `} else if (prof.outfitStyle === 'gehlee-kpop-idol') {`
- Line `5307`: `} else if (prof.outfitStyle === 'gehlee-princess-pareh') {`
- Line `5323`: `if (prof.outfitStyle === 'gehlee-kpop-idol') {`
- Line `5444`: `} else if (prof.outfitStyle === 'gehlee-ball-night') {`
- Line `5522`: `} else if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `5543`: `} else if (prof.hairStyle === 'gehlee-ball-night') {`
- Line `5617`: `} else if (prof.hairStyle === 'gehlee-kpop-buns') {`
- Line `5641`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `5679`: `} else if (prof.hairStyle === 'gehlee-princess-cap') {`
- Line `5708`: `if (prof.hairStyle === 'gehlee-ball-night') {`
- Line `5721`: `if (prof.hairStyle === 'gehlee-kpop-buns') {`
- Line `5753`: `if (prof.hairStyle === 'gehlee-princess-cap') {`
- Line `6146`: `prof.outfitStyle === 'gehlee-kpop-idol' &&`
- Line `6285`: `prof.outfitStyle === 'gehlee-ball-night' ? prof.skin : activeLegColor;`
- Line `6392`: `if (prof.outfitStyle === 'gehlee-ball-night') {`
- Line `6435`: `} else if (prof.outfitStyle === 'gehlee-kpop-idol') {`
- Line `6441`: `} else if (prof.outfitStyle === 'gehlee-princess-pareh') {`
- Line `6449`: `if (prof.outfitStyle === 'gehlee-kpop-idol') {`
- Line `6502`: `case 'wavy-long':`
- Line `6504`: `case 'gehlee-princess-cap':`
- Line `6506`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `6555`: `case 'gehlee-ball-night': {`
- Line `6579`: `case 'gehlee-kpop-buns': {`
- Line `6726`: `case 'cardigan-jeans': {`
- Line `6745`: `case 'gehlee-kpop-idol': {`
- Line `6777`: `case 'gehlee-princess-pareh': {`
- Line `7213`: `case 'gehlee-ball-night': {`
- Line `7353`: `(prof.hairStyle === 'wavy-long' ||`

### `src/game/renderer.ts` — `wavy-long` (line 4802)
```ts
      if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {
        // Gehlee's layered Korean hush cut / wolf cut: lush multi-tiered feathered wings fanning past both shoulders
        ctx.beginPath();
        ctx.moveTo(20, 18);
        ctx.bezierCurveTo(12, 24, 9, 34, 13.5, 40.5);
        // Upper cheek flick
        ctx.quadraticCurveTo(11, 44, 8.5, 46);
        ctx.quadraticCurveTo(11.5, 47.5, 14.5, 47);
        // Mid shoulder flick
        ctx.quadraticCurveTo(11.5, 51, 9.5, 54);
        ctx.quadraticCurveTo(13.5, 55.5, 17, 54.5);
        // Lower feathery flick
        ctx.quadraticCurveTo(16, 58, 18, 60.5);
        ctx.quadraticCurveTo(23.5, 58.5, 29, 55.5);
        ctx.quadraticCurveTo(40, 57.5, 51, 55.5);
        ctx.quadraticCurveTo(56.5, 58.5, 62, 60.5);
        ctx.quadraticCurveTo(64, 58, 63, 54.5);
        ctx.quadraticCurveTo(66.5, 55.5, 70.5, 54);
        ctx.quadraticCurveTo(68.5, 51, 65.5, 47);
        ctx.quadraticCurveTo(68.5, 47.5, 71.5, 46);
        ctx.quadraticCurveTo(69, 44, 66.5, 40.5);
        ctx.bezierCurveTo(71, 34, 68, 24, 60, 18);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Inner curved strand creases emphasizing the feathered layers
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(18.5, 38);
        ctx.quadraticCurveTo(14.5, 43.5, 15, 46.5);
        ctx.moveTo(19, 47);
        ctx.quadraticCurveTo(16.5, 51.5, 17.5, 54.5);
        ctx.moveTo(61.5, 38);
```

### `src/game/renderer.ts` — `cardigan-jeans` (line 6726)
```ts
      case 'cardigan-jeans': {
        roundRectPath(ctx, 29, 48, 22, 20, 6);
        ctx.fillStyle = '#E12D39';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 29, 65, 22, 10, 4);
        ctx.fillStyle = '#3E5C82';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFDF8';
        for (const by of [53, 58, 63]) {
          ctx.beginPath();
          ctx.arc(47.5, by, 1.25, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'gehlee-kpop-idol': {
        roundRectPath(ctx, 30, 58, 20, 9, 2);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        roundRectPath(ctx, 29, 48, 22, 13.5, 5);
        ctx.fillStyle = '#FCE7F3';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Back hood fold & front collar trim
        roundRectPath(ctx, 26, 47, 8, 7, 3);
        ctx.fillStyle = '#F9A8D4';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
```

## 4. SVG Portrait Branches (`src/components/CharacterAvatar.tsx`)
- Line `244`: `goldOutline = profile.id === 'gehlee',`
- Line `247`: `const isGehleeGold = goldOutline || profile.id === 'gehlee';`
- Line `264`: `{profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
- Line `282`: `) : (profile.hairStyle === 'wavy-long' ||`
- Line `284`: `profile.hairStyle === 'gehlee-princess-cap' ||`
- Line `294`: `{profile.hairStyle === 'gehlee-kpop-buns' && (`
- Line `309`: `{profile.hairStyle === 'gehlee-ball-night' && (`
- Line `438`: `{profile.outfitStyle === 'cardigan-jeans' && (`
- Line `441`: `{profile.outfitStyle === 'gehlee-kpop-idol' && (`
- Line `451`: `{profile.outfitStyle === 'gehlee-princess-pareh' && (`
- Line `470`: `{profile.outfitStyle === 'gehlee-ball-night' && (`
- Line `505`: `{profile.outfitStyle === 'gehlee-ball-night' && (`
- Line `549`: `) : profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
- Line `597`: `profile.hairStyle === 'gehlee-kpop-buns' ||`
- Line `606`: `) : profile.hairStyle === 'gehlee-ball-night' ? (`
- Line `628`: `{profile.hairStyle === 'gehlee-kpop-buns' && (`
- Line `637`: `{profile.hairStyle === 'gehlee-princess-cap' && (`
- Line `1056`: `profile.outfitStyle === 'gehlee-kpop-idol' ||`
- Line `1073`: `profile.outfitStyle === 'gehlee-ball-night'`
- Line `1076`: `const isKpopIdol = profile.outfitStyle === 'gehlee-kpop-idol';`
- Line `1091`: `{profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
- Line `1109`: `) : (profile.hairStyle === 'wavy-long' ||`
- Line `1111`: `profile.hairStyle === 'gehlee-princess-cap' ||`
- Line `1121`: `{profile.hairStyle === 'gehlee-ball-night' && (`
- Line `1142`: `{profile.hairStyle === 'gehlee-kpop-buns' && (`
- Line `1339`: `fill={profile.outfitStyle === 'gehlee-ball-night' ? '#F1F5F9' : bareLegs ? profile.skin : profile.pants}`
- Line `1358`: `fill={profile.outfitStyle === 'gehlee-ball-night' ? profile.skin : bareLegs ? profile.skin : profile.pants}`
- Line `1375`: `{profile.outfitStyle === 'gehlee-ball-night' ? (`
- Line `1395`: `{profile.outfitStyle === 'gehlee-princess-pareh' && (`
- Line `1423`: `{profile.outfitStyle === 'gehlee-ball-night' ? (`
- Line `1445`: `{profile.outfitStyle === 'gehlee-princess-pareh' && (`
- Line `1470`: `{profile.outfitStyle === 'cardigan-jeans' && (`
- Line `1479`: `{profile.outfitStyle === 'gehlee-kpop-idol' && (`
- Line `1490`: `{profile.outfitStyle === 'gehlee-princess-pareh' && (`
- Line `1660`: `{profile.outfitStyle === 'gehlee-ball-night' && (`
