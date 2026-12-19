# Nathan (`nathan`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Boy)
- **Default Hair Style:** `nathan-headband`
- **Default Outfit Style:** `rams-tee-jeans`
- **Skins Included:** 1

## 1. Profile Config (`src/game/config.ts` line 1480)
```ts
  {
    id: 'nathan',
    name: 'Nathan',
    primary: '#2563EB',
    stripe: '#FACC15',
    pants: '#3B5B8C',
    hair: '#2B2320',
    skin: '#E9A876',
    accent: '#FACC15',
    hairStyle: 'nathan-headband',
    outfitStyle: 'rams-tee-jeans',
    isNpc: true,
    bedId: 'boy-bed-l1',
    baseSpeed: 106,
    fleeSpeed: 106,
    jukeStrength: 0,
    jukeFreq: 1,
    fleeLines: [],
    idleLines: [
      'Eyyy geng geng! 🤙',
      'Zzz... antok na ko 😴',
      'Pahinga muna, geng!',
      'Sheeesh, good vibes!',
    ],
    hugLines: [],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
### Line 1816
```ts
  {
    id: 'nathan-papa-geng-geng',
    housemateId: 'nathan',
    name: 'Papa Geng Geng',
    subtitle: 'Nathan · Housemate Skin',
    description: 'Flowing white draped robe, rope sash belt, sandals & long middle-part hair.',
    price: 10000,
    accent: '#B45309',
    hair: '#231E1C',
    primary: '#F8F5EE',
    stripe: '#C8A878',
    pants: '#F8F5EE',
    outfitAccent: '#7C4A26',
    hairStyle: 'nathan-papa-geng-geng',
    outfitStyle: 'nathan-papa-geng-geng',
  },
```

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `4509`: `prof.outfitStyle === 'nathan-papa-geng-geng';`
- Line `4511`: `prof.outfitStyle === 'nathan-papa-geng-geng'`
- Line `4515`: `: prof.outfitStyle === 'rams-tee-jeans'`
- Line `4660`: `if (prof.outfitStyle === 'rams-tee-jeans') {`
- Line `4848`: `prof.hairStyle === 'nathan-papa-geng-geng'`
- Line `5047`: `} else if (prof.hairStyle === 'nathan-headband') {`
- Line `5282`: `if (prof.outfitStyle === 'rams-tee-jeans') {`
- Line `5552`: `} else if (prof.hairStyle === 'parted-wavy-long' || prof.hairStyle === 'nathan-papa-geng-geng') {`
- Line `5561`: `} else if (prof.hairStyle === 'nathan-headband') {`
- Line `5815`: `if (prof.hairStyle === 'nathan-headband') {`
- Line `6421`: `if (prof.outfitStyle === 'rams-tee-jeans') {`
- Line `6505`: `case 'nathan-papa-geng-geng': {`
- Line `6695`: `case 'nathan-headband': {`
- Line `6987`: `case 'rams-tee-jeans': {`
- Line `7174`: `case 'nathan-papa-geng-geng': {`
- Line `7352`: `prof.id !== 'nathan' &&`
- Line `7572`: `prof.hairStyle === 'nathan-papa-geng-geng' ||`
- Line `7736`: `if (prof.hairStyle === 'nathan-headband') {`
- Line `7999`: `case 'nathan-papa-geng-geng': {`
- Line `8241`: `case 'nathan-headband': {`
- Line `8596`: `case 'rams-tee-jeans': {`
- Line `8711`: `case 'nathan-papa-geng-geng': {`
- Line `9156`: `case 'rams-tee-jeans': {`
- Line `9352`: `case 'nathan-papa-geng-geng': {`

### `src/game/renderer.ts` — `nathan-headband` (line 5047)
```ts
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
          ctx.translate(0, -squatBounceL);
          ctx.beginPath();
          ctx.moveTo(29, 66);
          ctx.quadraticCurveTo(18, 69, 19, 77);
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
```

### `src/game/renderer.ts` — `rams-tee-jeans` (line 4515)
```ts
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
      if (useYogaPose) {
        // Wide squat legs from behind (patalikod) in festive patterned green leggings + sneakers
        if (!hm.isSeated) {
          ctx.save();
          ctx.translate(0, -squatBounceL);
          ctx.beginPath();
          ctx.moveTo(29, 64);
          ctx.quadraticCurveTo(18, 68, 19, 77);
```

## 4. SVG Portrait Branches (`src/components/CharacterAvatar.tsx`)
- Line `285`: `profile.hairStyle === 'nathan-papa-geng-geng') && (`
- Line `464`: `{profile.outfitStyle === 'nathan-papa-geng-geng' && (`
- Line `598`: `profile.hairStyle === 'nathan-papa-geng-geng' ? (`
- Line `1057`: `profile.outfitStyle === 'nathan-papa-geng-geng';`
- Line `1059`: `profile.outfitStyle === 'nathan-papa-geng-geng'`
- Line `1112`: `profile.hairStyle === 'nathan-papa-geng-geng') && (`
- Line `1230`: `{profile.hairStyle === 'nathan-headband' && (`
- Line `1391`: `{profile.outfitStyle === 'rams-tee-jeans' && <rect x="-5.4" y="10.5" width="6.8" height="3" fill="#FACC15" />}`
- Line `1439`: `{profile.outfitStyle === 'rams-tee-jeans' && <rect x="-1.4" y="10.5" width="6.8" height="3" fill="#FACC15" />}`
- Line `1573`: `{profile.outfitStyle === 'rams-tee-jeans' && (`
- Line `1638`: `{profile.outfitStyle === 'nathan-papa-geng-geng' && (`
- Line `1801`: `profile.hairStyle === 'nathan-papa-geng-geng' ? (`
- Line `1809`: `) : profile.hairStyle === 'nathan-headband' ? (`
