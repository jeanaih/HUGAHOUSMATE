# Jeo (`jeo`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Special Cast (Guard / Mop Cleaner)
- **Skins Included:** 2

## 1. Config & Dialogue (`src/game/config.ts` — Lines 1638-1702)
```ts
export const JEO_IDLE_LINES = ['Linis muna...', 'Kintab ng floor!', 'Mop mop mop!'];
export const JEO_SING_LINES = [
  "🎵 Pag lumapit na sa'yo~ 🎶",
  '🎶 Pag lumapit na sayo~ 🎵',
];
export const GEHLEE_SING_LINES = [
  '🎵 Dito na nanaman ang araw na ayaw~ 🎶',
  '🎶 Dito na nanaman ang araw na ayaw~ 🎵',
];
export const NATHAN_ALLEN_TEASE_LINES = [
  'ALLEN KALBO! 😂',
  'Uy Allen kalbo! 🤣',
  'Eyyy Allen kalbo! 🤙',
];
export const ALLEN_TEASE_REPLY_LINES = [
  'Hoy di ako kalbo! 😭',
  'Grabe ka Nathan! 😂',
  'May buhok ako uy! 😆',
];
export const ALLEN_JOKE_PROMPTS = [
  'Anong tawag sa maliit na tsunami? Tsunano! 😆',
  'Anong tawag sa kape na puyat? De-kape-nated! 🤣',
  'Anong tawag sa asong malamig? Chili dog! 😂',
  'Anong tawag sa gulay na matapang? Bad-ong! 😆',
];
export const HOUSE_JOKE_REACTIONS = [
  'Haha benta! 😂',
  'Corny mo Allen! 😆',
  'Laughtrip ka talaga! 🤣',
  'Wait... benta yun! 😅',
];
export const GROUP_TAMBAYAN_LINES = [
  'Kwentuhan muna guys!',
  'Sino kaya safe sa nomination?',
  'Anong ulam mamaya?',
  'Haha grabe tawa ko!',
  'Solid ng batch natin!',
  'Group chika muna~',
];
export const JEO_MAD_IDLE_LINES = ['Hmph, kainis!', 'Bantay pa rin!', 'Lagot ka sakin!'];
export const JEO_GUARD_LINES = ['Hoy! Bawal lumapit!', 'Bantay ko si Gehlee!', 'Layo kay Gehlee!'];
export const JEO_HIT_LINES = ['BONK!', 'Alis ka dyan!', 'Layuan si Gehlee!'];

export const HOUSEMATE_BOTHERED_DIST = 145;
export const HOUSEMATE_RECONCILE_DIST = 128;
export const HOUSEMATE_BOTHERED_LINES = [
  'Ugh, weird naman!',
  'Finally umalis!',
  'Ew, layo na!',
  'Wag ka na bumalik!',
  'Ang creepy nun!',
];
export const GEHLEE_BOTHERED_LINES = ['Bothered ako!', 'Ugh, alis ka na!', 'Hmph, kainis!'];
export const HOUSEMATE_FAKE_SMILE_LINES = [
  'Hehe... goodnight ulit!',
  'So sweet... hehe',
  'Okay na yun... hehe',
  'Alis ka na pls~',
];

export const STORAGE_KEY = 'hug-a-housemate-best-v1';
export const STATS_STORAGE_KEY = 'hug-a-housemate-stats-v1';
export const PROFILE_STORAGE_KEY = 'hug-a-housemate-profile-v1';
export const SKINS_STORAGE_KEY = 'hug-a-housemate-skins-v1';
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
### Line 1832
```ts
  {
    id: 'jeo-ipis',
    housemateId: 'jeo',
    name: 'Ipis Skin',
    subtitle: 'Jeo · Guardian Skin',
    description: 'Full red paisley bandana headwrap with white tee, brown belt & mop.',
    price: 10000,
    accent: '#DC2626',
    hair: '#25211F',
    primary: '#FFFFFF',
    stripe: '#DC2626',
    pants: '#3E5C82',
    outfitAccent: '#DC2626',
    hairStyle: 'wavy-long',
    outfitStyle: 'tee-khaki',
  },
```

### Line 1848
```ts
  {
    id: 'jeo-ball-night',
    housemateId: 'jeo',
    name: 'Jeo Ball Night',
    subtitle: 'Jeo · Guardian Gala Skin',
    description: 'Crisp white tuxedo blazer, low ponytail, black dress shoes & gala mop.',
    price: 10000,
    accent: '#0F172A',
    hair: '#25211F',
    primary: '#FFFFFF',
    stripe: '#E2E8F0',
    pants: '#FFFFFF',
    outfitAccent: '#1F2024',
    hairStyle: 'wavy-long',
    outfitStyle: 'tee-khaki',
  },
```

## 3. Canvas 2.5D Render References (`src/game/renderer.ts`)
- Line `4757`: `prof.outfitStyle === 'tee-khaki'`
- Line `4802`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `4845`: `prof.hairStyle === 'wavy-long' ||`
- Line `5475`: `prof.outfitStyle === 'tee-khaki'`
- Line `5522`: `} else if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `5641`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `6502`: `case 'wavy-long':`
- Line `6506`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `6922`: `case 'tee-khaki': {`
- Line `7353`: `(prof.hairStyle === 'wavy-long' ||`
- Line `7432`: `} else if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `7777`: `prof.outfitStyle === 'tee-khaki'`
- Line `7997`: `case 'wavy-long':`
- Line `8000`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `8538`: `case 'tee-khaki': {`
- Line `9084`: `case 'tee-khaki': {`
- Line `9509`: `private drawJeo(`
- Line `9516`: `const isIpisSkin = jeoSkinId === 'jeo-ipis';`
- Line `9517`: `const isBallNight = jeoSkinId === 'jeo-ball-night';`
- Line `10989`: `private drawJeoArmTo(`

### Canvas Draw Excerpt (`src/game/renderer.ts` line 9509+)
```ts
  private drawJeo(
    ctx: CanvasRenderingContext2D,
    jeo: JeoEntity,
    time: number,
    isAttract: boolean,
    jeoSkinId?: string,
  ): void {
    const isIpisSkin = jeoSkinId === 'jeo-ipis';
    const isBallNight = jeoSkinId === 'jeo-ball-night';
    const jeoPants = isBallNight ? '#FFFFFF' : '#3E5C82';
    const jeoShoes = isBallNight ? '#1F2024' : '#F8FAFC';
    const inBed = Boolean(jeo.inBed);
    const isLying = Boolean(jeo.isLying);
    const isSleeping = Boolean(jeo.isSleeping || inBed);
    const isSeated = Boolean(jeo.isSeated && !inBed && !isLying);
    const isTreadmill = Boolean(jeo.onTreadmill && !isSeated && !inBed && !isLying);
    const isDoingChore = Boolean(
      jeo.isCooking ||
        jeo.isEating ||
        jeo.isWashingDishes ||
        jeo.isDoingLaundry ||
        jeo.isLiftingDumbbell,
    );
    const showMop =
      !inBed && !isLying && !isSeated && !isTreadmill && !isDoingChore && !isSleeping;
    const moving = !inBed && !isLying && !isSeated && (Math.hypot(jeo.vx, jeo.vy) > 12 || isTreadmill);
    const isAggro = jeo.state !== 'MOPPING' && showMop;
    const showFrown = (isAggro || jeo.foreverFrowning) && !isSleeping;
    const cadence = isTreadmill ? 14 : 11;
    const swing = moving
      ? Math.sin(jeo.animTime * cadence) * (jeo.isSprinting || isTreadmill ? 1.15 : isAggro ? 1 : 0.65)
      : 0;
    const seatDrop = isSeated ? 10 : 0;
    const bob =
      isLying || inBed
        ? Math.sin(time * 2.8) * 0.7
        : (moving
            ? Math.abs(Math.sin(jeo.animTime * cadence)) *
              (jeo.isSprinting || isTreadmill ? -4.8 : isAggro ? -4 : -2)
            : Math.sin(time * 3.5) * (isSeated ? 0.6 : 1.4)) + seatDrop;
    const legDeg = isSeated || inBed || isLying ? 0 : swing * (isTreadmill ? 23 : 19);
    const dir = jeo.direction;
    const isSide = !isLying && !inBed && (dir === 'left' || dir === 'right');
    const isBack = !isLying && !inBed && dir === 'back';
    const facingLeft = dir === 'left';
    const curlPhase = jeo.isLiftingDumbbell ? Math.sin(time * 7.2) * 0.5 + 0.5 : 0;
    const eatPhase = jeo.isEating ? Math.max(0, Math.sin(time * 6.8)) : 0;
    const washSway = jeo.isWashingDishes ? Math.sin(time * 10) * 14 : 0;

    ctx.save();
    ctx.translate(jeo.x, jeo.y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (!isLying && !inBed) {
      ctx.beginPath();
      ctx.ellipse(0, isSeated ? -4 : 1, isSeated ? 17 : 21, isSeated ? 5.5 : 7.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = isAggro ? 'rgba(185, 28, 28, 0.28)' : 'rgba(43, 27, 18, 0.25)';
      ctx.fill();
    }

    if (jeo.isSprinting && !inBed && !isLying) {
      const trailDir = facingLeft ? 1 : -1;
      ctx.strokeStyle = 'rgba(254, 226, 226, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(trailDir * 22, -44);
      ctx.lineTo(trailDir * 36, -44);
      ctx.moveTo(trailDir * 24, -30);
      ctx.lineTo(trailDir * 40, -30);
      ctx.stroke();
    }

    ctx.save();
    if (inBed) {
      const pillowRight = dir === 'right';
      ctx.translate(pillowRight ? -24 : 24, 2 + bob * 0.5);
      ctx.rotate(pillowRight ? Math.PI / 2 : -Math.PI / 2);
    } else if (isLying) {
      ctx.translate(-16, bob);
      ctx.rotate(Math.PI / 2);
    } else {
      ctx.translate(0, bob);
    }
    const baseScale = inBed ? 0.78 : 0.86;
    ctx.scale(baseScale, baseScale);
    if ((jeo.isSprinting || isTreadmill) && !inBed && !isLying && isSide) {
      ctx.rotate((facingLeft ? -1 : 1) * (isTreadmill ? 0.07 : 0.08));
    }
    ctx.translate(-40, -90);
    if (facingLeft && !inBed && !isLying) {
      ctx.translate(80, 0);
      ctx.scale(-1, 1);
    }

    const mopSweep = !showMop ? 0 : Math.sin(jeo.mopPhase * 4.6);
    const isPunchAttack =
      showMop && (jeo.state === 'WINDUP' || jeo.state === 'STRIKING') && jeo.attackKind === 'punch';

    if (isSide) {
      // Back bun or tousled buhaghag nape tufts + bandana tails behind head
      if (isBallNight) {
        ctx.beginPath();
        ctx.ellipse(20, 36, 6.5, 5.5, -0.25, 0, Math.PI * 2);
        ctx.fillStyle = '#25211F';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else {
        const bandanaColor = isIpisSkin ? '#DC2626' : '#7C2332';
        const dotColor = isIpisSkin ? '#FFF7F7' : '#FCE7F3';

        // Flowing shaggy modern mullet tail behind neck & shoulders (drawn before torso)
        ctx.beginPath();
        ctx.moveTo(22, 18);
        ctx.bezierCurveTo(18, 28, 17, 38, 12.5, 45);
        ctx.quadraticCurveTo(16.5, 46.5, 18.5, 45.5);
        ctx.lineTo(15.5, 51.5);
        ctx.quadraticCurveTo(21.5, 52, 24.5, 48.5);
```

## 4. SVG Portrait References (`src/components/CharacterAvatar.tsx`)
- Line `264`: `{profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
- Line `282`: `) : (profile.hairStyle === 'wavy-long' ||`
- Line `521`: `profile.outfitStyle === 'tee-khaki') && (`
- Line `549`: `) : profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
- Line `710`: `export function JeoPortrait({`
- Line `719`: `const isIpisSkin = skinId === 'jeo-ipis';`
- Line `720`: `const isBallNight = skinId === 'jeo-ball-night';`
- Line `823`: `export function JeoFigure({`
- Line `831`: `const isIpisSkin = skinId === 'jeo-ipis';`
- Line `832`: `const isBallNight = skinId === 'jeo-ball-night';`
- Line `1091`: `{profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
- Line `1109`: `) : (profile.hairStyle === 'wavy-long' ||`
- Line `1547`: `{profile.outfitStyle === 'tee-khaki' && (`
- Line `1712`: `profile.outfitStyle === 'tee-khaki') && (`
- Line `1744`: `) : profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`

### Portrait Excerpt (`src/components/CharacterAvatar.tsx` line 710+)
```tsx
export function JeoPortrait({
  alert = false,
  skinId,
  className = 'w-9 h-9',
}: {
  alert?: boolean;
  skinId?: string;
  className?: string;
}) {
  const isIpisSkin = skinId === 'jeo-ipis';
  const isBallNight = skinId === 'jeo-ball-night';
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill={alert ? '#FEE2E2' : isBallNight ? '#F8FAFC' : '#F3E5CA'} />
      {isBallNight ? (
        <>
          {/* Low ponytail at back-left + swept dark sides */}
          <ellipse cx="15" cy="38" rx="6.5" ry="5.5" transform="rotate(-18 15 38)" fill="#25211F" stroke="#2B1B12" strokeWidth="2.1" />
          {/* Crisp white tuxedo jacket + silver-grey open shirt & tiny heart pendant */}
          <path d="M15 58 C17 47, 47 47, 49 58 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.4" />
          <polygon points="27,48 37,48 34,58 30,58" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
          <polygon points="25,48 30,57 27,57" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="1.4" />
          <polygon points="39,48 34,57 37,57" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="1.4" />
          <circle cx="32" cy="53" r="1.4" fill="#64748B" />
          {/* Face + white pearl ear stud */}
          <ellipse cx="32" cy="31" rx="17" ry="14.5" fill="#FAD3B6" stroke="#2B1B12" strokeWidth="2.4" />
          <circle cx="14.5" cy="32.5" r="1.5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1" />
          {/* Swept-back dark hair + iconic loose front forelock curl */}
          <path
            d="M14 29 C13 13, 22 7.5, 32 8 C42 7.5, 51 13, 50 29 Q46 18 37 16 Q32 19 27 16 Q18 18 14 29 Z"
            fill="#25211F"
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M35 16 Q42 20 39 27" fill="none" stroke="#25211F" strokeWidth="2.1" strokeLinecap="round" />
        </>
      ) : (
        <>
          {/* Back modern mullet hair */}
          <path
            d="M15 22 C11.5 31, 11.5 40, 15 47 Q18.5 46 20 42.5 L44 42.5 Q45.5 46 49 47 C52.5 40, 52.5 31, 49 22 Z"
            fill="#25211F"
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Bandana knot tails */}
          <path d="M16 25 L8 31 L14 34 Z" fill={isIpisSkin ? '#DC2626' : '#7C2332'} stroke="#2B1B12" strokeWidth="1.6" />
          <path d="M48 25 L56 31 L50 34 Z" fill={isIpisSkin ? '#DC2626' : '#7C2332'} stroke="#2B1B12" strokeWidth="1.6" />
          <circle cx="12.5" cy="30.5" r="0.9" fill={isIpisSkin ? '#FFF7F7' : '#FCE7F3'} />
          <circle cx="51.5" cy="30.5" r="0.9" fill={isIpisSkin ? '#FFF7F7' : '#FCE7F3'} />
          {/* White tee */}
          <path d="M15 58 C17 47, 47 47, 49 58 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.4" />
          {/* Face */}
          <ellipse cx="32" cy="31" rx="17" ry="14.5" fill="#FAD3B6" stroke="#2B1B12" strokeWidth="2.4" />
          {isIpisSkin ? (
            <>
              <circle cx="14.5" cy="32.5" r="1.2" fill="#2B1B12" />
              {/* Full Bright Red Paisley Bandana Headwrap (smooth straight style, no curly wisps) */}
              <path
                d="M14.5 26 C14 13, 22 8.5, 32 8.5 C42 8.5, 50 13, 49.5 26 Q32 21.5 14.5 26 Z"
                fill="#DC2626"
                stroke="#2B1B12"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              <circle cx="32" cy="15.5" r="2" fill="none" stroke="#FFF7F7" strokeWidth="1.1" />
              <path d="M32 11.2 V13.2 M32 17.8 V19.8 M27.5 15.5 H29.5 M34.5 15.5 H36.5 M29 12.6 L30.3 13.9 M33.7 17.1 L35 18.4 M35 12.6 L33.7 13.9 M30.3 17.1 L29 18.4" stroke="#FFF7F7" strokeWidth="1.1" strokeLinecap="round" />
              <circle cx="21" cy="17.5" r="1.1" fill="#FFF7F7" />
              <circle cx="24.5" cy="13.5" r="1" fill="#FFF7F7" />
              <circle cx="19" cy="22" r="1.1" fill="#FFF7F7" />
              <circle cx="39.5" cy="13.5" r="1" fill="#FFF7F7" />
              <circle cx="43" cy="17.5" r="1.1" fill="#FFF7F7" />
              <circle cx="45" cy="22" r="1.1" fill="#FFF7F7" />
            </>
          ) : (
            <>
              {/* Smooth rounded straight dark hair crown */}
              <path
                d="M14.5 25 C14 12.5, 22 8.5, 32 8.5 C42 8.5, 50 12.5, 49.5 25 Q32 20 14.5 25 Z"
                fill="#25211F"
                stroke="#2B1B12"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              {/* Maroon Paisley Bandana */}
              <path d="M15 26 Q32 20 49 26 L49 18 Q32 13 15 18 Z" fill="#7C2332" stroke="#2B1B12" strokeWidth="2.1" />
              <circle cx="23" cy="20" r="1.3" fill="#FFF7F7" />
              <circle cx="32" cy="18" r="1.3" fill="#FFF7F7" />
              <circle cx="41" cy="20" r="1.3" fill="#FFF7F7" />
            </>
          )}
        </>
      )}
      {/* Eyes & Brows */}
      <circle cx="24.5" cy="31" r="2.7" fill="#1E1B18" />
      <circle cx="39.5" cy="31" r="2.7" fill="#1E1B18" />
      <path d="M21 26.5 L28 28" stroke="#2B1B12" strokeWidth="2" strokeLinecap="round" />
      <path d="M43 26.5 L36 28" stroke="#2B1B12" strokeWidth="2" strokeLinecap="round" />
      <path d="M28.5 36 Q32 38.5 35.5 36" fill="none" stroke="#2B1B12" strokeWidth="2" strokeLinecap="round" />
      <circle cx="32" cy="32" r="30" fill="none" stroke={alert ? '#DC2626' : isBallNight ? '#0F172A' : isIpisSkin ? '#DC2626' : '#7C2332'} strokeWidth="3.2" />
    </svg>
  );
}

interface JeoFigureProps {
  pose?: 'mop' | 'guard' | 'bonk';
  skinId?: string;
  flipX?: boolean;
```
