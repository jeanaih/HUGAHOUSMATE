# Ronnie (`ronnie`)

> **COPY ONLY — Reference File.** Live app imports still come from `src/`. Edit or add skins here as your workspace copy, then ask to sync changes into `src/`.

- **Group:** Special Cast (Hugger / Playable)
- **Skins Included:** 1

## 1. Config & Dialogue (`src/game/config.ts` — Lines 2775-2794)
```ts
export const RONNIE_START_LINES = ['Hug time!', 'Ready na!', 'Here I come!'];
export const RONNIE_MISS_LINES = ['Whoa!', 'Almost!', 'Missed!'];
export const RONNIE_BONK_LINES = ['Aray!', 'Ouch, Jeo!', 'Whoa!'];

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, seconds);
  if (safe < 10) return `${safe.toFixed(1)}s`;
  if (safe < 60) return `${Math.ceil(safe)}s`;
  const totalSec = Math.ceil(safe);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatClearTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  if (safe < 60) return `${safe.toFixed(1)}s`;
  const mins = Math.floor(safe / 60);
  const rem = safe - mins * 60;
  const whole = Math.floor(rem);
```

## 2. All Shop Skins (`src/game/config.ts` -> `SHOP_SKINS`)
### Line 1768
```ts
  {
    id: 'ronnie-mang-kanor',
    housemateId: 'ronnie',
    name: 'Mang Kanor',
    subtitle: 'Ronnie · Player Skin',
    description: 'Shirtless bare-chest summer look with dark blue pants & white sneakers.',
    price: 7000,
    accent: '#D92654',
    hair: '#231E1C',
    primary: '#FED7AA',
    stripe: '#D49A6A',
    pants: '#254275',
    outfitAccent: '#FFFFFF',
    hairStyle: 'wavy-long',
    outfitStyle: 'white-tank-pants',
  },
```

## 3. Canvas 2.5D Render References (`src/game/renderer.ts`)
- Line `3628`: `const isMangKanor = playerSkinId === 'ronnie-mang-kanor';`
- Line `4324`: `private drawRonnieArm(`
- Line `4534`: `prof.outfitStyle === 'white-tank-pants' ||`
- Line `4802`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `4845`: `prof.hairStyle === 'wavy-long' ||`
- Line `5522`: `} else if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `5641`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `6502`: `case 'wavy-long':`
- Line `6506`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `7105`: `case 'white-tank-pants': {`
- Line `7353`: `(prof.hairStyle === 'wavy-long' ||`
- Line `7432`: `} else if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `7997`: `case 'wavy-long':`
- Line `8000`: `if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {`
- Line `8669`: `case 'white-tank-pants': {`
- Line `9280`: `case 'white-tank-pants': {`



## 4. SVG Portrait References (`src/components/CharacterAvatar.tsx`)
- Line `9`: `export function RonnieFigure({ pose = 'wave', skinId, className = 'w-32 h-40' }: RonnieFigureProps) {`
- Line `13`: `const isMangKanor = skinId === 'ronnie-mang-kanor';`
- Line `183`: `export function RonniePortrait({`
- Line `190`: `const isMangKanor = skinId === 'ronnie-mang-kanor';`
- Line `264`: `{profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
- Line `282`: `) : (profile.hairStyle === 'wavy-long' ||`
- Line `549`: `) : profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
- Line `1072`: `profile.outfitStyle === 'white-tank-pants' ||`
- Line `1091`: `{profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`
- Line `1109`: `) : (profile.hairStyle === 'wavy-long' ||`
- Line `1614`: `{profile.outfitStyle === 'white-tank-pants' && (`
- Line `1744`: `) : profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (`

### Portrait Excerpt (`src/components/CharacterAvatar.tsx` line 9+)
```tsx
export function RonnieFigure({ pose = 'wave', skinId, className = 'w-32 h-40' }: RonnieFigureProps) {
  const isHug = pose === 'hug';
  const isTired = pose === 'tired';
  const isWalk = pose === 'walk';
  const isMangKanor = skinId === 'ronnie-mang-kanor';
  const leftArmRot = isHug ? 64 : isTired ? 10 : isWalk ? 16 : 18;
  const rightArmRot = isHug ? -64 : isTired ? -10 : isWalk ? -16 : -118;

  return (
    <svg
      viewBox="0 0 100 112"
      className={className}
      role="img"
      aria-label={isMangKanor ? 'Ronnie wearing Mang Kanor skin' : 'Ronnie wearing a blue striped polo shirt'}
    >
      <g transform="translate(10, 6)">
        <g className={isWalk ? 'animate-chibi-walk-bob' : ''}>
        {isHug && (
          <g aria-hidden="true">
            <path
              d="M12 16 C8 12, 2 16, 6 22 L12 27 L18 22 C22 16, 16 12, 12 16 Z"
              fill="#E83663"
              stroke="#FFFFFF"
              strokeWidth="1.6"
            />
            <path
              d="M70 10 C67 7, 62 10, 65 15 L70 19 L75 15 C78 10, 73 7, 70 10 Z"
              fill="#FB7185"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          </g>
        )}

        {/* Legs & Shoes */}
        <g
          className={isWalk ? 'animate-chibi-leg-l' : ''}
          style={isWalk ? { transformOrigin: '34.5px 72px' } : undefined}
        >
          <rect x="30" y="72" width="9" height="15" rx="4" fill="#254275" stroke="#2B1B12" strokeWidth="2.2" />
          <ellipse cx="34.5" cy="89" rx="7" ry="4" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.2" />
        </g>
        <g
          className={isWalk ? 'animate-chibi-leg-r' : ''}
          style={isWalk ? { transformOrigin: '45.5px 72px' } : undefined}
        >
          <rect x="41" y="72" width="9" height="15" rx="4" fill="#254275" stroke="#2B1B12" strokeWidth="2.2" />
          <ellipse cx="45.5" cy="89" rx="7" ry="4" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.2" />
        </g>

        {/* Left Arm */}
        <g transform={`translate(25, 53) rotate(${leftArmRot})`}>
          <g className={isWalk ? 'animate-chibi-leg-r' : ''} style={isWalk ? { transformOrigin: '0px 0px' } : undefined}>
            <rect
              x="-6.5"
              y="0"
              width="9"
              height="16"
              rx="4"
              fill={isMangKanor ? '#FED7AA' : '#1D4ED8'}
              stroke="#2B1B12"
              strokeWidth="2.2"
            />
            {!isMangKanor && <rect x="-5.5" y="4.5" width="7" height="4" fill="#60A5FA" />}
            <circle cx="-2" cy="17.5" r="4.3" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2" />
          </g>
        </g>

        {/* Right Arm */}
        <g transform={`translate(55, 53) rotate(${rightArmRot})`}>
          <g className={isWalk ? 'animate-chibi-leg-l' : ''} style={isWalk ? { transformOrigin: '0px 0px' } : undefined}>
            <rect
              x="-2.5"
              y="0"
              width="9"
              height="16"
              rx="4"
              fill={isMangKanor ? '#FED7AA' : '#1D4ED8'}
              stroke="#2B1B12"
              strokeWidth="2.2"
            />
            {!isMangKanor && <rect x="-1.5" y="4.5" width="7" height="4" fill="#60A5FA" />}
            <circle cx="2" cy="17.5" r="4.3" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2" />
          </g>
        </g>

        {/* Torso: Mang Kanor Bare Chest or Original Striped Blue Polo */}
        {isMangKanor ? (
          <>
            <rect x="25" y="48" width="30" height="27" rx="6" fill="#FED7AA" />
            <path d="M25 66 L55 66 L55 69 Q55 75 49 75 L31 75 Q25 75 25 69 Z" fill="#254275" />
            <rect x="25" y="48" width="30" height="27" rx="6" fill="none" stroke="#2B1B12" strokeWidth="2.6" />
            <circle cx="32" cy="55.2" r="1.4" fill="#D49A6A" />
            <circle cx="48" cy="55.2" r="1.4" fill="#D49A6A" />
            <path d="M29 57.5 Q32 59.5 35 57.5" fill="none" stroke="#D49A6A" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M45 57.5 Q48 59.5 51 57.5" fill="none" stroke="#D49A6A" strokeWidth="1.5" strokeLinecap="round" />
            <ellipse cx="40" cy="62.6" rx="1.1" ry="1.4" fill="#D49A6A" />
          </>
        ) : (
          <>
            <rect x="25" y="48" width="30" height="27" rx="6" fill="#1D4ED8" stroke="#2B1B12" strokeWidth="2.6" />
            <rect x="26.5" y="54" width="27" height="4.8" fill="#60A5FA" />
            <rect x="26.5" y="63.5" width="27" height="4.8" fill="#60A5FA" />
            <path d="M31 48 L35 54 L40 50 L45 54 L49 48 Z" fill="#172554" stroke="#2B1B12" strokeWidth="2" />
            <circle cx="40" cy="56.5" r="1.9" fill="#FBBF24" />
          </>
        )}

        {/* Head */}
        <g transform="translate(0, -1)">
```
