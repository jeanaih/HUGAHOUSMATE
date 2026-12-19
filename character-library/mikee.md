# Mikee (`mikee`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Girl)
- **Default Hair Style:** `pixie-part`
- **Default Outfit Style:** `patchwork-halter`
- **Skins Included:** 1

## 1. Profile Config (`src/game/config.ts` line 1281)
```ts
  {
    id: 'mikee',
    name: 'Mikee',
    primary: '#F97316',
    stripe: '#C084FC',
    pants: '#4B6B94',
    hair: '#3A2820',
    skin: '#F9CFAF',
    accent: '#FDE047',
    hairStyle: 'pixie-part',
    outfitStyle: 'patchwork-halter',
    bedId: 'girl-bed-l2',
    baseSpeed: 122,
    fleeSpeed: 262,
    jukeStrength: 0.38,
    jukeFreq: 2.5,
    fleeLines: ['Ayan na sya!', 'Takbooo!', 'Too slow!'],
    idleLines: ['Chill muna', 'Vibing lang', 'Chika time!'],
    hugLines: ['So sweet naman!', 'Goodnight, Ronnie!', 'Sweet hug! 💕'],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
### Line 1752
```ts
  {
    id: 'mikee-christmas-yoga',
    housemateId: 'mikee',
    name: 'Christmas Yoga',
    subtitle: 'Mikee · Epic Skin',
    description: 'Santa hat, fur-trimmed red tank, festive patterned leggings & signature squat-walk.',
    price: 10000,
    accent: '#9333EA',
    hair: '#3A2820',
    primary: '#DC2626',
    stripe: '#FFFFFF',
    pants: '#2E7D4F',
    outfitAccent: '#FFFFFF',
    hairStyle: 'mikee-christmas-yoga',
    outfitStyle: 'mikee-christmas-yoga',
  },
```

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `4504`: `prof.outfitStyle === 'patchwork-halter' ||`
- Line `4529`: `prof.outfitStyle === 'patchwork-halter' ||`
- Line `4536`: `prof.outfitStyle === 'mikee-christmas-yoga';`
- Line `4538`: `const isChristmasYoga = prof.outfitStyle === 'mikee-christmas-yoga';`
- Line `5033`: `} else if (prof.hairStyle === 'pixie-part' || prof.hairStyle === 'mikee-christmas-yoga') {`
- Line `5513`: `if (prof.hairStyle === 'pixie-part' || prof.hairStyle === 'mikee-christmas-yoga') {`
- Line `5692`: `} else if (prof.hairStyle === 'pixie-part' || prof.hairStyle === 'mikee-christmas-yoga') {`
- Line `5777`: `if (prof.hairStyle === 'mikee-christmas-yoga') {`
- Line `6153`: `const activeLegColor = prof.outfitStyle === 'mikee-christmas-yoga' ? '#2E7D4F' : legColor;`
- Line `6679`: `case 'pixie-part':`
- Line `6680`: `case 'mikee-christmas-yoga': {`
- Line `6814`: `case 'patchwork-halter': {`
- Line `7280`: `case 'mikee-christmas-yoga': {`
- Line `7358`: `prof.hairStyle === 'pixie-part' ||`
- Line `7359`: `prof.hairStyle === 'mikee-christmas-yoga' ||`
- Line `7487`: `} else if (prof.hairStyle === 'pixie-part' || prof.hairStyle === 'mikee-christmas-yoga') {`
- Line `7700`: `if (prof.hairStyle === 'mikee-christmas-yoga') {`
- Line `8168`: `case 'pixie-part': {`
- Line `8190`: `case 'mikee-christmas-yoga': {`
- Line `8449`: `case 'patchwork-halter': {`
- Line `8799`: `case 'mikee-christmas-yoga': {`
- Line `8969`: `case 'patchwork-halter': {`
- Line `9451`: `case 'mikee-christmas-yoga': {`

### `src/game/renderer.ts` — `pixie-part` (line 5033)
```ts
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
        ctx.moveTo(20, 29);
        ctx.quadraticCurveTo(10, 31, 13, 38);
        ctx.quadraticCurveTo(18, 37, 22, 32);
        ctx.closePath();
        ctx.fillStyle = '#FACC15';
        ctx.fill();
        ctx.lineWidth = 1.9;
        ctx.stroke();
      }

      if (useYogaPose) {
        if (!hm.isSeated) {
          ctx.save();
```

### `src/game/renderer.ts` — `patchwork-halter` (line 4504)
```ts
      prof.outfitStyle === 'patchwork-halter' ||
      prof.outfitStyle === 'pink-dress' ||
      prof.outfitStyle === 'white-halter-dress' ||
      prof.outfitStyle === 'pink-tube-dress' ||
      prof.outfitStyle === 'gehlee-kpop-idol' ||
      prof.outfitStyle === 'nathan-papa-geng-geng';
    const shoeColor =
      prof.outfitStyle === 'nathan-papa-geng-geng'
        ? '#7C4A26'
        : prof.outfitStyle === 'pink-dress' || prof.outfitStyle === 'pink-tube-dress'
          ? '#FCE7F3'
          : prof.outfitStyle === 'rams-tee-jeans'
            ? '#FDE047'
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
```

## 4. SVG Portrait Branches (`src/components/CharacterAvatar.tsx`)
- Line `387`: `{(profile.hairStyle === 'pixie-part' || profile.hairStyle === 'mikee-christmas-yoga') && (`
- Line `428`: `{profile.outfitStyle === 'patchwork-halter' && (`
- Line `480`: `{profile.outfitStyle === 'mikee-christmas-yoga' && (`
- Line `583`: `) : profile.hairStyle === 'pixie-part' || profile.hairStyle === 'mikee-christmas-yoga' ? (`
- Line `650`: `{profile.hairStyle === 'mikee-christmas-yoga' && (`
- Line `1068`: `profile.outfitStyle === 'patchwork-halter' ||`
- Line `1077`: `const isChristmasYoga = profile.outfitStyle === 'mikee-christmas-yoga';`
- Line `1221`: `{(profile.hairStyle === 'pixie-part' || profile.hairStyle === 'mikee-christmas-yoga') && (`
- Line `1507`: `{profile.outfitStyle === 'patchwork-halter' && (`
- Line `1778`: `) : profile.hairStyle === 'pixie-part' || profile.hairStyle === 'mikee-christmas-yoga' ? (`
- Line `1900`: `{profile.hairStyle === 'mikee-christmas-yoga' && (`
