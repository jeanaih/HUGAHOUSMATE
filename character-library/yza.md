# Yza (`yza`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Girl)
- **Default Hair Style:** `parted-wavy-long`
- **Default Outfit Style:** `pink-tube-dress`
- **Skins Included:** 0

## 1. Profile Config (`src/game/config.ts` line 1456)
```ts
  {
    id: 'yza',
    name: 'Yza',
    primary: '#DDA5AA',
    stripe: '#C78A90',
    pants: '#DDA5AA',
    hair: '#2D2320',
    skin: '#F3BA8C',
    accent: '#F9A8D4',
    hairStyle: 'parted-wavy-long',
    outfitStyle: 'pink-tube-dress',
    bedId: 'girl-bed-r5',
    baseSpeed: 115,
    fleeSpeed: 250,
    jukeStrength: 0.35,
    jukeFreq: 2.2,
    fleeLines: ['Ayan na sya!', 'Hala wait!', 'Takbooo!'],
    idleLines: ['Chill lang~', 'So cozy!'],
    hugLines: ['Goodnight! 💕', 'So sweet naman!', 'Aww, thanks Ronnie!'],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
_No shop skins yet._

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `4507`: `prof.outfitStyle === 'pink-tube-dress' ||`
- Line `4513`: `: prof.outfitStyle === 'pink-dress' || prof.outfitStyle === 'pink-tube-dress'`
- Line `4533`: `prof.outfitStyle === 'pink-tube-dress' ||`
- Line `4846`: `prof.hairStyle === 'parted-wavy-long' ||`
- Line `5552`: `} else if (prof.hairStyle === 'parted-wavy-long' || prof.hairStyle === 'nathan-papa-geng-geng') {`
- Line `6503`: `case 'parted-wavy-long':`
- Line `6970`: `case 'pink-tube-dress': {`
- Line `7354`: `prof.hairStyle === 'parted-wavy-long' ||`
- Line `7998`: `case 'parted-wavy-long':`
- Line `8578`: `case 'pink-tube-dress': {`
- Line `9138`: `case 'pink-tube-dress': {`

### `src/game/renderer.ts` — `parted-wavy-long` (line 4846)
```ts
        prof.hairStyle === 'parted-wavy-long' ||
        prof.hairStyle === 'gehlee-princess-cap' ||
        prof.hairStyle === 'nathan-papa-geng-geng'
      ) {
        // Soft natural wavy silhouette tapering gently below the shoulders
        ctx.beginPath();
        ctx.moveTo(19, 21);
        ctx.bezierCurveTo(14, 30, 14, 44, 17.5, 54);
        ctx.quadraticCurveTo(23, 57.5, 31, 55.5);
        ctx.quadraticCurveTo(40, 57.5, 49, 55.5);
        ctx.quadraticCurveTo(57, 57.5, 62.5, 54);
        ctx.bezierCurveTo(66, 44, 66, 30, 61, 21);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'gehlee-ball-night') {
        // Top-knot updo bun + sheer translucent sky-white bow on upper-left
        ctx.beginPath();
        ctx.ellipse(40, 6.5, 10.5, 7, 0, 0, Math.PI * 2);
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(40, 6.5, 4.5, Math.PI * 1.1, Math.PI * 1.9);
        ctx.strokeStyle = '#524642';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.save();
        ctx.translate(22, 10.5);
        ctx.rotate(-0.56);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.92)';
        ctx.strokeStyle = '#64748B';
```

### `src/game/renderer.ts` — `pink-tube-dress` (line 4507)
```ts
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
    const squatBounceR = moving ? Math.max(0, -Math.sin(hm.animTime * 12)) * 3 : 0;

    if (isBack) {
```

## 4. SVG Portrait Branches (`src/components/CharacterAvatar.tsx`)
- Line `283`: `profile.hairStyle === 'parted-wavy-long' ||`
- Line `398`: `{profile.outfitStyle === 'pink-tube-dress' ? (`
- Line `596`: `) : profile.hairStyle === 'parted-wavy-long' ||`
- Line `1055`: `profile.outfitStyle === 'pink-tube-dress' ||`
- Line `1062`: `profile.outfitStyle === 'pink-tube-dress' ||`
- Line `1070`: `profile.outfitStyle === 'pink-tube-dress' ||`
- Line `1110`: `profile.hairStyle === 'parted-wavy-long' ||`
- Line `1567`: `{profile.outfitStyle === 'pink-tube-dress' && (`
- Line `1799`: `) : profile.hairStyle === 'parted-wavy-long' ||`
