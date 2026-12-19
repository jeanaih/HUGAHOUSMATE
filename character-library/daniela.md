# Daniela (`daniela`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Housemate (Girl)
- **Default Hair Style:** `wavy-long`
- **Default Outfit Style:** `teal-tunic`
- **Skins Included:** 0

## 1. Profile Config (`src/game/config.ts` line 1326)
```ts
  {
    id: 'daniela',
    name: 'Daniela',
    primary: '#0F4C4C',
    stripe: '#146B6B',
    pants: '#27272A',
    hair: '#4A3123',
    skin: '#F8CFAF',
    accent: '#5EEAD4',
    hairStyle: 'wavy-long',
    outfitStyle: 'teal-tunic',
    bedId: 'girl-bed-l4',
    baseSpeed: 112,
    fleeSpeed: 244,
    jukeStrength: 0.28,
    jukeFreq: 1.9,
    fleeLines: ['Ayan na sya!', 'Huy, wait!', 'Ayoko pa!'],
    idleLines: ['Lovely day!', 'So peaceful', 'Stay hydrated guys!'],
    hugLines: ['So sweet!', 'Goodnight, Ronnie!', 'Ang warm ng hug!'],
  },
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
_No shop skins yet._

## 3. Canvas 2.5D Render Branches (`src/game/renderer.ts`)
- Line `4802`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `4845`: `prof.hairStyle === 'wavy-long' ||`
- Line `5522`: `} else if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `5641`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `6502`: `case 'wavy-long':`
- Line `6506`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `6870`: `case 'teal-tunic': {`
- Line `7353`: `(prof.hairStyle === 'wavy-long' ||`
- Line `7432`: `} else if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `7997`: `case 'wavy-long':`
- Line `8000`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `8492`: `case 'teal-tunic': {`
- Line `9029`: `case 'teal-tunic': {`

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

### `src/game/renderer.ts` — `teal-tunic` (line 6870)
```ts
      case 'teal-tunic': {
        roundRectPath(ctx, 28, 48, 24, 29, 6.5);
        ctx.fillStyle = '#0F4C4C';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#156060';
        ctx.fillRect(36, 48, 12, 4);
        break;
      }
      case 'pink-dress': {
        ctx.beginPath();
        ctx.moveTo(30, 50);
        ctx.lineTo(50, 50);
        ctx.lineTo(54.5, 76);
        ctx.lineTo(26, 76);
        ctx.closePath();
        ctx.fillStyle = '#FBCFE8';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#F472B6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(40, 47);
        ctx.lineTo(40, 51);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(46, 48, 4.5, 0.2, Math.PI - 0.2);
        ctx.stroke();
        break;
      }
      case 'white-jumpsuit': {
        roundRectPath(ctx, 29, 48, 22, 27, 6);
```

## 4. SVG Portrait Branches (`src/components/CharacterAvatar.tsx`)
- Line `264`: `{profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
- Line `282`: `) : (profile.hairStyle === 'wavy-long' ||`
- Line `549`: `) : profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
- Line `1091`: `{profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
- Line `1109`: `) : (profile.hairStyle === 'wavy-long' ||`
- Line `1525`: `{profile.outfitStyle === 'teal-tunic' && (`
- Line `1744`: `) : profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
