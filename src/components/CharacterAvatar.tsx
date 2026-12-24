import { memo, useId } from 'react';
import type { HousemateProfile } from '../game/types';

interface RonnieFigureProps {
  pose?: 'wave' | 'hug' | 'tired' | 'walk' | 'stand';
  skinId?: string;
  flipX?: boolean;
  hideLeftArm?: boolean;
  hideRightArm?: boolean;
  className?: string;
}

export function RonnieFigure({
  pose = 'wave',
  skinId,
  flipX = false,
  hideLeftArm = false,
  hideRightArm = false,
  className = 'w-32 h-40',
}: RonnieFigureProps) {
  const isHug = pose === 'hug';
  const isTired = pose === 'tired';
  const isStand = pose === 'stand';
  const isWalk = pose === 'walk';
  const isMangKanor = skinId === 'ronnie-mang-kanor';
  const isWhiteJacket = skinId === 'ronnie-can-i-have-a-hug';
  const isHttps = skinId === 'ronnie-https';
  const uid = useId().replace(/:/g, '');
  const leftArmRot = isHug ? 64 : isTired || isStand ? 12 : isWalk ? 16 : 18;
  const rightArmRot = isHug ? -64 : isTired || isStand ? -12 : isWalk ? -16 : -118;

  if (isHttps) {
    const auraGradId = `https-aura-${uid}`;
    const haloGradId = `https-halo-${uid}`;
    const headClipId = `https-head-${uid}`;
    const torsoClipId = `https-torso-${uid}`;
    const armLClipId = `https-arml-${uid}`;
    const armRClipId = `https-armr-${uid}`;
    const legLClipId = `https-legl-${uid}`;
    const legRClipId = `https-legr-${uid}`;

    return (
      <svg
        viewBox="-4 -4 108 118"
        className={className}
        role="img"
        aria-label="Ronnie wearing HTTPS Legend Limited Gigachad orange tabby cat skin"
      >
        <defs>
          <linearGradient id={auraGradId} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#FDE047" stopOpacity="0.28" />
            <stop offset="48%" stopColor="#FEF08A" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#FFFBEB" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={haloGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFDEB" stopOpacity="0.88" />
            <stop offset="55%" stopColor="#FEF08A" stopOpacity="0.68" />
            <stop offset="78%" stopColor="#FBBF24" stopOpacity="0.44" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
          <clipPath id={headClipId}>
            <path d="M20.4 28.4 C19 15.6, 27.6 8.2, 40 8.2 C52.4 8.2, 61 15.6, 59.6 28.4 C60.2 33.5, 58.8 38.6, 55.6 42 C53.4 45.4, 49.4 47.6, 45.2 48.4 Q42.2 49.4 40 48.6 Q37.8 49.4 34.8 48.4 C30.6 47.6, 26.6 45.4, 24.4 42 C21.2 38.6, 19.8 33.5, 20.4 28.4 Z" />
          </clipPath>
          <clipPath id={torsoClipId}>
            <path d="M23.2 48.2 Q40 45 56.8 48.2 C58 54.8, 53.6 62.2, 51.2 67.6 C51.6 70.6, 51.8 72.8, 51 74.6 L29 74.6 C28.2 72.8, 28.4 70.6, 28.8 67.6 C26.4 62.2, 22 54.8, 23.2 48.2 Z" />
          </clipPath>
          <clipPath id={armLClipId}>
            <path d="M-2.5 -1.5 C4.2 -3.2, 11.2 0.5, 11.4 6.2 C13.6 10.6, 13 16.4, 10 19.6 C9.8 23, 7.6 25.8, 4.2 25.6 C0.8 25.5, -1 23.2, -0.4 20 C2.4 16.8, 2.8 12.2, 0.2 8.2 C-2.8 5.4, -4 1.4, -2.5 -1.5 Z" />
          </clipPath>
          <clipPath id={armRClipId}>
            <path d="M-2.5 -1.5 C4.2 -3.2, 11.2 0.5, 11.4 6.2 C13.6 10.6, 13 16.4, 10 19.6 C9.8 23, 7.6 25.8, 4.2 25.6 C0.8 25.5, -1 23.2, -0.4 20 C2.4 16.8, 2.8 12.2, 0.2 8.2 C-2.8 5.4, -4 1.4, -2.5 -1.5 Z" />
          </clipPath>
          <clipPath id={legLClipId}>
            <path d="M-4.4 -1.5 C-4.8 5.2, -4.4 11.2, -4.2 14.2 C-4.2 17.6, -1.5 18.6, 2.2 18.6 C6.4 18.6, 7.6 16.8, 6.4 13.8 C5.8 10.6, 6.4 4.6, 5.8 -1.5 Z" />
          </clipPath>
          <clipPath id={legRClipId}>
            <path d="M-4.4 -1.5 C-4.8 5.2, -4.4 11.2, -4.2 14.2 C-4.2 17.6, -1.5 18.6, 2.2 18.6 C6.4 18.6, 7.6 16.8, 6.4 13.8 C5.8 10.6, 6.4 4.6, 5.8 -1.5 Z" />
          </clipPath>
        </defs>

        <g transform={flipX ? 'translate(90, 6) scale(-1, 1)' : 'translate(10, 6)'}>
          {/* Luminous Golden Legend Aura (radial ground glow + soft upward mist + delicate luminous ring) */}
          <path d="M16 91 C11 65, 8 39, 12 23 L68 23 C72 39, 69 65, 64 91 Z" fill={`url(#${auraGradId})`} />
          <ellipse cx="40" cy="91.5" rx="31" ry="10.4" fill={`url(#${haloGradId})`} />
          <ellipse cx="40" cy="91.5" rx="23.5" ry="7.6" fill="none" stroke="#FBBF24" strokeOpacity="0.78" strokeWidth="1.5" />
          <ellipse cx="40" cy="91.5" rx="20.5" ry="6.2" fill="none" stroke="#FFFBEB" strokeOpacity="0.85" strokeWidth="1" />

          {/* Varied 4-point sparkles: mix of soft-gold stars & tiny pale white-gold glints */}
          <g>
            <circle cx="11.5" cy="57.5" r="3.8" fill="#FEF08A" opacity="0.32" />
            <path d="M11.5 52.8 Q12.3 56.7 16.2 57.5 Q12.3 58.3 11.5 62.2 Q10.7 58.3 6.8 57.5 Q10.7 56.7 11.5 52.8 Z" fill="#FDE047" />
            <circle cx="11.5" cy="57.5" r="0.95" fill="#FFFDF5" />

            <circle cx="68.5" cy="45" r="4.1" fill="#FEF08A" opacity="0.32" />
            <path d="M68.5 40 Q69.3 44.2 73.5 45 Q69.3 45.8 68.5 50 Q67.7 45.8 63.5 45 Q67.7 44.2 68.5 40 Z" fill="#FCD34D" />
            <circle cx="68.5" cy="45" r="1.0" fill="#FFFDF5" />

            <path d="M16.5 31.5 Q17 33.8 19.3 34.3 Q17 34.8 16.5 37.1 Q16 34.8 13.7 34.3 Q16 33.8 16.5 31.5 Z" fill="#FFFBEB" opacity="0.9" />
            <path d="M66.2 66.5 Q66.7 69 69.2 69.5 Q66.7 70 66.2 72.5 Q65.7 70 63.2 69.5 Q65.7 69 66.2 66.5 Z" fill="#FEF08A" opacity="0.92" />
            <path d="M13.5 72 Q13.9 73.7 15.6 74.1 Q13.9 74.5 13.5 76.2 Q13.1 74.5 11.4 74.1 Q13.1 73.7 13.5 72 Z" fill="#FFFDF2" opacity="0.82" />
            <path d="M63.8 25.5 Q64.2 27.3 66 27.7 Q64.2 28.1 63.8 29.9 Q63.4 28.1 61.6 27.7 Q63.4 27.3 63.8 25.5 Z" fill="#FFFBEB" opacity="0.85" />
          </g>

          <g className={isWalk ? 'animate-chibi-walk-bob' : ''}>
            {/* Sleek animated curved striped tabby tail peeking behind viewer's right hip */}
            <g>
              <animateTransform
                attributeName="transform"
                type="rotate"
                values="-7 48 72.2;8 48 72.2;-7 48 72.2"
                dur="1.75s"
                repeatCount="indefinite"
              />
              <path d="M48 73.7 C57 76.7, 67.5 75.4, 72.5 66.4" fill="none" stroke="#3B2010" strokeWidth="8.4" strokeLinecap="round" />
              <path d="M48 73.7 C57 76.7, 67.5 75.4, 72.5 66.4" fill="none" stroke="#F59342" strokeWidth="4.6" strokeLinecap="round" />
              <path d="M52 73.4 C59 74.4, 66.5 72.7, 70.8 65.8" fill="none" stroke="#FFD4A3" strokeWidth="1.25" strokeLinecap="round" />
              <path d="M55 73.1 L56.2 76.5 M61 73 L62.8 76.3 M66.2 70.6 L68.8 73.4 M69.6 66.8 L72.6 68.6" stroke="#C25918" strokeWidth="1.75" strokeLinecap="round" />
            </g>

            {/* Sturdy tapered legs with clean stance gap & rounded paws */}
            <g className={isWalk ? 'animate-chibi-leg-l' : ''} style={isWalk ? { transformOrigin: '33.2px 72px' } : undefined}>
              <g transform="translate(33.2, 72) scale(-1, 1)">
                <path d="M-4.4 -1.5 C-4.8 5.2, -4.4 11.2, -4.2 14.2 C-4.2 17.6, -1.5 18.6, 2.2 18.6 C6.4 18.6, 7.6 16.8, 6.4 13.8 C5.8 10.6, 6.4 4.6, 5.8 -1.5 Z" fill="#F59342" />
                <g clipPath={`url(#${legLClipId})`}>
                  <ellipse cx="2" cy="15.8" rx="3.6" ry="1.8" fill="#FFD4A3" />
                  <rect x="-5.2" y="-1.5" width="2.4" height="16.5" fill="#C96320" />
                  <path d="M6.5 2.7 Q3.6 3.9 0.8 4.2 Q3.6 5.3 6.5 5.3 Z M6.2 8 Q3.4 9.1 0.8 9.4 Q3.4 10.3 6.2 10.5 Z" fill="#C25918" />
                </g>
                <path d="M-4.4 -1.5 C-4.8 5.2, -4.4 11.2, -4.2 14.2 C-4.2 17.6, -1.5 18.6, 2.2 18.6 C6.4 18.6, 7.6 16.8, 6.4 13.8 C5.8 10.6, 6.4 4.6, 5.8 -1.5 Z" fill="none" stroke="#3B2010" strokeWidth="2.15" strokeLinejoin="round" />
                <path d="M0.8 16.5 L0.8 18.2 M3.4 16.5 L3.6 18.2" stroke="#A44816" strokeWidth="1.05" strokeLinecap="round" />
              </g>
            </g>
            <g className={isWalk ? 'animate-chibi-leg-r' : ''} style={isWalk ? { transformOrigin: '46.8px 72px' } : undefined}>
              <g transform="translate(46.8, 72)">
                <path d="M-4.4 -1.5 C-4.8 5.2, -4.4 11.2, -4.2 14.2 C-4.2 17.6, -1.5 18.6, 2.2 18.6 C6.4 18.6, 7.6 16.8, 6.4 13.8 C5.8 10.6, 6.4 4.6, 5.8 -1.5 Z" fill="#F59342" />
                <g clipPath={`url(#${legRClipId})`}>
                  <ellipse cx="2" cy="15.8" rx="3.6" ry="1.8" fill="#FFD4A3" />
                  <rect x="-5.2" y="-1.5" width="2.4" height="16.5" fill="#C96320" />
                  <path d="M6.5 2.7 Q3.6 3.9 0.8 4.2 Q3.6 5.3 6.5 5.3 Z M6.2 8 Q3.4 9.1 0.8 9.4 Q3.4 10.3 6.2 10.5 Z" fill="#C25918" />
                </g>
                <path d="M-4.4 -1.5 C-4.8 5.2, -4.4 11.2, -4.2 14.2 C-4.2 17.6, -1.5 18.6, 2.2 18.6 C6.4 18.6, 7.6 16.8, 6.4 13.8 C5.8 10.6, 6.4 4.6, 5.8 -1.5 Z" fill="none" stroke="#3B2010" strokeWidth="2.15" strokeLinejoin="round" />
                <path d="M0.8 16.5 L0.8 18.2 M3.4 16.5 L3.6 18.2" stroke="#A44816" strokeWidth="1.05" strokeLinecap="round" />
              </g>
            </g>

            {/* Sculpted bulging muscular power-stance arms & clenched fists */}
            <g transform="translate(24.2, 50.8) scale(-1, 1) rotate(3.5)">
              <path d="M-2.5 -1.5 C4.2 -3.2, 11.2 0.5, 11.4 6.2 C13.6 10.6, 13 16.4, 10 19.6 C9.8 23, 7.6 25.8, 4.2 25.6 C0.8 25.5, -1 23.2, -0.4 20 C2.4 16.8, 2.8 12.2, 0.2 8.2 C-2.8 5.4, -4 1.4, -2.5 -1.5 Z" fill="#F59342" />
              <g clipPath={`url(#${armLClipId})`}>
                <ellipse cx="5.8" cy="2.2" rx="4.2" ry="2.3" transform="rotate(20 5.8 2.2)" fill="#FFD4A3" />
                <ellipse cx="8.2" cy="11.2" rx="2.5" ry="3.6" transform="rotate(8 8.2 11.2)" fill="#FFD4A3" />
                <path d="M-2.8 5 C1.8 7.6, 6.2 7.2, 9.6 5.4 C6.8 9.6, 2.8 10.2, -1.5 8.2 Z" fill="#C96320" />
                <path d="M-1 19.5 C2.2 22.8, 6.6 23.2, 9.4 20 L10.5 26.8 L-2 26.8 Z" fill="#C96320" />
                <path d="M11.4 3.2 Q8.5 4.4 5.6 4.8 Q8.5 5.9 11.4 5.8 Z M12.2 11.7 Q9.2 12.9 6.2 13.1 Q9.2 14.3 12.2 14.3 Z" fill="#C25918" />
              </g>
              <path d="M-2.5 -1.5 C4.2 -3.2, 11.2 0.5, 11.4 6.2 C13.6 10.6, 13 16.4, 10 19.6 C9.8 23, 7.6 25.8, 4.2 25.6 C0.8 25.5, -1 23.2, -0.4 20 C2.4 16.8, 2.8 12.2, 0.2 8.2 C-2.8 5.4, -4 1.4, -2.5 -1.5 Z" fill="none" stroke="#3B2010" strokeWidth="2.15" strokeLinejoin="round" />
              <path d="M2.2 7.4 Q6.4 8.2 9.6 6 M3.4 13.2 Q6.4 14.5 8.8 13.4 M1.6 20.4 Q3.8 19.6 5 21.8 M4.8 22.8 L6.8 22.8" fill="none" stroke="#A44816" strokeWidth="1.15" strokeLinecap="round" />
            </g>
            <g transform="translate(55.8, 50.8) rotate(-3.5)">
              <path d="M-2.5 -1.5 C4.2 -3.2, 11.2 0.5, 11.4 6.2 C13.6 10.6, 13 16.4, 10 19.6 C9.8 23, 7.6 25.8, 4.2 25.6 C0.8 25.5, -1 23.2, -0.4 20 C2.4 16.8, 2.8 12.2, 0.2 8.2 C-2.8 5.4, -4 1.4, -2.5 -1.5 Z" fill="#F59342" />
              <g clipPath={`url(#${armRClipId})`}>
                <ellipse cx="5.8" cy="2.2" rx="4.2" ry="2.3" transform="rotate(20 5.8 2.2)" fill="#FFD4A3" />
                <ellipse cx="8.2" cy="11.2" rx="2.5" ry="3.6" transform="rotate(8 8.2 11.2)" fill="#FFD4A3" />
                <path d="M-2.8 5 C1.8 7.6, 6.2 7.2, 9.6 5.4 C6.8 9.6, 2.8 10.2, -1.5 8.2 Z" fill="#C96320" />
                <path d="M-1 19.5 C2.2 22.8, 6.6 23.2, 9.4 20 L10.5 26.8 L-2 26.8 Z" fill="#C96320" />
                <path d="M11.4 3.2 Q8.5 4.4 5.6 4.8 Q8.5 5.9 11.4 5.8 Z M12.2 11.7 Q9.2 12.9 6.2 13.1 Q9.2 14.3 12.2 14.3 Z" fill="#C25918" />
              </g>
              <path d="M-2.5 -1.5 C4.2 -3.2, 11.2 0.5, 11.4 6.2 C13.6 10.6, 13 16.4, 10 19.6 C9.8 23, 7.6 25.8, 4.2 25.6 C0.8 25.5, -1 23.2, -0.4 20 C2.4 16.8, 2.8 12.2, 0.2 8.2 C-2.8 5.4, -4 1.4, -2.5 -1.5 Z" fill="none" stroke="#3B2010" strokeWidth="2.15" strokeLinejoin="round" />
              <path d="M2.2 7.4 Q6.4 8.2 9.6 6 M3.4 13.2 Q6.4 14.5 8.8 13.4 M1.6 20.4 Q3.8 19.6 5 21.8 M4.8 22.8 L6.8 22.8" fill="none" stroke="#A44816" strokeWidth="1.15" strokeLinecap="round" />
            </g>

            {/* Tapered V-shape muscular torso w/ sculpted pecs, cel-shading & soft non-boxy abs */}
            <path d="M23.2 48.2 Q40 45 56.8 48.2 C58 54.8, 53.6 62.2, 51.2 67.6 C51.6 70.6, 51.8 72.8, 51 74.6 L29 74.6 C28.2 72.8, 28.4 70.6, 28.8 67.6 C26.4 62.2, 22 54.8, 23.2 48.2 Z" fill="#F59342" />
            <g clipPath={`url(#${torsoClipId})`}>
              <path d="M27.5 49.4 Q40 47.4 52.5 49.4 C53.4 54.8, 50.2 57.6, 46.8 58.6 C47.2 64, 46.2 69.2, 45 73.6 L35 73.6 C33.8 69.2, 32.8 64, 33.2 58.6 C29.8 57.6, 26.6 54.8, 27.5 49.4 Z" fill="#FFD4A3" />
              <ellipse cx="33.5" cy="53" rx="4.6" ry="2.3" transform="rotate(-6 33.5 53)" fill="#FFE6C7" />
              <ellipse cx="46.5" cy="53" rx="4.6" ry="2.3" transform="rotate(6 46.5 53)" fill="#FFE6C7" />
              <ellipse cx="37" cy="60.8" rx="2.4" ry="1.4" fill="#FFE6C7" />
              <ellipse cx="43" cy="60.8" rx="2.4" ry="1.4" fill="#FFE6C7" />
              <ellipse cx="37" cy="65" rx="2.3" ry="1.4" fill="#FFE6C7" />
              <ellipse cx="43" cy="65" rx="2.3" ry="1.4" fill="#FFE6C7" />
              <ellipse cx="37" cy="69.2" rx="2" ry="1.3" fill="#FFE6C7" />
              <ellipse cx="43" cy="69.2" rx="2" ry="1.3" fill="#FFE6C7" />
              {/* Burnt-orange cel-shadows under pecs & along tapered lats */}
              <path d="M26.5 55.6 Q33.5 59.5 40 56.6 Q46.5 59.5 53.5 55.6 Q46.5 60.8 40 58 Q33.5 60.8 26.5 55.6 Z" fill="#C96320" />
              <path d="M22 56 C26.2 60.5, 29.8 66.5, 31.6 74.8 L26 74.8 Z" fill="#C96320" />
              <path d="M58 56 C53.8 60.5, 50.2 66.5, 48.4 74.8 L54 74.8 Z" fill="#C96320" />
            </g>
            <path d="M23.2 48.2 Q40 45 56.8 48.2 C58 54.8, 53.6 62.2, 51.2 67.6 C51.6 70.6, 51.8 72.8, 51 74.6 L29 74.6 C28.2 72.8, 28.4 70.6, 28.8 67.6 C26.4 62.2, 22 54.8, 23.2 48.2 Z" fill="none" stroke="#3B2010" strokeWidth="2.2" strokeLinejoin="round" />
            <path
              d="M27.6 55.2 Q33.8 59 39.6 56.4 M52.4 55.2 Q46.2 59 40.4 56.4 M40 51.2 L40 70.4 M35.2 62.1 Q37.8 63.3 39.2 62.4 M44.8 62.1 Q42.2 63.3 40.8 62.4 M35.5 66.3 Q38 67.5 39.2 66.6 M44.5 66.3 Q42 67.5 40.8 66.6 M36.2 70.3 Q38.3 71.5 39.2 70.6 M43.8 70.3 Q41.7 71.5 40.8 70.6 M33.8 59.6 Q33 64.5 34.4 69.8 M46.2 59.6 Q47 64.5 45.6 69.8"
              fill="none"
              stroke="#A44816"
              strokeWidth="1.15"
              strokeLinecap="round"
            />

            {/* Soft curved fuller cat ears w/ layered pink inner ears */}
            <path d="M20.6 19.2 Q20.2 7 22.2 0.4 Q23 -1.2 24 0.6 Q30.4 4.8 33.4 12.2 Z" fill="#F59342" stroke="#3B2010" strokeWidth="2.15" strokeLinejoin="round" />
            <path d="M22.8 16.8 Q22.8 8.8 24 3.4 Q28.2 6.8 30.8 11.8 Z" fill="#F6A6AC" />
            <path d="M23.8 16 Q26.8 6.8 29.6 12" fill="none" stroke="#E2838B" strokeWidth="1" strokeLinecap="round" />
            <path d="M59.4 19.2 Q59.8 7 57.8 0.4 Q57 -1.2 56 0.6 Q49.6 4.8 46.6 12.2 Z" fill="#F59342" stroke="#3B2010" strokeWidth="2.15" strokeLinejoin="round" />
            <path d="M57.2 16.8 Q57.2 8.8 56 3.4 Q51.8 6.8 49.2 11.8 Z" fill="#F6A6AC" />
            <path d="M56.2 16 Q53.2 6.8 50.4 12" fill="none" stroke="#E2838B" strokeWidth="1" strokeLinecap="round" />

            {/* Sculpted Gigachad orange tabby head w/ layered cel-shading & prominent cleft chin */}
            <path d="M20.4 28.4 C19 15.6, 27.6 8.2, 40 8.2 C52.4 8.2, 61 15.6, 59.6 28.4 C60.2 33.5, 58.8 38.6, 55.6 42 C53.4 45.4, 49.4 47.6, 45.2 48.4 Q42.2 49.4 40 48.6 Q37.8 49.4 34.8 48.4 C30.6 47.6, 26.6 45.4, 24.4 42 C21.2 38.6, 19.8 33.5, 20.4 28.4 Z" fill="#F59342" />
            <g clipPath={`url(#${headClipId})`}>
              <ellipse cx="40" cy="26.2" rx="5.2" ry="6.2" fill="#FFD4A3" />
              <path d="M19 35 C24 41.2, 29 45.2, 34.8 46.8 Q40 48.4 45.2 46.8 C51 45.2, 56 41.2, 61 35 L61 50.5 L19 50.5 Z" fill="#C96320" />
              <ellipse cx="34.6" cy="35.4" rx="6.8" ry="4.6" transform="rotate(-3.5 34.6 35.4)" fill="#FFE6C7" />
              <ellipse cx="45.4" cy="35.4" rx="6.8" ry="4.6" transform="rotate(3.5 45.4 35.4)" fill="#FFE6C7" />
              <ellipse cx="40" cy="43.2" rx="7.8" ry="4.4" fill="#FFD4A3" />
              <ellipse cx="40" cy="42.4" rx="5.2" ry="2.7" fill="#FFE6C7" />
              {/* Tapered organic tabby fur markings */}
              <path d="M31.4 8.8 Q31.4 14.5 31.6 19.6 Q33.8 14.5 35.4 8.8 Z M37.7 8.2 Q38.8 15.2 40 21.8 Q41.2 15.2 42.3 8.2 Z M44.6 8.8 Q46.2 14.5 48.4 19.6 Q48.6 14.5 48.6 8.8 Z M20 22.1 Q23.8 23.6 27.6 24 Q23.8 25.2 20 25.1 Z M20 27 Q23.8 28.2 27.4 28.8 Q23.8 29.8 20 29.8 Z M60 22.1 Q56.2 23.6 52.4 24 Q56.2 25.2 60 25.1 Z M60 27 Q56.2 28.2 52.6 28.8 Q56.2 29.8 60 29.8 Z" fill="#C25918" />
            </g>
            <path d="M20.4 28.4 C19 15.6, 27.6 8.2, 40 8.2 C52.4 8.2, 61 15.6, 59.6 28.4 C60.2 33.5, 58.8 38.6, 55.6 42 C53.4 45.4, 49.4 47.6, 45.2 48.4 Q42.2 49.4 40 48.6 Q37.8 49.4 34.8 48.4 C30.6 47.6, 26.6 45.4, 24.4 42 C21.2 38.6, 19.8 33.5, 20.4 28.4 Z" fill="none" stroke="#3B2010" strokeWidth="2.25" strokeLinejoin="round" />

            {/* Confident narrowed SMUG green cat eyes (sweeping subtly upward to outer corner — NOT droopy!) */}
            <path d="M35.4 26.2 Q30.2 25 25.2 24.8 Q26.6 29 30.2 29.2 Q34.4 29.2 35.4 26.2 Z" fill="#97C94C" stroke="#3B2010" strokeWidth="1.4" strokeLinejoin="round" />
            <ellipse cx="30.2" cy="27.9" rx="2.8" ry="0.9" fill="#C4E878" />
            <ellipse cx="30.6" cy="27" rx="1.15" ry="2" fill="#1D1510" />
            <circle cx="31.3" cy="26.1" r="0.72" fill="#FFFFFF" />
            <path d="M36 25.8 Q30.2 24.4 24.4 24.3" fill="none" stroke="#3B2010" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M34.2 30.2 Q30.2 30.8 26.6 29.8" fill="none" stroke="#A44816" strokeWidth="0.95" strokeLinecap="round" />

            <path d="M44.6 26.2 Q49.8 25 54.8 24.8 Q53.4 29 49.8 29.2 Q45.6 29.2 44.6 26.2 Z" fill="#97C94C" stroke="#3B2010" strokeWidth="1.4" strokeLinejoin="round" />
            <ellipse cx="49.8" cy="27.9" rx="2.8" ry="0.9" fill="#C4E878" />
            <ellipse cx="49.4" cy="27" rx="1.15" ry="2" fill="#1D1510" />
            <circle cx="48.7" cy="26.1" r="0.72" fill="#FFFFFF" />
            <path d="M44 25.8 Q49.8 24.4 55.6 24.3" fill="none" stroke="#3B2010" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M45.8 30.2 Q49.8 30.8 53.4 29.8" fill="none" stroke="#A44816" strokeWidth="0.95" strokeLinecap="round" />

            {/* Soft pink nose, stoic confident smirk, sculpted jaw & cleft chin, delicately curved whiskers */}
            <path d="M37.5 31.2 Q40 30.6 42.5 31.2 L40 34.2 Z" fill="#EB878D" stroke="#3B2010" strokeWidth="1.05" strokeLinejoin="round" />
            <path d="M40 34.2 L40 36.4 M33.4 37.2 Q36.8 38.6 40 36.4 Q43.2 38.6 46.6 37.2" fill="none" stroke="#3B2010" strokeWidth="1.65" strokeLinecap="round" />
            <path d="M25.2 39.2 Q28.8 43.2 33.2 44.6 M54.8 39.2 Q51.2 43.2 46.8 44.6 M37.2 45.6 Q40 44.4 42.8 45.6 M40 46.8 L40 48.2" fill="none" stroke="#A44816" strokeWidth="1.2" strokeLinecap="round" />
            <path
              d="M29.2 33 Q21.5 31.6 13.6 31.4 M28.8 35 Q21.2 35 13.4 36 M29.6 36.8 Q22.5 38.2 15.6 40.2 M50.8 33 Q58.5 31.6 66.4 31.4 M51.2 35 Q58.8 35 66.6 36 M50.4 36.8 Q57.5 38.2 64.4 40.2"
              fill="none"
              stroke="#4E2B18"
              strokeWidth="0.85"
              strokeLinecap="round"
            />
          </g>
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 100 112"
      className={className}
      role="img"
      aria-label={
        isMangKanor
          ? 'Ronnie wearing Mang Kanor skin'
          : isWhiteJacket
            ? 'Ronnie wearing white puffer jacket skin'
            : 'Ronnie wearing a blue striped polo shirt'
      }
    >
      <g transform={flipX ? 'translate(90, 6) scale(-1, 1)' : 'translate(10, 6)'}>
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
          <rect
            x="30"
            y="72"
            width="9"
            height="15"
            rx="4"
            fill={isWhiteJacket ? '#1F2024' : '#254275'}
            stroke="#2B1B12"
            strokeWidth="2.2"
          />
          <ellipse cx="34.5" cy="89" rx="7" ry="4" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.2" />
        </g>
        <g
          className={isWalk ? 'animate-chibi-leg-r' : ''}
          style={isWalk ? { transformOrigin: '45.5px 72px' } : undefined}
        >
          <rect
            x="41"
            y="72"
            width="9"
            height="15"
            rx="4"
            fill={isWhiteJacket ? '#1F2024' : '#254275'}
            stroke="#2B1B12"
            strokeWidth="2.2"
          />
          <ellipse cx="45.5" cy="89" rx="7" ry="4" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.2" />
        </g>

        {/* Left Arm */}
        {!hideLeftArm && (
          <g transform={`translate(25, 53) rotate(${leftArmRot})`}>
            <g className={isWalk ? 'animate-chibi-leg-r' : ''} style={isWalk ? { transformOrigin: '0px 0px' } : undefined}>
              <rect
                x={isWhiteJacket ? '-7.2' : '-6.5'}
                y="0"
                width={isWhiteJacket ? '10.2' : '9'}
                height="16"
                rx="4.5"
                fill={isMangKanor ? '#FED7AA' : isWhiteJacket ? '#F8FAFC' : '#1D4ED8'}
                stroke="#2B1B12"
                strokeWidth="2.2"
              />
              {!isMangKanor && !isWhiteJacket && <rect x="-5.5" y="4.5" width="7" height="4" fill="#60A5FA" />}
              {isWhiteJacket && (
                <>
                  <line x1="-6" y1="5.2" x2="2" y2="5.2" stroke="#CBD5E1" strokeWidth="1.3" />
                  <line x1="-6" y1="10.4" x2="2" y2="10.4" stroke="#CBD5E1" strokeWidth="1.3" />
                </>
              )}
              <circle cx="-2" cy="17.5" r="4.3" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2" />
            </g>
          </g>
        )}

        {/* Right Arm */}
        {!hideRightArm && (
          <g transform={`translate(55, 53) rotate(${rightArmRot})`}>
            <g className={isWalk ? 'animate-chibi-leg-l' : ''} style={isWalk ? { transformOrigin: '0px 0px' } : undefined}>
              <rect
                x={isWhiteJacket ? '-3' : '-2.5'}
                y="0"
                width={isWhiteJacket ? '10.2' : '9'}
                height="16"
                rx="4.5"
                fill={isMangKanor ? '#FED7AA' : isWhiteJacket ? '#F8FAFC' : '#1D4ED8'}
                stroke="#2B1B12"
                strokeWidth="2.2"
              />
              {!isMangKanor && !isWhiteJacket && <rect x="-1.5" y="4.5" width="7" height="4" fill="#60A5FA" />}
              {isWhiteJacket && (
                <>
                  <line x1="-2" y1="5.2" x2="6" y2="5.2" stroke="#CBD5E1" strokeWidth="1.3" />
                  <line x1="-2" y1="10.4" x2="6" y2="10.4" stroke="#CBD5E1" strokeWidth="1.3" />
                </>
              )}
              <circle cx="2" cy="17.5" r="4.3" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2" />
            </g>
          </g>
        )}

        {/* Torso: Mang Kanor Bare Chest, White Quilted Puffer Jacket, or Original Striped Blue Polo */}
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
        ) : isWhiteJacket ? (
          <>
            <rect x="23.5" y="48" width="33" height="27" rx="7.5" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="2.6" />
            <line x1="25.5" y1="56.5" x2="54.5" y2="56.5" stroke="#CBD5E1" strokeWidth="1.6" />
            <line x1="25.5" y1="64" x2="54.5" y2="64" stroke="#CBD5E1" strokeWidth="1.6" />
            <line x1="40" y1="53.5" x2="40" y2="74" stroke="#94A3B8" strokeWidth="1.6" />
            <polygon points="33.5,48 40,55.5 46.5,48" fill="#1F2024" stroke="#2B1B12" strokeWidth="1.6" />
            <path d="M29 48.5 Q33 52 36 54" fill="none" stroke="#2B1B12" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M51 48.5 Q47 52 44 54" fill="none" stroke="#2B1B12" strokeWidth="1.8" strokeLinecap="round" />
            <rect x="25.5" y="70.5" width="29" height="4.5" rx="2" fill="#1F2024" stroke="#2B1B12" strokeWidth="1.6" />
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
          <circle cx="19" cy="31" r="5" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2.2" />
          <circle cx="61" cy="31" r="5" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2.2" />
          <ellipse cx="40" cy="30" rx="21" ry="17" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2.6" />

          {/* Curly dark hair */}
          <path
            d="M18 28 C14 15, 22 6, 31 9 C35 3, 45 3, 49 9 C58 6, 66 15, 62 28 Q59 19 53 21 Q48 16 43 21 Q38 16 33 21 Q27 17 23 22 Q19 23 18 28 Z"
            fill="#231E1C"
            stroke="#2B1B12"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />

          {/* Eyes */}
          {isHug ? (
            <>
              <path d="M27.5 30 Q31 26 34.5 30" fill="none" stroke="#2B1B12" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M45.5 30 Q49 26 52.5 30" fill="none" stroke="#2B1B12" strokeWidth="2.6" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="31" cy="29.5" r="3.9" fill="#23160E" />
              <circle cx="49" cy="29.5" r="3.9" fill="#23160E" />
              <circle cx="32.2" cy="28" r="1.4" fill="#FFFFFF" />
              <circle cx="50.2" cy="28" r="1.4" fill="#FFFFFF" />
            </>
          )}

          <path
            d={isTired ? 'M26 24.5 Q31 22.5 35 23' : 'M26 23.5 Q31 22 35 24'}
            fill="none"
            stroke="#2B1B12"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d={isTired ? 'M54 24.5 Q49 22.5 45 23' : 'M54 23.5 Q49 22 45 24'}
            fill="none"
            stroke="#2B1B12"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          <ellipse cx="24.5" cy="33.5" rx="3.7" ry="2.4" fill="#FF7680" opacity="0.58" />
          <ellipse cx="55.5" cy="33.5" rx="3.7" ry="2.4" fill="#FF7680" opacity="0.58" />

          {isHug ? (
            <path d="M35.5 34.5 A4.5 4.2 0 0 0 44.5 34.5 Z" fill="#E11D48" stroke="#2B1B12" strokeWidth="2" />
          ) : isTired ? (
            <path d="M36.5 36.5 Q40 34 43.5 36.5" fill="none" stroke="#2B1B12" strokeWidth="2.3" strokeLinecap="round" />
          ) : (
            <path d="M35.5 34.5 Q40 38.5 44.5 34.5" fill="none" stroke="#2B1B12" strokeWidth="2.3" strokeLinecap="round" />
          )}

          {isTired && (
            <path d="M61 19 Q65 25 61 27 Q57 25 61 19 Z" fill="#38BDF8" stroke="#2B1B12" strokeWidth="1.2" />
          )}
        </g>
        </g>
      </g>
    </svg>
  );
}

export const RonniePortrait = memo(function RonniePortrait({
  skinId,
  frameless = false,
  className = 'w-9 h-9',
}: {
  skinId?: string;
  frameless?: boolean;
  className?: string;
}) {
  const isMangKanor = skinId === 'ronnie-mang-kanor';
  const isWhiteJacket = skinId === 'ronnie-can-i-have-a-hug';
  const isHttps = skinId === 'ronnie-https';
  const uid = useId().replace(/:/g, '');

  if (isHttps) {
    const pHeadClipId = `https-p-head-${uid}`;
    const pBgGradId = `https-p-bg-${uid}`;

    return (
      <svg viewBox={frameless ? '5 3 54 48' : '0 0 64 64'} className={className} aria-hidden="true">
        <defs>
          <radialGradient id={pBgGradId} cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="68%" stopColor="#FEF3C7" />
            <stop offset="100%" stopColor="#FDE68A" />
          </radialGradient>
          <clipPath id={pHeadClipId}>
            <path d="M15.8 29 C14.6 17.5, 22 11.2, 32 11.2 C42 11.2, 49.4 17.5, 48.2 29 C48.7 33.4, 47.4 37.6, 44.8 40.5 C43 43.4, 39.6 45.2, 36.2 45.9 Q33.8 46.7 32 46 Q30.2 46.7 27.8 45.9 C24.4 45.2, 21 43.4, 19.2 40.5 C16.6 37.6, 15.3 33.4, 15.8 29 Z" />
          </clipPath>
        </defs>

        {!frameless && <circle cx="32" cy="32" r="30" fill={`url(#${pBgGradId})`} />}
        {!frameless && (
          <>
            {/* Sculpted buff shoulders & upper pecs */}
            <path d="M11.5 58 C13.2 47.2, 20.5 45.4, 32 45.4 C43.5 45.4, 50.8 47.2, 52.5 58 Z" fill="#F59342" stroke="#3B2010" strokeWidth="2.1" />
            <path d="M19.8 48.6 Q32 46.8 44.2 48.6 L42.2 58 L21.8 58 Z" fill="#FFD4A3" />
            <ellipse cx="26.5" cy="52" rx="3.8" ry="1.8" fill="#FFE6C7" />
            <ellipse cx="37.5" cy="52" rx="3.8" ry="1.8" fill="#FFE6C7" />
            <path d="M19.8 54.4 Q26 57.6 31.6 55.2 M44.2 54.4 Q38 57.6 32.4 55.2 M32 50 L32 58" fill="none" stroke="#A44816" strokeWidth="1.15" strokeLinecap="round" />
          </>
        )}

        {/* Soft curved cat ears w/ layered pink inner ears */}
        <path d="M15.8 20 Q15.4 10.2 17.2 5 Q18 3.6 18.8 5.2 Q24 8.6 26.5 14.5 Z" fill="#F59342" stroke="#3B2010" strokeWidth="2" strokeLinejoin="round" />
        <path d="M17.8 18 Q17.8 11.4 18.8 7.6 Q22.2 10.2 24.4 14.2 Z" fill="#F6A6AC" />
        <path d="M48.2 20 Q48.6 10.2 46.8 5 Q46 3.6 45.2 5.2 Q40 8.6 37.5 14.5 Z" fill="#F59342" stroke="#3B2010" strokeWidth="2" strokeLinejoin="round" />
        <path d="M46.2 18 Q46.2 11.4 45.2 7.6 Q41.8 10.2 39.6 14.2 Z" fill="#F6A6AC" />

        {/* Gigachad sculpted orange tabby head w/ 2-tone cel-shading */}
        <path d="M15.8 29 C14.6 17.5, 22 11.2, 32 11.2 C42 11.2, 49.4 17.5, 48.2 29 C48.7 33.4, 47.4 37.6, 44.8 40.5 C43 43.4, 39.6 45.2, 36.2 45.9 Q33.8 46.7 32 46 Q30.2 46.7 27.8 45.9 C24.4 45.2, 21 43.4, 19.2 40.5 C16.6 37.6, 15.3 33.4, 15.8 29 Z" fill="#F59342" />
        <g clipPath={`url(#${pHeadClipId})`}>
          <ellipse cx="32" cy="26.5" rx="4.2" ry="5" fill="#FFD4A3" />
          <path d="M14.5 34.8 C18.8 39.8, 23 43.2, 27.8 44.5 Q32 45.8 36.2 44.5 C41 43.2, 45.2 39.8, 49.5 34.8 L49.5 47.5 L14.5 47.5 Z" fill="#C96320" />
          <ellipse cx="27.5" cy="34.8" rx="5.6" ry="3.8" fill="#FFE6C7" />
          <ellipse cx="36.5" cy="34.8" rx="5.6" ry="3.8" fill="#FFE6C7" />
          <ellipse cx="32" cy="41.4" rx="6.5" ry="3.6" fill="#FFD4A3" />
          <ellipse cx="32" cy="40.8" rx="4.2" ry="2.2" fill="#FFE6C7" />
          {/* Tapered organic tabby stripes */}
          <path d="M24.8 11.8 Q24.8 16.5 25 20.6 Q26.8 16.5 28.2 11.8 Z M30.1 11.2 Q31 17 32 22.4 Q33 17 33.9 11.2 Z M35.8 11.8 Q37.2 16.5 39 20.6 Q39.2 16.5 39.2 11.8 Z M15.4 24.4 Q18.6 25.4 21.8 25.7 Q18.6 26.8 15.4 26.8 Z M15.4 28.6 Q18.6 29.4 21.6 29.8 Q18.6 30.8 15.4 30.8 Z M48.6 24.4 Q45.4 25.4 42.2 25.7 Q45.4 26.8 48.6 26.8 Z M48.6 28.6 Q45.4 29.4 42.4 29.8 Q45.4 30.8 48.6 30.8 Z" fill="#C25918" />
        </g>
        <path d="M15.8 29 C14.6 17.5, 22 11.2, 32 11.2 C42 11.2, 49.4 17.5, 48.2 29 C48.7 33.4, 47.4 37.6, 44.8 40.5 C43 43.4, 39.6 45.2, 36.2 45.9 Q33.8 46.7 32 46 Q30.2 46.7 27.8 45.9 C24.4 45.2, 21 43.4, 19.2 40.5 C16.6 37.6, 15.3 33.4, 15.8 29 Z" fill="none" stroke="#3B2010" strokeWidth="2.1" strokeLinejoin="round" />

        {/* Confident narrowed SMUG green cat eyes (outer corner slightly lifted — NOT droopy!) */}
        <path d="M28.2 26.8 Q23.8 25.7 19.6 25.5 Q20.8 29.1 23.8 29.2 Q27.4 29.2 28.2 26.8 Z" fill="#97C94C" stroke="#3B2010" strokeWidth="1.25" strokeLinejoin="round" />
        <ellipse cx="23.8" cy="28.1" rx="2.2" ry="0.75" fill="#C4E878" />
        <ellipse cx="24.2" cy="27.4" rx="1" ry="1.7" fill="#1D1510" />
        <circle cx="24.8" cy="26.7" r="0.6" fill="#FFFFFF" />
        <path d="M28.8 26.4 Q23.8 25.2 19 25.1" fill="none" stroke="#3B2010" strokeWidth="2" strokeLinecap="round" />

        <path d="M35.8 26.8 Q40.2 25.7 44.4 25.5 Q43.2 29.1 40.2 29.2 Q36.6 29.2 35.8 26.8 Z" fill="#97C94C" stroke="#3B2010" strokeWidth="1.25" strokeLinejoin="round" />
        <ellipse cx="40.2" cy="28.1" rx="2.2" ry="0.75" fill="#C4E878" />
        <ellipse cx="39.8" cy="27.4" rx="1" ry="1.7" fill="#1D1510" />
        <circle cx="39.2" cy="26.7" r="0.6" fill="#FFFFFF" />
        <path d="M35.2 26.4 Q40.2 25.2 45 25.1" fill="none" stroke="#3B2010" strokeWidth="2" strokeLinecap="round" />

        {/* Soft pink nose, stoic smirk, jaw contours, chin cleft & delicately curved whiskers */}
        <path d="M29.9 31.2 Q32 30.7 34.1 31.2 L32 33.8 Z" fill="#EB878D" stroke="#3B2010" strokeWidth="0.95" strokeLinejoin="round" />
        <path d="M32 33.8 L32 35.6 M26.6 36.4 Q29.4 37.6 32 35.6 Q34.6 37.6 37.4 36.4" fill="none" stroke="#3B2010" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M19.8 38.2 Q22.8 41.4 26.4 42.6 M44.2 38.2 Q41.2 41.4 37.6 42.6 M29.8 43.4 Q32 42.4 34.2 43.4 M32 44.4 L32 45.6" fill="none" stroke="#A44816" strokeWidth="1.05" strokeLinecap="round" />
        <path d="M23 32.8 Q16.5 31.6 10.2 31.5 M22.8 34.6 Q16.2 34.6 10 35.4 M41 32.8 Q47.5 31.6 53.8 31.5 M41.2 34.6 Q47.8 34.6 54 35.4" fill="none" stroke="#4E2B18" strokeWidth="0.8" strokeLinecap="round" />

        {!frameless && <circle cx="32" cy="32" r="30" fill="none" stroke="#F59E0B" strokeWidth="3.2" />}
      </svg>
    );
  }

  return (
    <svg viewBox={frameless ? '6 4 52 46' : '0 0 64 64'} className={className} aria-hidden="true">
      {!frameless && <circle cx="32" cy="32" r="30" fill="#DBEAFE" />}
      {!frameless && (isMangKanor ? (
        <>
          <path d="M15 58 C17 47, 47 47, 49 58 Z" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2.4" />
          <circle cx="25" cy="54.2" r="1.2" fill="#D49A6A" />
          <circle cx="39" cy="54.2" r="1.2" fill="#D49A6A" />
          <path d="M22.5 56 Q25 57.6 27.5 56" fill="none" stroke="#D49A6A" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M36.5 56 Q39 57.6 41.5 56" fill="none" stroke="#D49A6A" strokeWidth="1.2" strokeLinecap="round" />
        </>
      ) : isWhiteJacket ? (
        <>
          <path d="M13.5 58 C16 46.5, 48 46.5, 50.5 58 Z" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="2.4" />
          <line x1="17" y1="53.5" x2="47" y2="53.5" stroke="#CBD5E1" strokeWidth="1.4" />
          <line x1="32" y1="53" x2="32" y2="58" stroke="#94A3B8" strokeWidth="1.4" />
          <polygon points="27,48 32,53.5 37,48" fill="#1F2024" stroke="#2B1B12" strokeWidth="1.4" />
        </>
      ) : (
        <>
          <path d="M15 58 C17 47, 47 47, 49 58 Z" fill="#1D4ED8" stroke="#2B1B12" strokeWidth="2.4" />
          <path d="M17.5 53.5 H46.5 V56.5 H17.5 Z" fill="#60A5FA" />
          <path d="M25 48.5 L29 53 L32 50 L35 53 L39 48.5 Z" fill="#172554" stroke="#2B1B12" strokeWidth="1.6" />
          <circle cx="32" cy="55" r="1.4" fill="#FBBF24" />
        </>
      ))}
      <circle cx="14.5" cy="31" r="3.6" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2" />
      <circle cx="49.5" cy="31" r="3.6" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2" />
      <ellipse cx="32" cy="31" rx="17" ry="14.5" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2.4" />
      <path
        d="M14 29 C11 18, 17 10, 24.5 12 C28 7, 36 7, 39.5 12 C47 10, 53 18, 50 29 Q47 21 42 22.5 Q38 18 34 22.5 Q30 18 26 22.5 Q21 19 18 23 Q15 24 14 29 Z"
        fill="#231E1C"
        stroke="#2B1B12"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <circle cx="24.5" cy="30.5" r="2.9" fill="#23160E" />
      <circle cx="39.5" cy="30.5" r="2.9" fill="#23160E" />
      <circle cx="25.5" cy="29.4" r="1.05" fill="#FFFFFF" />
      <circle cx="40.5" cy="29.4" r="1.05" fill="#FFFFFF" />
      <path d="M21 25.5 Q25 24.2 28 25.8" fill="none" stroke="#2B1B12" strokeWidth="2" strokeLinecap="round" />
      <path d="M43 25.5 Q39 24.2 36 25.8" fill="none" stroke="#2B1B12" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="19.5" cy="34" rx="3" ry="1.8" fill="#FF7680" opacity="0.58" />
      <ellipse cx="44.5" cy="34" rx="3" ry="1.8" fill="#FF7680" opacity="0.58" />
      <path d="M28.5 35.2 Q32 38.5 35.5 35.2" fill="none" stroke="#2B1B12" strokeWidth="2" strokeLinecap="round" />
      {!frameless && <circle cx="32" cy="32" r="30" fill="none" stroke="#244EC2" strokeWidth="3.2" />}
    </svg>
  );
});

interface HousematePortraitProps {
  profile: HousemateProfile;
  hugged?: boolean;
  goldOutline?: boolean;
  frameless?: boolean;
  className?: string;
}

export const HousematePortrait = memo(
  function HousematePortrait({
    profile,
    hugged = false,
    goldOutline = profile.id === 'gehlee',
    frameless = false,
    className = 'w-8 h-8',
  }: HousematePortraitProps) {
  const showPrimoMustache =
    profile.id === 'primo' ||
    profile.hairStyle === 'primo-shaggy' ||
    profile.hairStyle === 'primo-rizal-hair' ||
    profile.hairStyle === 'primo-presidente-hair';
  const isGehleeGold = goldOutline || profile.id === 'gehlee';
  const bgFill = hugged
    ? isGehleeGold
      ? '#FEF08A'
      : '#FFE4EC'
    : isGehleeGold
      ? '#FFFBEB'
      : '#F3E5CA';

  return (
    <svg viewBox={frameless ? '5 3 54 50' : '0 0 64 64'} className={className} aria-hidden="true">
      {!frameless && <circle cx="32" cy="32" r="30" fill={bgFill} />}
      {!frameless && isGehleeGold && hugged && (
        <circle cx="32" cy="32" r="26.5" fill="none" stroke="#F59E0B" strokeWidth="1.6" strokeDasharray="3 2.5" opacity="0.85" />
      )}

      {/* Back hair matching each housemate */}
      {profile.id === 'gehlee' &&
      (profile.hairStyle === 'wavy-long' ||
        profile.hairStyle === 'gehlee-princess-cap' ||
        profile.hairStyle === 'gehlee-pink-ribbon') ? (
        <>
          {/* Layered Korean hush cut / wolf cut: multi-tiered feathered wings fanning past both cheeks */}
          <path
            d="M15 19 C9 24, 6.5 32.5, 10 38 Q8 41 6.2 42.5 Q8.8 43.8 11.2 43.2 Q8.8 46.5 7.2 49 Q10.5 50.2 13.5 49.4 Q12.6 52.2 14.5 54 Q19 52.4 23.5 50 Q32 51.8 40.5 50 Q45 52.4 49.5 54 Q51.4 52.2 50.5 49.4 Q53.5 50.2 56.8 49 Q55.2 46.5 52.8 43.2 Q55.2 43.8 57.8 42.5 Q56 41 54 38 C57.5 32.5, 55 24, 49 19 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M14.5 36 Q11.5 40.5 11.8 43 M15 43.5 Q13 47 13.8 49.3 M49.5 36 Q52.5 40.5 52.2 43 M49 43.5 Q51 47 50.2 49.3"
            fill="none"
            stroke="#2B1B12"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </>
      ) : (profile.hairStyle === 'wavy-long' ||
          profile.hairStyle === 'parted-wavy-long' ||
          profile.hairStyle === 'lorelaine-sleepy' ||
          profile.hairStyle === 'nathan-papa-geng-geng' ||
          profile.hairStyle === 'nicole-halfup' ||
          profile.hairStyle === 'cianne-glam-waves' ||
          profile.hairStyle === 'ahtisa-crown-waves') && (
        <path
          d="M12 24 C10 33, 10 43, 15 48 Q22 51 32 50 Q42 51 49 48 C54 43, 54 33, 52 24 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {profile.hairStyle === 'gehlee-kpop-buns' && (
        <>
          {/* Back wavy hair wisps */}
          <path d="M13 31 C8 38, 14 43, 9 48" fill="none" stroke="#2B1B12" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M13 31 C8 38, 14 43, 9 48" fill="none" stroke={profile.hair} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M51 31 C56 38, 50 43, 55 48" fill="none" stroke="#2B1B12" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M51 31 C56 38, 50 43, 55 48" fill="none" stroke={profile.hair} strokeWidth="1.6" strokeLinecap="round" />
          {/* Messy scalloped twin space buns w/ flyaway tufts & cel-shading */}
          <g transform="translate(15.5,14) scale(0.32)">
            <path d="M-20 -12 C-28 -18, -26 -24, -18 -20" fill="none" stroke="#2B1B12" strokeWidth="5.2" strokeLinecap="round" />
            <path d="M-20 -12 C-28 -18, -26 -24, -18 -20" fill="none" stroke={profile.hair} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M-22 2 C-25 -10, -18 -21, -7 -22 C-2 -26, 10 -24, 16 -16 C25 -12, 26 2, 19 13 C12 23, -2 25, -13 20 C-21 16, -24 9, -22 2 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="6" strokeLinejoin="round" />
            <path d="M-16 14 C-6 21, 10 20, 18 10 C12 15, -2 17, -14 10 Z" fill="#ECE0A8" />
            <path d="M-13 -12 C-5 -19, 8 -18, 13 -10" fill="none" stroke="#FFFDE8" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
            <path d="M-18 -2 C-8 -12, 8 -10, 16 2" fill="none" stroke="#2B1B12" strokeWidth="2.2" opacity="0.5" strokeLinecap="round" />
          </g>
          <g transform="translate(48.5,14) scale(-0.32,0.32)">
            <path d="M-20 -12 C-28 -18, -26 -24, -18 -20" fill="none" stroke="#2B1B12" strokeWidth="5.2" strokeLinecap="round" />
            <path d="M-20 -12 C-28 -18, -26 -24, -18 -20" fill="none" stroke={profile.hair} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M-22 2 C-25 -10, -18 -21, -7 -22 C-2 -26, 10 -24, 16 -16 C25 -12, 26 2, 19 13 C12 23, -2 25, -13 20 C-21 16, -24 9, -22 2 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="6" strokeLinejoin="round" />
            <path d="M-16 14 C-6 21, 10 20, 18 10 C12 15, -2 17, -14 10 Z" fill="#ECE0A8" />
            <path d="M-13 -12 C-5 -19, 8 -18, 13 -10" fill="none" stroke="#FFFDE8" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
            <path d="M-18 -2 C-8 -12, 8 -10, 16 2" fill="none" stroke="#2B1B12" strokeWidth="2.2" opacity="0.5" strokeLinecap="round" />
          </g>
        </>
      )}
      {profile.hairStyle === 'gehlee-ball-night' && (
        <>
          {/* Glossy dark high bun updo */}
          <ellipse cx="32" cy="11.5" rx="8.8" ry="6.4" fill={profile.hair} stroke="#2B1B12" strokeWidth="2" />
          <path d="M27.2 10.6 A5 3.4 0 0 1 36.8 10.6 M28.5 8.4 A3.8 2.2 0 0 1 35.5 8.8" fill="none" stroke="#5E4C46" strokeWidth="1.2" strokeLinecap="round" />
          {/* Large detailed sheer white layered floral rose bow on upper-left */}
          <g transform="translate(17.5, 13.5) rotate(-32)">
            <ellipse cx="-6" cy="1.8" rx="6.2" ry="3.4" transform="rotate(-18 -6 1.8)" fill="#E0F2FE" fillOpacity="0.92" stroke="#64748B" strokeWidth="1.2" />
            <ellipse cx="6" cy="1.8" rx="6.2" ry="3.4" transform="rotate(18 6 1.8)" fill="#F1F5F9" fillOpacity="0.92" stroke="#64748B" strokeWidth="1.2" />
            <ellipse cx="-5.8" cy="-2.2" rx="7" ry="4.1" transform="rotate(8 -5.8 -2.2)" fill="#F8FAFC" fillOpacity="0.96" stroke="#64748B" strokeWidth="1.25" />
            <ellipse cx="5.8" cy="-2.2" rx="7" ry="4.1" transform="rotate(-8 5.8 -2.2)" fill="#FFFFFF" fillOpacity="0.96" stroke="#64748B" strokeWidth="1.25" />
            <ellipse cx="-3.6" cy="-1.2" rx="3.8" ry="2.5" fill="#E0F2FE" fillOpacity="0.85" stroke="#94A3B8" strokeWidth="0.8" />
            <ellipse cx="3.6" cy="-1.2" rx="3.8" ry="2.5" fill="#F8FAFC" fillOpacity="0.85" stroke="#94A3B8" strokeWidth="0.8" />
            <circle cx="0" cy="-1.4" r="3" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.1" />
            <path d="M-1.5 -1.4 A1.5 1.5 0 1 1 1.3 -0.7 A0.9 0.9 0 0 1 -0.5 -1.3" fill="none" stroke="#94A3B8" strokeWidth="0.9" strokeLinecap="round" />
            <path d="M-3 1.4 L-7.2 8.2 L-1.8 6.4 Z" fill="#E0F2FE" fillOpacity="0.88" stroke="#64748B" strokeWidth="1.05" strokeLinejoin="round" />
            <path d="M3 1.4 L7.2 8.2 L1.8 6.4 Z" fill="#F1F5F9" fillOpacity="0.88" stroke="#64748B" strokeWidth="1.05" strokeLinejoin="round" />
          </g>
        </>
      )}
      {profile.hairStyle === 'braid-waves' && (
        <>
          <path
            d="M12 24 C10 34, 11 45, 16 50 Q24 52 32 50 Q40 52 48 50 C53 45, 54 34, 52 24 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect x="14" y="42" width="7" height="6" rx="2" fill="#9A6B3B" />
          <rect x="43" y="42" width="7" height="6" rx="2" fill="#9A6B3B" />
        </>
      )}
      {(profile.hairStyle === 'straight-long' || profile.hairStyle === 'shea-sleek-straight') && (
        <path
          d="M12.5 23 C11.5 34, 12 45, 16 51.5 Q24 53 32 52 Q40 53 48 51.5 C52 45, 52.5 34, 51.5 23 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {profile.hairStyle === 'mikee-lira-hair' && (
        <g>
          {/* Soft bridal fairytale low bun wave puffs peeking behind ears */}
          <path d="M18 31 C11 31.2, 9.6 37.8, 12.6 41.0 C14.2 43.2, 18.2 42.4, 19 39 Z" fill="#4A3327" stroke="#2B1B12" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M46 31 C53 31.2, 54.4 37.8, 51.4 41.0 C49.8 43.2, 45.8 42.4, 45 39 Z" fill="#4A3327" stroke="#2B1B12" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M13 38.2 A2.6 2.6 0 0 1 13.8 34.2" fill="none" stroke="#7A5946" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M51 38.2 A2.6 2.6 0 0 0 50.2 34.2" fill="none" stroke="#7A5946" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      )}
      {profile.hairStyle === 'lans-divine-savior-hair' && (
        <g>
          {/* Soft celestial golden-cyan glow behind bust */}
          <circle cx="32" cy="34" r="24" fill="#FDE68A" opacity="0.22" />
          {/* Layered gold & white angel wing tips peeking behind shoulders */}
          <path d="M19 42 Q8 34 3 22 Q9 28 13 31 Q6 29 4 36 Q10 38 15 41 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M45 42 Q56 34 61 22 Q55 28 51 31 Q58 29 60 36 Q54 38 49 41 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M19 44 Q11 37 7 29 Q13 34 19 39 Z" fill="#F2BC45" stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M45 44 Q53 37 57 29 Q51 34 45 39 Z" fill="#F2BC45" stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
          {/* Wavy honey-blonde back hair */}
          <path d="M15 24 C10 34, 13 42, 11 52 Q15 56 20 55 L44 55 Q49 56 53 52 C51 42, 54 34, 49 24 Z" fill="#E6B86A" stroke="#2B1B12" strokeWidth="2.0" strokeLinejoin="round" />
        </g>
      )}
      {profile.hairStyle === 'shea-ako-ang-bagyo-halo' && (
        <g>
          {/* Ambient pulsing storm-cyan aura */}
          <circle cx="32" cy="33" r="24" fill="#38BDF8" opacity="0.16">
            <animate attributeName="opacity" values="0.11;0.24;0.11" dur="2.4s" repeatCount="indefinite" />
          </circle>
          {/* Wind-blown dark wavy back hair billowing outward */}
          <path
            d="M13 24 C9 31, 9 39, 5.5 45.5 Q10 49 14.5 47 Q13 52 19 52.5 L45 52.5 Q51 52 49.5 47 Q54 49 58.5 45.5 C55 39, 55 31, 51 24 Z"
            fill="#3A2A22"
            stroke="#2B1B12"
            strokeWidth="2.1"
            strokeLinejoin="round"
          >
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="-1.6 32 24;1.6 32 24;-1.6 32 24"
              dur="2.2s"
              repeatCount="indefinite"
            />
          </path>
          {/* Side flashing lightning bolts */}
          <polyline
            points="6.5,19 10,24 7.5,25.5 10.8,31"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <animate attributeName="opacity" values="0.25;0.95;0.3;0.25" dur="1.7s" repeatCount="indefinite" />
          </polyline>
          <polyline
            points="6.5,19 10,24 7.5,25.5 10.8,31"
            fill="none"
            stroke="#F0F9FF"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <animate attributeName="opacity" values="0.35;1;0.4;0.35" dur="1.7s" repeatCount="indefinite" />
          </polyline>
          <polyline
            points="57.5,20 54,25 56.5,26.5 53.2,32"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <animate attributeName="opacity" values="0.3;0.25;0.95;0.3" dur="1.9s" repeatCount="indefinite" />
          </polyline>
          <polyline
            points="57.5,20 54,25 56.5,26.5 53.2,32"
            fill="none"
            stroke="#F0F9FF"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <animate attributeName="opacity" values="0.4;0.35;1;0.4" dur="1.9s" repeatCount="indefinite" />
          </polyline>
        </g>
      )}
      {profile.hairStyle === 'lans-uchiha-hyuga-hair' && (
        <g>
          <path
            d="M12 22.5 C10.4 33.5, 10.6 45, 14.8 52 Q23 53.5 32 52.5 Q41 53.5 49.2 52 C53.4 45, 53.6 33.5, 52 22.5 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M14.8 34 Q13.8 42 15.8 48.5 M49.2 34 Q50.2 42 48.2 48.5" fill="none" stroke="#5A3D30" strokeWidth="1.05" strokeLinecap="round" opacity="0.7" />
        </g>
      )}
      {profile.hairStyle === 'blonde-ponytail' && (
        <ellipse
          cx="15"
          cy="29"
          rx="7"
          ry="13"
          transform="rotate(22 15 29)"
          fill="#DFC487"
          stroke="#2B1B12"
          strokeWidth="2.2"
        />
      )}
      {profile.hairStyle === 'high-side-ponytail' && (
        <path
          d="M12 22 C8 32, 9 47, 14 54 L50 54 C55 47, 56 32, 52 22 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {profile.hairStyle === 'victoria-josephine-hair' && (
        <>
          <path
            d="M12.5 19.5 C8 26.5, 7.5 36.5, 10.2 44 Q8.6 48.2 11.6 51.2 Q16.5 53.2 22.5 51 Q32 53 41.5 51 Q47.5 53.2 52.4 51.2 Q55.4 48.2 53.8 44 C56.5 36.5, 56 26.5, 51.5 19.5 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M12.2 33 Q10.2 40 12.8 47 M51.8 33 Q53.8 40 51.2 47" fill="none" stroke="#5C4335" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M14.5 38 Q12.6 43.5 15 48.5 M49.5 38 Q51.4 43.5 49 48.5" fill="none" stroke="#251812" strokeWidth="1" strokeLinecap="round" />
        </>
      )}
      {profile.hairStyle === 'gehlee-princess-tiara' && (
        <>
          {/* Sculpted blonde updo crown & soft low nape fullness behind head */}
          <path d="M16 29 C12.5 20, 15.5 9.5, 25 6.8 C29.5 5.2, 34.5 5.2, 39 6.8 C48.5 9.5, 51.5 20, 48 29 C46 37, 42 42, 37 44 L27 44 C22 42, 18 37, 16 29 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M21 11.5 Q32 6.8 43 11.5" fill="none" stroke="#FFFDF0" strokeWidth="1.3" strokeLinecap="round" opacity="0.88" />
          <path d="M18.5 22 Q16 31 20 38 M45.5 22 Q48 31 44 38" fill="none" stroke="#C9AD75" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
        </>
      )}
      {profile.hairStyle === 'gehlee-majorette-hat' && (
        <>
          {/* Feathered wavy low twin pigtails flaring out symmetrically behind ears (matching 4-way sheet, no red bows) */}
          <path d="M16 27.5 C11.5 28.5, 9 33, 9.6 37.8 C10 40.5, 7.6 42.8, 7.8 45.2 C10.4 45.4, 12.2 44.2, 13.4 42.5 C12.4 44.8, 12.8 47.6, 15.2 49 C17.4 46.8, 18.2 43.2, 17.8 39.6 C19.4 37.5, 19.6 33.4, 18.5 29.8 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M48 27.5 C52.5 28.5, 55 33, 54.4 37.8 C54 40.5, 56.4 42.8, 56.2 45.2 C53.6 45.4, 51.8 44.2, 50.6 42.5 C51.6 44.8, 51.2 47.6, 48.8 49 C46.6 46.8, 45.8 43.2, 46.2 39.6 C44.6 37.5, 44.4 33.4, 45.5 29.8 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.75" strokeLinejoin="round" />
          {/* Glossy chestnut highlight ribbons & dark strand creases */}
          <path d="M14.2 30.8 Q11.8 35.5 13 40.2 Q11.2 43.4 10.6 44.6 M15.6 32.2 Q14.8 38 15.5 45.6" fill="none" stroke="#755440" strokeWidth="1.15" strokeLinecap="round" />
          <path d="M49.8 30.8 Q52.2 35.5 51 40.2 Q52.8 43.4 53.4 44.6 M48.4 32.2 Q49.2 38 48.5 45.6" fill="none" stroke="#755440" strokeWidth="1.15" strokeLinecap="round" />
          <path d="M17.2 30.6 Q15.2 36.2 16.4 42 M46.8 30.6 Q48.8 36.2 47.6 42" fill="none" stroke="#2B1B12" strokeWidth="0.9" strokeLinecap="round" opacity="0.65" />
          {/* Subtle dark hair tie band */}
          <path d="M15.8 27.6 Q17.2 29.4 18.4 31.2 M48.2 27.6 Q46.8 29.4 45.6 31.2" fill="none" stroke="#2B1B12" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {profile.hairStyle === 'daniela-ponytail-glasses' && (
        <>
          {/* Long flowing ponytail peeking behind both shoulders + high gathered crown puff */}
          <path d="M21 26 C14.5 33, 13.5 41.5, 17.5 48.5 Q20.5 46 22 40.5 L23.5 28 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M43 26 C49.5 33, 50.5 41.5, 46.5 48.5 Q43.5 46 42 40.5 L40.5 28 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M24.8 11.5 C22.5 5.2, 28.5 1.2, 32 2 C35.5 1.2, 41.5 5.2, 39.2 11.5 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="2" strokeLinejoin="round" />
          <path d="M28 5.8 Q32 3.6 36 5.8" fill="none" stroke="#6A483B" strokeWidth="1.15" strokeLinecap="round" />
          <path d="M26 10.2 Q32 12.2 38 10.2" fill="none" stroke="#18181B" strokeWidth="2.1" strokeLinecap="round" />
        </>
      )}
      {profile.hairStyle === 'bob' && (
        <path
          d="M12.5 23 C11.5 31, 13.5 38, 19.5 39 L44.5 39 C50.5 38, 52.5 31, 51.5 23 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {(profile.hairStyle === 'pixie-part' || profile.hairStyle === 'mikee-christmas-yoga') && (
        <path
          d="M13 22 C11.5 29, 13.5 36.5, 19.5 38 L44.5 38 C50.5 36.5, 52.5 29, 51 22 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {profile.hairStyle === 'nathan-headband' && (
        <>
          <ellipse
            cx="15.5"
            cy="37"
            rx="5.5"
            ry="6.5"
            transform="rotate(14 15.5 37)"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2"
          />
          <path
            d="M15 28 Q7 30 9.5 36 Q13.5 35 17 31 Z"
            fill="#FACC15"
            stroke="#2B1B12"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </>
      )}
      {profile.hairStyle === 'nathan-lapu-lapu-hair' && (
        <>
          <path
            d="M12.5 22 C8.5 29, 9.5 36.5, 11.5 41.5 C9.8 45.5, 12.8 50, 17 49.5 Q24.5 52 32 51 Q39.5 52 47 49.5 C51.2 50, 54.2 45.5, 52.5 41.5 C54.5 36.5, 55.5 29, 51.5 22 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M14 29 Q11.5 35 13.8 41 M50 29 Q52.5 35 50.2 41"
            fill="none"
            stroke="#5C4335"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path d="M14 24.5 L8 28.5 L11.5 32.5 L15.5 27.5 Z" fill="#C81E1E" stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M50 24.5 L56 28.5 L52.5 32.5 L48.5 27.5 Z" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
        </>
      )}

      {/* Shoulders / Outfit */}
      {!frameless && (
        <>
      {profile.outfitStyle === 'pink-tube-dress' ? (
        <>
          <path
            d="M19 58 C21 48, 43 48, 45 58 Z"
            fill={profile.skin}
            stroke="#2B1B12"
            strokeWidth="2.2"
          />
          <path
            d="M17 58 L19 52 L45 52 L47 58 Z"
            fill={profile.primary}
            stroke="#2B1B12"
            strokeWidth="2.2"
          />
        </>
      ) : (
        <path
          d="M15 58 C17 47, 47 47, 49 58 Z"
          fill={profile.primary}
          stroke="#2B1B12"
          strokeWidth="2.4"
        />
      )}
      {profile.outfitStyle === 'white-halter-dress' && (
        <>
          <rect x="18" y="48.5" width="28" height="4.8" rx="2" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.7" />
          <rect x="26" y="53.5" width="12" height="3.2" rx="0.9" fill="#DC2626" />
        </>
      )}
      {profile.outfitStyle === 'patchwork-halter' && (
        <>
          <rect x="20" y="50" width="9" height="6" fill="#FB923C" />
          <rect x="29" y="50" width="8" height="6" fill="#C084FC" />
          <rect x="37" y="50" width="7" height="6" fill="#FDE047" />
        </>
      )}
      {profile.outfitStyle === 'shirt-tie' && (
        <polygon points="30,48 34,48 34.5,57 29.5,57" fill="#1E293B" />
      )}
      {profile.outfitStyle === 'cardigan-jeans' && (
        <circle cx="32" cy="53" r="1.4" fill="#FFFDF8" />
      )}
      {profile.outfitStyle === 'gehlee-kpop-idol' && (
        <>
          <path d="M24 49 Q32 54 40 49" fill="none" stroke="#2B1B12" strokeWidth="1.7" strokeLinecap="round" />
          <line x1="32" y1="49" x2="32" y2="58" stroke="#CBD5E1" strokeWidth="1.8" />
          <rect x="30.8" y="51" width="2.4" height="2.8" rx="0.6" fill="#94A3B8" />
          <path d="M29.2 49.5 L28.7 54.5 M34.8 49.5 L35.3 54.5" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" />
          <g transform="translate(16.5,49) scale(0.32)">
            <path d="M-13 0 C-14 -7, -9 -13, -3 -12 C1 -15, 8 -14, 11 -8 C15 -4, 14 5, 9 10 C4 14, -4 14, -9 10 C-13 8, -14 4, -13 0 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="4.6" strokeLinejoin="round" />
            <ellipse cx="0" cy="3" rx="4.8" ry="3.8" fill="#F9A8D4" />
            <circle cx="-5.5" cy="-4.5" r="2.1" fill="#F9A8D4" />
            <circle cx="0" cy="-6.5" r="2.1" fill="#F9A8D4" />
            <circle cx="5.5" cy="-4.5" r="2.1" fill="#F9A8D4" />
          </g>
          <g transform="translate(47.5,49) scale(0.32)">
            <path d="M-13 0 C-14 -7, -9 -13, -3 -12 C1 -15, 8 -14, 11 -8 C15 -4, 14 5, 9 10 C4 14, -4 14, -9 10 C-13 8, -14 4, -13 0 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="4.6" strokeLinejoin="round" />
            <ellipse cx="0" cy="3" rx="4.8" ry="3.8" fill="#F9A8D4" />
            <circle cx="-5.5" cy="-4.5" r="2.1" fill="#F9A8D4" />
            <circle cx="0" cy="-6.5" r="2.1" fill="#F9A8D4" />
            <circle cx="5.5" cy="-4.5" r="2.1" fill="#F9A8D4" />
          </g>
        </>
      )}
      {profile.outfitStyle === 'gehlee-princess-pareh' && (
        <>
          <path d="M26 49 L38 49 L39 58 L25 58 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.6" />
          <rect x="19" y="51" width="6" height="2" fill="#FFFFFF" />
          <rect x="40" y="51" width="7" height="2" fill="#FFFFFF" />
          <rect x="33" y="52.5" width="8.5" height="4" rx="1" fill="#DC2626" stroke="#2B1B12" strokeWidth="1" />
          <rect x="34.5" y="54" width="5.5" height="1.2" fill="#FFFFFF" />
        </>
      )}
      {(profile.outfitStyle === 'black-tee-pants' ||
        profile.outfitStyle === 'black-longsleeve-white-pants') && (
        <path d="M26 49 Q32 52.5 38 49" fill="none" stroke="#3F3F46" strokeWidth="1.8" />
      )}
      {profile.outfitStyle === 'nathan-papa-geng-geng' && (
        <>
          <path d="M27 49 L32 53 L37 49" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.4" />
          <path d="M21 57 L41 48.5 L44 51.5 L24 58 Z" fill="#EDE7DC" stroke="#2B1B12" strokeWidth="1.4" />
        </>
      )}
      {profile.outfitStyle === 'gehlee-ball-night' && (
        <>
          <path d="M20 58 C22 48.5, 42 48.5, 44 58 Z" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.9" />
          {/* Sparkling silver sweetheart bodice */}
          <path d="M21 53.2 Q26.5 56.2 32 53.8 Q37.5 56.2 43 53.2 L44.5 58 L19.5 58 Z" fill="#E2E8F0" stroke="#475569" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M21.5 53.8 Q26.8 56.6 32 54.4 Q37.2 56.6 42.5 53.8" fill="none" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" />
          <circle cx="26" cy="56.2" r="0.7" fill="#FFFFFF" />
          <circle cx="32" cy="56.4" r="0.7" fill="#FFFFFF" />
          <circle cx="38" cy="56.2" r="0.7" fill="#FFFFFF" />
          {/* Iridescent pastel rainbow chiffon shawl wrapping both shoulders/arms */}
          <path d="M9.5 58 C9.2 49, 15.8 47, 22.8 51.8 L22 58 Z" fill="#FBCFE8" fillOpacity="0.92" stroke="#64748B" strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M11.8 58 C12 52, 16.5 49.5, 21 53.5" fill="none" stroke="#DDD6FE" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M14.8 58 C15 53.5, 17.8 51.5, 20.5 55" fill="none" stroke="#A7F3D0" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M54.5 58 C54.8 49, 48.2 47, 41.2 51.8 L42 58 Z" fill="#BAE6FD" fillOpacity="0.92" stroke="#64748B" strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M52.2 58 C52 52, 47.5 49.5, 43 53.5" fill="none" stroke="#FEF08A" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M49.2 58 C49 53.5, 46.2 51.5, 43.5 55" fill="none" stroke="#FBCFE8" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {profile.outfitStyle === 'mikee-christmas-yoga' && (
        <>
          <path d="M20 58 C22 49, 42 49, 44 58 Z" fill={profile.skin} stroke="#2B1B12" strokeWidth="2" />
          <path d="M23 50 L41 50 L44 58 L20 58 Z" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.8" />
          <path
            d="M24 50 Q28 54.5 32 53.5 Q36 54.5 40 50 Q38 48.5 35 50.5 Q32 49 29 50.5 Q26 48.5 24 50 Z"
            fill="#FFFFFF"
            stroke="#2B1B12"
            strokeWidth="1.4"
          />
          {/* Playful hands cupped near cheeks */}
          <path d="M16 58 L14 48 Q15.5 43.5 19.5 45 L19 56 Z" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M48 58 L50 48 Q48.5 43.5 44.5 45 L45 56 Z" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.6" strokeLinejoin="round" />
        </>
      )}
      {profile.outfitStyle === 'robbie-paisley' && (
        <>
          <polygon points="28,48 32,53 36,48" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.3" />
          <circle cx="23" cy="54" r="2.1" fill="#FFFFFF" />
          <circle cx="41" cy="54" r="2.1" fill="#FFFFFF" />
          <circle cx="32" cy="56" r="1.5" fill="#FFFFFF" />
        </>
      )}
      {profile.outfitStyle === 'ethan-maroon-jersey' && (
        <>
          <path d="M25 48 L39 48 L40 58 L24 58 Z" fill="#1E293B" stroke="#2B1B12" strokeWidth="1.6" />
          <text x="32" y="56.5" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#E2E8F0" stroke="#DC2626" strokeWidth="0.6">7</text>
        </>
      )}
      {profile.outfitStyle === 'calix-pageant-suit' && (
        <>
          <polygon points="27,48 32,56 37,48" fill="#FFFFFF" />
          <polygon points="31,49 33,49 33.4,56 30.6,56" fill="#0F766E" />
          <path d="M20 49 L26 49 L41 58 L35 58 Z" fill="#F8FAFC" stroke="#059669" strokeWidth="1.5" />
        </>
      )}
      {profile.outfitStyle === 'nicole-pink-tiedye' && (
        <>
          <path d="M19 58 C21 48, 43 48, 45 58 Z" fill={profile.skin} stroke="#2B1B12" strokeWidth="2" />
          <path d="M19 58 L21 52 L43 52 L45 58 Z" fill="#F472B6" stroke="#2B1B12" strokeWidth="1.8" />
          <circle cx="27" cy="55" r="2.3" fill="#FB923C" />
          <circle cx="37" cy="55.5" r="2" fill="#FDE047" />
        </>
      )}
      {profile.outfitStyle === 'raheel-boxer' && (
        <>
          <path d="M26 48 Q32 52 38 48" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.4" />
          {/* Iconic raised red boxing gloves in portrait! */}
          <g transform="translate(15.5, 48)">
            <rect x="-3.5" y="3.5" width="7" height="3.2" rx="1.2" fill="#18181B" stroke="#2B1B12" strokeWidth="1.4" />
            <ellipse cx="0" cy="0" rx="5.4" ry="4.8" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.8" />
            <ellipse cx="1.6" cy="-1.5" rx="1.8" ry="1.1" fill="#FFFFFF" opacity="0.45" />
          </g>
          <g transform="translate(48.5, 48)">
            <rect x="-3.5" y="3.5" width="7" height="3.2" rx="1.2" fill="#18181B" stroke="#2B1B12" strokeWidth="1.4" />
            <ellipse cx="0" cy="0" rx="5.4" ry="4.8" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.8" />
            <ellipse cx="-1.6" cy="-1.5" rx="1.8" ry="1.1" fill="#FFFFFF" opacity="0.45" />
          </g>
        </>
      )}
      {profile.outfitStyle === 'raheel-hee-heel' && (
        <g>
          {/* Open sparkling black sequin jacket over crisp white V-neck */}
          <path d="M18 58 C20 47.5, 44 47.5, 46 58 Z" fill="#26272B" stroke="#2B1B12" strokeWidth="2" />
          <polygon points="27,48.2 37,48.2 35.5,58 28.5,58" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="1.35" />
          <polygon points="29.5,48.2 32,52.2 34.5,48.2" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.2" />
          {/* Silver armband hint on right shoulder + twinkling sequin dots */}
          <rect x="18.8" y="53.5" width="4.4" height="2.2" rx="0.6" fill="#E5E7EB" stroke="#2B1B12" strokeWidth="0.9" />
          <circle cx="23.5" cy="51.2" r="0.85" fill="#F8FAFC">
            <animate attributeName="opacity" values="0.3;1;0.3" dur="1.4s" repeatCount="indefinite" />
          </circle>
          <circle cx="40.5" cy="52" r="0.85" fill="#F8FAFC">
            <animate attributeName="opacity" values="1;0.3;1" dur="1.6s" repeatCount="indefinite" />
          </circle>
          <circle cx="38.2" cy="55.5" r="0.75" fill="#E2E8F0" />
          <circle cx="25.8" cy="55.5" r="0.75" fill="#E2E8F0" />
        </g>
      )}
      {profile.outfitStyle === 'cianne-red-ruffle' && (
        <>
          <path d="M19 58 C21 48, 43 48, 45 58 Z" fill={profile.skin} stroke="#2B1B12" strokeWidth="2" />
          <path d="M19 58 L21 51 Q32 49 43 51 L45 58 Z" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.8" />
          <path d="M22 55 Q32 58 42 55" fill="none" stroke="#991B1B" strokeWidth="1.4" />
        </>
      )}
      {profile.outfitStyle === 'shea-silver-corset' && (
        <>
          <path d="M19 58 C21 48, 43 48, 45 58 Z" fill={profile.skin} stroke="#2B1B12" strokeWidth="2" />
          <path d="M19 58 L21 52 Q27 50 32 53 Q37 50 43 52 L45 58 Z" fill="#94A3B8" stroke="#2B1B12" strokeWidth="1.8" />
          <circle cx="25" cy="54" r="1.2" fill="#FFFFFF" />
          <circle cx="32" cy="55" r="1.2" fill="#FFFFFF" />
          <circle cx="39" cy="54" r="1.2" fill="#FFFFFF" />
        </>
      )}
      {profile.outfitStyle === 'mikee-mermaid' && (
        <g>
          {/* Pearl necklace & iridescent lavender-to-mint seashell bra shoulders */}
          <path d="M18.5 58 C19.5 47.5, 44.5 47.5, 45.5 58 Z" fill={profile.skin || '#F9CFAF'} stroke="#2B1B12" strokeWidth="1.9" />
          <ellipse cx="26.5" cy="54.2" rx="5.6" ry="4.1" fill="#C4B5FD" stroke="#2B1B12" strokeWidth="1.6" />
          <ellipse cx="37.5" cy="54.2" rx="5.6" ry="4.1" fill="#99F6E4" stroke="#2B1B12" strokeWidth="1.6" />
          <circle cx="24.5" cy="48.6" r="1.4" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.7" />
          <circle cx="28.2" cy="49.6" r="1.4" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.7" />
          <circle cx="32.0" cy="50.0" r="1.45" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.7" />
          <circle cx="35.8" cy="49.6" r="1.4" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.7" />
          <circle cx="39.5" cy="48.6" r="1.4" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.7" />
        </g>
      )}
      {profile.outfitStyle === 'mikee-lira' && (
        <g>
          {/* Sheer royal-blue cape shoulders + criss-cross bodice */}
          <path d="M15.5 58 C17.5 47.5, 46.5 47.5, 48.5 58 Z" fill="#3B62C4" stroke="#1E3A8A" strokeWidth="1.9" />
          <path d="M21 58 C22.5 48.2, 41.5 48.2, 43 58 Z" fill="#2D51A2" stroke="#2B1B12" strokeWidth="1.8" />
          <path d="M25.5 48.8 L32 54.5 L38.5 48.8" fill="none" stroke="#E2EAF4" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {profile.outfitStyle === 'lans-divine-savior' && (
        <g>
          {/* Ivory goddess dress shoulders, gold collar straps & glowing sky-blue chest crystal brooch */}
          <path d="M18.5 58 C20.5 47.8, 43.5 47.8, 45.5 58 Z" fill="#FFFDF8" stroke="#2B1B12" strokeWidth="1.95" />
          <path d="M22.5 55.2 Q32 56.5 41.5 55.2 L42.5 58 L21.5 58 Z" fill="#F2BC45" stroke="#2B1B12" strokeWidth="1.2" />
          <path d="M24.2 48.4 Q28.2 52.4 32 52.6 Q35.8 52.4 39.8 48.4" fill="none" stroke="#F2BC45" strokeWidth="1.9" strokeLinecap="round" />
          <ellipse cx="32" cy="52.4" rx="2.7" ry="3.1" fill="#F2BC45" stroke="#2B1B12" strokeWidth="1.0" />
          <polygon points="32,49.8 33.8,52.4 32,55.0 30.2,52.4" fill="#56C8FA" />
          <circle cx="31.4" cy="51.4" r="0.65" fill="#FFFFFF" />
        </g>
      )}
      {profile.outfitStyle === 'shea-ako-ang-bagyo' && (
        <g>
          {/* Storm-blue typhoon dress shoulders & cloud collar */}
          <path d="M17.5 58 C19.5 47.5, 44.5 47.5, 46.5 58 Z" fill="#527FA8" stroke="#2B1B12" strokeWidth="2" />
          <path d="M25.5 48.5 Q32 52 38.5 48.5" fill="none" stroke="#EAF4FD" strokeWidth="1.9" strokeLinecap="round" />
          {/* Glowing electric lightning emblem on chest */}
          <ellipse cx="32" cy="54.2" rx="4.4" ry="3.4" fill="#38BDF8" opacity="0.45">
            <animate attributeName="opacity" values="0.25;0.7;0.25" dur="1.5s" repeatCount="indefinite" />
          </ellipse>
          <polygon
            points="33.2,49.5 29.8,54.1 32.1,54.1 30.8,58.5 34.4,53.6 32.1,53.6"
            fill="#FFFFFF"
            stroke="#38BDF8"
            strokeWidth="0.7"
          />
          {/* Subtle animated wind wisp sweeping shoulders */}
          <path d="M12 53.5 Q22 57.5 34 56.5 Q45 55.8 52 51.8" fill="none" stroke="#EAF4FD" strokeWidth="1.5" strokeLinecap="round" opacity="0.82">
            <animateTransform attributeName="transform" type="translate" values="-1.2 0;1.2 0;-1.2 0" dur="2.1s" repeatCount="indefinite" />
          </path>
        </g>
      )}
      {profile.outfitStyle === 'ahtisa-muph-sash' && (
        <>
          <path d="M19 58 C21 48, 43 48, 45 58 Z" fill={profile.skin} stroke="#2B1B12" strokeWidth="2" />
          <path d="M19 58 L21 51 L43 51 L45 58 Z" fill="#18181B" stroke="#2B1B12" strokeWidth="1.8" />
          <path d="M20 49 L27 49 L41 58 L34 58 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.4" />
          <line x1="25" y1="51.5" x2="34" y2="56.5" stroke="#1E293B" strokeWidth="1.4" strokeDasharray="2 1.5" />
        </>
      )}
      {profile.outfitStyle === 'andrei-converge-9' && (
        <>
          <path d="M27 48 Q32 52 37 48" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.4" />
          <rect x="19" y="50" width="2.4" height="8" fill="#2DD4BF" />
          <rect x="42.6" y="50" width="2.4" height="8" fill="#2DD4BF" />
          <text x="32" y="57" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#FFFFFF">9</text>
        </>
      )}
      {profile.outfitStyle === 'gehlee-pink' && (
        <>
          <path d="M25 49 Q32 53 39 49" fill="none" stroke="#EC4899" strokeWidth="1.8" />
          {/* Crimson ribbon bow print on pink knit sweater */}
          <g transform="translate(35, 54.5)">
            <ellipse cx="-2.4" cy="0" rx="2.3" ry="1.4" fill="none" stroke="#DC2626" strokeWidth="1.2" />
            <ellipse cx="2.4" cy="0" rx="2.3" ry="1.4" fill="none" stroke="#DC2626" strokeWidth="1.2" />
            <circle cx="0" cy="0" r="1" fill="#DC2626" />
          </g>
        </>
      )}
      {profile.outfitStyle === 'race-glasses-coffee' && (
        <>
          <path d="M25 49 Q32 53 39 49" fill="none" stroke="#94A3B8" strokeWidth="1.6" />
          <rect x="43" y="52.5" width="5.5" height="5.5" rx="1.2" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.2" />
          <rect x="43.5" y="54.5" width="4.5" height="2" fill="#B45309" />
        </>
      )}
      {profile.outfitStyle === 'lorelaine-sleepy' && (
        <polygon points="27,48 32,54 37,48" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.4" />
      )}
      {profile.outfitStyle === 'primo-jose-rizal' && (
        <>
          <polygon points="26,48 38,48 35,58 29,58" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.3" />
          <polygon points="29,51 35,51 34,53.5 30,53.5" fill="#18181B" />
          <circle cx="32" cy="52.2" r="1.2" fill="#18181B" />
          <path d="M25 48 L29 57 M39 48 L35 57" stroke="#52525B" strokeWidth="1.4" />
        </>
      )}
      {profile.outfitStyle === 'primo-el-presidente' && (
        <>
          <path d="M27 48 L32 52.5 L37 48" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.3" />
          <rect x="27.5" y="52" width="2.4" height="6" fill="#DDD5BF" />
          <rect x="34.1" y="52" width="2.4" height="6" fill="#DDD5BF" />
          <circle cx="32" cy="54.2" r="0.9" fill="#2B1B12" />
          <circle cx="32" cy="56.8" r="0.9" fill="#2B1B12" />
        </>
      )}
      {profile.outfitStyle === 'gehlee-princess' && (
        <>
          {/* Bare shoulders + ruched crimson satin puff sleeves + ruby teardrop necklace */}
          <path d="M20 58 C22 48, 42 48, 44 58 Z" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.65" />
          <ellipse cx="18.8" cy="54.2" rx="4.7" ry="3.5" fill="#A61830" stroke="#2B1B12" strokeWidth="1.45" />
          <ellipse cx="45.2" cy="54.2" rx="4.7" ry="3.5" fill="#A61830" stroke="#2B1B12" strokeWidth="1.45" />
          <path d="M15.2 54.4 Q18.8 52.3 22.4 54.4 M15.8 55.9 Q18.8 54.6 21.8 55.9 M41.6 54.4 Q45.2 52.3 48.8 54.4 M42.2 55.9 Q45.2 54.6 48.2 55.9" fill="none" stroke="#620C1C" strokeWidth="0.95" strokeLinecap="round" />
          <path d="M15.4 56.4 Q18.8 57.6 22.2 56.4 M41.8 56.4 Q45.2 57.6 48.6 56.4" fill="none" stroke="#F6DE99" strokeWidth="0.85" strokeLinecap="round" />
          <path d="M27.2 48.2 Q32 51.4 36.8 48.2" fill="none" stroke="#EAB85E" strokeWidth="0.95" />
          <circle cx="29.4" cy="49.3" r="0.65" fill="#FFFDF0" />
          <circle cx="34.6" cy="49.3" r="0.65" fill="#FFFDF0" />
          <path d="M32 49.4 Q33.2 50.8 32 52 Q30.8 50.8 32 49.4 Z" fill="#C8102E" stroke="#F6DE99" strokeWidth="0.6" />
          {/* Fitted crimson satin corset bodice + scalloped gold-white lace + pearl swags + vertical diamond beads */}
          <path d="M22.2 52.1 Q27 53.7 32 52.5 Q37 53.7 41.8 52.1 L40 58.2 L24 58.2 Z" fill="#B21B35" stroke="#2B1B12" strokeWidth="1.45" strokeLinejoin="round" />
          <path d="M22.5 52.5 Q25 54 27.5 52.5 Q30 54 32 52.5 Q34 54 36.5 52.5 Q39 54 41.5 52.5" fill="none" stroke="#FFF9DC" strokeWidth="1.15" strokeLinecap="round" />
          <path d="M25.6 53.2 L27.6 58 M38.4 53.2 L36.4 58" stroke="#620C1C" strokeWidth="0.8" opacity="0.65" strokeLinecap="round" />
          <path d="M23.5 53.4 Q27.5 56.6 32 53.2 Q36.5 56.6 40.5 53.4" fill="none" stroke="#FFFDF0" strokeWidth="1" strokeDasharray="1.1 0.8" strokeLinecap="round" />
          <path d="M24.8 54.3 Q28.3 57.6 32 53.8 Q35.7 57.6 39.2 54.3" fill="none" stroke="#F6DE99" strokeWidth="0.9" strokeDasharray="1.1 0.8" strokeLinecap="round" />
          <circle cx="32" cy="54.7" r="0.8" fill="#FFFDF0" stroke="#C59B38" strokeWidth="0.35" />
          <circle cx="32" cy="56.7" r="0.8" fill="#F6DE99" stroke="#C59B38" strokeWidth="0.35" />
          <path d="M23.8 57.4 L40.2 57.4 L43 58.4 L21 58.4 Z" fill="#F6DE99" />
          {/* Foreground lush S-wave blonde side ponytail draped over viewer's left shoulder */}
          <path d="M19.8 34 C16.6 37.8, 14.8 42.2, 17 46 C15.2 49.4, 17.5 53.6, 20.5 55.6 C22.5 56.8, 24.4 57.3, 25.4 57.6 C24.2 55.2, 25.5 52.8, 24.2 49.5 C25.6 46.2, 24.2 42.5, 24.2 38.8 C24.2 36.8, 23.4 35, 22.4 34 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.45" strokeLinejoin="round" />
          <path d="M18.6 39.5 Q21.5 41.2 23.6 39 M17.8 44.8 Q21 47 23.8 44.5 M18.6 50.4 Q21.8 52.5 24 50.2 M20.5 54.4 Q22.8 55.6 24.2 54.8" fill="none" stroke="#C9AD75" strokeWidth="0.95" strokeLinecap="round" />
          <path d="M18.2 38.4 Q19.4 41.6 18.2 44.5 M18.5 47.4 Q19.8 50.4 21 52.8" fill="none" stroke="#FFFDF0" strokeWidth="0.9" strokeLinecap="round" />
        </>
      )}
      {profile.outfitStyle === 'gehlee-majorette' && (
        <>
          <line x1="22" y1="52" x2="42" y2="52" stroke="#E2E8F0" strokeWidth="1.6" />
          <line x1="22" y1="55.5" x2="42" y2="55.5" stroke="#E2E8F0" strokeWidth="1.6" />
          <rect x="26" y="52.5" width="12" height="3.2" rx="0.9" fill="#DC2626" />
        </>
      )}
      {profile.outfitStyle === 'gehlee-unicorn' && (
        <>
          {/* Pastel collar ruffle + zipper + mini pink bow + stitched pastel belly & stars */}
          <path d="M20 49.5 Q24 52 28 50 Q32 52.5 36 50 Q40 52 44 49.5" fill="none" stroke="#F9A8D4" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="32" cy="56.5" rx="7.6" ry="4.4" fill="#FCE7F3" stroke="#F9A8D4" strokeWidth="1" strokeDasharray="1.8 1.2" />
          <ellipse cx="30" cy="50.4" rx="1.8" ry="1" fill="#F472B6" stroke="#2B1B12" strokeWidth="0.6" />
          <ellipse cx="34" cy="50.4" rx="1.8" ry="1" fill="#F472B6" stroke="#2B1B12" strokeWidth="0.6" />
          <circle cx="32" cy="50.5" r="0.85" fill="#FDE047" />
          <path d="M24.2 52.2 L25 53.6 L26.5 53.8 L25.2 54.8 L25.5 56.2 L24.2 55.4 L22.9 56.2 L23.2 54.8 L21.9 53.8 L23.4 53.6 Z" fill="#FDE047" />
          <path d="M39.8 52.2 L40.6 53.6 L42.1 53.8 L40.8 54.8 L41.1 56.2 L39.8 55.4 L38.5 56.2 L38.8 54.8 L37.5 53.8 L39 53.6 Z" fill="#93C5FD" />
          <path d="M32 54.4 C31 53.1, 29.2 53.8, 30 55.5 L32 57.3 L34 55.5 C34.8 53.8, 33 53.1, 32 54.4 Z" fill="#F472B6" />
        </>
      )}
      {profile.outfitStyle === 'eugene-george' && (
        <>
          <line x1="32" y1="48" x2="32" y2="58" stroke="#2563EB" strokeWidth="1" opacity="0.55" />
          <ellipse cx="32" cy="56" rx="7.2" ry="4.2" fill="#BFDBFE" stroke="#60A5FA" strokeWidth="0.9" />
          <path d="M24 49.5 Q32 52.2 40 49.5" fill="none" stroke="#93C5FD" strokeWidth="1.2" strokeLinecap="round" />
        </>
      )}
      {profile.outfitStyle === 'eugene-dolphin' && (
        <>
          <path d="M15.5 52 L11 55.8 L16.2 57 Z" fill="#589ED9" stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M48.5 52 L53 55.8 L47.8 57 Z" fill="#589ED9" stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M21 49.2 Q32 53.4 43 49.2" fill="none" stroke="#CBE5FA" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="32" cy="56.4" rx="7.2" ry="4.2" fill="#F8FAFC" stroke="#93C5FD" strokeWidth="0.95" />
          <line x1="32" y1="49" x2="32" y2="53.2" stroke="#CBD5E1" strokeWidth="1.2" />
          <rect x="31.2" y="51.2" width="1.6" height="2" rx="0.4" fill="#94A3B8" />
        </>
      )}
      {profile.outfitStyle === 'andrei-godzilla' && (
        <>
          <path d="M21 49 Q32 53.5 43 49" fill="none" stroke="#3A4346" strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="32" cy="56.4" rx="7.6" ry="4.4" fill="#9FA8AA" stroke="#3A4346" strokeWidth="1.05" />
          <line x1="25.8" y1="54.2" x2="38.2" y2="54.2" stroke="#6B7578" strokeWidth="0.9" />
          <line x1="25.2" y1="56.8" x2="38.8" y2="56.8" stroke="#6B7578" strokeWidth="0.9" />
          <line x1="32" y1="49.2" x2="32" y2="58.2" stroke="#3A4346" strokeWidth="1.1" />
          <rect x="31.1" y="50.4" width="1.8" height="2.4" rx="0.45" fill="#CBD5E1" stroke="#3A4346" strokeWidth="0.45" />
        </>
      )}
      {profile.outfitStyle === 'nathan-lapu-lapu' && (
        <>
          <path
            d="M15 58 C17 47, 47 47, 49 58 Z"
            fill={profile.skin}
            stroke="#2B1B12"
            strokeWidth="2.3"
          />
          <path d="M25.5 48.5 Q32 52.5 38.5 48.5" fill="none" stroke="#2B1B12" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M25.5 48.5 Q32 52.5 38.5 48.5" fill="none" stroke="#FACC15" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M22.5 53.5 Q27 55.5 30 53.5 M34 53.5 Q37 55.5 41.5 53.5" fill="none" stroke="#2B1B12" strokeWidth="1.1" opacity="0.55" strokeLinecap="round" />
          <path d="M20 55.2 L24 55.2 M40 55.2 L44 55.2" stroke="#2B1B12" strokeWidth="1" opacity="0.5" strokeLinecap="round" />
          <rect x="20" y="55.6" width="24" height="2.4" rx="0.8" fill="#DC2626" stroke="#2B1B12" strokeWidth="1" />
        </>
      )}
      {profile.outfitStyle === 'anthony-ending-fairy' && (
        <>
          {/* Sheer lavender puff sleeves + floral neckline garland + sparkle/pearl bodice */}
          <ellipse cx="19" cy="53.5" rx="4.2" ry="3.2" fill="rgba(233,213,255,0.88)" stroke="#9333EA" strokeWidth="1.1" />
          <ellipse cx="45" cy="53.5" rx="4.2" ry="3.2" fill="rgba(233,213,255,0.88)" stroke="#9333EA" strokeWidth="1.1" />
          <path d="M24 50.2 Q32 54.8 40 50.2" fill="none" stroke="#8B5CF6" strokeWidth="0.9" />
          <circle cx="26.5" cy="51.6" r="1.9" fill="#F9A8D4" stroke="#2B1B12" strokeWidth="0.6" />
          <circle cx="30" cy="53" r="1.9" fill="#C084FC" stroke="#2B1B12" strokeWidth="0.6" />
          <circle cx="34" cy="53" r="1.9" fill="#F9A8D4" stroke="#2B1B12" strokeWidth="0.6" />
          <circle cx="37.5" cy="51.6" r="1.9" fill="#C084FC" stroke="#2B1B12" strokeWidth="0.6" />
          <circle cx="26.5" cy="51.6" r="0.7" fill="#FDE047" />
          <circle cx="30" cy="53" r="0.7" fill="#FDE047" />
          <circle cx="34" cy="53" r="0.7" fill="#FDE047" />
          <circle cx="37.5" cy="51.6" r="0.7" fill="#FDE047" />
          <line x1="32" y1="54.6" x2="32" y2="58.2" stroke="#FFFFFF" strokeWidth="0.9" strokeDasharray="1.1 0.9" />
          <circle cx="28" cy="56" r="0.7" fill="#FFFFFF" />
          <circle cx="36" cy="56.2" r="0.7" fill="#FFFFFF" />
        </>
      )}
      {profile.outfitStyle === 'daniela-we-dont-want-it' && (
        <>
          <path d="M22.5 48.2 L23 52 M41.5 48.2 L41 52" stroke="#DC2626" strokeWidth="1.5" />
          <rect x="26" y="53" width="12" height="3.2" rx="0.9" fill="#DC2626" />
        </>
      )}
      {(profile.outfitStyle === 'ethan-dino' || profile.outfitStyle === 'calix-dino') && (
        <ellipse cx="32" cy="56" rx="7" ry="4" fill={profile.outfitStyle === 'ethan-dino' ? '#DBEAFE' : '#DCFCE7'} />
      )}
      {profile.outfitStyle === 'race-marlboro' && (
        <>
          <polygon points="18,48 46,48 46,55 32,51 18,55" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.4" />
          <text x="32" y="57.2" textAnchor="middle" fontSize="4.6" fontWeight="900" fill="#18181B">Marlboro</text>
        </>
      )}
      {profile.outfitStyle === 'race-disappointed' && (
        <>
          {/* Red/navy/white plaid flannel shirt underneath dark navy quilted puffer vest */}
          <rect x="27.5" y="47.8" width="9" height="10.2" fill="#9B2C3E" />
          <line x1="30" y1="47.8" x2="30" y2="58" stroke="#1E2B45" strokeWidth="1.4" />
          <line x1="34" y1="47.8" x2="34" y2="58" stroke="#1E2B45" strokeWidth="1.4" />
          <line x1="32" y1="47.8" x2="32" y2="58" stroke="#F1F5F9" strokeWidth="0.9" />
          <line x1="27.5" y1="51.5" x2="36.5" y2="51.5" stroke="#F1F5F9" strokeWidth="0.8" />
          <line x1="27.5" y1="55" x2="36.5" y2="55" stroke="#1E2B45" strokeWidth="1.2" />
          {/* Left & right navy quilted puffer vest panels + stand collar */}
          <path d="M18.5 47.2 L28.2 47.2 L28.6 58.2 L18.5 58.2 Z" fill="#26344B" stroke="#192438" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M45.5 47.2 L35.8 47.2 L35.4 58.2 L45.5 58.2 Z" fill="#26344B" stroke="#192438" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M18.5 51.2 L28.2 51.2 M18.5 54.8 L28.4 54.8 M35.8 51.2 L45.5 51.2 M35.6 54.8 L45.5 54.8" stroke="#111827" strokeWidth="1" />
          <path d="M26 47.2 L28.5 49.4 L28.5 47.2 M38 47.2 L35.5 49.4 L35.5 47.2" fill="#1E2B45" stroke="#111827" strokeWidth="0.9" />
          <circle cx="32" cy="51.5" r="0.7" fill="#FFFFFF" />
          <circle cx="32" cy="55.2" r="0.7" fill="#FFFFFF" />
        </>
      )}
      {profile.outfitStyle === 'lans-uchiha-hyuga' && (
        <>
          {/* Dark navy-charcoal fleece zip jacket + fluffy high collar + silver center zipper */}
          <path
            d="M22.5 47.4 Q27.5 51 32 49.8 Q36.5 51 41.5 47.4 L40 45.4 Q36 47.8 32 47.2 Q28 47.8 24 45.4 Z"
            fill="#475369"
            stroke="#1E222B"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <line x1="32" y1="49.5" x2="32" y2="58.2" stroke="#CBD5E1" strokeWidth="1.45" />
          <rect x="31.2" y="50.5" width="1.6" height="2.4" rx="0.5" fill="#E2E8F0" stroke="#475569" strokeWidth="0.45" />
          <path d="M21 54.5 L24 57.6 M43 54.5 L40 57.6" stroke="#1E2430" strokeWidth="1.2" strokeLinecap="round" />
        </>
      )}
      {profile.outfitStyle === 'victoria-josephine-bracken' && (
        <>
          {/* Flared ivory baro bell sleeve hints + scalloped-lace pañuelo shawl + gold brooch & sampaguita corsage */}
          <path d="M14.5 58 L16 50.5 L20.5 51 L19 58 Z" fill="#F5E8CE" stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M49.5 58 L48 50.5 L43.5 51 L45 58 Z" fill="#F5E8CE" stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
          <path
            d="M17.8 48.5 Q24.2 47.4 29 50.2 L32 55.2 L35 50.2 Q39.8 47.4 46.2 48.5 L46.6 54.4 Q41.5 57.6 35.5 57.6 L36.8 58.6 L27.2 58.6 L28.5 57.6 Q22.5 57.6 17.4 54.4 Z"
            fill="#FFFDF6"
            stroke="#9C7A54"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <path d="M18.4 54 Q23.2 56.8 28.4 56.8 M45.6 54 Q40.8 56.8 35.6 56.8" fill="none" stroke="#D6C29F" strokeWidth="1" strokeLinecap="round" />
          <circle cx="21" cy="54.2" r="0.7" fill="#D6C29F" />
          <circle cx="24.6" cy="55.6" r="0.7" fill="#D6C29F" />
          <circle cx="39.4" cy="55.6" r="0.7" fill="#D6C29F" />
          <circle cx="43" cy="54.2" r="0.7" fill="#D6C29F" />
          <circle cx="32" cy="54.8" r="2.05" fill="#FACC15" stroke="#B45309" strokeWidth="0.95" />
          <circle cx="31.5" cy="54.2" r="0.75" fill="#FEF9C3" />
          {/* Small sampaguita floral corsage on upper-right chest */}
          <g transform="translate(37.4, 51.4)">
            <ellipse cx="-1.6" cy="0.5" rx="2" ry="0.9" transform="rotate(-28 -1.6 0.5)" fill="#4ADE80" stroke="#166534" strokeWidth="0.5" />
            <ellipse cx="1.6" cy="0.2" rx="1.9" ry="0.85" transform="rotate(26 1.6 0.2)" fill="#4ADE80" stroke="#166534" strokeWidth="0.5" />
            <circle cx="0" cy="-1.25" r="0.95" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.55" />
            <circle cx="1.2" cy="-0.4" r="0.95" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.55" />
            <circle cx="0.75" cy="1" r="0.95" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.55" />
            <circle cx="-0.75" cy="1" r="0.95" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.55" />
            <circle cx="-1.2" cy="-0.4" r="0.95" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.55" />
            <circle cx="0" cy="0" r="0.7" fill="#FACC15" />
          </g>
        </>
      )}
        </>
      )}

      {/* Pink flower earrings for Nicole */}
      {profile.outfitStyle === 'nicole-pink-tiedye' && (
        <>
          <circle cx="15" cy="34.5" r="2.8" fill="#F472B6" stroke="#2B1B12" strokeWidth="1.2" />
          <circle cx="15" cy="34.5" r="1" fill="#FDE047" />
          <circle cx="49" cy="34.5" r="2.8" fill="#F472B6" stroke="#2B1B12" strokeWidth="1.2" />
          <circle cx="49" cy="34.5" r="1" fill="#FDE047" />
        </>
      )}

      {/* Ear accessories */}
      {profile.outfitStyle === 'gehlee-princess' && (
        <>
          <circle cx="14.2" cy="34.2" r="0.9" fill="#F6DE99" stroke="#2B1B12" strokeWidth="0.5" />
          <path d="M14.2 35.1 Q16.3 37.6 14.2 40.1 Q12.1 37.6 14.2 35.1 Z" fill="#C8102E" stroke="#F6DE99" strokeWidth="1" />
          <circle cx="13.7" cy="36.9" r="0.45" fill="#FCA5A5" />
          <circle cx="49.8" cy="34.2" r="0.9" fill="#F6DE99" stroke="#2B1B12" strokeWidth="0.5" />
          <path d="M49.8 35.1 Q51.9 37.6 49.8 40.1 Q47.7 37.6 49.8 35.1 Z" fill="#C8102E" stroke="#F6DE99" strokeWidth="1" />
          <circle cx="49.3" cy="36.9" r="0.45" fill="#FCA5A5" />
        </>
      )}
      {(profile.outfitStyle === 'daniela-we-dont-want-it' ||
        profile.outfitStyle === 'nathan-lapu-lapu') && (
        <>
          <circle cx="14.5" cy="35.5" r="2.6" fill="none" stroke="#2B1B12" strokeWidth="2.3" />
          <circle cx="14.5" cy="35.5" r="2.6" fill="none" stroke="#FACC15" strokeWidth="1.4" />
          <circle cx="49.5" cy="35.5" r="2.6" fill="none" stroke="#2B1B12" strokeWidth="2.3" />
          <circle cx="49.5" cy="35.5" r="2.6" fill="none" stroke="#FACC15" strokeWidth="1.4" />
        </>
      )}
      {profile.outfitStyle === 'gehlee-ball-night' && (
        <>
          <circle cx="15" cy="32" r="3" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.6" />
          <circle cx="49" cy="32" r="3" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.6" />
          <circle cx="14.1" cy="34.2" r="0.85" fill="#CBD5E1" stroke="#475569" strokeWidth="0.5" />
          <path d="M14.1 35 Q16.1 37.3 14.1 39.2 Q12.1 37.3 14.1 35 Z" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.9" />
          <circle cx="13.6" cy="36.6" r="0.45" fill="#E0F2FE" />
          <circle cx="49.9" cy="34.2" r="0.85" fill="#CBD5E1" stroke="#475569" strokeWidth="0.5" />
          <path d="M49.9 35 Q51.9 37.3 49.9 39.2 Q47.9 37.3 49.9 35 Z" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.9" />
          <circle cx="49.4" cy="36.6" r="0.45" fill="#E0F2FE" />
        </>
      )}
      {profile.outfitStyle === 'shirt-tie' && (
        <>
          <circle cx="15" cy="34" r="3" fill="none" stroke="#CBD5E1" strokeWidth="1.8" />
          <circle cx="49" cy="34" r="3" fill="none" stroke="#CBD5E1" strokeWidth="1.8" />
        </>
      )}
      {(profile.outfitStyle === 'pink-dress' ||
        profile.outfitStyle === 'gold-coord' ||
        profile.outfitStyle === 'tee-khaki') && (
        <>
          <circle cx="15" cy="33" r="1.8" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1" />
          <circle cx="49" cy="33" r="1.8" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1" />
        </>
      )}

      {/* Face */}
      <ellipse cx="32" cy="31" rx="17" ry="14.5" fill={profile.skin} stroke="#2B1B12" strokeWidth="2.4" />

      {/* Hair crown */}
      {profile.hairStyle === 'allen-bald' ? (
        <path
          d="M22 23 Q25 18 31 18"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          opacity="0.68"
        />
      ) : profile.hairStyle === 'high-side-ponytail' ? (
        <path
          d="M14 29 C12 16, 20 9, 32 9 C44 9, 52 16, 50 29 Q45 19 36 18 Q32 22 28 18 Q19 19 14 29 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      ) : profile.id === 'gehlee' &&
        (profile.hairStyle === 'wavy-long' ||
          profile.hairStyle === 'gehlee-princess-cap' ||
          profile.hairStyle === 'gehlee-pink-ribbon') ? (
        <>
          {/* Puffy lifted crown with rounded middle-part dip & swooping curtain bangs */}
          <path
            d="M13 33.5 C8.5 24, 10 13.5, 19 9.5 C23.5 6.8, 29 7.5, 32 10 C35 7.5, 40.5 6.8, 45 9.5 C54 13.5, 55.5 24, 51 33.5 Q46.8 29.8 44.3 24.5 Q40.8 20.2 34.5 20.2 Q32.8 20.2 32 16.5 Q31.2 20.2 29.5 20.2 Q23.2 20.2 19.7 24.5 Q17.2 29.8 13 33.5 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          {/* Left & right swept cheek-framing curtain bang wings */}
          <path
            d="M21.8 16 C14.5 17.8, 10 26.5, 12.8 36 Q15.3 31.2 16.5 25.5 Q19.8 20.2 27.2 18.2 Q24.2 16.5 21.8 16 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M42.2 16 C49.5 17.8, 54 26.5, 51.2 36 Q48.7 31.2 47.5 25.5 Q44.2 20.2 36.8 18.2 Q39.8 16.5 42.2 16 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          {/* Inner part/bang crease lines & tiny center wispy strands */}
          <path
            d="M30.8 11.4 Q22 12.8 15.6 22.8 M33.2 11.4 Q42 12.8 48.4 22.8 M31.5 11.8 Q29.5 15.2 27.8 17.5 M32.5 11.8 Q34.5 15.2 36.2 17.5"
            fill="none"
            stroke="#2B1B12"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </>
      ) : profile.hairStyle === 'pixie-part' || profile.hairStyle === 'mikee-christmas-yoga' ? (
        <>
          {/* Feminine layered pixie-bob crown + wispy side-swept fringe & cheek wisps */}
          <path
            d="M14 28 C12.5 15, 21 8.5, 32 8.5 C43 8.5, 51.5 15, 50 28 Q45 18 37 18 Q32 13.5 26 20 Q19 18 14 28 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M16 23 Q13.5 30 18.5 34.5" fill="none" stroke={profile.hair} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M48 23 Q50.5 30 45.5 34.5" fill="none" stroke={profile.hair} strokeWidth="2.2" strokeLinecap="round" />
        </>
      ) : profile.hairStyle === 'mikee-mermaid-hair' ? (
        <g>
          {/* Short cropped dark brown hair + peach starfish & pearl clip on viewer's right */}
          <path
            d="M14.2 31.2 C13.2 18.2, 20.8 11.4, 32 11.4 C43.2 11.4, 50.8 18.2, 49.8 31.2 Q45.2 22.8 38.2 20.4 Q34.2 24.4 29.8 23.6 Q24.8 22.0 14.2 31.2 Z"
            fill="#4A3125"
            stroke="#2B1B12"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <polygon
            points="43.5,18.2 44.8,21.2 48.0,21.4 45.5,23.5 46.3,26.6 43.5,24.9 40.7,26.6 41.5,23.5 39.0,21.4 42.2,21.2"
            fill="#FDA4AF"
            stroke="#2B1B12"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <circle cx="48.2" cy="24.2" r="1.35" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.7" />
          <circle cx="50.4" cy="25.8" r="1.15" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.7" />
        </g>
      ) : profile.hairStyle === 'mikee-lira-hair' ? (
        <g>
          {/* Soft bridal/fairytale center-parted curtain crown + wispy tendrils + floral vine headband + blue teardrop earrings */}
          <path
            d="M14.0 32.2 C12.0 20.6, 18.8 11.4, 29.8 11.2 Q32 11.8 34.2 11.2 C45.2 11.4, 52.0 20.6, 50.0 32.2 Q46.4 25.0 41.6 21.6 Q36.4 19.6 32.0 20.8 Q27.6 19.6 22.4 21.6 Q17.6 25.0 14.0 32.2 Z"
            fill="#4A3327"
            stroke="#2B1B12"
            strokeWidth="2.05"
            strokeLinejoin="round"
          />
          <path d="M30.6 13.8 Q23.2 14.6 18.2 22.0 M33.4 13.8 Q40.8 14.6 45.8 22.0" fill="none" stroke="#7A5946" strokeWidth="1.25" strokeLinecap="round" />
          <path d="M32.0 11.8 Q31.8 16.4 32.0 20.2" fill="none" stroke="#332118" strokeWidth="1.05" strokeLinecap="round" />
          {/* Delicate wispy face-framing S-curve tendrils */}
          <path d="M16.8 26.2 C14.0 30.8, 17.8 33.4, 16.0 37.6" fill="none" stroke="#2B1B12" strokeWidth="2.9" strokeLinecap="round" />
          <path d="M16.8 26.2 C14.0 30.8, 17.8 33.4, 16.0 37.6" fill="none" stroke="#4A3327" strokeWidth="1.45" strokeLinecap="round" />
          <path d="M47.2 26.2 C50.0 30.8, 46.2 33.4, 48.0 37.6" fill="none" stroke="#2B1B12" strokeWidth="2.9" strokeLinecap="round" />
          <path d="M47.2 26.2 C50.0 30.8, 46.2 33.4, 48.0 37.6" fill="none" stroke="#4A3327" strokeWidth="1.45" strokeLinecap="round" />
          {/* Golden floral vine headband + dainty leaves */}
          <path d="M16.0 24.4 Q32 13.4 48.0 24.4" fill="none" stroke="#D97706" strokeWidth="1.3" />
          <path d="M20.4 21.8 Q22.0 19.6 24.2 19.8 Q22.4 21.8 20.4 21.8 Z" fill="#F59E0B" stroke="#92400E" strokeWidth="0.55" />
          <path d="M43.6 21.8 Q42.0 19.6 39.8 19.8 Q41.6 21.8 43.6 21.8 Z" fill="#F59E0B" stroke="#92400E" strokeWidth="0.55" />
          {[[17.6, 23.2], [24.2, 18.6], [32, 16.4], [39.8, 18.6], [46.4, 23.2]].map(([bx, by], idx) => (
            <g key={idx} transform={`translate(${bx}, ${by})`}>
              <circle cx="0" cy="-1.6" r="1.3" fill="#FCD34D" stroke="#92400E" strokeWidth="0.4" />
              <circle cx="1.5" cy="-0.4" r="1.3" fill="#FCD34D" stroke="#92400E" strokeWidth="0.4" />
              <circle cx="0.9" cy="1.3" r="1.3" fill="#FCD34D" stroke="#92400E" strokeWidth="0.4" />
              <circle cx="-0.9" cy="1.3" r="1.3" fill="#FCD34D" stroke="#92400E" strokeWidth="0.4" />
              <circle cx="-1.5" cy="-0.4" r="1.3" fill="#FCD34D" stroke="#92400E" strokeWidth="0.4" />
              <circle cx="0" cy="0" r="0.95" fill="#FEF9C3" />
            </g>
          ))}
          <ellipse cx="14.0" cy="38.2" rx="1.5" ry="2.4" fill="#3B82F6" stroke="#1E293B" strokeWidth="0.9" />
          <ellipse cx="50.0" cy="38.2" rx="1.5" ry="2.4" fill="#3B82F6" stroke="#1E293B" strokeWidth="0.9" />
        </g>
      ) : profile.hairStyle === 'lans-divine-savior-hair' ? (
        <g>
          {/* Flowing wavy honey-blonde crown + braided gold circlet & sky-blue brow gem */}
          <path
            d="M32 11.4 C20 11.4, 13.6 18.8, 14.8 30.4 C15.2 36.8, 13.4 42.2, 16 48.2 Q19 46.2 19.4 41.5 C17.4 35.8, 17.6 27.6, 21.4 23.0 Q26.8 18.8 32 20.4 Q37.2 18.8 42.6 23.0 C46.4 27.6, 46.6 35.8, 44.6 41.5 Q45 46.2 48 48.2 C50.6 42.2, 48.8 36.8, 49.2 30.4 C50.4 18.8, 44 11.4, 32 11.4 Z"
            fill="#E6B86A"
            stroke="#2B1B12"
            strokeWidth="2.0"
            strokeLinejoin="round"
          />
          <path d="M30 14.2 Q22.5 15.2 18.4 22.8 M34 14.2 Q41.5 15.2 45.6 22.8" fill="none" stroke="#F5D89A" strokeWidth="1.4" strokeLinecap="round" />
          {/* Braided golden circlet */}
          <path d="M16.5 23.2 Q24 19.6 32 20.4 Q40 19.6 47.5 23.2" fill="none" stroke="#2B1B12" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M16.5 23.2 Q24 19.6 32 20.4 Q40 19.6 47.5 23.2" fill="none" stroke="#F2BC45" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M19 22.2 L21 21.2 M23.5 20.8 L25.5 20.2 M28 20.2 L30 20.2 M34 20.2 L36 20.2 M38.5 20.2 L40.5 20.8 M43 21.2 L45 22.2" stroke="#FEF08A" strokeWidth="1.0" strokeLinecap="round" />
          <polygon points="28.6,19.2 32,22.8 35.4,19.2 32,18.0" fill="#F2BC45" stroke="#2B1B12" strokeWidth="1.0" />
          <circle cx="32" cy="20.2" r="1.25" fill="#56C8FA" />
        </g>
      ) : profile.hairStyle === 'shea-ako-ang-bagyo-halo' ? (
        <g>
          {/* Swept wind-blown dark storm bangs */}
          <path
            d="M14 30.5 C12.5 17.5, 20.5 11.5, 32 11.5 C43.5 11.5, 51.5 17.5, 50 30.5 Q45 22 37.5 19 Q35.5 24.5 29.5 26 Q31.5 21.8 30.5 19.2 Q23 22 14 30.5 Z"
            fill="#3A2A22"
            stroke="#2B1B12"
            strokeWidth="2.15"
            strokeLinejoin="round"
          />
          <path d="M23 16.5 Q32 13.5 41 16.5" fill="none" stroke="#553E33" strokeWidth="1.4" strokeLinecap="round" />
          {/* Crackling animated lightning bolts across hair crown */}
          <polyline points="22.5,14.5 19.5,19 22,20.2 19,24.8" fill="none" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <animate attributeName="opacity" values="0.3;1;0.35;0.3" dur="1.6s" repeatCount="indefinite" />
          </polyline>
          <polyline points="22.5,14.5 19.5,19 22,20.2 19,24.8" fill="none" stroke="#FFFFFF" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
            <animate attributeName="opacity" values="0.45;1;0.45" dur="1.6s" repeatCount="indefinite" />
          </polyline>
          <polyline points="41.5,14.5 44.5,19 42,20.2 45,24.8" fill="none" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <animate attributeName="opacity" values="0.35;0.3;1;0.35" dur="1.8s" repeatCount="indefinite" />
          </polyline>
          <polyline points="41.5,14.5 44.5,19 42,20.2 45,24.8" fill="none" stroke="#FFFFFF" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
            <animate attributeName="opacity" values="0.45;0.45;1;0.45" dur="1.8s" repeatCount="indefinite" />
          </polyline>
        </g>
      ) : profile.hairStyle === 'parted-wavy-long' ||
        profile.hairStyle === 'lorelaine-sleepy' ||
        profile.hairStyle === 'gehlee-kpop-buns' ||
        profile.hairStyle === 'nathan-papa-geng-geng' ||
        profile.hairStyle === 'nicole-halfup' ||
        profile.hairStyle === 'cianne-glam-waves' ||
        profile.hairStyle === 'shea-sleek-straight' ||
        profile.hairStyle === 'ahtisa-crown-waves' ||
        profile.hairStyle === 'ethan-wavy-part' ||
        profile.hairStyle === 'calix-parted' ? (
        <path
          d="M14 30 C12 16, 20 9, 32 9 C44 9, 52 16, 50 30 Q45 19 34 18 L32 14 L30 18 Q19 19 14 30 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      ) : profile.hairStyle === 'primo-rizal-hair' ? (
        <>
          <path
            d="M13.5 29 C11 16, 19 7.5, 32 8 C45 7.5, 53 16, 50.5 29 Q46 19 38 18.5 Q33 14.5 29 19 Q21 18.5 13.5 29 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M27 12.5 Q33 10.5 39 13" fill="none" stroke="#5A4234" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M31 16.5 Q34 21.5 30 22" fill="none" stroke="#2B1B12" strokeWidth="1.6" strokeLinecap="round" />
        </>
      ) : profile.hairStyle === 'primo-presidente-hair' ? (
        <>
          <path
            d="M14.5 28 C13 15, 21 8.5, 33 9 C45 9.5, 51 15.5, 49.5 28 Q44 19 35 18 Q26 16.5 21 20.5 Q17 23 14.5 28 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M23 13 Q33 11 43 14.5" fill="none" stroke="#4B382D" strokeWidth="1.3" strokeLinecap="round" />
        </>
      ) : profile.hairStyle === 'andrei-buzz' ? (
        <path
          d="M15.5 27 C14.5 15, 22 10.5, 32 10.5 C42 10.5, 49.5 15, 48.5 27 Q43 19.5 32 19 Q21 19.5 15.5 27 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      ) : profile.hairStyle === 'robbie-swept' ? (
        <path
          d="M14.5 28 C13 15, 22 9, 34 9.5 C45 10, 51 16, 49.5 28 Q44 19 35 19 Q26 17 19 22.5 Q16 24.5 14.5 28 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      ) : profile.hairStyle === 'raheel-tousled' ? (
        <path
          d="M14 29 C11.5 14, 21 8, 32 9 C43 8, 52.5 14, 50 29 Q45 20 39 22 Q35 17 31 21 Q26 17 22 22 Q17 20 14 29 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      ) : profile.hairStyle === 'raheel-hee-heel-hair' ? (
        <g>
          {/* Voluminous pop-star curly dark hair crown (no hat) + iconic loose forehead curls */}
          <path
            d="M12.5 31 C9.5 24, 10.8 15.5, 16.8 12.2 C20.2 7.5, 27.5 6.8, 32 8.5 C36.5 6.8, 43.8 7.5, 47.2 12.2 C53.2 15.5, 54.5 24, 51.5 31 Q47.8 25 43.2 21.5 Q38 18.5 32 18.8 Q26 18.5 20.8 21.5 Q16.2 25 12.5 31 Z"
            fill="#282527"
            stroke="#2B1B12"
            strokeWidth="2.15"
            strokeLinejoin="round"
          />
          <path d="M18.5 15 Q23 11.8 28 14.5 M36 14.5 Q41 11.8 45.5 15" fill="none" stroke="#4A464B" strokeWidth="1.45" strokeLinecap="round" />
          {/* Iconic loose curly forehead tendrils */}
          <path d="M28.2 17.8 C25.2 21.2, 29.8 23.6, 26.8 26.8" fill="none" stroke="#2B1B12" strokeWidth="2.9" strokeLinecap="round" />
          <path d="M28.2 17.8 C25.2 21.2, 29.8 23.6, 26.8 26.8" fill="none" stroke="#282527" strokeWidth="1.35" strokeLinecap="round" />
          <path d="M35.2 17.5 C38 21.2, 33.2 23.8, 36 27.2" fill="none" stroke="#2B1B12" strokeWidth="2.9" strokeLinecap="round" />
          <path d="M35.2 17.5 C38 21.2, 33.2 23.8, 36 27.2" fill="none" stroke="#282527" strokeWidth="1.35" strokeLinecap="round" />
          <path d="M20.2 20.2 C18.2 23.5, 21 25.8, 19.2 28" fill="none" stroke="#2B1B12" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M20.2 20.2 C18.2 23.5, 21 25.8, 19.2 28" fill="none" stroke="#282527" strokeWidth="1.15" strokeLinecap="round" />
        </g>
      ) : profile.hairStyle === 'gehlee-ball-night' ? (
        <>
          <path
            d="M14 29.5 C12.8 15.2, 20.8 8.8, 32 8.8 C43.2 8.8, 51.2 15.2, 50 29.5 Q46.2 20.5 39.8 19.2 L36.8 25 L34.2 18.8 L31.2 25.2 L28.2 18.8 L24.6 25 Q18.2 20.5 14 29.5 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M22.5 12 Q28.5 9.8 33.5 11.2 M41.5 12 Q36 9.8 31 11.2" fill="none" stroke="#6E5B54" strokeWidth="1.15" strokeLinecap="round" />
          {/* Delicate curved cheek tendrils */}
          <path d="M16.5 23.5 C13.5 29.5, 14.5 35.5, 17.6 38.2" fill="none" stroke="#2B1B12" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M16.5 23.5 C13.5 29.5, 14.5 35.5, 17.6 38.2" fill="none" stroke={profile.hair} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M47.5 23.5 C50.5 29.5, 49.5 35.5, 46.4 38.2" fill="none" stroke="#2B1B12" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M47.5 23.5 C50.5 29.5, 49.5 35.5, 46.4 38.2" fill="none" stroke={profile.hair} strokeWidth="1.4" strokeLinecap="round" />
        </>
      ) : profile.hairStyle === 'nathan-headband' ? (
        <>
          <path
            d="M14.5 28 C13.5 15, 22 9, 32 9.5 C42 9, 50.5 15, 49.5 28 Q42 21 32 21 Q22 21 14.5 28 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Nathan's signature bright yellow headband */}
          <path
            d="M14.5 25 Q32 17 49.5 25 L49.5 19.2 Q32 12 14.5 19.2 Z"
            fill="#FACC15"
            stroke="#2B1B12"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </>
      ) : profile.hairStyle === 'nathan-lapu-lapu-hair' ? (
        <>
          <path
            d="M13.5 29 C11.5 16, 20 8.5, 32 9 C44 8.5, 52.5 16, 50.5 29 Q46 21 38 19.5 L34 15.5 L29.5 19.5 Q19 20.5 13.5 29 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M16.5 20.5 C12.5 25.5, 13.5 32.5, 16.5 37.5" fill="none" stroke={profile.hair} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M47.5 20.5 C51.5 25.5, 50.5 32.5, 47.5 37.5" fill="none" stroke={profile.hair} strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M14.2 23.8 Q32 17 49.8 23.8 L49.8 18.2 Q32 11.8 14.2 18.2 Z"
            fill="#DC2626"
            stroke="#2B1B12"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M16 20.6 Q32 15.2 48 20.6" fill="none" stroke="#991B1B" strokeWidth="1.15" strokeLinecap="round" />
        </>
      ) : profile.hairStyle === 'primo-shaggy' || profile.hairStyle === 'allen-curtain' ? (
        <path
          d="M13.5 29.5 C11 15.5, 20 8.5, 32 10 C44 8.5, 53 15.5, 50.5 29.5 Q44.5 19 35.5 21 L32 14.5 L28 21 Q19 19 13.5 29.5 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      ) : profile.hairStyle === 'race-spiky-fade' ? (
        <path
          d="M15 28 L14 19 L19 14 L23 10.5 L28 13 L32 8.5 L37 13 L42 10.5 L47 15 L50 19.5 L49 28 Q44 20 39 21.5 L35 18 L30.5 21.5 L26 18 Q20 20 15 28 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      ) : profile.hairStyle === 'race-disappointed-hair' ? (
        <>
          {/* Dark brown swept-over short hair matching Race Disappointed Fan sheet */}
          <path
            d="M14.2 28.5 C12.8 20.5, 14.5 13.8, 20.5 10.2 C25.5 7.2, 34 6.5, 41.5 9.2 C47.5 11.4, 51 17.5, 49.8 28.5 Q47.2 21.5 43.2 18.2 Q36 16.5 25 18.8 Q18.5 19.8 14.2 28.5 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.05"
            strokeLinejoin="round"
          />
          <path d="M22.5 12.2 Q30.5 9.2 39.5 11.5 M20 15.8 Q28 12.8 36 14.4" fill="none" stroke="#5E473B" strokeWidth="1.25" strokeLinecap="round" />
          <path d="M16.5 19.5 Q18.5 15.5 23.5 13.5" fill="none" stroke="#2B1B12" strokeWidth="1" strokeLinecap="round" opacity="0.6" />
        </>
      ) : profile.hairStyle === 'gehlee-princess-tiara' ? (
        <>
          {/* Sculpted platinum blonde updo w/ center-parted S-curve curtain bangs matching 4-way sheet */}
          <path
            d="M14.4 31.8 C12.4 25.5, 13.8 18.2, 17.5 13.6 C21.2 9.4, 27.8 8.2, 32 10.6 C36.2 8.2, 42.8 9.4, 46.5 13.6 C50.2 18.2, 51.6 25.5, 49.6 31.8 Q47.2 28.5 46.6 22.8 Q44.2 17.8 39.2 15.2 Q34.8 13.2 32 15.2 Q29.2 13.2 24.8 15.2 Q19.8 17.8 17.4 22.8 Q16.8 28.5 14.4 31.8 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Left & right soft billowing S-curve cheek-framing curtain bangs */}
          <path d="M29.8 12.2 C23.2 12.8, 17.6 18.8, 16.5 25.2 C15.8 28.4, 14.6 30.8, 14 32.8 Q17.6 30.2 19.6 25.8 Q22 20.5 26.8 17.6 Q29.4 16 31.6 14.2 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M34.2 12.2 C40.8 12.8, 46.4 18.8, 47.5 25.2 C48.2 28.4, 49.4 30.8, 50 32.8 Q46.4 30.2 44.4 25.8 Q42 20.5 37.2 17.6 Q34.6 16 32.4 14.2 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
          {/* Glossy cream sheen arcs + delicate blonde strand shading */}
          <path d="M22.2 14.2 Q26.5 11.4 30.5 12.8 M41.8 14.2 Q37.5 11.4 33.5 12.8" fill="none" stroke="#FFFDF0" strokeWidth="1.45" strokeLinecap="round" />
          <path d="M20.5 17.8 Q17.8 22.8 17.6 27.6 M43.5 17.8 Q46.2 22.8 46.4 27.6" fill="none" stroke="#FFFDF0" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
          <path d="M32 10.6 L32 14.8 M27.5 13 Q22.5 16.5 19.8 22.8 M36.5 13 Q41.5 16.5 44.2 22.8" fill="none" stroke="#C9AD75" strokeWidth="0.95" strokeLinecap="round" />
        </>
      ) : profile.hairStyle === 'daniela-ponytail-glasses' ? (
        <>
          {/* Sleek hair parted on viewer's right and swept diagonally to the LEFT side + front pieces out */}
          <path
            d="M14 29.5 C12.5 15.5, 20.5 8.5, 32 8.5 C43.5 8.5, 51.5 15.5, 50 29.5 Q46.5 20.5 40 16.5 Q32 20.8 18.5 22.8 Q15.5 25.5 14 29.5 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M39.5 10.2 Q38.8 13.8 39.2 16.5 M37 11.2 Q26.5 13.5 18 21.8 M40.5 11.8 Q44.5 14 47.8 20.5" fill="none" stroke="#6A483B" strokeWidth="1.25" strokeLinecap="round" />
          <path d="M38.8 10.8 Q31 15.2 21.2 19.5" fill="none" stroke="#24150F" strokeWidth="1.15" strokeLinecap="round" opacity="0.65" />
          {/* Soft loose front face-framing pieces out */}
          <path d="M18.2 19.8 C14.2 23.2, 12.8 29.8, 15.2 35.8 Q16.6 31.8 16.8 26.8 Q17.4 23 20.5 20.2 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M45.8 19.8 C49.8 23.2, 51.2 29.8, 48.8 35.4 Q47.4 31.4 47.2 26.6 Q46.6 23 43.5 20.2 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M16.4 22.5 Q14.8 27 15.4 32 M47.6 22.5 Q49.2 27 48.6 31.8" fill="none" stroke="#6A483B" strokeWidth="0.9" strokeLinecap="round" />
        </>
      ) : profile.hairStyle === 'gehlee-majorette-hat' ? (
        <>
          {/* Center-parted wispy front hair & feathered cheek strands peeking cleanly below shako hat */}
          <path
            d="M14.2 30.8 C12.5 21.5, 16.5 14.5, 32 14.2 C47.5 14.5, 51.5 21.5, 49.8 30.8 Q47 26.5 45.8 22.8 Q42.8 18.2 36.2 17.5 L32 15.6 L27.8 17.5 Q21.2 18.2 18.2 22.8 Q17 26.5 14.2 30.8 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="1.95"
            strokeLinejoin="round"
          />
          {/* Feathered cheek-framing wispy front strands */}
          <path d="M18.6 18.5 Q16.6 24.8 18 32.5 Q19.6 27 20.4 20.5 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.05" strokeLinejoin="round" />
          <path d="M45.4 18.5 Q47.4 24.8 46 32.5 Q44.4 27 43.6 20.5 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.05" strokeLinejoin="round" />
          <path d="M26.8 17.2 Q23 20 21.2 23.4 M37.2 17.2 Q41 20 42.8 23.4" fill="none" stroke="#2B1B12" strokeWidth="0.95" strokeLinecap="round" opacity="0.7" />
          <path d="M21 19 Q18.5 23.2 18.2 27.6 M43 19 Q45.5 23.2 45.8 27.6" fill="none" stroke="#755440" strokeWidth="1.05" strokeLinecap="round" />
        </>
      ) : profile.hairStyle === 'gehlee-unicorn-hood' ? (
        <>
          {/* Lush long wavy dark brown hair draping out past cheeks from inside hood */}
          <path d="M16 22 C11.8 29, 12.2 38.5, 16.5 44.5 Q18.5 39.5 18.8 28.5 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M48 22 C52.2 29, 51.8 38.5, 47.5 44.5 Q45.5 39.5 45.2 28.5 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M17.2 21 Q24.2 18.2 29.8 24 Q24.8 21.2 18.8 26 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M46.8 21 Q39.8 18.2 34.2 24 Q39.2 21.2 45.2 26 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M15.4 27 Q14.2 33.5 15.8 39.5 M48.6 27 Q49.8 33.5 48.2 39.5" fill="none" stroke="#755440" strokeWidth="1" strokeLinecap="round" />
        </>
      ) : profile.hairStyle === 'eugene-salmon-hood' ? null : profile.hairStyle ===
        'eugene-dolphin-hood' ? (
        <path
          d="M19.5 27.5 C19.8 20.5, 25.2 18.8, 32 18.8 C38.8 18.8, 44.2 20.5, 44.5 27.5 L40.8 23.0 L37.2 25.4 L33.8 21.0 L30.6 25.0 L27.0 21.2 L23.0 25.2 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      ) : profile.hairStyle === 'andrei-godzilla-hood' ? (
        <path
          d="M16.2 25.5 C16.5 18.5, 23 15.5, 32 15.5 C41 15.5, 47.5 18.5, 47.8 25.5 Q42.5 21 32 20.8 Q21.5 21 16.2 25.5 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      ) : profile.hairStyle === 'victoria-josephine-hair' ? (
        <>
          {/* Half-up twisted crown with soft center part & curtain bangs framing face */}
          <path
            d="M13.5 30.5 C11 15.5, 19.5 8.5, 32 9 C44.5 8.5, 53 15.5, 50.5 30.5 Q46.5 23 43.2 19 Q38.5 16.5 33.6 17.5 L32 13.4 L30.4 17.5 Q25.5 16.5 20.8 19 Q17.5 23 13.5 30.5 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M20.5 13 Q25.5 10.4 30.2 12 M43.5 13 Q38.5 10.4 33.8 12" fill="none" stroke="#5C4335" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M32 9.2 L32 13.4 M25.8 13 Q20.2 16.2 17 22.8 M38.2 13 Q43.8 16.2 47 22.8" fill="none" stroke="#251812" strokeWidth="1" strokeLinecap="round" />
          <path d="M16 21.5 C12.8 25.8, 13.2 32.5, 16 37.4 Q17 32.4 17.2 25 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M48 21.5 C51.2 25.8, 50.8 32.5, 48 37.4 Q47 32.4 46.8 25 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
        </>
      ) : (
        <path
          d="M14 29 C12 16, 20 9, 32 9 C44 9, 52 16, 50 29 Q45 20 37 21 Q32 17 27 21 Q19 20 14 29 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {profile.hairStyle === 'gehlee-kpop-buns' && (
        <>
          <line x1="32" y1="10.5" x2="32" y2="18.5" stroke="#2B1B12" strokeWidth="1.1" opacity="0.52" strokeLinecap="round" />
          <path d="M21 15 Q26 11.5 30.5 14" fill="none" stroke="#FFFDE8" strokeWidth="1.5" strokeLinecap="round" opacity="0.9" />
          <path d="M43 15 Q38 11.5 33.5 14" fill="none" stroke="#FFFDE8" strokeWidth="1.5" strokeLinecap="round" opacity="0.9" />
          {/* S-curve wavy face-framing tendrils */}
          <path d="M16 23 C12 30, 19 34, 14 41" fill="none" stroke="#2B1B12" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M16 23 C12 30, 19 34, 14 41" fill="none" stroke={profile.hair} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M48 23 C52 30, 45 34, 50 41" fill="none" stroke="#2B1B12" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M48 23 C52 30, 45 34, 50 41" fill="none" stroke={profile.hair} strokeWidth="1.5" strokeLinecap="round" />
          {/* Layered pink + white X hairclips + tiny sparkle */}
          <g transform="translate(42.5,14.5) rotate(-5) scale(0.32)">
            <g transform="translate(11,7) rotate(16)">
              <path d="M-5.5 -5.5 L5.5 5.5 M5.5 -5.5 L-5.5 5.5" stroke="#2B1B12" strokeWidth="6" strokeLinecap="round" />
              <path d="M-5.5 -5.5 L5.5 5.5 M5.5 -5.5 L-5.5 5.5" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
            </g>
            <g transform="rotate(-14)">
              <path d="M-6 -6 L6 6 M6 -6 L-6 6" stroke="#2B1B12" strokeWidth="6.4" strokeLinecap="round" />
              <path d="M-6 -6 L6 6 M6 -6 L-6 6" stroke="#F9A8D4" strokeWidth="3.2" strokeLinecap="round" />
            </g>
            <path d="M5 -12 Q5 -7 10 -7 Q5 -7 5 -2 Q5 -7 0 -7 Q5 -7 5 -12 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.6" />
          </g>
        </>
      )}

      {profile.hairStyle === 'gehlee-princess-cap' && (
        <>
          {/* Wider, snugger royal blue backwards snapback cap sitting flush on wavy hair */}
          <circle cx="32" cy="6.4" r="2.2" fill="#1E3A8A" stroke="#2B1B12" strokeWidth="1.5" />
          <path
            d="M10.5 24.4 C10.8 10.6, 19.6 6.8, 32 6.8 C44.4 6.8, 53.2 10.6, 53.5 24.4 L41.8 24.4 A9.8 8.4 0 0 0 22.2 24.4 Z"
            fill="#1D4ED8"
            stroke="#2B1B12"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M14.5 18 Q18 11.5 26 9.2 M49.5 18 Q46 11.5 38 9.2" fill="none" stroke="#1E3A8A" strokeWidth="1" opacity="0.55" strokeLinecap="round" />
          <rect x="22.8" y="21.4" width="18.4" height="3.1" rx="1.3" fill="#1E3A8A" stroke="#2B1B12" strokeWidth="1.25" />
        </>
      )}

      {profile.hairStyle === 'gehlee-pink-ribbon' && (
        <g transform="translate(45, 13.5) rotate(24)">
          <path d="M-1.2 1.2 L-5 8.5 L-1 6.5 Z" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M1.2 1.2 L5.5 8.5 L1.5 6.5 Z" fill="#B91C1C" stroke="#2B1B12" strokeWidth="1.3" strokeLinejoin="round" />
          <ellipse cx="-4.8" cy="-1.2" rx="5.2" ry="3.2" fill="#EF4444" stroke="#2B1B12" strokeWidth="1.5" />
          <ellipse cx="4.8" cy="-1.2" rx="5.2" ry="3.2" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.5" />
          <circle cx="0" cy="-0.8" r="2.1" fill="#B91C1C" stroke="#2B1B12" strokeWidth="1.3" />
        </g>
      )}
      {profile.hairStyle === 'victoria-josephine-hair' && (
        <g transform="translate(44.5, 13.8) rotate(16) scale(0.78)">
          <path d="M-1 1.5 L-4.8 10.2 L-1 8.6 L0.2 2 Z" fill="#FFFDF6" stroke="#2B1B12" strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M1 1.5 L5.2 10 L1.5 8.8 L-0.2 2 Z" fill="#FFFDF6" stroke="#2B1B12" strokeWidth="1.25" strokeLinejoin="round" />
          <ellipse cx="-4.8" cy="-1.5" rx="3.2" ry="1.4" transform="rotate(-28 -4.8 -1.5)" fill="#4ADE80" stroke="#166534" strokeWidth="0.85" />
          <ellipse cx="4.6" cy="1.8" rx="3.2" ry="1.4" transform="rotate(34 4.6 1.8)" fill="#4ADE80" stroke="#166534" strokeWidth="0.85" />
          <circle cx="0" cy="-2.4" r="1.9" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.05" />
          <circle cx="2.3" cy="-0.75" r="1.9" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.05" />
          <circle cx="1.4" cy="1.95" r="1.9" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.05" />
          <circle cx="-1.4" cy="1.95" r="1.9" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.05" />
          <circle cx="-2.3" cy="-0.75" r="1.9" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.05" />
          <circle cx="0" cy="0" r="1.45" fill="#FACC15" stroke="#B45309" strokeWidth="0.6" />
          <g transform="translate(-3.4, 2.5)">
            <circle cx="0" cy="-1.35" r="1.1" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" />
            <circle cx="1.3" cy="-0.4" r="1.1" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" />
            <circle cx="0.8" cy="1.1" r="1.1" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" />
            <circle cx="-0.8" cy="1.1" r="1.1" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" />
            <circle cx="-1.3" cy="-0.4" r="1.1" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" />
            <circle cx="0" cy="0" r="0.85" fill="#FACC15" />
          </g>
        </g>
      )}
      {profile.hairStyle === 'high-side-ponytail' && (
        <path d="M15 21 Q32 10 49 21 L47.5 15 Q32 5.5 16.5 15 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.8" strokeLinejoin="round" />
      )}
      {profile.hairStyle === 'gehlee-princess-tiara' && (
        <g transform="translate(32, 12.6)">
          {/* Delicate filigree champagne-gold princess tiara matching reference */}
          <path d="M-12.6 4.2 Q-11.2 -0.5 -8.5 0.5 Q-7.4 -3.2 -5 -1.4 Q-3.8 -5.4 -1.8 -3 Q0 -9.6 1.8 -3 Q3.8 -5.4 5 -1.4 Q7.4 -3.2 8.5 0.5 Q11.2 -0.5 12.6 4.2 Q6 2.1 0 2.5 Q-6 2.1 -12.6 4.2 Z" fill="#F6DE99" stroke="#5A4223" strokeWidth="1.05" strokeLinejoin="round" />
          <path d="M-10.8 2.8 Q-8.4 0.8 -6 1.6 Q-3.8 -0.8 0 0.8 Q3.8 -0.8 6 1.6 Q8.4 0.8 10.8 2.8" fill="none" stroke="#FFFDF0" strokeWidth="0.95" strokeLinecap="round" />
          {/* Openwork filigree scroll loops */}
          <circle cx="-4.3" cy="0.2" r="1" fill="#F3E3B3" stroke="#5A4223" strokeWidth="0.45" />
          <circle cx="4.3" cy="0.2" r="1" fill="#F3E3B3" stroke="#5A4223" strokeWidth="0.45" />
          <circle cx="0" cy="-3.4" r="1.45" fill="#C8102E" stroke="#FFFDF0" strokeWidth="0.65" />
          {/* Pearl tips on peaks */}
          <circle cx="-8.5" cy="0.2" r="0.7" fill="#FFFDF0" stroke="#5A4223" strokeWidth="0.35" />
          <circle cx="-4.9" cy="-1.8" r="0.75" fill="#FFFDF0" stroke="#5A4223" strokeWidth="0.35" />
          <circle cx="0" cy="-9.2" r="1.05" fill="#FFFDF0" stroke="#5A4223" strokeWidth="0.4" />
          <circle cx="4.9" cy="-1.8" r="0.75" fill="#FFFDF0" stroke="#5A4223" strokeWidth="0.35" />
          <circle cx="8.5" cy="0.2" r="0.7" fill="#FFFDF0" stroke="#5A4223" strokeWidth="0.35" />
        </g>
      )}
      {profile.hairStyle === 'gehlee-majorette-hat' && (
        <g transform="translate(32, 16)">
          {/* Royal blue tall shako cylinder with silver glitter top trim, braided chin strap & crisp silver star */}
          <path d="M-12.8 2.4 L-15.2 -12.8 Q0 -15.6 15.2 -12.8 L12.8 2.4 Z" fill="#1D4ED8" stroke="#1E293B" strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M-15.1 -12.2 Q0 -14.8 15.1 -12.2 L14.7 -9.6 Q0 -12.2 -14.7 -9.6 Z" fill="#E2E8F0" stroke="#475569" strokeWidth="0.9" />
          <path d="M-9.5 -12.2 L-8.5 -11.4 M-3 -13.1 L-2 -12.1 M4 -12.9 L5 -11.9 M10.2 -11.8 L11 -11" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" />
          {/* Curved dark blue visor brim */}
          <path d="M-12.6 2 Q0 5.4 12.6 2 Q0 0.6 -12.6 2 Z" fill="#1E3A8A" stroke="#1E293B" strokeWidth="1.4" strokeLinejoin="round" />
          {/* Braided silver front band + anchor buttons */}
          <path d="M-12.8 0.8 Q0 2.8 12.8 0.8" fill="none" stroke="#F1F5F9" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M-12.4 0.8 Q0 2.8 12.4 0.8" fill="none" stroke="#64748B" strokeWidth="1.2" strokeDasharray="1.8 1.5" />
          <circle cx="-12.6" cy="0.6" r="1.2" fill="#E2E8F0" stroke="#334155" strokeWidth="0.6" />
          <circle cx="12.6" cy="0.6" r="1.2" fill="#E2E8F0" stroke="#334155" strokeWidth="0.6" />
          {/* Silver glitter 5-point star badge */}
          <polygon points="0,-10.8 1.6,-6.8 5.8,-6.5 2.6,-3.8 3.6,0.3 0,-2 -3.6,0.3 -2.6,-3.8 -5.8,-6.5 -1.6,-6.8" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.05" strokeLinejoin="round" />
          <polygon points="0,-8.6 0.9,-6.1 3.6,-5.9 1.6,-4.2 2.2,-1.6 0,-3 -2.2,-1.6 -1.6,-4.2 -3.6,-5.9 -0.9,-6.1" fill="#475569" />
        </g>
      )}
      {profile.hairStyle === 'anthony-fairy-crown' && (
        <g transform="translate(32, 13.5)">
          <path d="M-14 4.2 Q0 -5.2 14 4.2" fill="none" stroke="#22C55E" strokeWidth="2.6" strokeLinecap="round" />
          {/* Green leaves tucked around blossoms */}
          {[[-14, 1.5, -35], [-8.5, -2.5, -20], [0, -4.5, 0], [8.5, -2.5, 20], [14, 1.5, 35]].map(([lx, ly, r], i) => (
            <ellipse key={`l-${i}`} cx={lx} cy={ly} rx="3.1" ry="1.35" transform={`rotate(${r} ${lx} ${ly})`} fill="#4ADE80" stroke="#166534" strokeWidth="0.6" />
          ))}
          {/* Lush alternating lavender & pink daisy blossoms */}
          {[
            [-12.2, 2.2, '#F9A8D4'],
            [-8.2, -0.8, '#C084FC'],
            [-4.2, -2.6, '#F472B6'],
            [0, -3.2, '#DDD6FE'],
            [4.2, -2.6, '#F9A8D4'],
            [8.2, -0.8, '#A78BFA'],
            [12.2, 2.2, '#F472B6'],
          ].map(([fx, fy, col], i) => (
            <g key={`f-${i}`} transform={`translate(${fx}, ${fy})`}>
              <circle cx="0" cy="-1.7" r="1.4" fill={col as string} stroke="#2B1B12" strokeWidth="0.45" />
              <circle cx="1.6" cy="-0.5" r="1.4" fill={col as string} stroke="#2B1B12" strokeWidth="0.45" />
              <circle cx="1" cy="1.4" r="1.4" fill={col as string} stroke="#2B1B12" strokeWidth="0.45" />
              <circle cx="-1" cy="1.4" r="1.4" fill={col as string} stroke="#2B1B12" strokeWidth="0.45" />
              <circle cx="-1.6" cy="-0.5" r="1.4" fill={col as string} stroke="#2B1B12" strokeWidth="0.45" />
              <circle cx="0" cy="0" r="1.05" fill="#FDE047" stroke="#B45309" strokeWidth="0.35" />
            </g>
          ))}
        </g>
      )}
      {profile.hairStyle === 'shea-ako-ang-bagyo-halo' && (
        <g>
          {/* Floating animated ring-shaped puffy storm-cloud halo above crown */}
          <g transform="translate(32, 9.2)">
            <animateTransform
              attributeName="transform"
              type="translate"
              values="32 9.2;32 7.2;32 9.2"
              dur="2.2s"
              repeatCount="indefinite"
            />
            <path
              d="M-11.5 0.5 C-15 -0.4, -14.8 -4.8, -9.8 -5.1 C-6.8 -7.8, -1.2 -7.5, 1.5 -5.1 C6.8 -7.4, 13.2 -5.2, 13.5 -1 C15.2 2, 11.2 4.8, 6.6 4 C3.2 5.6, -3.2 5.6, -6.6 4 C-11.4 4.8, -14.6 2.3, -11.5 0.5 Z M-6.8 -0.7 A6.8 2 0 1 0 6.8 -0.7 A6.8 2 0 1 0 -6.8 -0.7 Z"
              fill="#C6DDF2"
              fillRule="evenodd"
              stroke="#2B1B12"
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <ellipse cx="-5.8" cy="-3.8" rx="3.2" ry="1.3" fill="#EAF4FD" />
            <ellipse cx="5.8" cy="-3.5" rx="3.2" ry="1.3" fill="#EAF4FD" />
            <ellipse cx="0" cy="3.1" rx="3.8" ry="1" fill="#EAF4FD" />
            <path d="M-15 -1.4 Q-17.2 -3.4 -14.5 -5.2 M15 -1.4 Q17.2 -3.4 14.5 -5.2" fill="none" stroke="#527FA8" strokeWidth="1.15" strokeLinecap="round" />
          </g>
        </g>
      )}
      {profile.hairStyle === 'gehlee-unicorn-hood' && (
        <g>
          {/* Plush white unicorn hood w/ muzzle puff, sleepy lashed eyes, blush, pink inner ears, spiral gold horn & flowing rainbow mane */}
          <path d="M12.2 26.8 A19.8 18.6 0 0 1 51.8 26.8 Q46 19.6 32 19.6 Q18 19.6 12.2 26.8 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2" strokeLinejoin="round" />
          <path d="M14 24.8 Q32 18.6 50 24.8" fill="none" stroke="#E9D5FF" strokeWidth="1.2" strokeDasharray="2 1.6" />
          {/* Perky plush unicorn ears w/ pink inner ear */}
          <path d="M17.2 14.5 L14.2 2.8 L24 11.2 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.55" strokeLinejoin="round" />
          <path d="M18.6 12.4 L16.6 5.8 L22.2 10.6 Z" fill="#FBCFE8" />
          <path d="M46.8 14.5 L49.8 2.8 L40 11.2 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.55" strokeLinejoin="round" />
          <path d="M45.4 12.4 L47.4 5.8 L41.8 10.6 Z" fill="#FBCFE8" />
          {/* Sculpted pastel rainbow mane waves tucked beneath horn */}
          <path d="M23.5 15.5 C23 9.5, 28 8, 29.8 11.8 C31.2 7.5, 36.2 8.2, 36.5 12 C38.5 9.2, 41.8 11.2, 40.5 15.8 Z" fill="#C4B5FD" stroke="#2B1B12" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M27.8 14.8 Q28.2 10.4 31.8 11.2 Q33.2 8.8 35.4 12.4" fill="none" stroke="#F472B6" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M32.4 14.4 Q34.5 10.4 38.2 12.8" fill="none" stroke="#67E8F9" strokeWidth="2" strokeLinecap="round" />
          {/* Spiral metallic gold horn */}
          <path d="M28.6 11.8 L32 -2.2 L35.4 11.8 Z" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.45" strokeLinejoin="round" />
          <path d="M29.6 8.2 L34.4 6.6 M30.4 4.2 L33.6 3" stroke="#B45309" strokeWidth="0.95" strokeLinecap="round" />
          {/* Cute unicorn muzzle puff + pink nostrils */}
          <ellipse cx="32" cy="18.2" rx="6.2" ry="3.2" fill="#FCE7F3" stroke="#2B1B12" strokeWidth="1.1" />
          <circle cx="29.8" cy="18.3" r="0.85" fill="#F472B6" />
          <circle cx="34.2" cy="18.3" r="0.85" fill="#F472B6" />
          {/* Cute dark bead/lashed hood eyes & pink blush dots */}
          <circle cx="23.5" cy="16.2" r="1.2" fill="#2B1B12" />
          <circle cx="40.5" cy="16.2" r="1.2" fill="#2B1B12" />
          <path d="M22.2 15.2 L21.2 14.4 M41.8 15.2 L42.8 14.4" stroke="#2B1B12" strokeWidth="0.8" strokeLinecap="round" />
          <ellipse cx="20.6" cy="18.6" rx="1.7" ry="1" fill="#FBCFE8" />
          <ellipse cx="43.4" cy="18.6" rx="1.7" ry="1" fill="#FBCFE8" />
          <path d="M36.8 1.5 L37.4 3 L38.9 3.6 L37.4 4.2 L36.8 5.7 L36.2 4.2 L34.7 3.6 L36.2 3 Z" fill="#FDE047" />
        </g>
      )}
      {(profile.hairStyle === 'eugene-george-hood' || profile.hairStyle === 'nicole-peppa-hood') && (
        <g>
          {/* Fuller upright rounded pink pig ears behind hood */}
          <ellipse cx="20.4" cy="10.0" rx="4.7" ry="6.2" transform="rotate(-15 20.4 10.0)" fill="#FBBAD3" stroke="#2B1B12" strokeWidth="1.8" />
          <ellipse cx="20.4" cy="10.4" rx="2.1" ry="3.3" transform="rotate(-15 20.4 10.4)" fill="#F9A8D4" />
          <ellipse cx="43.6" cy="10.0" rx="4.7" ry="6.2" transform="rotate(15 43.6 10.0)" fill="#FBBAD3" stroke="#2B1B12" strokeWidth="1.8" />
          <ellipse cx="43.6" cy="10.4" rx="2.1" ry="3.3" transform="rotate(15 43.6 10.4)" fill="#F9A8D4" />
          {/* Snug plump rounded pink pig hood (solid dark outline, no dashed stitch line) */}
          <path
            fillRule="evenodd"
            d="M19.4 46.2 C10.4 40.6 9.6 23.6 16.4 14.6 Q23.2 7.6 32 7.6 Q40.8 7.6 47.6 14.6 C54.4 23.6 53.6 40.6 44.6 46.2 Q32 49.4 19.4 46.2 Z M46.6 31.8 A14.6 13.0 0 1 0 17.4 31.8 A14.6 13.0 0 1 0 46.6 31.8 Z"
            fill="#FBBAD3"
          />
          <path
            d="M19.4 46.2 C10.4 40.6 9.6 23.6 16.4 14.6 Q23.2 7.6 32 7.6 Q40.8 7.6 47.6 14.6 C54.4 23.6 53.6 40.6 44.6 46.2 Q32 49.4 19.4 46.2 Z"
            fill="none"
            stroke="#2B1B12"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <ellipse cx="32" cy="31.8" rx="14.6" ry="13.0" fill="none" stroke="#2B1B12" strokeWidth="1.85" />
          {/* Subtle upper-left crown highlight */}
          <path d="M20.2 16.2 Q23.4 11.4 27.6 10.6" fill="none" stroke="#FCE7F3" strokeWidth="1.65" strokeLinecap="round" />
          {/* Bright rosy pink cheek circles */}
          <circle cx="19.0" cy="17.2" r="2.4" fill="#FF7DA8" />
          <circle cx="45.0" cy="17.2" r="2.4" fill="#FF7DA8" />
          {/* Centered pink oval snout with darker oval inner ring & 2 vertical nostril dots */}
          <ellipse cx="32" cy="13.6" rx="5.5" ry="3.8" fill="#F48FB1" stroke="#2B1B12" strokeWidth="1.45" />
          <ellipse cx="32" cy="13.6" rx="4.1" ry="2.6" fill="#F472B6" />
          <ellipse cx="30.2" cy="13.6" rx="0.82" ry="1.35" fill="#2B1B12" />
          <ellipse cx="33.8" cy="13.6" rx="0.82" ry="1.35" fill="#2B1B12" />
          {/* Cute small pig eyes */}
          <circle cx="23.6" cy="13.9" r="1.35" fill="#1E1B18" />
          <circle cx="40.4" cy="13.9" r="1.35" fill="#1E1B18" />
          <circle cx="23.2" cy="13.4" r="0.45" fill="#FFFFFF" />
          <circle cx="40.0" cy="13.4" r="0.45" fill="#FFFFFF" />
        </g>
      )}
      {(profile.hairStyle === 'ethan-dino-hood' || profile.hairStyle === 'calix-dino-hood') && (() => {
        const isBlue = profile.hairStyle === 'ethan-dino-hood';
        const bodyCol = isBlue ? '#3B82F6' : '#4ADE80';
        const spikeCol = isBlue ? '#BFDBFE' : '#FACC15';
        return (
          <g>
            {/* Top centered triangular dino crest spike */}
            <polygon points="28.6,10.2 32,3.0 35.4,10.2" fill={spikeCol} stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
            {/* Cute white rounded-triangle felt teeth along top inner rim */}
            {[21.6, 26.8, 32.0, 37.2, 42.4].map((tx) => (
              <path
                key={tx}
                d={`M${tx - 2.4} 18.2 Q${tx} 23.8 ${tx + 2.4} 18.2 Z`}
                fill="#FFFFFF"
                stroke="#2B1B12"
                strokeWidth="1.05"
                strokeLinejoin="round"
              />
            ))}
            {/* Snug plump rounded dino hood with evenodd face cutout */}
            <path
              d="M19.2 44.8 C10.4 38.8, 9.6 22.8, 16.4 14.2 Q23.4 7.6 32.0 7.6 Q40.6 7.6 47.6 14.2 C54.4 22.8, 53.6 38.8, 44.8 44.8 Q32.0 47.8 19.2 44.8 Z M46.4 31.2 A14.4 12.2 0 1 0 17.6 31.2 A14.4 12.2 0 1 0 46.4 31.2 Z"
              fill={bodyCol}
              fillRule="evenodd"
              stroke="#2B1B12"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Upper-left glossy highlight */}
            <path d="M20.4 16.0 Q23.2 11.8 26.8 11.4" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.65" strokeLinecap="round" />
            {/* Two spaced cute round dino eyes (no connecting line) */}
            <circle cx="24.0" cy="13.8" r="2.55" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.2" />
            <circle cx="24.2" cy="14.0" r="1.4" fill="#1E1B18" />
            <circle cx="23.5" cy="13.2" r="0.5" fill="#FFFFFF" />
            <circle cx="40.0" cy="13.8" r="2.55" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.2" />
            <circle cx="39.8" cy="14.0" r="1.4" fill="#1E1B18" />
            <circle cx="39.1" cy="13.2" r="0.5" fill="#FFFFFF" />
          </g>
        );
      })()}
      {profile.hairStyle === 'eugene-dolphin-hood' && (
        <g>
          {/* Centered curved sky-blue dorsal fin on top of hood */}
          <path d="M28.6 10.6 Q30.8 1.2 32 1.2 Q33.2 1.2 35.4 10.6 Z" fill="#589ED9" stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Snug rounded sky-blue dolphin kigurumi hood wrapping full face opening */}
          <path
            fillRule="evenodd"
            d="M20.2 46.6 C10.8 41.6 9.8 24.6 16.8 14.8 Q23 7.8 32 7.8 Q41 7.8 47.2 14.8 C54.2 24.6 53.2 41.6 43.8 46.6 Q32 49.6 20.2 46.6 Z M17.6 31.8 A14.4 12.6 0 1 0 46.4 31.8 A14.4 12.6 0 1 0 17.6 31.8 Z"
            fill="#589ED9"
            stroke="#2B1B12"
            strokeWidth="1.85"
            strokeLinejoin="round"
          />
          {/* Smooth white inner face-cutout rim matching belly patch */}
          <ellipse cx="32" cy="31.8" rx="14.4" ry="12.6" fill="none" stroke="#F8FAFC" strokeWidth="2.8" />
          <ellipse cx="32" cy="31.8" rx="13.1" ry="11.3" fill="none" stroke="#2B1B12" strokeWidth="1.35" />
          {/* Subtle upper-left highlight */}
          <path d="M21 15.8 Q24.5 11.4 28.5 10.6" fill="none" stroke="#93C5FD" strokeWidth="1.65" strokeLinecap="round" />
          {/* Soft rounded dolphin snout arch / gentle smile crease */}
          <path d="M26.8 14.6 Q32 12.6 37.2 14.6" fill="none" stroke="#1E3A5F" strokeWidth="1.1" strokeLinecap="round" />
          {/* Two spaced cute round dolphin eyes */}
          <circle cx="23.2" cy="14.0" r="1.65" fill="#1E1B18" />
          <circle cx="40.8" cy="14.0" r="1.65" fill="#1E1B18" />
          <circle cx="22.7" cy="13.4" r="0.58" fill="#FFFFFF" />
          <circle cx="40.3" cy="13.4" r="0.58" fill="#FFFFFF" />
        </g>
      )}
      {profile.hairStyle === 'eugene-salmon-hood' && (
        <g>
          {/* Centered rounded dorsal crest fin */}
          <path d="M28.6 10.6 Q30.4 1.6 32 1.6 Q33.6 1.6 35.4 10.6 Z" fill="#E06353" stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="31" y1="3.6" x2="31" y2="8.8" stroke="#99362C" strokeWidth="0.8" strokeLinecap="round" />
          <line x1="33" y1="3.6" x2="33" y2="8.8" stroke="#99362C" strokeWidth="0.8" strokeLinecap="round" />
          {/* Snug rounded salmon kigurumi hood wrapping full perimeter with cutout hole */}
          <path
            fillRule="evenodd"
            d="M20.2 46.6 C10.8 41.6 9.8 24.6 16.8 14.8 Q23 7.8 32 7.8 Q41 7.8 47.2 14.8 C54.2 24.6 53.2 41.6 43.8 46.6 Q32 49.6 20.2 46.6 Z M17.4 31.8 A14.6 13.0 0 1 0 46.6 31.8 A14.6 13.0 0 1 0 17.4 31.8 Z"
            fill="#F27D6B"
            stroke="#2B1B12"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Smooth cream circular face cutout border */}
          <ellipse cx="32" cy="31.8" rx="14.6" ry="13.0" fill="none" stroke="#FCEAD7" strokeWidth="2.8" />
          <ellipse cx="32" cy="31.8" rx="13.3" ry="11.7" fill="none" stroke="#2B1B12" strokeWidth="1.35" />
          {/* Subtle upper-left highlight */}
          <path d="M21 15.8 Q24.5 11.4 28.5 10.6" fill="none" stroke="#FDB2A4" strokeWidth="1.7" strokeLinecap="round" />
          {/* Tiny soft fish lip curve */}
          <path d="M29.2 14.6 Q32 12.8 34.8 14.6" fill="none" stroke="#99362C" strokeWidth="1.05" strokeLinecap="round" />
          {/* Symmetrical white-ringed salmon eyes on upper outer arch */}
          <circle cx="23.0" cy="14.2" r="2.25" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.2" />
          <circle cx="41.0" cy="14.2" r="2.25" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.2" />
          <circle cx="23.2" cy="14.2" r="1.25" fill="#1E1B18" />
          <circle cx="40.8" cy="14.2" r="1.25" fill="#1E1B18" />
          <circle cx="22.7" cy="13.6" r="0.45" fill="#FFFFFF" />
          <circle cx="40.3" cy="13.6" r="0.45" fill="#FFFFFF" />
        </g>
      )}
      {profile.hairStyle === 'andrei-godzilla-hood' && (
        <g>
          {/* Top jagged icy-blue Godzilla dorsal plate */}
          <path d="M27.8 9.2 L29.6 4.4 L31 5.6 L32 1.2 L33 5.6 L34.4 4.4 L36.2 9.2 Z" fill="#C8E7FA" stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M32 2.6 L33.2 8.2 L32 8.2 Z" fill="#EFF8FF" />
          {/* Charcoal-slate kaiju hood crown */}
          <path d="M12.2 27.2 A19.8 18.8 0 0 1 51.8 27.2 Q45.8 19.6 32 19.6 Q18.2 19.6 12.2 27.2 Z" fill="#4B5558" stroke="#2B1B12" strokeWidth="2" strokeLinejoin="round" />
          {/* Mini front forehead dorsal plate */}
          <path d="M30.5 11.4 L32 6.8 L33.5 11.4 Z" fill="#C8E7FA" stroke="#2B1B12" strokeWidth="1.05" strokeLinejoin="round" />
          {/* Subtle scale arcs on hood sides */}
          <path d="M15.8 19.5 Q17.2 21.4 18.8 19.5 M45.2 19.5 Q46.8 21.4 48.2 19.5" fill="none" stroke="#3A4346" strokeWidth="1" strokeLinecap="round" />
          {/* Raised bumpy kaiju snout & 2 dark nostrils */}
          <path d="M24.2 16.6 C26.6 12.2, 37.4 12.2, 39.8 16.6 Q32 18.2 24.2 16.6 Z" fill="#5A666A" stroke="#2B1B12" strokeWidth="1.25" strokeLinejoin="round" />
          <circle cx="29.4" cy="15.2" r="0.95" fill="#1E2426" />
          <circle cx="34.6" cy="15.2" r="0.95" fill="#1E2426" />
          {/* Fierce angled brows + dark eyes with white glints */}
          <circle cx="23.2" cy="14.5" r="2.05" fill="#1E2426" stroke="#2B1B12" strokeWidth="0.95" />
          <circle cx="40.8" cy="14.5" r="2.05" fill="#1E2426" stroke="#2B1B12" strokeWidth="0.95" />
          <circle cx="22.5" cy="13.8" r="0.7" fill="#FFFFFF" />
          <circle cx="40.1" cy="13.8" r="0.7" fill="#FFFFFF" />
          <path d="M20.4 11.6 L26 13.8 M43.6 11.6 L38 13.8" stroke="#2B1B12" strokeWidth="1.5" strokeLinecap="round" />
          {/* Crisp jagged white upper kaiju teeth along hood forehead opening */}
          <polygon points="18.2,21.2 20.6,24.6 23,20.2 25.8,23.6 28.6,19.8 32,23.2 35.4,19.8 38.2,23.6 41,20.2 43.4,24.6 45.8,21.2 44.8,19.4 19.2,19.4" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.95" strokeLinejoin="round" />
        </g>
      )}

      {profile.hairStyle === 'mikee-christmas-yoga' && (
        <>
          <path
            d="M14 22 C14 9, 25 3, 37 6 C47 8, 52 17, 51 25 L46 23 Q42 15 34 15 L14 22 Z"
            fill="#DC2626"
            stroke="#2B1B12"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M13 21 Q19 16 26 19 Q32 15 38 19 Q45 16 50 21 Q51 25 46 25 Q39 22 32 23.5 Q25 22 18 25 Q12 25 13 21 Z"
            fill="#FFFFFF"
            stroke="#2B1B12"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="51.5" cy="26.5" r="4" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.8" />
        </>
      )}

      {/* Blonde front highlights for Bela */}
      {profile.hairStyle === 'blonde-ponytail' && (
        <>
          <path d="M25 16 Q18 22 18 33 Q22 29 27 20 Z" fill="#E5CA8E" stroke="#2B1B12" strokeWidth="1.3" />
          <path d="M39 16 Q46 22 46 33 Q42 29 37 20 Z" fill="#E5CA8E" stroke="#2B1B12" strokeWidth="1.3" />
        </>
      )}

      {profile.hairStyle === 'lans-uchiha-hyuga-hair' && (
        <g>
          {/* Dark charcoal cloth Konoha ninja headband + curved silver metal forehead plate & leaf swirl */}
          <path
            d="M14.2 22.2 Q32 17.8 49.8 22.2 L49.6 16.4 Q32 12.2 14.4 16.4 Z"
            fill="#2D323B"
            stroke="#181A20"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M21.4 20.1 Q32 17.8 42.6 20.1 L42.3 14.6 Q32 12.4 21.7 14.6 Z"
            fill="#CBD5E1"
            stroke="#181A20"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <path d="M23 15.6 Q32 13.8 41 15.6" fill="none" stroke="#F8FAFC" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
          {/* Metal corner rivets */}
          <circle cx="23.4" cy="16" r="0.65" fill="#475569" />
          <circle cx="23.4" cy="18.6" r="0.65" fill="#475569" />
          <circle cx="40.6" cy="16" r="0.65" fill="#475569" />
          <circle cx="40.6" cy="18.6" r="0.65" fill="#475569" />
          {/* Konoha Hidden Leaf swirl emblem */}
          <path
            d="M34.8 18.2 L32.2 18.2 C30.4 18.2, 29.6 16.5, 30.8 15.4 C32 14.4, 34 15.2, 33.7 16.7 C33.5 17.5, 32.4 17.6, 32.1 17 C31.8 16.5, 32.3 16, 32.8 16.2"
            fill="none"
            stroke="#334155"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M30 16.2 L28.4 17.5 L30.2 17.6" fill="none" stroke="#334155" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {/* Eyes */}
      {hugged ? (
        <>
          <path d="M21.5 31 Q24.5 27.5 27.5 31" fill="none" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M36.5 31 Q39.5 27.5 42.5 31" fill="none" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="19.5" cy="34.5" rx="3.4" ry="2" fill="#E83663" opacity="0.45" />
          <ellipse cx="44.5" cy="34.5" rx="3.4" ry="2" fill="#E83663" opacity="0.45" />
          <path d="M28 35 Q32 39 36 35" fill="none" stroke="#2B1B12" strokeWidth="2.2" strokeLinecap="round" />
        </>
      ) : profile.outfitStyle === 'race-disappointed' ? (
        <>
          {/* Disappointed fan meme face: thick furrowed brows, heavy-lidded unimpressed eyes & frown */}
          <ellipse cx="19.5" cy="34.5" rx="3" ry="1.7" fill="#E8796A" opacity="0.38" />
          <ellipse cx="44.5" cy="34.5" rx="3" ry="1.7" fill="#E8796A" opacity="0.38" />
          <path d="M21 26.2 L28.2 28.4 M43 26.2 L35.8 28.4" fill="none" stroke="#2B1B12" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="24.5" cy="31" r="2.7" fill="#2B1B12" />
          <circle cx="39.5" cy="31" r="2.7" fill="#2B1B12" />
          <circle cx="25.4" cy="30.2" r="0.95" fill="#FFFFFF" />
          <circle cx="40.4" cy="30.2" r="0.95" fill="#FFFFFF" />
          <rect x="21.4" y="27.8" width="6.2" height="2" fill={profile.skin} />
          <rect x="36.4" y="27.8" width="6.2" height="2" fill={profile.skin} />
          <line x1="21.6" y1="29.7" x2="27.4" y2="30" stroke="#2B1B12" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="42.4" y1="29.7" x2="36.6" y2="30" stroke="#2B1B12" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M28.8 36.8 Q32 34.4 35.2 36.8" fill="none" stroke="#2B1B12" strokeWidth="1.85" strokeLinecap="round" />
        </>
      ) : profile.outfitStyle === 'lans-uchiha-hyuga' ? (
        <>
          {/* Soft blush */}
          <ellipse cx="19.5" cy="34.5" rx="3" ry="1.7" fill="#FF7680" opacity="0.38" />
          <ellipse cx="44.5" cy="34.5" rx="3" ry="1.7" fill="#FF7680" opacity="0.38" />
          {/* Viewer's Left Eye: Crimson Sharingan (red iris, inner ring, pupil & 3 tomoe) */}
          <circle cx="24.5" cy="30.5" r="3.2" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.35" />
          <circle cx="24.5" cy="30.5" r="1.95" fill="none" stroke="#1F120E" strokeWidth="0.55" opacity="0.85" />
          <circle cx="24.5" cy="30.5" r="0.95" fill="#180D0B" />
          <circle cx="24.5" cy="28.55" r="0.55" fill="#180D0B" />
          <circle cx="22.85" cy="31.5" r="0.55" fill="#180D0B" />
          <circle cx="26.15" cy="31.5" r="0.55" fill="#180D0B" />
          <circle cx="25.6" cy="29.3" r="0.85" fill="#FFFFFF" />
          <path d="M20.6 28.4 Q24.5 26.2 28.2 28.4" fill="none" stroke="#2B1B12" strokeWidth="1.4" strokeLinecap="round" />
          {/* Viewer's Right Eye: Pale Lavender-Pearl Byakugan (no dark pupil) */}
          <circle cx="39.5" cy="30.5" r="3.2" fill="#EDE9F7" stroke="#2B1B12" strokeWidth="1.35" />
          <circle cx="39.5" cy="30.5" r="2.1" fill="none" stroke="#A79BC6" strokeWidth="0.85" />
          <circle cx="39.5" cy="30.5" r="1.15" fill="#F8F7FC" />
          <circle cx="40.6" cy="29.3" r="0.9" fill="#FFFFFF" />
          <path d="M35.8 28.4 Q39.5 26.2 43.4 28.4" fill="none" stroke="#2B1B12" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M29.4 35.6 Q32 37.6 34.6 35.6" fill="none" stroke="#2B1B12" strokeWidth="1.85" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="24.5" cy="30.5" r="2.9" fill="#23160E" />
          <circle cx="39.5" cy="30.5" r="2.9" fill="#23160E" />
          <circle cx="25.5" cy="29.4" r="1.05" fill="#FFFFFF" />
          <circle cx="40.5" cy="29.4" r="1.05" fill="#FFFFFF" />
          <path d="M29 35.5 Q32 38 35 35.5" fill="none" stroke="#2B1B12" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {showPrimoMustache && (
        <path
          d="M27.6 34.1 Q29.8 32.7 32 33.7 Q34.2 32.7 36.4 34.1"
          fill="none"
          stroke="#2B1B12"
          strokeWidth="1.45"
          strokeLinecap="round"
        />
      )}

      {/* Eyeglasses for Race Coffee skin */}
      {(profile.outfitStyle === 'race-glasses-coffee' ||
        profile.hairStyle === 'daniela-ponytail-glasses') && (
        <g>
          <rect x="19" y="26.8" width="10.8" height="7.4" rx="2.6" fill="#FFFFFF" fillOpacity="0.18" stroke="#1F2937" strokeWidth="1.5" />
          <rect x="34.2" y="26.8" width="10.8" height="7.4" rx="2.6" fill="#FFFFFF" fillOpacity="0.18" stroke="#1F2937" strokeWidth="1.5" />
          <line x1="29.8" y1="30" x2="34.2" y2="30" stroke="#1F2937" strokeWidth="1.5" />
          <line x1="15.5" y1="29.2" x2="19" y2="29.2" stroke="#1F2937" strokeWidth="1.3" />
          <line x1="45" y1="29.2" x2="48.5" y2="29.2" stroke="#1F2937" strokeWidth="1.3" />
        </g>
      )}

      {/* Black contoured sleep eye mask for Sleepy Lorelaine */}
      {profile.outfitStyle === 'lorelaine-sleepy' && (
        <g>
          <line x1="15" y1="29.5" x2="49" y2="29.5" stroke="#18181B" strokeWidth="2.2" />
          <path
            d="M17.5 27.5 Q24.5 24.5 32 27.2 Q39.5 24.5 46.5 27.5 Q47.2 33.5 41 34.8 Q35.5 35.2 32 32.5 Q28.5 35.2 23 34.8 Q16.8 33.5 17.5 27.5 Z"
            fill="#18181B"
            stroke="#09090B"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M21 29.2 Q24.5 27.8 28 29.2 M36 29.2 Q39.5 27.8 43 29.2" fill="none" stroke="#52525B" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      )}

      {/* Ring border */}
      {!frameless && (
        <circle
          cx="32"
          cy="32"
          r="30"
          fill="none"
          stroke={isGehleeGold ? (hugged ? '#F59E0B' : '#D97706') : hugged ? '#E83663' : '#2B1B12'}
          strokeWidth={isGehleeGold ? (hugged ? '4' : '3.6') : '3.2'}
        />
      )}
    </svg>
  );
  },
  (prev, next) =>
    prev.hugged === next.hugged &&
    prev.goldOutline === next.goldOutline &&
    prev.frameless === next.frameless &&
    prev.className === next.className &&
    (prev.profile === next.profile ||
      (prev.profile.id === next.profile.id &&
        prev.profile.hairStyle === next.profile.hairStyle &&
        prev.profile.outfitStyle === next.profile.outfitStyle &&
        prev.profile.hair === next.profile.hair &&
        prev.profile.primary === next.profile.primary &&
        prev.profile.accent === next.profile.accent &&
        prev.profile.skin === next.profile.skin)),
);

export const JeoPortrait = memo(function JeoPortrait({
  alert = false,
  skinId,
  frameless = false,
  className = 'w-9 h-9',
}: {
  alert?: boolean;
  skinId?: string;
  frameless?: boolean;
  className?: string;
}) {
  const isIpisSkin = skinId === 'jeo-ipis';
  const isBallNight = skinId === 'jeo-ball-night';
  const isMarshmallow = skinId === 'jeo-marshmallow';
  const isDino = skinId === 'jeo-dino';
  const isBatman = skinId === 'jeo-batman';
  const isWhiteBandana = isMarshmallow || isDino;
  return (
    <svg viewBox={frameless ? '5 4 54 46' : '0 0 64 64'} className={className} aria-hidden="true">
      {!frameless && (
        <circle cx="32" cy="32" r="30" fill={alert ? '#FEE2E2' : isBallNight ? '#F8FAFC' : isBatman ? '#E2E8F0' : '#F3E5CA'} />
      )}
      {isBallNight ? (
        <>
          {/* Low ponytail at back-left + swept dark sides */}
          <ellipse cx="15" cy="38" rx="6.5" ry="5.5" transform="rotate(-18 15 38)" fill="#25211F" stroke="#2B1B12" strokeWidth="2.1" />
          {/* Crisp white tuxedo jacket + silver-grey open shirt & tiny heart pendant */}
          {!frameless && (
            <>
              <path d="M15 58 C17 47, 47 47, 49 58 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.4" />
              <polygon points="27,48 37,48 34,58 30,58" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
              <polygon points="25,48 30,57 27,57" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="1.4" />
              <polygon points="39,48 34,57 37,57" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="1.4" />
              <circle cx="32" cy="53" r="1.4" fill="#64748B" />
            </>
          )}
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
      ) : isDino ? (
        <>
          {/* Subtle dark hair wisps peeking neatly under bottom edges of yellow dino hood */}
          <path d="M18.2 31.5 Q12.8 38.2 15.8 43.2 Q20.0 42.8 22.5 39.2 Z" fill="#25211F" stroke="#2B1B12" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M45.8 31.5 Q51.2 38.2 48.2 43.2 Q44.0 42.8 41.5 39.2 Z" fill="#25211F" stroke="#2B1B12" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Yellow dino onesie torso + cream belly oval hint */}
          {!frameless && (
            <>
              <path d="M15 58 C17 47, 47 47, 49 58 Z" fill="#FEF08A" stroke="#2B1B12" strokeWidth="2.4" />
              <ellipse cx="32" cy="56" rx="7" ry="4" fill="#FFFBEB" />
            </>
          )}
          {/* Face inside hood opening */}
          <ellipse cx="32" cy="31" rx="14.5" ry="12.2" fill="#FAD3B6" stroke="#2B1B12" strokeWidth="2.1" />
          {/* Neat dark bangs tucked inside hood opening */}
          <path d="M17.8 29.8 C17.8 19.5, 24.5 17.5, 32 17.5 C39.5 17.5, 46.2 19.5, 46.2 29.8 Q41.8 23.8 37.4 25.8 L34.0 21.8 L30.0 25.8 Q23.2 23.8 17.8 29.8 Z" fill="#25211F" stroke="#2B1B12" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Top orange triangular crest spike */}
          <polygon points="28.6,10.2 32,3.0 35.4,10.2" fill="#F97316" stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
          {/* White felt teeth peeking beneath bandana rim */}
          {[22.0, 27.0, 32.0, 37.0, 42.0].map((tx) => (
            <path
              key={tx}
              d={`M${tx - 2.3} 19.8 Q${tx} 24.8 ${tx + 2.3} 19.8 Z`}
              fill="#FFFFFF"
              stroke="#2B1B12"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          ))}
          {/* Snug plump bright-yellow dino hood */}
          <path
            d="M19.2 44.8 C10.4 38.8, 9.6 22.8, 16.4 14.2 Q23.4 7.6 32.0 7.6 Q40.6 7.6 47.6 14.2 C54.4 22.8, 53.6 38.8, 44.8 44.8 Q32.0 47.8 19.2 44.8 Z M46.4 31.2 A14.4 12.2 0 1 0 17.6 31.2 A14.4 12.2 0 1 0 46.4 31.2 Z"
            fill="#FEF08A"
            fillRule="evenodd"
            stroke="#2B1B12"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* White polka-dot bandana wrapped OUTSIDE yellow hood */}
          <path d="M13.2 16.4 Q32.0 11.2 50.8 16.4 L49.9 22.2 Q32.0 17.0 14.1 22.2 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.65" strokeLinejoin="round" />
          <circle cx="18.6" cy="18.5" r="1.15" fill="#93C5FD" />
          <circle cx="23.4" cy="16.8" r="1.15" fill="#93C5FD" />
          <circle cx="40.6" cy="16.8" r="1.15" fill="#93C5FD" />
          <circle cx="45.4" cy="18.5" r="1.15" fill="#93C5FD" />
          {/* Centered blue starburst emblem */}
          <path d="M32 12.6 V14.6 M32 17.8 V19.8 M28.2 16.2 H30.2 M33.8 16.2 H35.8 M29.3 13.7 L30.6 14.9 M33.4 17.5 L34.7 18.7 M34.7 13.7 L33.4 14.9 M30.6 17.5 L29.3 18.7" stroke="#2563EB" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="32" cy="16.2" r="1.5" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.05" />
        </>
      ) : isBatman ? (
        <>
          {/* Long dark hair peeking out beneath lower sides of Batman cowl */}
          <path d="M16.5 31 Q11.5 39 14.5 45.5 Q19.5 45 22.8 40.5 Z" fill="#332622" stroke="#2B1B12" strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M47.5 31 Q52.5 39 49.5 45.5 Q44.5 45 41.2 40.5 Z" fill="#332622" stroke="#2B1B12" strokeWidth="1.75" strokeLinejoin="round" />
          {/* Slate-gray batsuit torso + yellow oval black bat emblem */}
          {!frameless && (
            <>
              <path d="M14 58 C16 46, 48 46, 50 58 Z" fill="#475569" stroke="#2B1B12" strokeWidth="2.4" />
              <ellipse cx="32" cy="53.5" rx="6.2" ry="3.6" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.2" />
              <path d="M27.4 53.5 Q29.4 51.4 30.8 53.0 L32.0 51.8 L33.2 53.0 Q34.6 51.4 36.6 53.5 Q34.4 54.4 33.4 55.6 Q32.6 54.4 32.0 55.4 Q31.4 54.4 30.6 55.6 Q29.6 54.4 27.4 53.5 Z" fill="#18181B" />
            </>
          )}
          {/* Face inside cowl opening */}
          <ellipse cx="32" cy="31.5" rx="15.5" ry="13.2" fill="#FAD3B6" stroke="#2B1B12" strokeWidth="2.2" />
          {/* Full dark charcoal Batman cowl covering eyes, brows & nose bridge w/ classic pointed center */}
          <path
            d="M16.5 36.5 C13.2 26.8 14.5 14.8 19.8 11.2 L20.0 2.0 L25.8 9.2 Q32 8.2 38.2 9.2 L44.0 2.0 L44.2 11.2 C49.5 14.8 50.8 26.8 47.5 36.5 L43.4 34.8 L42.9 31.2 L35.4 31.2 L32.0 33.4 L28.6 31.2 L21.1 31.2 L20.6 34.8 Z"
            fill="#2B303A"
            stroke="#2B1B12"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M22.5 16.5 Q27 11.2 33 10.8" fill="none" stroke="#525B6B" strokeWidth="1.6" strokeLinecap="round" />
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
          <path d="M16 25 L8 31 L14 34 Z" fill={isWhiteBandana ? '#FFFFFF' : isIpisSkin ? '#DC2626' : '#7C2332'} stroke="#2B1B12" strokeWidth="1.6" />
          <path d="M48 25 L56 31 L50 34 Z" fill={isWhiteBandana ? '#FFFFFF' : isIpisSkin ? '#DC2626' : '#7C2332'} stroke="#2B1B12" strokeWidth="1.6" />
          <circle cx="12.5" cy="30.5" r="0.9" fill={isWhiteBandana ? '#94A3B8' : isIpisSkin ? '#FFF7F7' : '#FCE7F3'} />
          <circle cx="51.5" cy="30.5" r="0.9" fill={isWhiteBandana ? '#94A3B8' : isIpisSkin ? '#FFF7F7' : '#FCE7F3'} />
          {/* Torso */}
          {!frameless && (
            <path d="M15 58 C17 47, 47 47, 49 58 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.4" />
          )}
          {/* Face */}
          <ellipse cx="32" cy="31" rx="17" ry="14.5" fill="#FAD3B6" stroke="#2B1B12" strokeWidth="2.4" />
          {isIpisSkin || isWhiteBandana ? (
            <>
              <circle cx="14.5" cy="32.5" r="1.2" fill="#2B1B12" />
              {/* Full Paisley Bandana Headwrap */}
              <path
                d="M14.5 26 C14 13, 22 8.5, 32 8.5 C42 8.5, 50 13, 49.5 26 Q32 21.5 14.5 26 Z"
                fill={isWhiteBandana ? '#FFFFFF' : '#DC2626'}
                stroke="#2B1B12"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              <circle cx="32" cy="15.5" r="2" fill="none" stroke={isWhiteBandana ? '#64748B' : '#FFF7F7'} strokeWidth="1.1" />
              <path d="M32 11.2 V13.2 M32 17.8 V19.8 M27.5 15.5 H29.5 M34.5 15.5 H36.5 M29 12.6 L30.3 13.9 M33.7 17.1 L35 18.4 M35 12.6 L33.7 13.9 M30.3 17.1 L29 18.4" stroke={isWhiteBandana ? '#64748B' : '#FFF7F7'} strokeWidth="1.1" strokeLinecap="round" />
              <circle cx="21" cy="17.5" r="1.1" fill={isWhiteBandana ? '#94A3B8' : '#FFF7F7'} />
              <circle cx="24.5" cy="13.5" r="1" fill={isWhiteBandana ? '#94A3B8' : '#FFF7F7'} />
              <circle cx="19" cy="22" r="1.1" fill={isWhiteBandana ? '#94A3B8' : '#FFF7F7'} />
              <circle cx="39.5" cy="13.5" r="1" fill={isWhiteBandana ? '#94A3B8' : '#FFF7F7'} />
              <circle cx="43" cy="17.5" r="1.1" fill={isWhiteBandana ? '#94A3B8' : '#FFF7F7'} />
              <circle cx="45" cy="22" r="1.1" fill={isWhiteBandana ? '#94A3B8' : '#FFF7F7'} />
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
      {isBatman ? (
        <>
          {/* Sharp angular white Batman eye lenses tilted inward directly on dark cowl */}
          <polygon points="21.8,26.0 29.8,29.0 28.4,30.9 22.4,29.2" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.95" strokeLinejoin="round" />
          <polygon points="42.2,26.0 34.2,29.0 35.6,30.9 41.6,29.2" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.95" strokeLinejoin="round" />
          <path d="M28.5 38.6 Q32 35.2 35.5 38.6" fill="none" stroke="#2B1B12" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="24.5" cy="31" r="2.7" fill="#1E1B18" />
          <circle cx="39.5" cy="31" r="2.7" fill="#1E1B18" />
          <path d="M21 26.5 L28 28" stroke="#2B1B12" strokeWidth="2" strokeLinecap="round" />
          <path d="M43 26.5 L36 28" stroke="#2B1B12" strokeWidth="2" strokeLinecap="round" />
          <path d={isDino ? 'M28.5 38.2 Q32 34.8 35.5 38.2' : 'M28.5 36 Q32 38.5 35.5 36'} fill="none" stroke="#2B1B12" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {!frameless && (
        <circle cx="32" cy="32" r="30" fill="none" stroke={alert ? '#DC2626' : isBallNight ? '#0F172A' : isBatman ? '#FACC15' : isDino ? '#22C55E' : isIpisSkin ? '#DC2626' : '#7C2332'} strokeWidth="3.2" />
      )}
    </svg>
  );
});

interface JeoFigureProps {
  pose?: 'mop' | 'guard' | 'bonk';
  skinId?: string;
  flipX?: boolean;
  hideMop?: boolean;
  hideLeftArm?: boolean;
  hideRightArm?: boolean;
  className?: string;
}

export function JeoFigure({
  pose = 'mop',
  skinId,
  flipX = false,
  hideMop = false,
  hideLeftArm = false,
  hideRightArm = false,
  className = 'w-24 h-28',
}: JeoFigureProps) {
  const isMop = pose === 'mop';
  const showFrown = pose !== 'mop';
  const isIpisSkin = skinId === 'jeo-ipis';
  const isBallNight = skinId === 'jeo-ball-night';
  const isMarshmallow = skinId === 'jeo-marshmallow';
  const isDino = skinId === 'jeo-dino';
  const isBatman = skinId === 'jeo-batman';
  const isWhiteBandana = isMarshmallow || isDino;
  const sleeveFill = isDino ? '#FEF08A' : isBatman ? '#475569' : '#FFFFFF';
  const gloveFill = isBatman ? '#18181B' : '#FAD3B6';
  const pantFill = isBallNight ? '#FFFFFF' : isMarshmallow ? '#F8FAFC' : isDino ? '#FDE047' : isBatman ? '#475569' : '#3E5C82';
  const shoeFill = isBallNight || isBatman ? '#1F2024' : isDino ? '#22C55E' : '#F8FAFC';

  return (
    <svg
      viewBox={isBatman ? '-2 -10 104 122' : '0 0 100 112'}
      className={className}
      role="img"
      aria-label={
        isBallNight
          ? 'Jeo wearing Jeo Ball Night white tuxedo suit'
          : isMarshmallow
            ? 'Jeo wearing puffy white Marshmallow costume'
            : isDino
              ? 'Jeo wearing yellow Dinosaur kigurumi'
              : isBatman
                ? 'Jeo wearing Batman cowl, slate-gray batsuit, yellow utility belt, scalloped cape, and holding a mop'
                : isIpisSkin
                  ? 'Jeo in full red bandana Ipis skin'
                  : 'Jeo mopping the floor in a maroon bandana and white tee'
      }
    >
      <g transform={flipX ? 'translate(90, 6) scale(-1, 1)' : 'translate(10, 6)'}>
        {isBallNight ? (
          /* Sleek low back ponytail peeking left behind neck */
          <ellipse cx="20" cy="40" rx="7" ry="6" transform="rotate(-18 20 40)" fill="#25211F" stroke="#2B1B12" strokeWidth="2.2" />
        ) : isDino ? (
          /* Neat short dark hair wisps peeking subtly under yellow dino hood edges */
          <>
            <path d="M22 30 Q15.5 38 19.5 44.5 Q24.5 44 27.5 39.5 Z" fill="#25211F" stroke="#2B1B12" strokeWidth="2.1" strokeLinejoin="round" />
            <path d="M58 30 Q64.5 38 60.5 44.5 Q55.5 44 52.5 39.5 Z" fill="#25211F" stroke="#2B1B12" strokeWidth="2.1" strokeLinejoin="round" />
          </>
        ) : isBatman ? (
          <>
            {/* Flowing scalloped black bat cape behind torso */}
            <path
              d="M25.5 48.0 L13.5 76.5 Q18.8 73.2 22.8 78.2 Q28.2 74.0 33.8 78.4 Q40.0 74.0 46.2 78.4 Q51.8 74.0 57.2 78.2 Q61.2 73.2 66.5 76.5 L54.5 48.0 Z"
              fill="#1E2026"
              stroke="#2B1B12"
              strokeWidth="2.35"
              strokeLinejoin="round"
            />
            {/* Long dark brown/black hair peeking out beneath lower sides of cowl */}
            <path d="M21 31 Q14.2 39 17.5 46.8 Q22.5 46.8 27 41.5 Z" fill="#332622" stroke="#2B1B12" strokeWidth="2.05" strokeLinejoin="round" />
            <path d="M59 31 Q65.8 39 62.5 46.8 Q57.5 46.8 53 41.5 Z" fill="#332622" stroke="#2B1B12" strokeWidth="2.05" strokeLinejoin="round" />
          </>
        ) : (
          <>
            {/* Back modern mullet hair */}
            <path
              d="M19 22 C15.5 33, 15.5 44, 19.5 51.5 Q23.5 50.5 25.5 46.5 L54.5 46.5 Q56.5 50.5 60.5 51.5 C64.5 44, 64.5 33, 61 22 Z"
              fill="#25211F"
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Bandana side tails */}
            <path d="M20 26 L10.5 34.5 L18 37.5 Z" fill={isWhiteBandana ? '#FFFFFF' : isIpisSkin ? '#DC2626' : '#7C2332'} stroke="#2B1B12" strokeWidth="2" strokeLinejoin="round" />
            <path d="M60 26 L69.5 34.5 L62 37.5 Z" fill={isWhiteBandana ? '#FFFFFF' : isIpisSkin ? '#DC2626' : '#7C2332'} stroke="#2B1B12" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="15.5" cy="33.8" r="1.1" fill={isWhiteBandana ? '#94A3B8' : isIpisSkin ? '#FFF7F7' : '#FCE7F3'} />
            <circle cx="64.5" cy="33.8" r="1.1" fill={isWhiteBandana ? '#94A3B8' : isIpisSkin ? '#FFF7F7' : '#FCE7F3'} />
          </>
        )}

        {/* Legs & Shoes */}
        <g
          className={isMop ? 'animate-chibi-leg-l' : ''}
          style={{ transformOrigin: '34.5px 72px' }}
        >
          <rect x="30" y="72" width="9" height="15" rx="4" fill={pantFill} stroke="#2B1B12" strokeWidth="2.2" />
          <ellipse cx="34.5" cy="89" rx="7" ry="4" fill={shoeFill} stroke="#2B1B12" strokeWidth="2.2" />
        </g>
        <g
          className={isMop ? 'animate-chibi-leg-r' : ''}
          style={{ transformOrigin: '45.5px 72px' }}
        >
          <rect x="41" y="72" width="9" height="15" rx="4" fill={pantFill} stroke="#2B1B12" strokeWidth="2.2" />
          <ellipse cx="45.5" cy="89" rx="7" ry="4" fill={shoeFill} stroke="#2B1B12" strokeWidth="2.2" />
        </g>

        {/* Left Arm */}
        {!hideLeftArm && (
          <g transform={hideMop ? 'translate(25, 53) rotate(14)' : 'translate(27, 53) rotate(-28)'}>
            <rect x="-4" y="0" width="8" height="13" rx="3.5" fill={sleeveFill} stroke="#2B1B12" strokeWidth="2" />
            {!isBallNight && !isMarshmallow && !isDino && !isBatman && <rect x="0.5" y="4.5" width="4" height="2.4" rx="0.8" fill="#FDE68A" stroke="#2B1B12" strokeWidth="0.9" />}
            <circle cx="0" cy="14.5" r="3.8" fill={gloveFill} stroke="#2B1B12" strokeWidth="1.8" />
          </g>
        )}

        {/* Torso */}
        {isBallNight ? (
          <>
            {/* Open White Tuxedo Blazer + Pale Silver Dress Shirt + Heart Pendant */}
            <rect x="24.5" y="48" width="31" height="26" rx="6" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.5" />
            <polygon points="34.5,48.5 45.5,48.5 42.5,68 37.5,68" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.3" />
            <polygon points="32,48.5 38.5,66 34.5,67 30,54" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="1.5" />
            <polygon points="48,48.5 41.5,66 45.5,67 50,54" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="1.5" />
            <polyline points="36.5,48.5 40,54.5 43.5,48.5" fill="none" stroke="#64748B" strokeWidth="1.1" />
            <circle cx="40" cy="54.8" r="1.4" fill="#64748B" />
            <rect x="33" y="68" width="14" height="4" rx="1.5" fill="#475569" stroke="#2B1B12" strokeWidth="1.3" />
            <rect x="38.5" y="68" width="3" height="4" fill="#CBD5E1" />
          </>
        ) : isMarshmallow ? (
          <>
            <rect x="21.5" y="43.5" width="37" height="32" rx="13" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.5" />
            <path d="M26 52 Q40 48 54 52" fill="none" stroke="#E2E8F0" strokeWidth="1.6" />
          </>
        ) : isDino ? (
          <>
            <rect x="23.5" y="47" width="33" height="28" rx="8.5" fill="#FEF08A" stroke="#2B1B12" strokeWidth="2.5" />
            <ellipse cx="40" cy="62.5" rx="9.5" ry="10" fill="#FFFBEB" />
          </>
        ) : isBatman ? (
          <>
            {/* Slate-gray batsuit torso + black trunks */}
            <rect x="25" y="48" width="30" height="26" rx="6" fill="#475569" stroke="#2B1B12" strokeWidth="2.5" />
            <path d="M25.5 68.5 L54.5 68.5 L54.5 73.5 Q40 76.2 25.5 73.5 Z" fill="#18181B" stroke="#2B1B12" strokeWidth="2" strokeLinejoin="round" />
            {/* Centered yellow oval chest emblem with black bat silhouette */}
            <ellipse cx="40" cy="56.8" rx="7.2" ry="4.2" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.5" />
            <path d="M34.2 56.8 Q36.6 54.4 38.4 56.1 L40.0 54.7 L41.6 56.1 Q43.4 54.4 45.8 56.8 Q43.1 57.9 41.8 59.3 Q40.8 57.8 40.0 59.0 Q39.2 57.8 38.2 59.3 Q36.9 57.9 34.2 56.8 Z" fill="#18181B" />
            {/* Chunky yellow utility belt with capsule pouches */}
            <rect x="25.0" y="64.8" width="30.0" height="5.2" rx="1.6" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.8" />
            <rect x="27.0" y="64.2" width="3.8" height="6.2" rx="1.1" fill="#EAB308" stroke="#2B1B12" strokeWidth="1.2" />
            <rect x="32.2" y="64.2" width="3.8" height="6.2" rx="1.1" fill="#EAB308" stroke="#2B1B12" strokeWidth="1.2" />
            <rect x="37.4" y="64.2" width="5.2" height="6.2" rx="1.1" fill="#FDE047" stroke="#2B1B12" strokeWidth="1.2" />
            <rect x="44.0" y="64.2" width="3.8" height="6.2" rx="1.1" fill="#EAB308" stroke="#2B1B12" strokeWidth="1.2" />
            <rect x="49.2" y="64.2" width="3.8" height="6.2" rx="1.1" fill="#EAB308" stroke="#2B1B12" strokeWidth="1.2" />
          </>
        ) : (
          <>
            {/* White Tee + Brown Belt & Silver Buckle */}
            <rect x="25" y="48" width="30" height="26" rx="6" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.5" />
            <rect x="25" y="68" width="30" height="5" fill="#78350F" stroke="#2B1B12" strokeWidth="1.8" />
            <rect x="38" y="68" width="4" height="5" fill="#CBD5E1" />
          </>
        )}

        {/* Wooden Mop with Blue Clip & White Mop Head */}
        {!hideMop && (
          <g transform="translate(50, 58)">
            <g className={isMop ? 'animate-jeo-mop' : ''} style={{ transformOrigin: '0px 0px' }}>
              <g transform="rotate(-18)">
                <rect x="-2.2" y="-28" width="4.4" height="56" rx="2" fill="#C88D55" stroke="#2B1B12" strokeWidth="2" />
                <rect x="-10" y="23" width="20" height="6" rx="3" fill="#3B82F6" stroke="#2B1B12" strokeWidth="2" />
                <path
                  d="M-12 28 L12 28 L15 38 Q8 41 4 37 Q0 42 -4 37 Q-9 41 -15 38 Z"
                  fill="#E0F2FE"
                  stroke="#2B1B12"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </g>
        )}

        {/* Right Arm */}
        {!hideRightArm && (
          <g transform={hideMop ? 'translate(54, 53) rotate(-14)' : 'translate(52, 53) rotate(14)'}>
            <rect x="-4" y="0" width="8" height="14" rx="3.5" fill={sleeveFill} stroke="#2B1B12" strokeWidth="2" />
            <circle cx="0" cy="15.5" r="3.8" fill={gloveFill} stroke="#2B1B12" strokeWidth="1.8" />
          </g>
        )}

        {/* Head */}
        <g transform="translate(0, -2)">
          {!isDino && !isBatman && (
            <>
              <circle cx="19" cy="31" r="4.6" fill="#FAD3B6" stroke="#2B1B12" strokeWidth="2.2" />
              <circle cx="61" cy="31" r="4.6" fill="#FAD3B6" stroke="#2B1B12" strokeWidth="2.2" />
            </>
          )}
          <ellipse cx="40" cy="30" rx="20.5" ry="16.5" fill="#FAD3B6" stroke="#2B1B12" strokeWidth="2.5" />

          {isBallNight ? (
            <>
              {/* White diamond/pearl stud earring */}
              <circle cx="17.5" cy="32.5" r="1.65" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.1" />
              {/* Sleek swept-back dark hair with loose right-side curl strand */}
              <path
                d="M19 28 C17 11, 28 3.5, 40 4 C52 3.5, 63 11, 61 28 Q56 16 45 14 Q40 17.5 35 14 Q24 16 19 28 Z"
                fill="#25211F"
                stroke="#2B1B12"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path d="M35 9 Q40 6.5 45 9" fill="none" stroke="#443D3A" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M46 13.5 Q53 18 49.5 27" fill="none" stroke="#25211F" strokeWidth="2.4" strokeLinecap="round" />
            </>
          ) : isDino ? (
            <>
              {/* Neat dark bangs tucked strictly inside yellow dino hood opening */}
              <path
                d="M21.5 29.5 C21.5 16.5, 30.0 14.0, 40.0 14.0 C50.0 14.0, 58.5 16.5, 58.5 29.5 Q53.0 22.0 47.0 24.5 L42.5 19.5 L37.5 24.5 Q28.5 22.0 21.5 29.5 Z"
                fill="#25211F"
                stroke="#2B1B12"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              {/* Top orange triangular crest spike */}
              <polygon points="35.8,6.2 40,-2.5 44.2,6.2" fill="#F97316" stroke="#2B1B12" strokeWidth="1.55" strokeLinejoin="round" />
              {/* Cute white felt teeth peeking below bandana rim */}
              {[27.5, 33.8, 40.0, 46.2, 52.5].map((tx) => (
                <path
                  key={tx}
                  d={`M${tx - 2.9} 17.5 Q${tx} 23.6 ${tx + 2.9} 17.5 Z`}
                  fill="#FFFFFF"
                  stroke="#2B1B12"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
              ))}
              {/* Snug plump bright-yellow dino hood (evenodd opening) */}
              <path
                d="M24.5 48.2 C13.8 41.0, 12.6 21.2, 21.0 10.8 Q29.5 2.8 40.0 2.8 Q50.5 2.8 59.0 10.8 C67.4 21.2, 66.2 41.0, 55.5 48.2 Q40.0 51.8 24.5 48.2 Z M57.6 31.2 A17.6 14.8 0 1 0 22.4 31.2 A17.6 14.8 0 1 0 57.6 31.2 Z"
                fill="#FEF08A"
                fillRule="evenodd"
                stroke="#2B1B12"
                strokeWidth="2.35"
                strokeLinejoin="round"
              />
              {/* White polka-dot bandana wrapped OUTSIDE the yellow dino hood */}
              <path
                d="M16.8 13.8 Q40.0 7.2 63.2 13.8 L62.2 21.2 Q40.0 14.6 17.8 21.2 Z"
                fill="#FFFFFF"
                stroke="#2B1B12"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <circle cx="23.5" cy="16.5" r="1.35" fill="#93C5FD" />
              <circle cx="29.5" cy="14.2" r="1.35" fill="#93C5FD" />
              <circle cx="50.5" cy="14.2" r="1.35" fill="#93C5FD" />
              <circle cx="56.5" cy="16.5" r="1.35" fill="#93C5FD" />
              {/* Centered blue starburst emblem */}
              <path
                d="M40 8.7 V11.3 M40 15.1 V17.7 M35.5 13.2 H38.1 M41.9 13.2 H44.5 M36.8 10.4 L38.6 12.0 M41.4 14.4 L43.2 16.0 M43.2 10.4 L41.4 12.0 M38.6 14.4 L36.8 16.0"
                stroke="#2563EB"
                strokeWidth="1.45"
                strokeLinecap="round"
              />
              <circle cx="40" cy="13.2" r="1.85" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.25" />
            </>
          ) : isBatman ? (
            <>
              {/* Full dark charcoal Batman cowl covering eyes, brows & nose bridge w/ classic pointed center */}
              <path
                d="M21.0 38.0 C17.0 26.0 18.2 11.5 25.0 7.2 L25.2 -9.2 L32.5 4.2 Q40.0 3.0 47.5 4.2 L54.8 -9.2 L55.0 7.2 C61.8 11.5 63.0 26.0 59.0 38.0 L54.2 35.8 L53.6 30.8 L44.2 30.8 L40.0 33.4 L35.8 30.8 L26.4 30.8 L25.8 35.8 Z"
                fill="#2B303A"
                stroke="#2B1B12"
                strokeWidth="2.35"
                strokeLinejoin="round"
              />
              <path d="M27.5 14.2 Q33 7.8 40 7.2" fill="none" stroke="#525B6B" strokeWidth="2.0" strokeLinecap="round" />
            </>
          ) : isIpisSkin || isWhiteBandana ? (
            <>
              <circle cx="17.5" cy="32" r="1.35" fill="#2B1B12" />
              {/* Full Paisley Bandana covering smooth upper head dome */}
              <path
                d="M19 25 C18 9, 28 3.5, 40 3.5 C52 3.5, 62 9, 61 25 Q40 20.5 19 25 Z"
                fill={isWhiteBandana ? '#FFFFFF' : '#DC2626'}
                stroke="#2B1B12"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <circle cx="40" cy="12.5" r="2.2" fill="none" stroke={isWhiteBandana ? '#64748B' : '#FFF7F7'} strokeWidth="1.25" />
              <path
                d="M40 7 V9.5 M40 15.5 V18 M34.4 12.5 H37 M43 12.5 H45.6 M36 8.8 L37.9 10.6 M42.1 14.4 L44 16.2 M44 8.8 L42.1 10.6 M37.9 14.4 L36 16.2"
                stroke={isWhiteBandana ? '#64748B' : '#FFF7F7'}
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <circle cx="26.5" cy="14.5" r="1.35" fill={isWhiteBandana ? '#94A3B8' : '#FFF7F7'} />
              <circle cx="30.5" cy="9.5" r="1.25" fill={isWhiteBandana ? '#94A3B8' : '#FFF7F7'} />
              <circle cx="24" cy="20" r="1.35" fill={isWhiteBandana ? '#94A3B8' : '#FFF7F7'} />
              <circle cx="49.5" cy="9.5" r="1.25" fill={isWhiteBandana ? '#94A3B8' : '#FFF7F7'} />
              <circle cx="53.5" cy="14.5" r="1.35" fill={isWhiteBandana ? '#94A3B8' : '#FFF7F7'} />
              <circle cx="56" cy="20" r="1.35" fill={isWhiteBandana ? '#94A3B8' : '#FFF7F7'} />
              <circle cx="33.5" cy="19" r="1.2" fill={isWhiteBandana ? '#94A3B8' : '#FFF7F7'} />
              <circle cx="46.5" cy="19" r="1.2" fill={isWhiteBandana ? '#94A3B8' : '#FFF7F7'} />
            </>
          ) : (
            <>
              {/* Smooth rounded straight dark hair crown (matches reference image, no spikes/curls) */}
              <path
                d="M19 25 C18 9, 28 3.5, 40 3.5 C52 3.5, 62 9, 61 25 Q40 18.5 19 25 Z"
                fill="#25211F"
                stroke="#2B1B12"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />

              {/* Maroon Paisley Bandana */}
              <path
                d="M19 25 Q40 17 61 25 L61 16 Q40 9 19 16 Z"
                fill="#7C2332"
                stroke="#2B1B12"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <circle cx="27" cy="17" r="1.6" fill="#FFF7F7" />
              <circle cx="40" cy="14.5" r="1.6" fill="#FFF7F7" />
              <circle cx="53" cy="17" r="1.6" fill="#FFF7F7" />
            </>
          )}

          {/* Eyes & Brows */}
          {isBatman ? (
            <>
              {/* Sharp angular white Batman eye lenses tilted slightly inward on dark cowl */}
              <polygon points="27.4,24.2 37.2,28.0 35.6,30.4 28.2,28.4" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.1" strokeLinejoin="round" />
              <polygon points="52.6,24.2 42.8,28.0 44.4,30.4 51.8,28.4" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.1" strokeLinejoin="round" />
              <path d="M34.5 38.6 Q40 34.8 45.5 38.6" fill="none" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="31" cy="30" r="3.2" fill="#1E1B18" />
              <circle cx="49" cy="30" r="3.2" fill="#1E1B18" />
              <circle cx="32" cy="28.8" r="1.1" fill="#FFFFFF" />
              <circle cx="50" cy="28.8" r="1.1" fill="#FFFFFF" />

              {showFrown || isDino ? (
                <>
                  <line x1="26" y1="22.8" x2="35" y2="25.6" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1="54" y1="22.8" x2="45" y2="25.6" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
                  <path d="M34.5 37.2 Q40 33.4 45.5 37.2" fill="none" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <path d="M26 25 Q31 23.5 35 25" fill="none" stroke="#2B1B12" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M54 25 Q49 23.5 45 25" fill="none" stroke="#2B1B12" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M36 34.5 Q40 37.5 44 34.5" fill="none" stroke="#2B1B12" strokeWidth="2.2" strokeLinecap="round" />
                </>
              )}
            </>
          )}
        </g>
      </g>
    </svg>
  );
}

interface HousemateFigureProps {
  profile: HousemateProfile;
  pose?: 'idle' | 'walk' | 'hug';
  flipX?: boolean;
  hideLeftArm?: boolean;
  hideRightArm?: boolean;
  className?: string;
}

export function HousemateFigure({
  profile,
  pose = 'idle',
  flipX = false,
  hideLeftArm = false,
  hideRightArm = false,
  className = 'w-24 h-28',
}: HousemateFigureProps) {
  const rawId = useId();
  const sayaClipId = `josephine-saya-${rawId.replace(/:/g, '')}`;
  if (profile.outfitStyle === 'shea-ako-ang-bagyo') {
    const skinTone = profile.skin || '#E2A476';
    const isHugPose = pose === 'hug';
    return (
      <svg
        viewBox="0 0 100 112"
        className={className}
        role="img"
        aria-label={`${profile.name} Ako Ang Bagyo animated typhoon skin`}
      >
        <g transform={flipX ? 'translate(90, 6) scale(-1, 1)' : 'translate(10, 6)'}>
          {/* Soft ground shadow + swirling ground cyclone ring */}
          <ellipse cx="40" cy="96" rx="18" ry="5.2" fill="#2B1B12" opacity="0.2" />
          <ellipse
            cx="40"
            cy="95.2"
            rx="16.5"
            ry="4.2"
            fill="none"
            stroke="#7DD3FC"
            strokeWidth="1.6"
            strokeDasharray="16 10"
            opacity="0.72"
          >
            <animate attributeName="stroke-dashoffset" values="0;52" dur="1.3s" repeatCount="indefinite" />
          </ellipse>

          {/* Floating animated typhoon character group */}
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 0;0 -4.2;0 0"
              dur="2.4s"
              repeatCount="indefinite"
            />

            {/* Ambient pulsing storm aura */}
            <ellipse cx="40" cy="54" rx="30" ry="32" fill="#38BDF8" opacity="0.16">
              <animate attributeName="opacity" values="0.1;0.24;0.1" dur="2.2s" repeatCount="indefinite" />
            </ellipse>

            {/* Left drifting storm cloud with animated falling raindrops */}
            <g transform="translate(8, 66)">
              <animateTransform
                attributeName="transform"
                type="translate"
                values="8 66;10.5 64;8 66"
                dur="2.8s"
                repeatCount="indefinite"
              />
              <g fill="#60A5FA">
                <ellipse cx="-3" cy="8" rx="1.1" ry="2.2">
                  <animate attributeName="cy" values="5;16" dur="1.1s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0;0.95;0" dur="1.1s" repeatCount="indefinite" />
                </ellipse>
                <ellipse cx="1.2" cy="11" rx="1.1" ry="2.2">
                  <animate attributeName="cy" values="5;16" dur="1.1s" begin="0.38s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0;0.95;0" dur="1.1s" begin="0.38s" repeatCount="indefinite" />
                </ellipse>
                <ellipse cx="5" cy="9" rx="1.1" ry="2.2">
                  <animate attributeName="cy" values="5;16" dur="1.1s" begin="0.72s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0;0.95;0" dur="1.1s" begin="0.72s" repeatCount="indefinite" />
                </ellipse>
              </g>
              <path
                d="M-6 3 C-9.2 3, -9.2 -2, -5.8 -2.5 C-5 -6.2, 0.5 -6.8, 2.5 -3.4 C6 -4.2, 8.8 -1, 7.2 2.2 C6.6 3.2, 3.8 3.2, -6 3 Z"
                fill="#C6DDF2"
                stroke="#2B1B12"
                strokeWidth="1.6"
              />
              <ellipse cx="-1" cy="-2" rx="3.2" ry="1.5" fill="#EAF4FD" />
            </g>

            {/* Right drifting storm cloud with animated falling raindrops */}
            <g transform="translate(72, 60)">
              <animateTransform
                attributeName="transform"
                type="translate"
                values="72 60;69.5 62.5;72 60"
                dur="3.1s"
                repeatCount="indefinite"
              />
              <g fill="#60A5FA">
                <ellipse cx="-2.5" cy="8" rx="1" ry="2">
                  <animate attributeName="cy" values="4.5;14.5" dur="1.05s" begin="0.2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0;0.9;0" dur="1.05s" begin="0.2s" repeatCount="indefinite" />
                </ellipse>
                <ellipse cx="2.5" cy="10" rx="1" ry="2">
                  <animate attributeName="cy" values="4.5;14.5" dur="1.05s" begin="0.65s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0;0.9;0" dur="1.05s" begin="0.65s" repeatCount="indefinite" />
                </ellipse>
              </g>
              <path
                d="M-5.2 2.6 C-8 2.6, -8 -1.8, -5 -2.2 C-4.4 -5.4, 0.5 -5.8, 2.2 -3 C5.2 -3.6, 7.6 -0.8, 6.2 2 C5.8 2.8, 3.4 2.8, -5.2 2.6 Z"
                fill="#C6DDF2"
                stroke="#2B1B12"
                strokeWidth="1.55"
              />
              <ellipse cx="-0.8" cy="-1.7" rx="2.8" ry="1.3" fill="#EAF4FD" />
            </g>

            {/* Flashing side electric lightning bolts */}
            <g strokeLinecap="round" strokeLinejoin="round" fill="none">
              <polyline points="8,19 12.5,24.5 9.5,26 13.5,32" stroke="#38BDF8" strokeWidth="3.4">
                <animate attributeName="opacity" values="0.25;0.95;0.25" dur="1.5s" repeatCount="indefinite" />
              </polyline>
              <polyline points="8,19 12.5,24.5 9.5,26 13.5,32" stroke="#FFFFFF" strokeWidth="1.5">
                <animate attributeName="opacity" values="0.4;1;0.4" dur="1.5s" repeatCount="indefinite" />
              </polyline>
              <polyline points="72,20 67.5,25.5 70.5,27 66.5,33" stroke="#38BDF8" strokeWidth="3.4">
                <animate attributeName="opacity" values="0.3;0.2;0.95;0.3" dur="1.7s" repeatCount="indefinite" />
              </polyline>
              <polyline points="72,20 67.5,25.5 70.5,27 66.5,33" stroke="#FFFFFF" strokeWidth="1.5">
                <animate attributeName="opacity" values="0.4;0.35;1;0.4" dur="1.7s" repeatCount="indefinite" />
              </polyline>
              <polyline points="67,77 63,82 66,83.5 61.5,89" stroke="#38BDF8" strokeWidth="3">
                <animate attributeName="opacity" values="0.2;0.9;0.2" dur="1.9s" begin="0.5s" repeatCount="indefinite" />
              </polyline>
              <polyline points="67,77 63,82 66,83.5 61.5,89" stroke="#FFFFFF" strokeWidth="1.35">
                <animate attributeName="opacity" values="0.35;1;0.35" dur="1.9s" begin="0.5s" repeatCount="indefinite" />
              </polyline>
            </g>

            {/* ANIMATED SPINNING TYPHOON TORNADO FUNNEL BASE (NO LEGS!) */}
            <g>
              <path
                d="M27 74.5 C28 81, 33.5 88, 39.2 94.5 Q40.5 96.2 42 94 C47.5 88, 52 81, 53 74.5 Z"
                fill="#8EAAC5"
                stroke="#2B1B12"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              {/* 5 tapering animated spinning cyclone coils */}
              <ellipse cx="40" cy="76.8" rx="13" ry="3.2" fill="#B8CFE4" stroke="#2B1B12" strokeWidth="1.6">
                <animate attributeName="cx" values="38.4;41.6;38.4" dur="0.72s" repeatCount="indefinite" />
              </ellipse>
              <ellipse cx="40" cy="80.6" rx="10.4" ry="2.8" fill="#8EAAC5" stroke="#2B1B12" strokeWidth="1.6">
                <animate attributeName="cx" values="41.5;38.5;41.5" dur="0.68s" repeatCount="indefinite" />
              </ellipse>
              <ellipse cx="40" cy="84.2" rx="8" ry="2.4" fill="#B8CFE4" stroke="#2B1B12" strokeWidth="1.55">
                <animate attributeName="cx" values="38.8;41.2;38.8" dur="0.64s" repeatCount="indefinite" />
              </ellipse>
              <ellipse cx="40" cy="87.6" rx="5.6" ry="1.9" fill="#6B88A5" stroke="#2B1B12" strokeWidth="1.5">
                <animate attributeName="cx" values="41;39;41" dur="0.6s" repeatCount="indefinite" />
              </ellipse>
              <ellipse cx="40" cy="90.6" rx="3.4" ry="1.4" fill="#8EAAC5" stroke="#2B1B12" strokeWidth="1.4">
                <animate attributeName="cx" values="39;41;39" dur="0.55s" repeatCount="indefinite" />
              </ellipse>
              {/* Animated orbiting wind swirl around tornado */}
              <path
                d="M24 85.5 Q40 91.5 56 84.5"
                fill="none"
                stroke="#EAF4FD"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.88"
              >
                <animateTransform attributeName="transform" type="translate" values="-2 0;2 0;-2 0" dur="1.1s" repeatCount="indefinite" />
              </path>
              {/* Little base cloud puff */}
              <path
                d="M24.5 91.2 C22 90.8, 22.5 87.2, 25.5 87.2 C27 84.4, 31.5 84.8, 32.5 87.6 C35.2 88, 35.2 91.2, 32 91.2 Z"
                fill="#EAF4FD"
                stroke="#2B1B12"
                strokeWidth="1.5"
              >
                <animateTransform attributeName="transform" type="translate" values="-1.5 0;1.8 -1; -1.5 0" dur="1.8s" repeatCount="indefinite" />
              </path>
            </g>

            {/* Billowing wind-blown dark back hair */}
            <path
              d="M21 24 C15.5 32, 16 41.5, 10.5 49 Q15 53.5 20.5 51 Q17.5 57 24 57.5 L56 57.5 Q62.5 57 59.5 51 Q65 53.5 69.5 49 C64 41.5, 64.5 32, 59 24 Z"
              fill="#3A2A22"
              stroke="#2B1B12"
              strokeWidth="2.2"
              strokeLinejoin="round"
            >
              <animateTransform
                attributeName="transform"
                type="rotate"
                values="-1.5 40 24;1.5 40 24;-1.5 40 24"
                dur="2.1s"
                repeatCount="indefinite"
              />
            </path>

            {/* Stormy slate-blue typhoon bell-sleeve dress */}
            <path
              d="M31 49.5 L49 49.5 C52 58, 55.5 66, 58.5 73 Q40 77.5 21.5 73 C24.5 66, 28 58, 31 49.5 Z"
              fill="#527FA8"
              stroke="#2B1B12"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M31.5 51 L24.5 71.8 L31 72.8 L35.5 51 Z" fill="#3B6287" />
            <ellipse cx="45" cy="61" rx="4.2" ry="7.8" fill="#73A0C7" opacity="0.65" />
            {/* Collar cloud trim & delicate skirt wind spirals */}
            <path d="M33.5 49.8 Q40 53.5 46.5 49.8" fill="none" stroke="#EAF4FD" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M33.5 66.5 C31 66.5, 30.2 63.8, 32.2 62.6 C34.2 61.4, 36.6 63.4, 35.6 65.4 C34.9 66.6, 33.2 66.4, 33.2 65" fill="none" stroke="#E0F2FE" strokeWidth="1.2" strokeLinecap="round" opacity="0.82" />
            <path d="M46.5 66.5 C49 66.5, 49.8 63.8, 47.8 62.6 C45.8 61.4, 43.4 63.4, 44.4 65.4 C45.1 66.6, 46.8 66.4, 46.8 65" fill="none" stroke="#E0F2FE" strokeWidth="1.2" strokeLinecap="round" opacity="0.82" />

            {/* Glowing chest lightning bolt emblem */}
            <ellipse cx="40" cy="59" rx="5.2" ry="7.2" fill="#38BDF8" opacity="0.45">
              <animate attributeName="opacity" values="0.28;0.78;0.28" dur="1.4s" repeatCount="indefinite" />
            </ellipse>
            <polygon
              points="42,52.2 36.8,59 40.4,59 38,66 43.6,58.2 40.1,58.2"
              fill="#FFFFFF"
              stroke="#38BDF8"
              strokeWidth="1.05"
              strokeLinejoin="round"
            />

            {/* Puffy scalloped storm-cloud dress hem */}
            <g fill="#C6DDF2" stroke="#2B1B12" strokeWidth="1.85">
              <circle cx="23.5" cy="72.8" r="4.5" />
              <circle cx="30" cy="74.2" r="4.3" />
              <circle cx="36.8" cy="74.8" r="4.6" />
              <circle cx="43.2" cy="74.8" r="4.6" />
              <circle cx="50" cy="74.2" r="4.3" />
              <circle cx="56.5" cy="72.8" r="4.5" />
            </g>
            <g fill="#EAF4FD">
              <circle cx="23.5" cy="72" r="2.7" />
              <circle cx="30" cy="73.4" r="2.6" />
              <circle cx="36.8" cy="74" r="2.8" />
              <circle cx="43.2" cy="74" r="2.8" />
              <circle cx="50" cy="73.4" r="2.6" />
              <circle cx="56.5" cy="72" r="2.7" />
            </g>

            {/* Left raised summoning bell-sleeve arm */}
            {!hideLeftArm && (
              <g transform={`translate(31, 54.5) rotate(${isHugPose ? 26 : 12})`}>
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  additive="sum"
                  values="-5 0 0;5 0 0;-5 0 0"
                  dur="2s"
                  repeatCount="indefinite"
                />
                <path d="M0 -3.2 Q-6.5 -4.6 -12.5 -5.8 L-12.5 5.6 Q-6 4.4 0 3.1 Z" fill="#527FA8" stroke="#2B1B12" strokeWidth="2" strokeLinejoin="round" />
                <rect x="-13.4" y="-5.8" width="3.8" height="11.4" rx="1.8" fill="#EAF4FD" stroke="#2B1B12" strokeWidth="1.8" />
                <ellipse cx="-15.4" cy="0" rx="3.2" ry="2.5" fill={skinTone} stroke="#2B1B12" strokeWidth="1.9" />
              </g>
            )}

            {/* Right raised summoning bell-sleeve arm */}
            {!hideRightArm && (
              <g transform={`translate(49, 54.5) rotate(${isHugPose ? -26 : -12})`}>
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  additive="sum"
                  values="5 0 0;-5 0 0;5 0 0"
                  dur="2s"
                  repeatCount="indefinite"
                />
                <path d="M0 -3.2 Q6.5 -4.6 12.5 -5.8 L12.5 5.6 Q6 4.4 0 3.1 Z" fill="#527FA8" stroke="#2B1B12" strokeWidth="2" strokeLinejoin="round" />
                <rect x="9.6" y="-5.8" width="3.8" height="11.4" rx="1.8" fill="#EAF4FD" stroke="#2B1B12" strokeWidth="1.8" />
                <ellipse cx="15.4" cy="0" rx="3.2" ry="2.5" fill={skinTone} stroke="#2B1B12" strokeWidth="1.9" />
              </g>
            )}

            {/* Chibi Head, Face & Wind-Blown Front Hair */}
            <circle cx="23.2" cy="34.5" r="3.1" fill={skinTone} stroke="#2B1B12" strokeWidth="2" />
            <circle cx="56.8" cy="34.5" r="3.1" fill={skinTone} stroke="#2B1B12" strokeWidth="2" />
            <ellipse cx="40" cy="33" rx="16.4" ry="14.1" fill={skinTone} stroke="#2B1B12" strokeWidth="2.2" />
            {/* Rosy blush cheeks */}
            <ellipse cx="29.6" cy="37.6" rx="3.2" ry="1.95" fill="#F08C92" opacity="0.72" />
            <ellipse cx="50.4" cy="37.6" rx="3.2" ry="1.95" fill="#F08C92" opacity="0.72" />
            {/* Sparkling chibi eyes */}
            <ellipse cx="33.2" cy="33.6" rx="2.75" ry="3.2" fill="#1E293B" />
            <circle cx="32.4" cy="32.3" r="1.05" fill="#FFFFFF" />
            <circle cx="34.1" cy="34.9" r="0.6" fill="#7DD3FC" />
            <ellipse cx="46.8" cy="33.6" rx="2.75" ry="3.2" fill="#1E293B" />
            <circle cx="46" cy="32.3" r="1.05" fill="#FFFFFF" />
            <circle cx="47.7" cy="34.9" r="0.6" fill="#7DD3FC" />
            {/* Eyebrows & sweet smile */}
            <path d="M30.5 29 Q33.2 27.2 35.8 29 M44.2 29 Q46.8 27.2 49.5 29" fill="none" stroke="#2B1B12" strokeWidth="1.65" strokeLinecap="round" />
            <path d="M36.8 38.2 Q40 41.2 43.2 38.2" fill="none" stroke="#2B1B12" strokeWidth="1.9" strokeLinecap="round" />

            {/* Swept dark storm bangs */}
            <path
              d="M23.4 33.8 C22.4 21.5, 29.4 15.5, 40 15.5 C50.6 15.5, 57.6 21.5, 56.6 33.8 Q51.5 26.8 44.5 23 Q42.5 28.8 36.5 30 Q38.5 25.5 37.5 23 Q31.5 26.8 23.4 33.8 Z"
              fill="#3A2A22"
              stroke="#2B1B12"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M31.5 20.5 Q40 17.8 48.5 20.5" fill="none" stroke="#553E33" strokeWidth="1.6" strokeLinecap="round" />

            {/* Crackling hair lightning arcs on crown temples */}
            <g strokeLinecap="round" strokeLinejoin="round" fill="none">
              <polyline points="30.5,18.5 27.2,22.8 30,24.2 26.5,28.5" stroke="#38BDF8" strokeWidth="2.8">
                <animate attributeName="opacity" values="0.3;1;0.35" dur="1.55s" repeatCount="indefinite" />
              </polyline>
              <polyline points="30.5,18.5 27.2,22.8 30,24.2 26.5,28.5" stroke="#FFFFFF" strokeWidth="1.3">
                <animate attributeName="opacity" values="0.5;1;0.5" dur="1.55s" repeatCount="indefinite" />
              </polyline>
              <polyline points="49.5,18.5 52.8,22.8 50,24.2 53.5,28.5" stroke="#38BDF8" strokeWidth="2.8">
                <animate attributeName="opacity" values="0.35;0.3;1;0.35" dur="1.75s" repeatCount="indefinite" />
              </polyline>
              <polyline points="49.5,18.5 52.8,22.8 50,24.2 53.5,28.5" stroke="#FFFFFF" strokeWidth="1.3">
                <animate attributeName="opacity" values="0.5;0.45;1;0.5" dur="1.75s" repeatCount="indefinite" />
              </polyline>
            </g>

            {/* Floating animated ring-shaped storm-cloud halo above head */}
            <g transform="translate(40, 10.5)">
              <animateTransform
                attributeName="transform"
                type="translate"
                values="40 10.5;40 8.2;40 10.5"
                dur="2.1s"
                repeatCount="indefinite"
              />
              <path
                d="M-12.5 0.5 C-16.5 -0.5, -16.2 -5.5, -10.5 -5.8 C-7.2 -8.8, -1 -8.5, 1.8 -5.8 C7.5 -8.4, 14.5 -5.8, 14.8 -1.2 C16.8 2.2, 12.2 5.5, 7.2 4.6 C3.5 6.4, -3.5 6.4, -7.2 4.6 C-12.5 5.4, -16 2.6, -12.5 0.5 Z M-7.6 -0.8 A7.6 2.3 0 1 0 7.6 -0.8 A7.6 2.3 0 1 0 -7.6 -0.8 Z"
                fill="#C6DDF2"
                fillRule="evenodd"
                stroke="#2B1B12"
                strokeWidth="1.85"
                strokeLinejoin="round"
              />
              <ellipse cx="-6.5" cy="-4.3" rx="3.6" ry="1.5" fill="#EAF4FD" />
              <ellipse cx="6.5" cy="-4" rx="3.6" ry="1.5" fill="#EAF4FD" />
              <ellipse cx="0" cy="3.5" rx="4.4" ry="1.2" fill="#EAF4FD" />
              <path d="M-16.2 -1.2 Q-18.8 -3.5 -15.8 -5.6 M16.2 -1.2 Q18.8 -3.5 15.8 -5.6" fill="none" stroke="#527FA8" strokeWidth="1.25" strokeLinecap="round" />
            </g>

            {/* Foreground animated swirling wind gust ribbons */}
            <g fill="none" strokeLinecap="round">
              <path d="M10 38 C9.5 46, 17 49.5, 24 51.5" stroke="#527FA8" strokeWidth="3.2" opacity="0.65">
                <animateTransform attributeName="transform" type="translate" values="-1.2 0;1.2 -1.2;-1.2 0" dur="1.9s" repeatCount="indefinite" />
              </path>
              <path d="M10 38 C9.5 46, 17 49.5, 24 51.5" stroke="#F0F9FF" strokeWidth="1.9">
                <animateTransform attributeName="transform" type="translate" values="-1.2 0;1.2 -1.2;-1.2 0" dur="1.9s" repeatCount="indefinite" />
              </path>
              <path d="M70 39 C70.5 47, 63 50.5, 56 52.5" stroke="#527FA8" strokeWidth="3.2" opacity="0.65">
                <animateTransform attributeName="transform" type="translate" values="1.2 0;-1.2 -1.2;1.2 0" dur="1.9s" repeatCount="indefinite" />
              </path>
              <path d="M70 39 C70.5 47, 63 50.5, 56 52.5" stroke="#F0F9FF" strokeWidth="1.9">
                <animateTransform attributeName="transform" type="translate" values="1.2 0;-1.2 -1.2;1.2 0" dur="1.9s" repeatCount="indefinite" />
              </path>
              {/* Waist sweeping storm wind ribbon */}
              <path d="M19 67.5 C32 74.5, 52 75, 65 65.5" stroke="#527FA8" strokeWidth="3.4" opacity="0.68">
                <animateTransform attributeName="transform" type="translate" values="-1.8 0;1.8 0;-1.8 0" dur="1.6s" repeatCount="indefinite" />
              </path>
              <path d="M19 67.5 C32 74.5, 52 75, 65 65.5" stroke="#F0F9FF" strokeWidth="2.05">
                <animateTransform attributeName="transform" type="translate" values="-1.8 0;1.8 0;-1.8 0" dur="1.6s" repeatCount="indefinite" />
              </path>
            </g>
          </g>
        </g>
      </svg>
    );
  }
  if (profile.outfitStyle === 'mikee-mermaid') {
    const skinTone = profile.skin || '#F9CFAF';
    return (
      <svg
        viewBox="0 0 100 112"
        className={className}
        role="img"
        aria-label={`${profile.name} Mermaid Legend Limited skin`}
      >
        <defs>
          <linearGradient id="mikeeMermaidTailGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7CEAD8" />
            <stop offset="55%" stopColor="#9BDDF6" />
            <stop offset="100%" stopColor="#C8B8F8" />
          </linearGradient>
        </defs>
        <g transform={flipX ? 'translate(90, 6) scale(-1, 1)' : 'translate(10, 6)'}>
          <ellipse cx="40" cy="96" rx="22" ry="6" fill="#5EEAD4" opacity="0.26" />
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 -1.5;0 2;0 -1.5" dur="2.2s" repeatCount="indefinite" />
            {/* Mermaid tail & forked fluke */}
            <g transform="translate(40, 61.5)">
              <path d="M-10.2 0 C-13.8 9.8, -8.5 21.5, 2.5 22.8 C10.5 22.5, 13.8 15.8, 10.2 0 Z" fill="url(#mikeeMermaidTailGrad)" stroke="#2B1B12" strokeWidth="2.1" />
              <path d="M-9.5 2.2 Q-16.5 0.5 -16.2 6.2 Q-12.2 8.6 -9.2 6.2 Z" fill="#DDD6FE" opacity="0.88" stroke="#52789A" strokeWidth="1.3" />
              <path d="M9.5 2.2 Q16.5 0.5 16.2 6.2 Q12.2 8.6 9.2 6.2 Z" fill="#DDD6FE" opacity="0.88" stroke="#52789A" strokeWidth="1.3" />
              <g transform="translate(9.6, 18.2)">
                <animateTransform attributeName="transform" type="rotate" values="-8 0 0;8 0 0;-8 0 0" dur="1.9s" repeatCount="indefinite" additive="sum" />
                <path d="M-3 2 C1 -6.5, 9.5 -11.5, 14.5 -8.5 Q11.2 -1.5 6.2 2.5 Q11.5 4.8 14.2 9.5 C7.5 11.8, 0.5 8.2, -3 2 Z" fill="#BAE6FD" stroke="#2B1B12" strokeWidth="1.85" />
              </g>
            </g>
            {/* Torso, seashell bra & pearl necklace */}
            <rect x="31.2" y="47" width="17.6" height="15.2" rx="5.2" fill={skinTone} stroke="#2B1B12" strokeWidth="2" />
            <ellipse cx="35.4" cy="53.8" rx="5.2" ry="4.2" fill="#C4B5FD" stroke="#2B1B12" strokeWidth="1.7" />
            <ellipse cx="44.6" cy="53.8" rx="5.2" ry="4.2" fill="#99F6E4" stroke="#2B1B12" strokeWidth="1.7" />
            <path d="M29.6 61.2 Q40 65.4 50.4 61.2 Q40 58.6 29.6 61.2 Z" fill="#E0F2FE" stroke="#2B1B12" strokeWidth="1.8" />
            {/* Arms + pearl cuffs */}
            <g transform="translate(30.2, 50) rotate(108)">
              <rect x="-3.1" y="-1" width="6.2" height="13.8" rx="3" fill={skinTone} stroke="#2B1B12" strokeWidth="1.9" />
              <circle cx="0" cy="10.2" r="1.4" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.8" />
            </g>
            <g transform="translate(49.8, 50) rotate(-108)">
              <rect x="-3.1" y="-1" width="6.2" height="13.8" rx="3" fill={skinTone} stroke="#2B1B12" strokeWidth="1.9" />
              <circle cx="0" cy="10.2" r="1.4" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.8" />
            </g>
            {/* Head, short hair & starfish clip */}
            <circle cx="23.5" cy="33.8" r="3" fill={skinTone} stroke="#2B1B12" strokeWidth="2" />
            <circle cx="56.5" cy="33.8" r="3" fill={skinTone} stroke="#2B1B12" strokeWidth="2" />
            <ellipse cx="40" cy="32" rx="16.5" ry="14.2" fill={skinTone} stroke="#2B1B12" strokeWidth="2.1" />
            <ellipse cx="29.8" cy="36.8" rx="3.2" ry="1.9" fill="#FF7680" opacity="0.52" />
            <ellipse cx="50.2" cy="36.8" rx="3.2" ry="1.9" fill="#FF7680" opacity="0.52" />
            <ellipse cx="33.2" cy="32.8" rx="2.9" ry="3.2" fill="#1E1B1A" />
            <circle cx="33.2" cy="33.8" r="1.7" fill="#38BDF8" />
            <circle cx="32.3" cy="31.6" r="1.05" fill="#FFFFFF" />
            <ellipse cx="46.8" cy="32.8" rx="2.9" ry="3.2" fill="#1E1B1A" />
            <circle cx="46.8" cy="33.8" r="1.7" fill="#38BDF8" />
            <circle cx="45.9" cy="31.6" r="1.05" fill="#FFFFFF" />
            <path d="M36.6 37.8 Q40 41.2 43.4 37.8" fill="none" stroke="#2B1B12" strokeWidth="1.9" strokeLinecap="round" />
            <path d="M22.4 32.6 C20.8 20, 28.5 12.6, 40 12.6 C51.5 12.6, 59.2 20, 57.6 32.6 Q53.2 24.4 46.2 21.8 Q42 25.5 37.8 24.6 Q33.2 22.8 22.4 32.6 Z" fill="#4A3125" stroke="#2B1B12" strokeWidth="2.1" />
            <polygon points="51.8,18.6 53.0,21.4 56.0,21.6 53.7,23.6 54.4,26.4 51.8,24.8 49.2,26.4 49.9,23.6 47.6,21.6 50.6,21.4" fill="#FDA4AF" stroke="#2B1B12" strokeWidth="1.15" />
            {/* Bubbles */}
            <circle cx="19" cy="70" r="2.6" fill="#E0F2FE" stroke="#5EEAD4" strokeWidth="1.1" opacity="0.85" />
            <circle cx="62" cy="64" r="2.2" fill="#E0F2FE" stroke="#5EEAD4" strokeWidth="1.1" opacity="0.85" />
          </g>
        </g>
      </svg>
    );
  }
  if (profile.outfitStyle === 'mikee-lira') {
    const skinTone = profile.skin || '#F9CFAF';
    return (
      <svg
        viewBox="0 0 100 112"
        className={className}
        role="img"
        aria-label={`${profile.name} Lira Special skin`}
      >
        <g transform={flipX ? 'translate(90, 6) scale(-1, 1)' : 'translate(10, 6)'}>
          <ellipse cx="40" cy="88" rx="21" ry="6" fill="#2B1B12" opacity="0.2" />
          {/* Sheer royal-blue cape */}
          <path d="M28.5 48.5 Q20 65 17.5 78.5 Q24.5 81.5 31 77 L49 77 Q55.5 81.5 62.5 78.5 Q60 65 51.5 48.5 Z" fill="#3B62C4" opacity="0.85" stroke="#1E3A8A" strokeWidth="1.8" />
          {/* Gown & tabard */}
          <path d="M29.8 58 Q23.5 74.5 25 84.2 Q40 87.8 55 84.2 Q56.5 74.5 50.2 58 Z" fill="#E2EAF4" stroke="#2B1B12" strokeWidth="2.1" />
          <path d="M36.8 60 L43.2 60 L45.2 81.2 L40 84.4 L34.8 81.2 Z" fill="#2D51A2" stroke="#FFFFFF" strokeWidth="1.1" />
          <rect x="30.2" y="47.2" width="19.6" height="12.2" rx="4" fill="#2D51A2" stroke="#2B1B12" strokeWidth="2" />
          <rect x="29.6" y="57.6" width="20.8" height="3.6" rx="1.3" fill="#E2EAF4" stroke="#1E3A8A" strokeWidth="1.3" />
          {/* Arms + gold cuffs */}
          <g transform="translate(28.8, 50.2) rotate(-16)">
            <rect x="-2.9" y="-0.5" width="5.8" height="13.8" rx="2.8" fill={skinTone} stroke="#2B1B12" strokeWidth="1.85" />
            <rect x="-3.2" y="7.6" width="6.4" height="4" rx="1.2" fill="#FBBF24" stroke="#92400E" strokeWidth="1.1" />
          </g>
          <g transform="translate(51.2, 50.2) rotate(16)">
            <rect x="-2.9" y="-0.5" width="5.8" height="13.8" rx="2.8" fill={skinTone} stroke="#2B1B12" strokeWidth="1.85" />
            <rect x="-3.2" y="7.6" width="6.4" height="4" rx="1.2" fill="#FBBF24" stroke="#92400E" strokeWidth="1.1" />
          </g>
          {/* Soft bridal fairytale low bun wave puffs + face + earrings + airy curtain crown + tendrils + floral vine */}
          <path d="M27.0 30.2 C18.8 30.6, 17.2 37.6, 20.6 41.2 C22.2 43.6, 26.8 42.8, 27.8 39.2 Z" fill="#4A3327" stroke="#2B1B12" strokeWidth="2" strokeLinejoin="round" />
          <path d="M53.0 30.2 C61.2 30.6, 62.8 37.6, 59.4 41.2 C57.8 43.6, 53.2 42.8, 52.2 39.2 Z" fill="#4A3327" stroke="#2B1B12" strokeWidth="2" strokeLinejoin="round" />
          <path d="M20.8 38.2 A2.8 2.8 0 0 1 22.0 34.0 M59.2 38.2 A2.8 2.8 0 0 0 58.0 34.0" fill="none" stroke="#7A5946" strokeWidth="1.1" strokeLinecap="round" />
          <ellipse cx="40" cy="32" rx="16.5" ry="14.2" fill={skinTone} stroke="#2B1B12" strokeWidth="2.1" />
          <ellipse cx="21.8" cy="39.2" rx="1.6" ry="2.5" fill="#3B82F6" stroke="#1E293B" strokeWidth="1" />
          <ellipse cx="58.2" cy="39.2" rx="1.6" ry="2.5" fill="#3B82F6" stroke="#1E293B" strokeWidth="1" />
          <ellipse cx="29.8" cy="36.8" rx="3.2" ry="1.9" fill="#FF7680" opacity="0.52" />
          <ellipse cx="50.2" cy="36.8" rx="3.2" ry="1.9" fill="#FF7680" opacity="0.52" />
          <ellipse cx="33.2" cy="32.8" rx="2.9" ry="3.2" fill="#1E1B1A" />
          <circle cx="33.2" cy="33.8" r="1.65" fill="#38BDF8" />
          <circle cx="32.3" cy="31.6" r="1.05" fill="#FFFFFF" />
          <ellipse cx="46.8" cy="32.8" rx="2.9" ry="3.2" fill="#1E1B1A" />
          <circle cx="46.8" cy="33.8" r="1.65" fill="#38BDF8" />
          <circle cx="45.9" cy="31.6" r="1.05" fill="#FFFFFF" />
          <path d="M36.6 37.8 Q40 41.2 43.4 37.8" fill="none" stroke="#2B1B12" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M22.2 33.6 C20.0 21.8, 26.8 12.6, 37.6 12.2 Q40 12.8 42.4 12.2 C53.2 12.6, 60.0 21.8, 57.8 33.6 Q54.2 26.2 49.4 22.8 Q44.2 20.6 40 21.8 Q35.8 20.6 30.6 22.8 Q25.8 26.2 22.2 33.6 Z" fill="#4A3327" stroke="#2B1B12" strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M38.6 14.8 Q31.2 15.6 26.2 23.0 M41.4 14.8 Q48.8 15.6 53.8 23.0" fill="none" stroke="#7A5946" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M40.0 12.8 Q39.8 17.6 40.0 21.2" fill="none" stroke="#332118" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M25.2 27.2 C22.4 31.8, 26.2 34.4, 24.4 38.6" fill="none" stroke="#2B1B12" strokeWidth="3.0" strokeLinecap="round" />
          <path d="M25.2 27.2 C22.4 31.8, 26.2 34.4, 24.4 38.6" fill="none" stroke="#4A3327" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M54.8 27.2 C57.6 31.8, 53.8 34.4, 55.6 38.6" fill="none" stroke="#2B1B12" strokeWidth="3.0" strokeLinecap="round" />
          <path d="M54.8 27.2 C57.6 31.8, 53.8 34.4, 55.6 38.6" fill="none" stroke="#4A3327" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M24.2 25.0 Q40 14.2 55.8 25.0" fill="none" stroke="#D97706" strokeWidth="1.3" />
          <path d="M28.2 22.4 Q29.8 20.0 32.2 20.2 Q30.2 22.4 28.2 22.4 Z" fill="#F59E0B" stroke="#92400E" strokeWidth="0.6" />
          <path d="M51.8 22.4 Q50.2 20.0 47.8 20.2 Q49.8 22.4 51.8 22.4 Z" fill="#F59E0B" stroke="#92400E" strokeWidth="0.6" />
          {[[25.4, 24.4], [32.2, 19.8], [40, 17.4], [47.8, 19.8], [54.6, 24.4]].map(([bx, by], idx) => (
            <circle key={idx} cx={bx} cy={by} r={bx === 40 ? 2.5 : 2.1} fill="#FCD34D" stroke="#92400E" strokeWidth="0.9" />
          ))}
        </g>
      </svg>
    );
  }
  if (profile.outfitStyle === 'lans-divine-savior') {
    const skinTone = profile.skin || '#F9D1B4';
    return (
      <svg
        viewBox="-14 -2 128 116"
        className={className}
        role="img"
        aria-label={`${profile.name} Divine Savior Legend Limited skin`}
      >
        <defs>
          <radialGradient id="dsHaloRing" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.85" />
            <stop offset="52%" stopColor="#FDE047" stopOpacity="0.38" />
            <stop offset="78%" stopColor="#7DD3FC" stopOpacity="0.30" />
            <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="dsCrystalGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.88" />
            <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="dsGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#F2BC45" />
            <stop offset="100%" stopColor="#B87B1E" />
          </linearGradient>
          <linearGradient id="dsHairGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F5D89A" />
            <stop offset="55%" stopColor="#E6B86A" />
            <stop offset="100%" stopColor="#B8843B" />
          </linearGradient>
          <linearGradient id="dsDressGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFDF8" />
            <stop offset="70%" stopColor="#F6F1E6" />
            <stop offset="100%" stopColor="#DDD5C5" />
          </linearGradient>
          <linearGradient id="dsWingWhite" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#DCE7F4" />
            <stop offset="50%" stopColor="#F8FBFF" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
          <linearGradient id="dsGemGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="45%" stopColor="#56C8FA" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </defs>
        <g transform={flipX ? 'translate(90, 8) scale(-1, 1)' : 'translate(10, 8)'}>
          {/* Celestial golden-amber & sky-blue ground halo ring */}
          <ellipse cx="40" cy="88.5" rx="34" ry="12.5" fill="url(#dsHaloRing)" />
          <ellipse cx="40" cy="88.0" rx="15" ry="4.5" fill="#784818" opacity="0.16" />
          <ellipse cx="40" cy="88.5" rx="25" ry="8.4" fill="none" stroke="#F5B942" strokeWidth="2.2" opacity="0.88" />
          <ellipse cx="40" cy="88.3" rx="22" ry="7.0" fill="none" stroke="#FFFBEB" strokeWidth="1.0" opacity="0.92" />

          {/* Symmetrical Layered Gold & White Angel Wings */}
          {([-1, 1] as const).map((dir) => (
            <g key={dir} transform={`translate(${40 + dir * 5.5}, 51) scale(${dir}, 1)`}>
              {/* Outer snowy-white angel feathers */}
              <path d="M2 7.5 Q12 8.5 20.4 11.4 Q14.5 13.4 6 11.5 Z" fill="url(#dsWingWhite)" stroke="#2B1B12" strokeWidth="1.65" strokeLinejoin="round" />
              <path d="M4 5.5 Q16 4.5 26.8 5.8 Q20.5 9.2 11 9.5 Z" fill="url(#dsWingWhite)" stroke="#2B1B12" strokeWidth="1.65" strokeLinejoin="round" />
              <path d="M5 3 Q19 0 32.5 -1.6 Q25.5 3.5 14 6 Z" fill="url(#dsWingWhite)" stroke="#2B1B12" strokeWidth="1.65" strokeLinejoin="round" />
              <path d="M6 0 Q21 -6 36.8 -10.8 Q29.5 -3.5 16 2 Z" fill="url(#dsWingWhite)" stroke="#2B1B12" strokeWidth="1.65" strokeLinejoin="round" />
              <path d="M5 -3 Q21 -12 39.2 -21 Q33.5 -11 18 -3 Z" fill="url(#dsWingWhite)" stroke="#2B1B12" strokeWidth="1.65" strokeLinejoin="round" />
              <path d="M3 -6 Q18 -18 37.5 -31.5 Q34 -19 18 -8 Z" fill="url(#dsWingWhite)" stroke="#2B1B12" strokeWidth="1.65" strokeLinejoin="round" />
              {/* Inner curved golden feather armor */}
              <path d="M0 7.2 Q7.5 7.4 13.4 8.6 Q9.2 11.4 2.2 10.6 Z" fill="url(#dsGoldGrad)" stroke="#2B1B12" strokeWidth="1.45" strokeLinejoin="round" />
              <path d="M0.5 4.8 Q10 3.2 18.2 3.2 Q13.5 7.4 5.5 8.6 Z" fill="url(#dsGoldGrad)" stroke="#2B1B12" strokeWidth="1.45" strokeLinejoin="round" />
              <path d="M0.5 2.2 Q11.5 -1.2 22.4 -3.8 Q17.8 2.2 8.2 5.5 Z" fill="url(#dsGoldGrad)" stroke="#2B1B12" strokeWidth="1.45" strokeLinejoin="round" />
              <path d="M0 -0.5 Q12.5 -6.5 25.2 -12 Q20.8 -4.2 9.5 1.8 Z" fill="url(#dsGoldGrad)" stroke="#2B1B12" strokeWidth="1.45" strokeLinejoin="round" />
              <path d="M-1 -3.5 Q11 -12 25.5 -21.5 Q22.5 -11.5 10 -2.5 Z" fill="url(#dsGoldGrad)" stroke="#2B1B12" strokeWidth="1.45" strokeLinejoin="round" />
            </g>
          ))}

          {/* Wavy honey-blonde back hair behind shoulders */}
          <path d="M23.8 32 C19.6 42, 23.2 50.5, 21.4 59.8 Q25.2 65.2 30.2 63 L49.8 63 Q54.8 65.2 58.6 59.8 C56.8 50.5, 60.4 42, 56.2 32 Z" fill="url(#dsHairGrad)" stroke="#2B1B12" strokeWidth="2.05" strokeLinejoin="round" />

          {/* Legs + tall golden lace-up gladiator sandals */}
          {[35.5, 44.5].map((lx) => (
            <g key={lx} transform={`translate(${lx}, 72.2)`}>
              <rect x="-3.4" y="-1" width="6.8" height="15.2" rx="3.2" fill={skinTone} stroke="#2B1B12" strokeWidth="1.9" />
              <rect x="-3.7" y="9.8" width="7.4" height="4.6" rx="2" fill="url(#dsGoldGrad)" stroke="#2B1B12" strokeWidth="1.6" />
              <path d="M-2.7 2.2 L2.7 2.2 M-2.7 2.4 L2.7 6.2 M2.7 2.4 L-2.7 6.2 M-2.7 6.2 L2.7 9.4 M2.7 6.2 L-2.7 9.4" stroke="#B87B1E" strokeWidth="1.3" strokeLinecap="round" />
            </g>
          ))}

          {/* Left arm (relaxed outward) with gold bangle & wrist cuff */}
          <g transform="translate(28, 51.2) rotate(24)">
            <rect x="-2.9" y="-1.2" width="5.8" height="13.8" rx="2.8" fill={skinTone} stroke="#2B1B12" strokeWidth="1.85" />
            <rect x="-3.1" y="2.6" width="6.2" height="2.2" rx="0.9" fill="#F2BC45" stroke="#6E4511" strokeWidth="1.0" />
            <rect x="-3.15" y="8.2" width="6.3" height="3.0" rx="1.0" fill="url(#dsGoldGrad)" stroke="#6E4511" strokeWidth="1.05" />
          </g>

          {/* Ivory-white pleated short goddess dress + gold hem */}
          <path d="M31 57.4 C27.8 64.5, 26.6 70.8, 27.4 74.2 Q40 77.6 52.6 74.2 C53.4 70.8, 52.2 64.5, 49 57.4 Z" fill="url(#dsDressGrad)" stroke="#2B1B12" strokeWidth="2.05" strokeLinejoin="round" />
          <path d="M33.8 61.2 Q33 67.8 32.3 73.8 M37.8 61.2 Q37.5 67.8 37.3 74.2 M42.2 61.2 Q42.5 67.8 42.7 74.2 M46.2 61.2 Q47 67.8 47.7 73.8" fill="none" stroke="#CFC6B4" strokeWidth="1.0" strokeLinecap="round" />
          <path d="M28.2 72.8 Q40 76.0 51.8 72.8" fill="none" stroke="#F2BC45" strokeWidth="2.15" strokeLinecap="round" />

          {/* Ivory bodice, gold collar straps, gold corset waist belt & glowing blue crystal brooch */}
          <rect x="30.4" y="47.4" width="19.2" height="10.6" rx="3.8" fill="#FFFDF8" stroke="#2B1B12" strokeWidth="1.95" />
          <path d="M35.2 47.2 Q40 51.8 44.8 47.2 Z" fill={skinTone} />
          <path d="M33.2 47.6 Q36.5 51.8 40 52.2 Q43.5 51.8 46.8 47.6" fill="none" stroke="#F2BC45" strokeWidth="1.85" strokeLinecap="round" />
          <path d="M30 56.4 Q40 57.6 50 56.4 L49.5 61.2 Q44.5 61.8 40 63.4 Q35.5 61.8 30.5 61.2 Z" fill="url(#dsGoldGrad)" stroke="#2B1B12" strokeWidth="1.65" strokeLinejoin="round" />
          <path d="M35.2 57.1 L35.5 61.4 M40 57.6 L40 62.8 M44.8 57.1 L44.5 61.4" stroke="#6E4511" strokeWidth="0.85" />
          <circle cx="40" cy="52" r="4.8" fill="url(#dsCrystalGlow)" />
          <ellipse cx="40" cy="52" rx="2.7" ry="3.2" fill="#F2BC45" stroke="#2B1B12" strokeWidth="1.05" />
          <polygon points="40,49.4 41.9,52 40,54.6 38.1,52" fill="url(#dsGemGrad)" />
          <circle cx="39.4" cy="51.1" r="0.65" fill="#FFFFFF" />

          {/* Winged Golden Crystal Staff held diagonally outward on viewer's right */}
          <g transform="translate(54.5, 59.8) rotate(22)">
            <circle cx="0" cy="-30.5" r="12" fill="url(#dsCrystalGlow)" />
            <path d="M-1.45 -20.5 L1.45 -20.5 L1.1 22 L0 26.2 L-1.1 22 Z" fill="#E2E8F0" stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M-1.5 20.5 L1.5 20.5 L0 26.6 Z" fill="#F2BC45" stroke="#2B1B12" strokeWidth="1.2" strokeLinejoin="round" />
            <rect x="-2.6" y="-23" width="5.2" height="3.4" rx="1.2" fill="#FEF08A" stroke="#2B1B12" strokeWidth="1.25" />
            <path d="M-1.2 -22.2 C-7.2 -23.5, -11.8 -28.8, -11.4 -38.8 C-7.2 -35.2, -5.2 -31, -4.6 -26.5 Q-2.8 -25.2 -0.8 -24.8 Z" fill="url(#dsGoldGrad)" stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M1.2 -22.2 C7.2 -23.5, 11.8 -28.8, 11.4 -38.8 C7.2 -35.2, 5.2 -31, 4.6 -26.5 Q2.8 -25.2 0.8 -24.8 Z" fill="url(#dsGoldGrad)" stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M-3 -23.4 Q-9.5 -24.2 -13.2 -28.6 Q-8.6 -28 -4.5 -25.8 Z" fill="url(#dsGoldGrad)" stroke="#2B1B12" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M3 -23.4 Q9.5 -24.2 13.2 -28.6 Q8.6 -28 4.5 -25.8 Z" fill="url(#dsGoldGrad)" stroke="#2B1B12" strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="0,-37.2 4,-31.2 0,-24.8 -4,-31.2" fill="url(#dsGemGrad)" stroke="#2B1B12" strokeWidth="1.45" strokeLinejoin="round" />
            <polygon points="0,-35.6 -2.3,-31.2 0,-29.6 1.2,-31.8" fill="#FFFFFF" opacity="0.85" />
          </g>

          {/* Right arm holding staff */}
          <g transform="translate(51.8, 51) rotate(-25)">
            <rect x="-2.9" y="-1.2" width="5.8" height="13.8" rx="2.8" fill={skinTone} stroke="#2B1B12" strokeWidth="1.85" />
            <rect x="-3.1" y="2.6" width="6.2" height="2.2" rx="0.9" fill="#F2BC45" stroke="#6E4511" strokeWidth="1.0" />
            <rect x="-3.15" y="8.2" width="6.3" height="3.0" rx="1.0" fill="url(#dsGoldGrad)" stroke="#6E4511" strokeWidth="1.05" />
          </g>

          {/* Cute smiling chibi face */}
          <ellipse cx="40" cy="32.8" rx="15.8" ry="13.6" fill={skinTone} stroke="#2B1B12" strokeWidth="2.15" />
          <ellipse cx="30.2" cy="37.2" rx="3.1" ry="1.85" fill="#F48490" opacity="0.55" />
          <ellipse cx="49.8" cy="37.2" rx="3.1" ry="1.85" fill="#F48490" opacity="0.55" />
          <ellipse cx="33.6" cy="33.2" rx="2.55" ry="2.85" fill="#1E1612" />
          <circle cx="32.75" cy="32.0" r="1.0" fill="#FFFFFF" />
          <circle cx="34.35" cy="34.4" r="0.48" fill="#FFFFFF" />
          <ellipse cx="46.4" cy="33.2" rx="2.55" ry="2.85" fill="#1E1612" />
          <circle cx="45.55" cy="32.0" r="1.0" fill="#FFFFFF" />
          <circle cx="47.15" cy="34.4" r="0.48" fill="#FFFFFF" />
          <path d="M31.2 28.6 Q33.6 27.6 36 28.6 M44 28.6 Q46.4 27.6 48.8 28.6" fill="none" stroke="#B8843B" strokeWidth="1.25" strokeLinecap="round" />
          <path d="M37.2 37.8 Q40 40.4 42.8 37.8" fill="none" stroke="#2B1B12" strokeWidth="1.85" strokeLinecap="round" />

          {/* Flowing wavy honey-blonde crown + braided gold circlet */}
          <path d="M40 15.8 C28 15.6, 21.8 22.8, 22.8 34.2 C23.2 41.2, 21.2 46.8, 23.8 53.5 Q26.8 51.2 27.2 46.2 C25.2 40.2, 25 32, 28.8 27.2 Q34.5 22.8 40 24.4 Q45.5 22.8 51.2 27.2 C55 32, 54.8 40.2, 52.8 46.2 Q53.2 51.2 56.2 53.5 C58.8 46.8, 56.8 41.2, 57.2 34.2 C58.2 22.8, 52 15.6, 40 15.8 Z" fill="url(#dsHairGrad)" stroke="#2B1B12" strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M38 18.2 Q30.5 19 26.2 26.8 M42 18.2 Q49.5 19 53.8 26.8" fill="none" stroke="#F5D89A" strokeWidth="1.45" strokeLinecap="round" />
          <path d="M24.4 26.6 Q32 22.6 40 23.8 Q48 22.6 55.6 26.6" fill="none" stroke="#2B1B12" strokeWidth="4.4" strokeLinecap="round" />
          <path d="M24.4 26.6 Q32 22.6 40 23.8 Q48 22.6 55.6 26.6" fill="none" stroke="#F2BC45" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M27.2 25.4 L29.4 24.4 M32 23.8 L34.2 23.4 M45.8 23.4 L48 23.8 M50.6 24.4 L52.8 25.4" stroke="#FEF08A" strokeWidth="1.1" strokeLinecap="round" />
          <polygon points="36.4,22.6 40,26.2 43.6,22.6 40,21.4" fill="#F2BC45" stroke="#2B1B12" strokeWidth="1.1" strokeLinejoin="round" />
          <circle cx="40" cy="23.7" r="1.35" fill="#56C8FA" />
          <circle cx="39.6" cy="23.3" r="0.45" fill="#FFFFFF" />

          {/* Varied-size 4-point celestial sparkles */}
          <path d="M16 18 Q16.5 20.5 19 21 Q16.5 21.5 16 24 Q15.5 21.5 13 21 Q15.5 20.5 16 18 Z" fill="#FEF08A" />
          <path d="M66 18 Q66.4 20.2 68.6 20.6 Q66.4 21 66 23.2 Q65.6 21 63.4 20.6 Q65.6 20.2 66 18 Z" fill="#FFFFFF" />
          <path d="M13 62.5 Q13.4 64.6 15.5 65 Q13.4 65.4 13 67.5 Q12.6 65.4 10.5 65 Q12.6 64.6 13 62.5 Z" fill="#BAE6FD" />
          <path d="M68.5 59 Q69 61.5 71.5 62 Q69 62.5 68.5 65 Q68 62.5 65.5 62 Q68 61.5 68.5 59 Z" fill="#FEF08A" />
        </g>
      </svg>
    );
  }
  if (profile.outfitStyle === 'eugene-salmon') {
    const skinTone = profile.skin || '#F3BA8E';
    return (
      <svg
        viewBox="0 0 100 112"
        className={className}
        role="img"
        aria-label={`${profile.name} Salmon Legend Limited skin`}
      >
        <defs>
          <linearGradient id="eugeneSalmonTailGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F27D6B" />
            <stop offset="65%" stopColor="#F79381" />
            <stop offset="100%" stopColor="#FDE6D8" />
          </linearGradient>
        </defs>
        <g transform={flipX ? 'translate(90, 8) scale(-1, 1)' : 'translate(10, 8)'}>
          {/* Animated ocean-coral ripple ring */}
          <ellipse cx="40" cy="92" rx="22" ry="6" fill="#38BDF8" opacity="0.24">
            <animate attributeName="rx" values="19;25;19" dur="2.2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.28;0.12;0.28" dur="2.2s" repeatCount="indefinite" />
          </ellipse>
          <g>
            <animateTransform attributeName="transform" type="translate" values="0,0;0,-3.2;0,0" dur="2.0s" repeatCount="indefinite" />
            {/* Animated forked salmon caudal tail fin ("buntot") — outer translate, inner rotate */}
            <g transform="translate(57, 79)">
              <g>
                <animateTransform attributeName="transform" type="rotate" values="-118 0 0;-98 0 0;-118 0 0" dur="1.3s" repeatCount="indefinite" />
                <path d="M-3.5 0 Q-8 7.5 -11.5 13.5 Q-2.5 8.5 0 6.2 Q2.5 8.5 11.5 13.5 Q8 7.5 3.5 0 Z" fill="url(#eugeneSalmonTailGrad)" stroke="#2B1B12" strokeWidth="2" strokeLinejoin="round" />
                <path d="M-1.8 2 Q-5.5 7.5 -8.5 11 M0 2.5 L0 5.6 M1.8 2 Q5.5 7.5 8.5 11" fill="none" stroke="#B44134" strokeWidth="1.05" strokeLinecap="round" />
              </g>
            </g>
            {/* Sculpted tapering salmon fish body & tail with closed plush rounded shoulders */}
            <path d="M27.2 49.5 Q40 45.8 52.8 49.5 L52.8 56 C53.2 61.5, 51.0 65.0, 48.0 67.5 Q54 74 58 81.2 Q56.5 83.8 52 84.5 C32 86, 22.5 73, 27 56 Z" fill="#F27D6B" stroke="#2B1B12" strokeWidth="2.3" strokeLinejoin="round" />
            {/* Smooth cream belly panel + shimmer scale arcs */}
            <ellipse cx="40" cy="64.5" rx="10.2" ry="11.2" fill="#FCEAD7" stroke="#E89A8B" strokeWidth="1.15" />
            <path d="M29.5 76.2 A2.2 2.2 0 0 0 33.9 76.2 M36.3 79.5 A2.2 2.2 0 0 0 40.7 79.5 M43.8 79.2 A2.2 2.2 0 0 0 48.2 79.2 M49.3 76.5 A2.2 2.2 0 0 0 53.7 76.5" fill="none" stroke="#FFF8EE" strokeWidth="1.15" strokeLinecap="round" opacity="0.78" />
            {/* Flapping cute pectoral fin arms — outer translate, inner rotate */}
            <g transform="translate(28.2, 54.5)">
              <g>
                <animateTransform attributeName="transform" type="rotate" values="-10 0 0;-24 0 0;-10 0 0" dur="1.6s" repeatCount="indefinite" />
                <g transform="scale(-1, 1)">
                  <path d="M0 -2.5 Q8.5 -4.6 13.5 1.2 Q10.5 6.2 1.5 4.2 Z" fill="#E06353" stroke="#2B1B12" strokeWidth="1.9" strokeLinejoin="round" />
                  <circle cx="12.2" cy="2.2" r="2.55" fill={skinTone} stroke="#2B1B12" strokeWidth="1.55" />
                </g>
              </g>
            </g>
            <g transform="translate(51.8, 54.5)">
              <g>
                <animateTransform attributeName="transform" type="rotate" values="10 0 0;24 0 0;10 0 0" dur="1.6s" repeatCount="indefinite" />
                <path d="M0 -2.5 Q8.5 -4.6 13.5 1.2 Q10.5 6.2 1.5 4.2 Z" fill="#E06353" stroke="#2B1B12" strokeWidth="1.9" strokeLinejoin="round" />
                <circle cx="12.2" cy="2.2" r="2.55" fill={skinTone} stroke="#2B1B12" strokeWidth="1.55" />
              </g>
            </g>
            {/* Snug full rounded coral-salmon kigurumi hood (matches 4-way Canvas FRONT view) */}
            <path d="M35.8 9.0 Q38.2 -3.0 40.0 -3.0 Q41.8 -3.0 44.2 9.0 Z" fill="#E06353" stroke="#2B1B12" strokeWidth="1.9" strokeLinejoin="round" />
            <path d="M38.8 -0.4 L38.8 6.8 M41.2 -0.4 L41.2 6.8" fill="none" stroke="#99362C" strokeWidth="0.95" strokeLinecap="round" />
            <path d="M26.5 49.4 C15.2 43.5 14.0 24.5 22.0 13.5 Q29.5 5.6 40.0 5.6 Q50.5 5.6 58.0 13.5 C66.0 24.5 64.8 43.5 53.5 49.4 Q40.0 52.8 26.5 49.4 Z" fill="#F27D6B" stroke="#2B1B12" strokeWidth="2.35" strokeLinejoin="round" />
            {/* Smooth cream/peach circular face cutout border */}
            <ellipse cx="40.0" cy="32.2" rx="17.5" ry="15.2" fill="#FCEAD7" stroke="#2B1B12" strokeWidth="1.55" />
            {/* Eugene cute face inside cream cutout */}
            <ellipse cx="40.0" cy="32.4" rx="14.8" ry="12.6" fill={skinTone} stroke="#2B1B12" strokeWidth="2.05" />
            <ellipse cx="29.8" cy="36.6" rx="3.2" ry="1.9" fill="#FF7680" opacity="0.5" />
            <ellipse cx="50.2" cy="36.6" rx="3.2" ry="1.9" fill="#FF7680" opacity="0.5" />
            <ellipse cx="33.2" cy="32.5" rx="2.9" ry="3.2" fill="#1E1B1A" />
            <circle cx="32.3" cy="31.3" r="1.05" fill="#FFFFFF" />
            <ellipse cx="46.8" cy="32.5" rx="2.9" ry="3.2" fill="#1E1B1A" />
            <circle cx="45.9" cy="31.3" r="1.05" fill="#FFFFFF" />
            <path d="M36.4 37.8 Q40 41.2 43.6 37.8" fill="none" stroke="#2B1B12" strokeWidth="1.95" strokeLinecap="round" />
            {/* Glossy upper-left arch highlight */}
            <path d="M25.8 19.2 Q28.2 13.2 32.8 12.0" fill="none" stroke="#FDB2A4" strokeWidth="2.1" strokeLinecap="round" />
            {/* Soft tiny fish lip curve above face opening */}
            <path d="M36.2 13.4 Q40.0 11.4 43.8 13.4" fill="none" stroke="#99362C" strokeWidth="1.15" strokeLinecap="round" />
            {/* Two symmetrical white-ringed salmon eyes on upper outer arch */}
            <circle cx="29.4" cy="13.6" r="2.75" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.4" />
            <circle cx="29.6" cy="13.6" r="1.5" fill="#1E1B18" />
            <circle cx="29.0" cy="12.9" r="0.58" fill="#FFFFFF" />
            <circle cx="50.6" cy="13.6" r="2.75" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.4" />
            <circle cx="50.4" cy="13.6" r="1.5" fill="#1E1B18" />
            <circle cx="49.8" cy="12.9" r="0.58" fill="#FFFFFF" />
          </g>
          {/* Animated rising bubbles */}
          <circle cx="12" cy="70" r="2.8" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1.1">
            <animate attributeName="cy" values="76;46;76" dur="2.8s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.2;0.9;0.2" dur="2.8s" repeatCount="indefinite" />
          </circle>
          <circle cx="69" cy="56" r="2.2" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1">
            <animate attributeName="cy" values="66;38;66" dur="2.4s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.25;0.95;0.25" dur="2.4s" repeatCount="indefinite" />
          </circle>
        </g>
      </svg>
    );
  }
  if (profile.outfitStyle === 'raheel-hee-heel') {
    const skinTone = profile.skin || '#F1BE98';
    const isWalkPose = pose === 'walk';
    const isHugPose = pose === 'hug';
    return (
      <svg
        viewBox="0 0 100 112"
        className={className}
        role="img"
        aria-label={`${profile.name} Ra Hee Heel King of Pop skin`}
      >
        <g transform={flipX ? 'translate(90, 6) scale(-1, 1)' : 'translate(10, 6)'}>
          <ellipse cx="40" cy="96" rx="18" ry="5.2" fill="#2B1B12" opacity="0.2" />
          <g className={isWalkPose ? 'animate-chibi-walk-bob' : ''}>
            {/* Legs: cropped black pants + white crew socks + glossy black loafers */}
            <g transform="translate(33.2, 71)">
              <rect x="-4.8" y="0" width="9.6" height="13.5" rx="2.4" fill="#222327" stroke="#2B1B12" strokeWidth="2.1" />
              <rect x="-3.5" y="12.6" width="7" height="4.6" rx="1.2" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.7" />
              <ellipse cx="-0.6" cy="18.5" rx="5.5" ry="3.3" fill="#18191D" stroke="#2B1B12" strokeWidth="2" />
              <ellipse cx="-1.4" cy="17.5" rx="2.2" ry="0.9" fill="#E2E8F0" opacity="0.45" />
            </g>
            <g transform="translate(46.8, 71)">
              <rect x="-4.8" y="0" width="9.6" height="13.5" rx="2.4" fill="#222327" stroke="#2B1B12" strokeWidth="2.1" />
              <rect x="-3.5" y="12.6" width="7" height="4.6" rx="1.2" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.7" />
              <ellipse cx="0.6" cy="18.5" rx="5.5" ry="3.3" fill="#18191D" stroke="#2B1B12" strokeWidth="2" />
              <ellipse cx="1.4" cy="17.5" rx="2.2" ry="0.9" fill="#E2E8F0" opacity="0.45" />
            </g>

            {/* Back curly nape hair */}
            <path
              d="M20.5 25 C17.5 32, 18.5 41.5, 22 46.8 Q25.5 51 31 49.5 L49 49.5 Q54.5 51 58 46.8 C61.5 41.5, 62.5 32, 59.5 25 Z"
              fill="#282527"
              stroke="#2B1B12"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />

            {/* Waist, belt & metallic silver buckle */}
            <rect x="28.2" y="67" width="23.6" height="8.5" rx="2.5" fill="#222327" stroke="#2B1B12" strokeWidth="2.1" />
            <rect x="29" y="67.8" width="22" height="2.8" fill="#111216" />
            <rect x="37.4" y="67.4" width="5.2" height="3.5" rx="0.7" fill="#E5E7EB" stroke="#2B1B12" strokeWidth="1.25" />

            {/* White V-neck tee center */}
            <rect x="32" y="49.5" width="16" height="19.5" rx="3.4" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="2" />
            <polygon points="35.6,49.2 40,55.2 44.4,49.2" fill={skinTone} stroke="#2B1B12" strokeWidth="1.8" strokeLinejoin="round" />

            {/* Open sparkling black sequin jacket panels */}
            <path d="M27.8 49.5 L35.6 49.5 L37.8 58 L36.2 70.2 L27.4 69.8 Z" fill="#26272B" stroke="#2B1B12" strokeWidth="2.1" strokeLinejoin="round" />
            <path d="M52.2 49.5 L44.4 49.5 L42.2 58 L43.8 70.2 L52.6 69.8 Z" fill="#26272B" stroke="#2B1B12" strokeWidth="2.1" strokeLinejoin="round" />
            <path d="M34.6 50.5 L36.5 58 M45.4 50.5 L43.5 58" stroke="#94A3B8" strokeWidth="1.3" strokeLinecap="round" />

            {/* Left & Right Sequin Jacket Sleeves (white/silver armband + white sparkling glove on character's right arm = viewer's left!) */}
            {!hideLeftArm && (
              <g transform={`translate(26.6, 53.2) rotate(${isHugPose ? 52 : 24})`}>
                <ellipse cx="0" cy="15.4" rx="3.6" ry="3.2" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.95" />
                <rect x="-3.4" y="12.7" width="6.8" height="2.0" rx="0.9" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.9" />
                <circle cx="-1.2" cy="15.6" r="0.8" fill="#BAE6FD" />
                <circle cx="1.4" cy="15.2" r="0.85" fill="#E2E8F0" />
                <rect x="-3.9" y="-1.5" width="7.8" height="15.8" rx="3.2" fill="#26272B" stroke="#2B1B12" strokeWidth="2" />
                <rect x="-3.7" y="4.5" width="7.4" height="3.3" fill="#E5E7EB" stroke="#2B1B12" strokeWidth="1.25" />
                <circle cx="-1.2" cy="1.8" r="0.85" fill="#FFFFFF" />
                <circle cx="1.6" cy="10.4" r="0.85" fill="#F1F5F9" />
              </g>
            )}
            {!hideRightArm && (
              <g transform={`translate(53.4, 53.2) rotate(${isHugPose ? -52 : -24})`}>
                <ellipse cx="0" cy="15.4" rx="3.3" ry="3" fill={skinTone} stroke="#2B1B12" strokeWidth="1.95" />
                <rect x="-3.9" y="-1.5" width="7.8" height="15.8" rx="3.2" fill="#26272B" stroke="#2B1B12" strokeWidth="2" />
                <circle cx="-1.3" cy="3.2" r="0.85" fill="#FFFFFF" />
                <circle cx="1.5" cy="8.4" r="0.85" fill="#E2E8F0" />
                <circle cx="-1.1" cy="11.6" r="0.8" fill="#FFFFFF" />
              </g>
            )}

            {/* Animated twinkling sequin sparkles on jacket */}
            <g fill="#F8FAFC">
              <circle cx="30.8" cy="53.5" r="0.9">
                <animate attributeName="opacity" values="0.3;1;0.3" dur="1.5s" repeatCount="indefinite" />
              </circle>
              <circle cx="34.2" cy="61.5" r="0.85">
                <animate attributeName="opacity" values="1;0.25;1" dur="1.7s" repeatCount="indefinite" />
              </circle>
              <circle cx="30.5" cy="66.2" r="0.85" opacity="0.85" />
              <circle cx="49.2" cy="53.5" r="0.9">
                <animate attributeName="opacity" values="0.4;1;0.4" dur="1.3s" repeatCount="indefinite" />
              </circle>
              <circle cx="45.8" cy="61.5" r="0.85" opacity="0.85" />
              <circle cx="49.5" cy="66.2" r="0.9">
                <animate attributeName="opacity" values="1;0.3;1" dur="1.6s" repeatCount="indefinite" />
              </circle>
              {/* Crisp 4-point stage sparkle star */}
              <path d="M48.5 55.5 L49.2 58 L51.7 58.7 L49.2 59.4 L48.5 61.9 L47.8 59.4 L45.3 58.7 L47.8 58 Z" fill="#FFFFFF">
                <animate attributeName="opacity" values="0.15;1;0.15" dur="1.8s" repeatCount="indefinite" />
              </path>
            </g>

            {/* Head, stage makeup face & curly pop-star hair */}
            <circle cx="23.2" cy="34.8" r="3.1" fill={skinTone} stroke="#2B1B12" strokeWidth="2" />
            <circle cx="56.8" cy="34.8" r="3.1" fill={skinTone} stroke="#2B1B12" strokeWidth="2" />
            <ellipse cx="40" cy="33" rx="16.4" ry="14" fill={skinTone} stroke="#2B1B12" strokeWidth="2.2" />
            {/* Rosy blush cheeks */}
            <ellipse cx="29.6" cy="37.6" rx="3.2" ry="1.9" fill="#F08C92" opacity="0.72" />
            <ellipse cx="50.4" cy="37.6" rx="3.2" ry="1.9" fill="#F08C92" opacity="0.72" />
            {/* Stage-makeup sparkling eyes & subtle winged liner */}
            <ellipse cx="33.2" cy="33.8" rx="2.8" ry="3.1" fill="#1E1B1A" />
            <circle cx="32.3" cy="32.5" r="1.05" fill="#FFFFFF" />
            <path d="M35.8 31.4 Q33.2 30 29.8 31.5" fill="none" stroke="#2B1B12" strokeWidth="1.7" strokeLinecap="round" />
            <ellipse cx="46.8" cy="33.8" rx="2.8" ry="3.1" fill="#1E1B1A" />
            <circle cx="45.9" cy="32.5" r="1.05" fill="#FFFFFF" />
            <path d="M44.2 31.4 Q46.8 30 50.2 31.5" fill="none" stroke="#2B1B12" strokeWidth="1.7" strokeLinecap="round" />
            {/* Sculpted pop-star eyebrows & smooth smile */}
            <path d="M29.6 28.8 Q33.2 27.2 36.2 28.7 M43.8 28.7 Q46.8 27.2 50.4 28.8" fill="none" stroke="#2B1B12" strokeWidth="1.9" strokeLinecap="round" />
            <path d="M36.6 38.4 Q40 41.4 43.4 38.4" fill="none" stroke="#2B1B12" strokeWidth="1.9" strokeLinecap="round" />

            {/* Voluminous curly black pop-star hair (NO hat) */}
            <path
              d="M22.2 33.2 C19.2 27.5, 20.2 20.2, 25.4 17.2 C28.5 12.2, 35.5 11, 40 12.8 C44.5 11, 51.5 12.2, 54.6 17.2 C59.8 20.2, 60.8 27.5, 57.8 33.2 Q54.4 27.8 50.4 24.2 Q45.5 21.5 40 21.8 Q34.5 21.5 29.6 24.2 Q25.6 27.8 22.2 33.2 Z"
              fill="#282527"
              stroke="#2B1B12"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M26.8 19.8 Q31.5 16.4 36.5 19.2 M43.5 19.2 Q48.5 16.4 53.2 19.8" fill="none" stroke="#4A464B" strokeWidth="1.6" strokeLinecap="round" />

            {/* Signature loose curly forehead tendrils */}
            <g fill="none" strokeLinecap="round">
              <path d="M36.2 20.8 C33.2 24.2, 37.5 26.6, 34.4 29.6" stroke="#2B1B12" strokeWidth="3.2" />
              <path d="M36.2 20.8 C33.2 24.2, 37.5 26.6, 34.4 29.6" stroke="#282527" strokeWidth="1.5" />
              <path d="M42.5 20.6 C45.2 24.2, 40.5 27, 43.2 30.2" stroke="#2B1B12" strokeWidth="3.2" />
              <path d="M42.5 20.6 C45.2 24.2, 40.5 27, 43.2 30.2" stroke="#282527" strokeWidth="1.5" />
              <path d="M28.2 23.2 C26.2 26.4, 29 28.8, 27.2 30.8" stroke="#2B1B12" strokeWidth="2.8" />
              <path d="M28.2 23.2 C26.2 26.4, 29 28.8, 27.2 30.8" stroke="#282527" strokeWidth="1.3" />
            </g>
          </g>
        </g>
      </svg>
    );
  }
  const showPrimoMustache =
    profile.id === 'primo' ||
    profile.hairStyle === 'primo-shaggy' ||
    profile.hairStyle === 'primo-rizal-hair' ||
    profile.hairStyle === 'primo-presidente-hair';
  const isWalk = pose === 'walk';
  const isHug = pose === 'hug';
  const bareLegs =
    profile.outfitStyle === 'pink-dress' ||
    profile.outfitStyle === 'white-halter-dress' ||
    profile.outfitStyle === 'pink-tube-dress' ||
    profile.outfitStyle === 'gehlee-kpop-idol' ||
    profile.outfitStyle === 'gehlee-pink' ||
    profile.outfitStyle === 'gehlee-majorette' ||
    profile.outfitStyle === 'daniela-we-dont-want-it' ||
    profile.outfitStyle === 'anthony-ending-fairy' ||
    profile.outfitStyle === 'race-glasses-coffee' ||
    profile.outfitStyle === 'lorelaine-sleepy' ||
    profile.outfitStyle === 'nathan-papa-geng-geng' ||
    profile.outfitStyle === 'nathan-lapu-lapu';
  const shoeColor =
    profile.outfitStyle === 'nathan-papa-geng-geng' || profile.outfitStyle === 'nathan-lapu-lapu'
      ? '#7C4A26'
      : profile.outfitStyle === 'lans-uchiha-hyuga'
        ? '#2D323B'
        : profile.outfitStyle === 'eugene-dolphin'
          ? '#589ED9'
          : profile.outfitStyle === 'andrei-godzilla'
            ? '#4B5558'
              : profile.outfitStyle === 'lorelaine-sleepy' ||
                profile.outfitStyle === 'primo-jose-rizal' ||
                profile.outfitStyle === 'victoria-josephine-bracken'
              ? '#5C3A21'
              : profile.outfitStyle === 'primo-el-presidente' || profile.outfitStyle === 'nicole-peppa'
                ? '#18181B'
                : profile.outfitStyle === 'ethan-dino'
                  ? '#3B82F6'
                  : profile.outfitStyle === 'calix-dino'
                    ? '#4ADE80'
                    : profile.outfitStyle === 'anthony-ending-fairy'
                      ? '#C4B5FD'
                    : profile.outfitStyle === 'pink-dress' ||
                        profile.outfitStyle === 'pink-tube-dress' ||
                        profile.outfitStyle === 'gehlee-princess' ||
                        profile.outfitStyle === 'gehlee-majorette' ||
                        profile.outfitStyle === 'gold-coord'
                      ? '#FFF8EA'
                      : '#FFFFFF';
  const sleeveColor =
    profile.outfitStyle === 'patchwork-halter' ||
    profile.outfitStyle === 'white-halter-dress' ||
    profile.outfitStyle === 'pink-tube-dress' ||
    profile.outfitStyle === 'pink-dress' ||
    profile.outfitStyle === 'white-tank-pants' ||
    profile.outfitStyle === 'gehlee-ball-night' ||
    profile.outfitStyle === 'daniela-we-dont-want-it' ||
    profile.outfitStyle === 'nathan-lapu-lapu'
      ? profile.skin
      : profile.outfitStyle === 'eugene-dolphin'
        ? '#589ED9'
        : profile.outfitStyle === 'andrei-godzilla'
          ? '#4B5558'
            : profile.outfitStyle === 'victoria-josephine-bracken'
          ? '#F5E8CE'
          : profile.outfitStyle === 'nicole-peppa'
            ? '#FBCFE8'
            : profile.outfitStyle === 'gehlee-princess'
              ? '#DC2626'
              : profile.outfitStyle === 'gehlee-majorette'
                ? '#1E40AF'
                : profile.outfitStyle === 'anthony-ending-fairy'
                  ? '#E9D5FF'
                  : profile.outfitStyle === 'race-marlboro'
                    ? '#DC2626'
                    : profile.primary;
  const isKpopIdol = profile.outfitStyle === 'gehlee-kpop-idol';
  const isChristmasYoga = profile.outfitStyle === 'mikee-christmas-yoga';
  const isOversizedAndrei =
    profile.id === 'andrei' || profile.outfitStyle === 'andrei-godzilla';
  const leftArmAngle = isHug ? 68 : isKpopIdol ? (isWalk ? 92 : 114) : 14;
  const rightArmAngle = isHug ? -68 : isKpopIdol ? (isWalk ? -92 : -114) : -14;

  return (
    <svg
      viewBox={profile.outfitStyle === 'anthony-ending-fairy' ? '-4 -2 108 116' : '0 0 100 112'}
      className={className}
      role="img"
      aria-label={`${profile.name} chibi character`}
    >
      <g
        transform={
          flipX
            ? isOversizedAndrei
              ? 'translate(92.4, 5) scale(-1.06, 1.06)'
              : 'translate(90, 6) scale(-1, 1)'
            : isOversizedAndrei
              ? 'translate(7.6, 5) scale(1.06)'
              : 'translate(10, 6)'
        }
      >
        <g className={isWalk ? 'animate-chibi-walk-bob' : ''}>
        {/* Back Hair */}
        {profile.id === 'gehlee' &&
        (profile.hairStyle === 'wavy-long' ||
          profile.hairStyle === 'gehlee-princess-cap' ||
          profile.hairStyle === 'gehlee-pink-ribbon') ? (
          <>
            {/* Layered Korean hush cut / wolf cut: lush multi-tiered feathered wings fanning past both shoulders */}
            <path
              d="M20 18 C12 24, 9 34, 13.5 40.5 Q11 44 8.5 46 Q11.5 47.5 14.5 47 Q11.5 51 9.5 54 Q13.5 55.5 17 54.5 Q16 58 18 60.5 Q23.5 58.5 29 55.5 Q40 57.5 51 55.5 Q56.5 58.5 62 60.5 Q64 58 63 54.5 Q66.5 55.5 70.5 54 Q68.5 51 65.5 47 Q68.5 47.5 71.5 46 Q69 44 66.5 40.5 C71 34, 68 24, 60 18 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M18.5 38 Q14.5 43.5 15 46.5 M19 47 Q16.5 51.5 17.5 54.5 M61.5 38 Q65.5 43.5 65 46.5 M61 47 Q63.5 51.5 62.5 54.5"
              fill="none"
              stroke="#2B1B12"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </>
        ) : (profile.hairStyle === 'wavy-long' ||
            profile.hairStyle === 'parted-wavy-long' ||
            profile.hairStyle === 'lorelaine-sleepy' ||
            profile.hairStyle === 'nathan-papa-geng-geng' ||
            profile.hairStyle === 'nicole-halfup' ||
            profile.hairStyle === 'cianne-glam-waves' ||
            profile.hairStyle === 'ahtisa-crown-waves') && (
          <path
            d="M16 24 C13 35, 14 48, 19 55 Q28 58 40 57 Q52 58 61 55 C66 48, 67 35, 64 24 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        )}
        {profile.hairStyle === 'gehlee-ball-night' && (
          <>
            {/* Glossy dark high bun updo + large sheer white layered floral rose bow on upper-left */}
            <ellipse cx="40" cy="7.5" rx="10.8" ry="7.4" fill={profile.hair} stroke="#2B1B12" strokeWidth="2.2" />
            <path d="M34.2 6.5 A6 4 0 0 1 45.8 6.5 M36 4 A4.5 2.5 0 0 1 44 4.5" fill="none" stroke="#5E4C46" strokeWidth="1.4" strokeLinecap="round" />
            <g transform="translate(21.5, 11) rotate(-32)">
              <ellipse cx="-7.5" cy="2.4" rx="7.6" ry="4.2" transform="rotate(-18 -7.5 2.4)" fill="#E0F2FE" fillOpacity="0.92" stroke="#64748B" strokeWidth="1.4" />
              <ellipse cx="7.5" cy="2.4" rx="7.6" ry="4.2" transform="rotate(18 7.5 2.4)" fill="#F1F5F9" fillOpacity="0.92" stroke="#64748B" strokeWidth="1.4" />
              <ellipse cx="-7.2" cy="-2.6" rx="8.8" ry="5" transform="rotate(8 -7.2 -2.6)" fill="#F8FAFC" fillOpacity="0.96" stroke="#64748B" strokeWidth="1.5" />
              <ellipse cx="7.2" cy="-2.6" rx="8.8" ry="5" transform="rotate(-8 7.2 -2.6)" fill="#FFFFFF" fillOpacity="0.96" stroke="#64748B" strokeWidth="1.5" />
              <ellipse cx="-4.4" cy="-1.5" rx="4.6" ry="3" fill="#E0F2FE" fillOpacity="0.86" stroke="#94A3B8" strokeWidth="1" />
              <ellipse cx="4.4" cy="-1.5" rx="4.6" ry="3" fill="#F8FAFC" fillOpacity="0.86" stroke="#94A3B8" strokeWidth="1" />
              <circle cx="0" cy="-1.6" r="3.6" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.35" />
              <path d="M-1.9 -1.6 A1.9 1.9 0 1 1 1.6 -0.8 A1.1 1.1 0 0 1 -0.6 -1.5" fill="none" stroke="#94A3B8" strokeWidth="1.1" strokeLinecap="round" />
              <path d="M-3.6 1.8 L-8.8 10.2 L-2 7.8 Z" fill="#E0F2FE" fillOpacity="0.9" stroke="#64748B" strokeWidth="1.3" strokeLinejoin="round" />
              <path d="M3.6 1.8 L8.8 10.2 L2 7.8 Z" fill="#F1F5F9" fillOpacity="0.9" stroke="#64748B" strokeWidth="1.3" strokeLinejoin="round" />
            </g>
            {/* Flowing iridescent pastel rainbow chiffon shawl ribbons trailing behind arms & gown */}
            <path d="M24 51 C8 49, 4 64, 9 76 C12 83, 5 87, 3 89 Q11 91 17 85 C21 80, 23 68, 28 56 Z" fill="#FBCFE8" fillOpacity="0.9" stroke="#64748B" strokeWidth="1.75" strokeLinejoin="round" />
            <path d="M21 53 C11 56, 8 68, 12 82 Q16 83 20 77 C22 70, 24 61, 26 56 Z" fill="#DDD6FE" fillOpacity="0.86" />
            <path d="M18 55 C12 60, 10 72, 13 84" fill="none" stroke="#FEF08A" strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
            <path d="M15 57 C10 64, 9 74, 8 86" fill="none" stroke="#A7F3D0" strokeWidth="2.6" strokeLinecap="round" opacity="0.82" />
            <path d="M12 61 C8 70, 10 79, 6 88" fill="none" stroke="#BAE6FD" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
            <path d="M56 51 C72 49, 76 64, 71 76 C68 83, 75 87, 77 89 Q69 91 63 85 C59 80, 57 68, 52 56 Z" fill="#BAE6FD" fillOpacity="0.9" stroke="#64748B" strokeWidth="1.75" strokeLinejoin="round" />
            <path d="M59 53 C69 56, 72 68, 68 82 Q64 83 60 77 C58 70, 56 61, 54 56 Z" fill="#A7F3D0" fillOpacity="0.84" />
            <path d="M62 55 C68 60, 70 72, 67 84" fill="none" stroke="#DDD6FE" strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
            <path d="M65 57 C70 64, 71 74, 72 86" fill="none" stroke="#FEF08A" strokeWidth="2.6" strokeLinecap="round" opacity="0.82" />
            <path d="M68 61 C72 70, 70 79, 74 88" fill="none" stroke="#FBCFE8" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
          </>
        )}
        {profile.hairStyle === 'gehlee-kpop-buns' && (
          <>
            {/* Back wavy blonde wisps behind shoulders */}
            <path d="M21 34 C13 42, 22 48, 15.5 56" fill="none" stroke="#2B1B12" strokeWidth="4.4" strokeLinecap="round" />
            <path d="M21 34 C13 42, 22 48, 15.5 56" fill="none" stroke={profile.hair} strokeWidth="2.1" strokeLinecap="round" />
            <path d="M59 34 C67 42, 58 48, 64.5 56" fill="none" stroke="#2B1B12" strokeWidth="4.4" strokeLinecap="round" />
            <path d="M59 34 C67 42, 58 48, 64.5 56" fill="none" stroke={profile.hair} strokeWidth="2.1" strokeLinecap="round" />
            {/* Left & Right scalloped messy space buns w/ flyaway tufts & swirls */}
            <g transform="translate(18.5,8.5) scale(0.42)">
              <path d="M-20 -12 C-28 -18, -26 -24, -18 -20" fill="none" stroke="#2B1B12" strokeWidth="4.4" strokeLinecap="round" />
              <path d="M-20 -12 C-28 -18, -26 -24, -18 -20" fill="none" stroke={profile.hair} strokeWidth="2" strokeLinecap="round" />
              <path d="M-22 2 C-25 -10, -18 -21, -7 -22 C-2 -26, 10 -24, 16 -16 C25 -12, 26 2, 19 13 C12 23, -2 25, -13 20 C-21 16, -24 9, -22 2 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="4.8" strokeLinejoin="round" />
              <path d="M-16 14 C-6 21, 10 20, 18 10 C12 15, -2 17, -14 10 Z" fill="#ECE0A8" />
              <path d="M-12 17 C-2 22, 10 20, 15 14" fill="none" stroke="#DFD090" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M-13 -12 C-5 -19, 8 -18, 13 -10" fill="none" stroke="#FFFDE8" strokeWidth="3.5" strokeLinecap="round" opacity="0.88" />
              <path d="M-18 -2 C-8 -12, 8 -10, 16 2 M-15 8 C-5 0, 10 2, 18 10 M-6 -20 C2 -12, 6 2, -2 18" fill="none" stroke="#2B1B12" strokeWidth="1.9" opacity="0.48" strokeLinecap="round" />
            </g>
            <g transform="translate(61.5,8.5) scale(-0.42,0.42)">
              <path d="M-20 -12 C-28 -18, -26 -24, -18 -20" fill="none" stroke="#2B1B12" strokeWidth="4.4" strokeLinecap="round" />
              <path d="M-20 -12 C-28 -18, -26 -24, -18 -20" fill="none" stroke={profile.hair} strokeWidth="2" strokeLinecap="round" />
              <path d="M-22 2 C-25 -10, -18 -21, -7 -22 C-2 -26, 10 -24, 16 -16 C25 -12, 26 2, 19 13 C12 23, -2 25, -13 20 C-21 16, -24 9, -22 2 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="4.8" strokeLinejoin="round" />
              <path d="M-16 14 C-6 21, 10 20, 18 10 C12 15, -2 17, -14 10 Z" fill="#ECE0A8" />
              <path d="M-12 17 C-2 22, 10 20, 15 14" fill="none" stroke="#DFD090" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M-13 -12 C-5 -19, 8 -18, 13 -10" fill="none" stroke="#FFFDE8" strokeWidth="3.5" strokeLinecap="round" opacity="0.88" />
              <path d="M-18 -2 C-8 -12, 8 -10, 16 2 M-15 8 C-5 0, 10 2, 18 10 M-6 -20 C2 -12, 6 2, -2 18" fill="none" stroke="#2B1B12" strokeWidth="1.9" opacity="0.48" strokeLinecap="round" />
            </g>
          </>
        )}
        {profile.hairStyle === 'braid-waves' && (
          <>
            <path
              d="M16 24 C13 35, 14 49, 19 56 Q30 59 40 57 Q50 59 61 56 C66 49, 67 35, 64 24 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <rect x="19" y="49" width="10" height="6" fill="#9A6B3B" />
            <rect x="51" y="49" width="10" height="6" fill="#9A6B3B" />
          </>
        )}
        {(profile.hairStyle === 'straight-long' || profile.hairStyle === 'shea-sleek-straight') && (
          <path
            d="M17.5 23 C16 36, 16.5 49, 21 58 Q30 60 40 59 Q50 60 59 58 C63.5 49, 64 36, 62.5 23 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        )}
        {profile.hairStyle === 'lans-uchiha-hyuga-hair' && (
          <g>
            {/* Long flowing dark brown hair past shoulders with tapered tips */}
            <path
              d="M16.8 23 C14 36, 13.8 50, 18.5 60.5 Q23 57.5 26 59 Q33 60.8 40 59.5 Q47 60.8 54 59 Q57 57.5 61.5 60.5 C66.2 50, 66 36, 63.2 23 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M20 38 Q18.5 48 20.5 56 M60 38 Q61.5 48 59.5 56" fill="none" stroke="#5A3D30" strokeWidth="1.25" strokeLinecap="round" opacity="0.7" />
          </g>
        )}
        {profile.hairStyle === 'blonde-ponytail' && (
          <ellipse
            cx="21"
            cy="31"
            rx="9.5"
            ry="17"
            transform="rotate(20 21 31)"
            fill="#DFC487"
            stroke="#2B1B12"
            strokeWidth="2.4"
          />
        )}
        {profile.hairStyle === 'high-side-ponytail' && (
          <path
            d="M19 20 C13 30, 14 48, 20 56 L60 56 C66 48, 67 30, 61 20 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        )}
        {profile.hairStyle === 'victoria-josephine-hair' && (
          <>
            <path
              d="M18.5 19 C12 27, 11 39, 14.2 47.5 Q12.2 52.5 15.8 56 Q21.5 58.2 28 55.5 Q40 58 52 55.5 Q58.5 58.2 64.2 56 Q67.8 52.5 65.8 47.5 C69 39, 68 27, 61.5 19 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M16.5 36 Q13.8 44 17 52 M63.5 36 Q66.2 44 63 52" fill="none" stroke="#5C4335" strokeWidth="1.45" strokeLinecap="round" />
            <path d="M19 41 Q16.5 48 19.5 53.5 M61 41 Q63.5 48 60.5 53.5" fill="none" stroke="#251812" strokeWidth="1.2" strokeLinecap="round" />
          </>
        )}
        {profile.hairStyle === 'gehlee-princess-tiara' && (
          <>
            {/* Sculpted blonde updo crown & soft low nape base behind head */}
            <path d="M20.5 28 C16.5 18, 20.5 6.8, 31 4.2 C36.5 2.8, 43.5 2.8, 49 4.2 C59.5 6.8, 63.5 18, 59.5 28 C57 37, 52 44, 46 46.5 L34 46.5 C28 44, 23 37, 20.5 28 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="2.1" strokeLinejoin="round" />
            <path d="M27 8.8 Q40 3.8 53 8.8" fill="none" stroke="#FFFDF0" strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
            <path d="M23.5 21 Q20.5 31 25.5 39.5 M56.5 21 Q59.5 31 54.5 39.5" fill="none" stroke="#C9AD75" strokeWidth="1.25" strokeLinecap="round" opacity="0.88" />
          </>
        )}
        {profile.hairStyle === 'daniela-ponytail-glasses' && (
          <>
            {/* Long flowing ponytail peeking behind both shoulders + high gathered crown puff */}
            <path d="M26 28 C18 36, 17 46, 22 54 Q25.5 51 27.5 45 L29 30 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="2" strokeLinejoin="round" />
            <path d="M54 28 C62 36, 63 46, 58 54 Q54.5 51 52.5 45 L51 30 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="2" strokeLinejoin="round" />
            <path d="M31 10.5 C28.5 2.5, 36 -2.5, 40 -1.5 C44 -2.5, 51.5 2.5, 49 10.5 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M35 3.2 Q40 0.5 45 3.2" fill="none" stroke="#6A483B" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M32.5 8.8 Q40 11.4 47.5 8.8" fill="none" stroke="#18181B" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}
        {profile.hairStyle === 'gehlee-majorette-hat' && (
          <>
            {/* Feathered wavy low twin pigtails flaring out symmetrically behind ears (matching 4-way sheet, no red bows) */}
            <path d="M19.5 28.5 C13.5 29.8, 10.2 36, 11 42 C11.4 45.4, 8.2 48.2, 8.5 51.4 C11.8 51.6, 14.2 50, 15.8 47.8 C14.5 50.8, 15 54.4, 18.2 56.2 C21 53.4, 22 48.8, 21.6 44.2 C23.6 41.5, 23.8 36.2, 22.4 31.6 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="2.15" strokeLinejoin="round" />
            <path d="M60.5 28.5 C66.5 29.8, 69.8 36, 69 42 C68.6 45.4, 71.8 48.2, 71.5 51.4 C68.2 51.6, 65.8 50, 64.2 47.8 C65.5 50.8, 65 54.4, 61.8 56.2 C59 53.4, 58 48.8, 58.4 44.2 C56.4 41.5, 56.2 36.2, 57.6 31.6 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="2.15" strokeLinejoin="round" />
            <path d="M17.2 32.8 Q14 39 15.5 45 Q13.2 49 12.2 50.6 M19 34.5 Q17.8 42 18.8 51.8" fill="none" stroke="#755440" strokeWidth="1.45" strokeLinecap="round" />
            <path d="M62.8 32.8 Q66 39 64.5 45 Q66.8 49 67.8 50.6 M61 34.5 Q62.2 42 61.2 51.8" fill="none" stroke="#755440" strokeWidth="1.45" strokeLinecap="round" />
            <path d="M20.8 32.6 Q18.4 39.8 20 47.2 M59.2 32.6 Q61.6 39.8 60 47.2" fill="none" stroke="#2B1B12" strokeWidth="1.1" strokeLinecap="round" opacity="0.65" />
            {/* Subtle dark hair tie band */}
            <path d="M19.2 28.8 Q20.8 31 22.4 33.4 M60.8 28.8 Q59.2 31 57.6 33.4" fill="none" stroke="#2B1B12" strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}
        {profile.outfitStyle === 'gehlee-unicorn' && (
          <g>
            {/* Fluffy multi-feathered scalloped pastel-pink & white angel wings */}
            <path d="M32 51 C18 35, 6 41, 10 49 C5 52, 8 59, 15 58 C12 63, 18 68, 24 64 C27 67, 32 65, 33 59 Z" fill="#FCE7F3" stroke="#2B1B12" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M29 52 C19 43, 13 47, 17 53 M28 56 C19 52, 16 57, 21 61" fill="none" stroke="#F9A8D4" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M48 51 C62 35, 74 41, 70 49 C75 52, 72 59, 65 58 C68 63, 62 68, 56 64 C53 67, 48 65, 47 59 Z" fill="#FCE7F3" stroke="#2B1B12" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M51 52 C61 43, 67 47, 63 53 M52 56 C61 52, 64 57, 59 61" fill="none" stroke="#F9A8D4" strokeWidth="1.4" strokeLinecap="round" />
            {/* Lush wavy flowing pastel rainbow tail */}
            <path d="M50 67 C63 63, 72 72, 67 80 C64 85, 58 84, 53 76 Z" fill="#C4B5FD" stroke="#2B1B12" strokeWidth="1.7" strokeLinejoin="round" />
            <path d="M52 68 C62 66, 68 73, 65 79" fill="none" stroke="#F472B6" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M53 70.5 C61 70, 65 75, 62.5 81" fill="none" stroke="#FEF08A" strokeWidth="2.3" strokeLinecap="round" />
            <path d="M53 73 C59 73.5, 62 77, 60 82" fill="none" stroke="#67E8F9" strokeWidth="2.2" strokeLinecap="round" />
            {/* Lush long wavy dark brown hair draping out past both shoulders */}
            <path d="M22 26 C14 36, 13.5 49, 19.5 58.5 Q23 55 25.5 52 L26 30 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.9" strokeLinejoin="round" />
            <path d="M58 26 C66 36, 66.5 49, 60.5 58.5 Q57 55 54.5 52 L54 30 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.9" strokeLinejoin="round" />
            <path d="M19.5 34 Q16.8 42.5 19.5 52 M60.5 34 Q63.2 42.5 60.5 52" fill="none" stroke="#755440" strokeWidth="1.25" strokeLinecap="round" />
          </g>
        )}
        {profile.outfitStyle === 'eugene-george' && null}
        {profile.outfitStyle === 'eugene-dolphin' && (
          <g>
            {/* Curved forked dolphin tail fluke behind hip */}
            <path
              d="M49 71 C59 69, 66 72, 70 76.5 C66.2 77, 63.5 78.2, 63 81.5 C59.5 78.5, 55.5 76.5, 49 75 Z"
              fill="#589ED9"
              stroke="#2B1B12"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path d="M53 73.2 Q60.5 74.5 65.5 77" fill="none" stroke="#CBE5FA" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        )}
        {(profile.outfitStyle === 'ethan-dino' || profile.outfitStyle === 'calix-dino') && (() => {
          const isBlue = profile.outfitStyle === 'ethan-dino';
          const bodyCol = isBlue ? '#3B82F6' : '#4ADE80';
          const spikeCol = isBlue ? '#BFDBFE' : '#FACC15';
          return (
            <g>
              {/* Small spike on upper ridge of peeking dino tail */}
              <polygon points="57.5,65.5 60.5,60.5 63.2,65.0" fill={spikeCol} stroke="#2B1B12" strokeWidth="1.4" strokeLinejoin="round" />
              {/* Chunky rounded dino tail peeking viewer's right */}
              <path
                d="M47 65.5 C56.5 66.0, 64.5 63.0, 68.5 58.5 Q70.5 58.8 69.8 61.8 C67.2 70.5, 57.5 76.2, 46.5 75.5 Z"
                fill={bodyCol}
                stroke="#2B1B12"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
            </g>
          );
        })()}
        {profile.outfitStyle === 'andrei-godzilla' && (
          <g>
            {/* Jagged icy-blue tail spikes along upper ridge */}
            <polygon points="55,70.5 58.2,64.8 60.4,71.2" fill="#C8E7FA" stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
            <polygon points="61.5,73.2 65.2,68.2 66.4,74.8" fill="#C8E7FA" stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
            <polygon points="67,76.8 70.6,73 71,78.4" fill="#C8E7FA" stroke="#2B1B12" strokeWidth="1.25" strokeLinejoin="round" />
            {/* Thick curved charcoal-slate Godzilla monster tail + ribbed underside */}
            <path
              d="M48 67.5 C57 69, 66 75.5, 73 79.2 C70.5 83.4, 62.5 83.2, 48.5 76.5 Z"
              fill="#4B5558"
              stroke="#2B1B12"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <path d="M51 75.2 Q61 81.5 70.8 80.5" fill="none" stroke="#9FA8AA" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M55.5 76.2 L54.2 78.6 M60.8 78.5 L59.6 80.8 M65.8 79.6 L65 81.6" stroke="#3A4346" strokeWidth="1.15" strokeLinecap="round" />
          </g>
        )}
        {profile.outfitStyle === 'nicole-peppa' && (
          <path
            d="M19 23 C14.5 34, 14.5 49, 20.5 55.5 Q40 58.5 59.5 55.5 C65.5 49, 65.5 34, 61 23 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        )}
        {profile.outfitStyle === 'anthony-ending-fairy' && (
          <g>
            {/* Soft pastel-pink glowing floor halo ring matching 4-way sprite sheet */}
            <ellipse cx="40" cy="91.5" rx="22" ry="6.2" fill="#FCE7F3" opacity="0.55" />
            <ellipse cx="40" cy="91.5" rx="22" ry="6.2" fill="none" stroke="#F9A8D4" strokeWidth="2.2" />
            {/* Large sweeping iridescent lavender-sky-pink butterfly wings w/ delicate white veins & sparkles */}
            <path d="M35 49 C12 22, -2 34, 8 49 Q13 56 35 55 Z" fill="rgba(221,214,254,0.88)" stroke="#8B5CF6" strokeWidth="1.7" strokeLinejoin="round" />
            <path d="M45 49 C68 22, 82 34, 72 49 Q67 56 45 55 Z" fill="rgba(186,230,253,0.84)" stroke="#8B5CF6" strokeWidth="1.7" strokeLinejoin="round" />
            <path d="M35 54 C14 55, 8 73, 21 71 Q31 66 35 59 Z" fill="rgba(251,207,232,0.86)" stroke="#A78BFA" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M45 54 C66 55, 72 73, 59 71 Q49 66 45 59 Z" fill="rgba(233,213,255,0.86)" stroke="#A78BFA" strokeWidth="1.5" strokeLinejoin="round" />
            {/* Delicate translucent wing veins */}
            <path d="M32 50 C19 36, 9 36, 10 46 M31 51 C21 44, 14 48, 17 53 M31 56 C20 60, 15 66, 20 68" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="1.1" strokeLinecap="round" />
            <path d="M48 50 C61 36, 71 36, 70 46 M49 51 C59 44, 66 48, 63 53 M49 56 C60 60, 65 66, 60 68" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="1.1" strokeLinecap="round" />
            {/* Tiny white 4-point wing sparkles */}
            <path d="M13 38 L13.8 40 L15.8 40.8 L13.8 41.6 L13 43.6 L12.2 41.6 L10.2 40.8 L12.2 40 Z" fill="#FFFFFF" />
            <path d="M67 38 L67.8 40 L69.8 40.8 L67.8 41.6 L67 43.6 L66.2 41.6 L64.2 40.8 L66.2 40 Z" fill="#FFFFFF" />
            <circle cx="19" cy="46" r="1.2" fill="#FFFFFF" />
            <circle cx="61" cy="46" r="1.2" fill="#FFFFFF" />
            <circle cx="18" cy="64" r="1.1" fill="#FFFFFF" />
            <circle cx="62" cy="64" r="1.1" fill="#FFFFFF" />
          </g>
        )}
        {profile.hairStyle === 'bob' && (
          <path
            d="M17 23 C15.5 32, 18 41, 25 43 L55 43 C62 41, 64.5 32, 63 23 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        )}
        {(profile.hairStyle === 'pixie-part' || profile.hairStyle === 'mikee-christmas-yoga') && (
          <path
            d="M18 22 C16 30, 18.5 39, 25 41 L55 41 C61.5 39, 64 30, 62 22 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
        )}
        {profile.hairStyle === 'nathan-headband' && (
          <>
            <ellipse cx="21" cy="39" rx="7" ry="8" transform="rotate(14 21 39)" fill={profile.hair} stroke="#2B1B12" strokeWidth="2.2" />
            <path d="M20 29 Q10 31 13 38 Q18 37 22 32 Z" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.9" />
          </>
        )}
        {profile.hairStyle === 'nathan-lapu-lapu-hair' && (
          <>
            <path
              d="M16 21 C10 31, 12 41, 14.5 47.5 C12.5 52, 16.5 57.5, 22 56.5 Q31 59 40 58 Q49 59 58 56.5 C63.5 57.5, 67.5 52, 65.5 47.5 C68 41, 70 31, 64 21 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M18 31 Q14.5 39 17.5 47.5 M62 31 Q65.5 39 62.5 47.5"
              fill="none"
              stroke="#5C4335"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path d="M18 24 L9 29 L13.5 34.5 L19 28 Z" fill="#C81E1E" stroke="#2B1B12" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M62 24 L71 29 L66.5 34.5 L61 28 Z" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.8" strokeLinejoin="round" />
          </>
        )}

        {isChristmasYoga ? (
          <>
            {/* Signature deep yoga squat legs in festive patterned green leggings + sneakers */}
            <g
              className={isWalk ? 'animate-chibi-leg-l' : ''}
              style={{ transformOrigin: '30px 67px' }}
            >
              <path
                d="M29 66 Q18 69 19 77 L23 86 L31 85 L28 76 Q30 72 35 72 Z"
                fill="#2E7D4F"
                stroke="#2B1B12"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              {/* Tiny candy cane, snowflake & holly specks on left legging */}
              <circle cx="24" cy="73" r="1.2" fill="#FFFFFF" />
              <circle cx="22.5" cy="78" r="1.2" fill="#EF4444" />
              <circle cx="26.5" cy="81.5" r="1.1" fill="#FFFFFF" />
              <path d="M26 74.5 L28 76" stroke="#EF4444" strokeWidth="1.4" strokeLinecap="round" />
              {/* White sneaker */}
              <ellipse cx="26" cy="87.5" rx="7.5" ry="4" fill="#F1F5F9" stroke="#2B1B12" strokeWidth="2.2" />
              <path d="M22 86.5 H28" stroke="#94A3B8" strokeWidth="1.3" strokeLinecap="round" />
            </g>
            <g
              className={isWalk ? 'animate-chibi-leg-r' : ''}
              style={{ transformOrigin: '50px 67px' }}
            >
              <path
                d="M50 66 Q61 69 60 77 L56 87 L48 86 L51 76 Q49 72 44 72 Z"
                fill="#2E7D4F"
                stroke="#2B1B12"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <circle cx="55" cy="73" r="1.2" fill="#EF4444" />
              <circle cx="56.5" cy="78" r="1.2" fill="#FFFFFF" />
              <circle cx="52.5" cy="82" r="1.1" fill="#EF4444" />
              <path d="M51 74.5 L53 76" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
              {/* White sneaker */}
              <ellipse cx="53" cy="88.5" rx="7.5" ry="4" fill="#F1F5F9" stroke="#2B1B12" strokeWidth="2.2" />
              <path d="M50 87.5 H56" stroke="#94A3B8" strokeWidth="1.3" strokeLinecap="round" />
            </g>

            {/* Bent-forward torso: green patterned hips + fur-trimmed red tank */}
            <path
              d="M27 64 Q40 61 53 64 C57 69, 53 74.5, 40 73.5 C27 74.5, 23 69, 27 64 Z"
              fill="#2E7D4F"
              stroke="#2B1B12"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="34" cy="68" r="1.2" fill="#FFFFFF" />
            <circle cx="41" cy="69.5" r="1.2" fill="#EF4444" />
            <circle cx="48" cy="67.5" r="1.2" fill="#FFFFFF" />

            <path
              d="M29 51 L51 51 L53 66 Q40 69 27 66 Z"
              fill="#DC2626"
              stroke="#2B1B12"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <rect x="31" y="49" width="18" height="4.5" rx="2" fill={profile.skin} />
            <path
              d="M29 52 Q34 57.5 40 56 Q46 57.5 51 52 Q48 50 44 52.5 Q40 50.5 36 52.5 Q32 50 29 52 Z"
              fill="#FFFFFF"
              stroke="#2B1B12"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />

            {/* Bent playful arms touching near cheeks */}
            <path
              d="M29 53 L21 61 Q18 64 21 66 L26 63 L27 50 Q25 46.5 22 49 L21 59"
              fill={profile.skin}
              stroke="#2B1B12"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M51 53 L58 61 Q61 64 58 66 L53 63 L52 50 Q54 46.5 57 49 L58 59"
              fill={profile.skin}
              stroke="#2B1B12"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        ) : (
          <>
            {/* Legs & Shoes (hidden under floor-length skirt/gown for gehlee-princess & victoria-josephine-bracken) */}
            {profile.outfitStyle !== 'gehlee-princess' && profile.outfitStyle !== 'victoria-josephine-bracken' && (
            <>
            <g
              className={isWalk ? 'animate-chibi-leg-l' : ''}
              style={{ transformOrigin: '34.5px 72px' }}
            >
              <rect
                x="30"
                y="72"
                width="9"
                height="15"
                rx="4"
                fill={profile.outfitStyle === 'gehlee-ball-night' ? '#F1F5F9' : bareLegs ? profile.skin : profile.pants}
                stroke="#2B1B12"
                strokeWidth="2.2"
              />
              {isKpopIdol && (
                <rect x="30" y="81" width="9" height="5" rx="1.5" fill="#E0F2FE" stroke="#2B1B12" strokeWidth="1.6" />
              )}
              {(profile.outfitStyle === 'gehlee-pink' || profile.outfitStyle === 'gehlee-majorette') && (
                <>
                  <rect x="30" y="76.5" width="9" height="10.5" rx="1.5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.6" />
                  <line x1="30.5" y1="78.8" x2="38.5" y2="78.8" stroke="#CBD5E1" strokeWidth="1.1" />
                </>
              )}
              {profile.outfitStyle === 'gehlee-unicorn' && (
                <>
                  <rect x="30" y="81.2" width="9" height="3.2" fill="#F9A8D4" stroke="#2B1B12" strokeWidth="1.2" />
                  <rect x="30" y="84.2" width="9" height="2.4" fill="#BAE6FD" stroke="#2B1B12" strokeWidth="1" />
                </>
              )}
              {profile.outfitStyle === 'race-glasses-coffee' && (
                <rect x="30" y="81.5" width="9" height="5.5" rx="1.5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.5" />
              )}
              {profile.outfitStyle === 'lans-uchiha-hyuga' && (
                <>
                  {/* White shinobi thigh bandage wrap + outer dark kunai holster pouch */}
                  <rect x="30" y="74.2" width="9" height="4.6" rx="0.8" fill="#F1F5F9" stroke="#2B1B12" strokeWidth="1.3" />
                  <line x1="30.5" y1="76.5" x2="38.5" y2="76.5" stroke="#CBD5E1" strokeWidth="1" />
                  <rect x="26.8" y="74.4" width="3.5" height="5.8" rx="1.1" fill="#2D323B" stroke="#181A20" strokeWidth="1.35" />
                  {/* White shinobi ankle bandage wrap */}
                  <rect x="30" y="82.6" width="9" height="4.5" rx="1" fill="#F1F5F9" stroke="#2B1B12" strokeWidth="1.35" />
                  <line x1="30.5" y1="84.8" x2="38.5" y2="84.8" stroke="#CBD5E1" strokeWidth="1" />
                </>
              )}
              <ellipse cx="34.5" cy="89" rx="7" ry="4" fill={shoeColor} stroke="#2B1B12" strokeWidth="2.2" />
              {profile.outfitStyle === 'lans-uchiha-hyuga' && (
                <>
                  {/* Open-toe shinobi sandal showing skin toes + dark bridge strap */}
                  <ellipse cx="34.5" cy="90.3" rx="4.2" ry="1.7" fill={profile.skin} stroke="#2B1B12" strokeWidth="0.9" />
                  <path d="M29.4 88.2 Q34.5 87 39.6 88.2" fill="none" stroke="#181A20" strokeWidth="1.65" strokeLinecap="round" />
                </>
              )}
              {profile.outfitStyle === 'eugene-george' && (
                <path d="M28.2 90.4 Q34.5 92.6 40.8 90.4" fill="none" stroke="#F472B6" strokeWidth="1.6" strokeLinecap="round" />
              )}
              {profile.outfitStyle === 'eugene-dolphin' && (
                <g>
                  <path d="M28.2 90.5 Q34.5 92.5 40.8 90.5" fill="none" stroke="#CBE5FA" strokeWidth="1.6" strokeLinecap="round" />
                  <circle cx="32.5" cy="87.6" r="0.65" fill="#1E1B18" />
                  <circle cx="36.5" cy="87.6" r="0.65" fill="#1E1B18" />
                </g>
              )}
              {profile.outfitStyle === 'andrei-godzilla' && (
                <g>
                  {/* 3 tiny white kaiju toe claws on left slipper */}
                  <polygon points="29.4,90.4 27.8,92.8 31.3,91.8" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.95" strokeLinejoin="round" />
                  <polygon points="33.1,91.2 34.4,93.7 35.9,91.2" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.95" strokeLinejoin="round" />
                  <polygon points="37.2,90.6 39.2,92.9 39.6,90.2" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.95" strokeLinejoin="round" />
                </g>
              )}
              {profile.outfitStyle === 'nathan-lapu-lapu' && (
                <>
                  <rect x="30" y="83" width="9" height="2.4" rx="0.8" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.2" />
                  <path d="M29.5 88.2 Q34.5 86.2 39.5 88.2" fill="none" stroke="#5C3A21" strokeWidth="1.5" strokeLinecap="round" />
                </>
              )}
              {profile.outfitStyle === 'gehlee-unicorn' && (
                <g>
                  <ellipse cx="34.5" cy="89.5" rx="4.6" ry="2.2" fill="#FBCFE8" />
                  <polygon points="33.2,85 34.5,81.8 35.8,85" fill="#FACC15" stroke="#B45309" strokeWidth="0.6" />
                  <circle cx="32.4" cy="87.8" r="0.6" fill="#2B1B12" />
                  <circle cx="36.6" cy="87.8" r="0.6" fill="#2B1B12" />
                </g>
              )}
            </g>
            <g
              className={isWalk ? 'animate-chibi-leg-r' : ''}
              style={{ transformOrigin: '45.5px 72px' }}
            >
              <rect
                x="41"
                y="72"
                width="9"
                height="15"
                rx="4"
                fill={profile.outfitStyle === 'gehlee-ball-night' ? profile.skin : bareLegs ? profile.skin : profile.pants}
                stroke="#2B1B12"
                strokeWidth="2.2"
              />
              {isKpopIdol && (
                <rect x="41" y="81" width="9" height="5" rx="1.5" fill="#E0F2FE" stroke="#2B1B12" strokeWidth="1.6" />
              )}
              {(profile.outfitStyle === 'gehlee-pink' || profile.outfitStyle === 'gehlee-majorette') && (
                <>
                  <rect x="41" y="76.5" width="9" height="10.5" rx="1.5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.6" />
                  <line x1="41.5" y1="78.8" x2="49.5" y2="78.8" stroke="#CBD5E1" strokeWidth="1.1" />
                </>
              )}
              {profile.outfitStyle === 'gehlee-unicorn' && (
                <>
                  <rect x="41" y="81.2" width="9" height="3.2" fill="#BAE6FD" stroke="#2B1B12" strokeWidth="1.2" />
                  <rect x="41" y="84.2" width="9" height="2.4" fill="#F9A8D4" stroke="#2B1B12" strokeWidth="1" />
                </>
              )}
              {profile.outfitStyle === 'race-glasses-coffee' && (
                <rect x="41" y="81.5" width="9" height="5.5" rx="1.5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.5" />
              )}
              {profile.outfitStyle === 'lans-uchiha-hyuga' && (
                <>
                  {/* White shinobi ankle bandage wrap */}
                  <rect x="41" y="82.6" width="9" height="4.5" rx="1" fill="#F1F5F9" stroke="#2B1B12" strokeWidth="1.35" />
                  <line x1="41.5" y1="84.8" x2="49.5" y2="84.8" stroke="#CBD5E1" strokeWidth="1" />
                </>
              )}
              <ellipse cx="45.5" cy="89" rx="7" ry="4" fill={shoeColor} stroke="#2B1B12" strokeWidth="2.2" />
              {profile.outfitStyle === 'lans-uchiha-hyuga' && (
                <>
                  {/* Open-toe shinobi sandal showing skin toes + dark bridge strap */}
                  <ellipse cx="45.5" cy="90.3" rx="4.2" ry="1.7" fill={profile.skin} stroke="#2B1B12" strokeWidth="0.9" />
                  <path d="M40.4 88.2 Q45.5 87 50.6 88.2" fill="none" stroke="#181A20" strokeWidth="1.65" strokeLinecap="round" />
                </>
              )}
              {profile.outfitStyle === 'eugene-george' && (
                <path d="M39.2 90.4 Q45.5 92.6 51.8 90.4" fill="none" stroke="#F472B6" strokeWidth="1.6" strokeLinecap="round" />
              )}
              {profile.outfitStyle === 'eugene-dolphin' && (
                <g>
                  <path d="M39.2 90.5 Q45.5 92.5 51.8 90.5" fill="none" stroke="#CBE5FA" strokeWidth="1.6" strokeLinecap="round" />
                  <circle cx="43.5" cy="87.6" r="0.65" fill="#1E1B18" />
                  <circle cx="47.5" cy="87.6" r="0.65" fill="#1E1B18" />
                </g>
              )}
              {profile.outfitStyle === 'andrei-godzilla' && (
                <g>
                  {/* 3 tiny white kaiju toe claws on right slipper */}
                  <polygon points="40.4,90.2 40.8,92.9 42.8,90.6" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.95" strokeLinejoin="round" />
                  <polygon points="44.1,91.2 45.6,93.7 46.9,91.2" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.95" strokeLinejoin="round" />
                  <polygon points="48.7,91.8 52.2,92.8 50.6,90.4" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.95" strokeLinejoin="round" />
                </g>
              )}
              {profile.outfitStyle === 'nathan-lapu-lapu' && (
                <>
                  <rect x="41" y="83" width="9" height="2.4" rx="0.8" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.2" />
                  <path d="M40.5 88.2 Q45.5 86.2 50.5 88.2" fill="none" stroke="#5C3A21" strokeWidth="1.5" strokeLinecap="round" />
                </>
              )}
              {profile.outfitStyle === 'gehlee-unicorn' && (
                <g>
                  <ellipse cx="45.5" cy="89.5" rx="4.6" ry="2.2" fill="#FBCFE8" />
                  <polygon points="44.2,85 45.5,81.8 46.8,85" fill="#FACC15" stroke="#B45309" strokeWidth="0.6" />
                  <circle cx="43.4" cy="87.8" r="0.6" fill="#2B1B12" />
                  <circle cx="47.6" cy="87.8" r="0.6" fill="#2B1B12" />
                </g>
              )}
            </g>
            </>
            )}

            {/* Left & Right Arms (Race Disappointed always keeps hands on hips / naka-pamewang!) */}
            {profile.outfitStyle === 'race-disappointed' ? (
              <g>
                {/* Left akimbo arm: plaid flannel sleeve bent out from shoulder into hand resting on hip */}
                <path d="M26 51.5 C19.5 53.5, 13.5 57, 13 61.2 C12.6 64.5, 17 67.5, 25 69.5 L26.5 63.8 C22.5 62.6, 20.8 61.8, 21 61 C21.2 60.2, 23 59, 26.8 57.5 Z" fill="#9B2C3E" stroke="#2B1B12" strokeWidth="2.1" strokeLinejoin="round" />
                <path d="M22.5 53.2 L19.8 60.5 M18.2 56.5 L15.5 64.2 M13.8 61 L23.5 66.2" stroke="#1E2B45" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M20.5 55.2 L17.6 62.5 M15.2 59 L23.5 63.6" stroke="#F1F5F9" strokeWidth="0.95" strokeLinecap="round" />
                <circle cx="25.8" cy="66.5" r="3.9" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.9" />
                {/* Right akimbo arm: plaid flannel sleeve bent out from shoulder into hand resting on hip */}
                <path d="M54 51.5 C60.5 53.5, 66.5 57, 67 61.2 C67.4 64.5, 63 67.5, 55 69.5 L53.5 63.8 C57.5 62.6, 59.2 61.8, 59 61 C58.8 60.2, 57 59, 53.2 57.5 Z" fill="#9B2C3E" stroke="#2B1B12" strokeWidth="2.1" strokeLinejoin="round" />
                <path d="M57.5 53.2 L60.2 60.5 M61.8 56.5 L64.5 64.2 M66.2 61 L56.5 66.2" stroke="#1E2B45" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M59.5 55.2 L62.4 62.5 M64.8 59 L56.5 63.6" stroke="#F1F5F9" strokeWidth="0.95" strokeLinecap="round" />
                <circle cx="54.2" cy="66.5" r="3.9" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.9" />
              </g>
            ) : (
            <>
            {!hideLeftArm && (
            <g transform="translate(26, 53)">
              <g transform={`rotate(${leftArmAngle})`}>
                <g
                  className={isWalk && !isHug ? 'animate-chibi-leg-r' : ''}
                  style={{ transformOrigin: '0px 0px' }}
                >
                  {profile.outfitStyle === 'gehlee-ball-night' ? (
                    <>
                      {/* Bare upper shoulder peeking into iridescent pastel rainbow chiffon shawl wrap */}
                      <rect x="-5.4" y="0" width="6.8" height="6.5" rx="2.8" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.7" />
                      <path
                        d="M-8.8 3.2 C-11.2 7.2, -10.2 12.2, -6.8 14.5 L2.5 14.5 C4 10.5, 3.6 5.5, 1.8 2.2 Q-3.5 0.5 -8.8 3.2 Z"
                        fill="#FBCFE8"
                        fillOpacity="0.94"
                        stroke="#64748B"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                      <path d="M-7 5.2 C-8.2 8.8, -6.8 12, -4 13.8" fill="none" stroke="#DDD6FE" strokeWidth="2.6" strokeLinecap="round" />
                      <path d="M-3.4 4.2 C-4 8, -3 11.4, -0.8 13.5" fill="none" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
                      <path d="M0.2 4.5 C0.8 8.2, 1.2 11.2, 2 13.2" fill="none" stroke="#A7F3D0" strokeWidth="1.9" strokeLinecap="round" />
                    </>
                  ) : profile.outfitStyle === 'victoria-josephine-bracken' ? (
                    <>
                      {/* Flared ivory baro bell sleeve w/ scalloped lace trim & embroidery */}
                      <path
                        d="M-4.8 0.5 L0.8 0.5 Q3.4 8 4 13.6 Q1 15.2 -2 13.9 Q-5 15.2 -8 13.6 Q-7.4 8 -4.8 0.5 Z"
                        fill="#F5E8CE"
                        stroke="#2B1B12"
                        strokeWidth="1.95"
                        strokeLinejoin="round"
                      />
                      <path d="M-7.4 13.2 Q-4.6 15 -2 13.5 Q0.6 15 3.4 13.2" fill="none" stroke="#FFFDF6" strokeWidth="1.75" strokeLinecap="round" />
                      <circle cx="-4.4" cy="11.4" r="0.75" fill="#D6C29F" />
                      <circle cx="-2" cy="11.6" r="0.75" fill="#D6C29F" />
                      <circle cx="0.4" cy="11.4" r="0.75" fill="#D6C29F" />
                    </>
                  ) : (
                    <rect x="-6" y="0" width="8" height="14" rx="3.5" fill={sleeveColor} stroke="#2B1B12" strokeWidth="2" />
                  )}
                  {profile.outfitStyle === 'rams-tee-jeans' && <rect x="-5.4" y="10.5" width="6.8" height="3" fill="#FACC15" />}
                  {profile.outfitStyle === 'ringer-tee-denim' && <rect x="-5.4" y="10.5" width="6.8" height="2.5" fill="#2B1B12" />}
                  {isKpopIdol && <rect x="-3.2" y="1.5" width="2.2" height="11.5" rx="1" fill="#F9A8D4" />}
                  {profile.outfitStyle === 'black-longsleeve-white-pants' && <rect x="-5.4" y="10.8" width="6.8" height="2.4" fill="#3F3F46" />}
                  {profile.outfitStyle === 'gehlee-pink' && <rect x="-5.4" y="10.6" width="6.8" height="2.6" fill="#F472B6" />}
                  {profile.outfitStyle === 'lorelaine-sleepy' && (
                    <rect x="-5.3" y="6.8" width="6.6" height="6.8" rx="1.5" fill={profile.skin} />
                  )}
                  {profile.outfitStyle === 'primo-jose-rizal' && <rect x="-5.3" y="11" width="6.6" height="2.2" fill="#FFFFFF" />}
                  {profile.outfitStyle === 'primo-el-presidente' && <rect x="-5.3" y="11" width="6.6" height="2.2" fill="#E7DFCA" />}
                  {profile.outfitStyle === 'gehlee-princess' && (
                    <>
                      {/* Off-shoulder ruched crimson satin puff sleeve + ornate gold lace cuff + bare lower arm */}
                      <rect x="-5.4" y="6.6" width="6.8" height="7.2" rx="2.5" fill={profile.skin} />
                      <path d="M-8 3.2 C-8.4 0.2, -5.2 -1.4, -2 -1.2 C1.4 -1.4, 3.8 0.6, 3.6 3.5 C3.8 6.4, 1.2 7.8, -2 7.6 C-5.4 7.8, -8.2 6.2, -8 3.2 Z" fill="#A61830" stroke="#2B1B12" strokeWidth="1.75" strokeLinejoin="round" />
                      <path d="M-6.4 1.6 Q-3.6 4.2 -3.4 6.8 M-2.2 0.2 Q-0.8 3.5 -1 7.1 M1.2 1 Q2.4 3.8 1.6 6.5" fill="none" stroke="#620C1C" strokeWidth="1.05" strokeLinecap="round" />
                      <path d="M-6.8 6.4 Q-4.6 7.8 -2.2 6.8 Q0.2 7.8 2.4 6.4" fill="none" stroke="#F6DE99" strokeWidth="1.3" strokeLinecap="round" />
                      <circle cx="-4.2" cy="4.2" r="0.7" fill="#FFFDF0" />
                      <circle cx="-0.4" cy="3.8" r="0.7" fill="#FFFDF0" />
                    </>
                  )}
                  {profile.outfitStyle === 'anthony-ending-fairy' && (
                    <>
                      {/* Sheer lavender puff sleeve + bare lower arm */}
                      <rect x="-5.4" y="6.4" width="6.8" height="7.4" rx="2.5" fill={profile.skin} />
                      <ellipse cx="-2.2" cy="3.2" rx="5.2" ry="4.1" fill="rgba(233,213,255,0.88)" stroke="#8B5CF6" strokeWidth="1.4" />
                      <path d="M-6 5.8 Q-2 7.2 1.8 5.8" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" />
                    </>
                  )}
                  {profile.outfitStyle === 'gehlee-unicorn' && (
                    <>
                      <rect x="-5.3" y="9.4" width="6.6" height="2.4" fill="#F9A8D4" />
                      <rect x="-5.3" y="11.6" width="6.6" height="2" fill="#BAE6FD" />
                    </>
                  )}
                  {profile.outfitStyle === 'eugene-dolphin' && (
                    <>
                      <path d="M-5.8 5.2 L-11.5 9.8 L-5.8 11.4 Z" fill="#589ED9" stroke="#2B1B12" strokeWidth="1.65" strokeLinejoin="round" />
                      <rect x="-5.3" y="10.2" width="6.6" height="2.8" fill="#CBE5FA" stroke="#2B1B12" strokeWidth="1.1" />
                    </>
                  )}
                  {profile.outfitStyle === 'andrei-godzilla' && (
                    <rect x="-5.3" y="10.2" width="6.6" height="3" rx="0.9" fill="#3A4346" stroke="#2B1B12" strokeWidth="1.1" />
                  )}
                  {profile.outfitStyle === 'nathan-lapu-lapu' && (
                    <>
                      <path d="M-5 3.5 L1 3.5 M-5 6.2 L1 6.2" stroke="#2B1B12" strokeWidth="1.1" opacity="0.55" strokeLinecap="round" />
                      <rect x="-5.3" y="9.8" width="6.6" height="3" rx="0.8" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.35" />
                    </>
                  )}
                  {profile.outfitStyle === 'lans-uchiha-hyuga' && (
                    <rect x="-5.3" y="10.4" width="6.6" height="3.1" rx="1" fill="#262D3B" stroke="#181A20" strokeWidth="1.15" />
                  )}
                  {profile.outfitStyle === 'gehlee-princess-pareh' && (
                    <>
                      <rect x="-3.2" y="1" width="2.4" height="12" fill="#FFFFFF" />
                      <rect x="-5.2" y="5" width="6.4" height="2.2" fill="#FFFFFF" />
                      <rect x="-5.2" y="9.5" width="6.4" height="1.8" fill="#3B82F6" />
                      <path d="M-4.5 0.5 A3 2.5 0 0 0 1.5 0.5 Z" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.2" />
                    </>
                  )}
                  {isKpopIdol ? (
                    <g transform="translate(-2,15.8) scale(0.42)">
                      <path d="M-13 0 C-14 -7, -9 -13, -3 -12 C1 -15, 8 -14, 11 -8 C15 -4, 14 5, 9 10 C4 14, -4 14, -9 10 C-13 8, -14 4, -13 0 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="4.2" strokeLinejoin="round" />
                      <path d="M-9 7 C-4 11, 4 11, 8 7" fill="none" stroke="#E2E8F0" strokeWidth="2.4" strokeLinecap="round" />
                      <ellipse cx="0" cy="3" rx="4.8" ry="3.8" fill="#F9A8D4" />
                      <circle cx="-5.5" cy="-4.5" r="2.2" fill="#F9A8D4" />
                      <circle cx="0" cy="-6.5" r="2.2" fill="#F9A8D4" />
                      <circle cx="5.5" cy="-4.5" r="2.2" fill="#F9A8D4" />
                    </g>
                  ) : profile.outfitStyle === 'andrei-godzilla' ? (
                    <g>
                      <circle cx="-2" cy="15.3" r="3.9" fill="#4B5558" stroke="#2B1B12" strokeWidth="1.8" />
                      <polygon points="-4.9,17.6 -5.4,20.2 -3.3,18.6" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" strokeLinejoin="round" />
                      <polygon points="-3.1,18.7 -2,21.2 -0.9,18.7" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" strokeLinejoin="round" />
                      <polygon points="-0.7,18.6 1.4,20.2 0.9,17.6" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" strokeLinejoin="round" />
                    </g>
                  ) : (
                    <>
                      <circle cx="-2" cy="15.5" r="3.8" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.8" />
                      {profile.outfitStyle === 'nathan-lapu-lapu' && (
                        <g transform="translate(-4.5, 13.5) rotate(-18)">
                          {/* Carved brown hilt + silver Kampilan sword */}
                          <rect x="-1.6" y="-2" width="3.2" height="7" rx="1" fill="#7C4A26" stroke="#2B1B12" strokeWidth="1.3" />
                          <path d="M-5 -2.5 L5 -2.5 L3.8 -0.4 L-3.8 -0.4 Z" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.2" />
                          <path d="M-2.2 -2.5 L-2.6 -22 L1.4 -24.5 L3.2 -19 L2.2 -2.5 Z" fill="#E2E8F0" stroke="#2B1B12" strokeWidth="1.45" strokeLinejoin="round" />
                          <line x1="-0.4" y1="-4.5" x2="-0.6" y2="-20" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" />
                        </g>
                      )}
                      {profile.outfitStyle === 'victoria-josephine-bracken' && (
                        <g transform="translate(-4.5, 14.5) rotate(-33)">
                          <path d="M0 1 L-6.2 -11.5 Q0 -14.2 6.2 -11.5 Z" fill="#F7EEDB" stroke="#2B1B12" strokeWidth="1.45" strokeLinejoin="round" />
                          <path d="M0 0 L-3.2 -12.1 M0 0 L0 -12.8 M0 0 L3.2 -12.1" stroke="#C7B693" strokeWidth="0.9" />
                          <path d="M0 2 L-6.2 -11.4 M0 2 L6.2 -11.4" stroke="#78350F" strokeWidth="1.85" strokeLinecap="round" />
                          <circle cx="0" cy="1.8" r="1.2" fill="#FACC15" stroke="#78350F" strokeWidth="0.7" />
                        </g>
                      )}
                    </>
                  )}
                </g>
              </g>
            </g>
            )}
            {!hideRightArm && (
            <g transform="translate(54, 53)">
              <g transform={`rotate(${rightArmAngle})`}>
                <g
                  className={isWalk && !isHug ? 'animate-chibi-leg-l' : ''}
                  style={{ transformOrigin: '0px 0px' }}
                >
                  {profile.outfitStyle === 'gehlee-ball-night' ? (
                    <>
                      {/* Bare upper shoulder peeking into iridescent pastel rainbow chiffon shawl wrap */}
                      <rect x="-1.4" y="0" width="6.8" height="6.5" rx="2.8" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.7" />
                      <path
                        d="M8.8 3.2 C11.2 7.2, 10.2 12.2, 6.8 14.5 L-2.5 14.5 C-4 10.5, -3.6 5.5, -1.8 2.2 Q3.5 0.5 8.8 3.2 Z"
                        fill="#BAE6FD"
                        fillOpacity="0.94"
                        stroke="#64748B"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                      <path d="M7 5.2 C8.2 8.8, 6.8 12, 4 13.8" fill="none" stroke="#DDD6FE" strokeWidth="2.6" strokeLinecap="round" />
                      <path d="M3.4 4.2 C4 8, 3 11.4, 0.8 13.5" fill="none" stroke="#FBCFE8" strokeWidth="2.2" strokeLinecap="round" />
                      <path d="M-0.2 4.5 C-0.8 8.2, -1.2 11.2, -2 13.2" fill="none" stroke="#FEF08A" strokeWidth="1.9" strokeLinecap="round" />
                    </>
                  ) : profile.outfitStyle === 'victoria-josephine-bracken' ? (
                    <>
                      {/* Flared ivory baro bell sleeve w/ scalloped lace trim & embroidery */}
                      <path
                        d="M-0.8 0.5 L4.8 0.5 Q7.4 8 8 13.6 Q5 15.2 2 13.9 Q-1 15.2 -4 13.6 Q-3.4 8 -0.8 0.5 Z"
                        fill="#F5E8CE"
                        stroke="#2B1B12"
                        strokeWidth="1.95"
                        strokeLinejoin="round"
                      />
                      <path d="M-3.4 13.2 Q-0.6 15 2 13.5 Q4.6 15 7.4 13.2" fill="none" stroke="#FFFDF6" strokeWidth="1.75" strokeLinecap="round" />
                      <circle cx="-0.4" cy="11.4" r="0.75" fill="#D6C29F" />
                      <circle cx="2" cy="11.6" r="0.75" fill="#D6C29F" />
                      <circle cx="4.4" cy="11.4" r="0.75" fill="#D6C29F" />
                    </>
                  ) : (
                    <rect x="-2" y="0" width="8" height="14" rx="3.5" fill={sleeveColor} stroke="#2B1B12" strokeWidth="2" />
                  )}
                  {profile.outfitStyle === 'rams-tee-jeans' && <rect x="-1.4" y="10.5" width="6.8" height="3" fill="#FACC15" />}
                  {profile.outfitStyle === 'ringer-tee-denim' && (
                    <rect x="-3.5" y="6" width="11" height="11" rx="4" fill="#4A6FA5" stroke="#2B1B12" strokeWidth="1.8" />
                  )}
                  {isKpopIdol && <rect x="0.8" y="1.5" width="2.2" height="11.5" rx="1" fill="#F9A8D4" />}
                  {profile.outfitStyle === 'black-longsleeve-white-pants' && <rect x="-1.4" y="10.8" width="6.8" height="2.4" fill="#3F3F46" />}
                  {profile.outfitStyle === 'gehlee-pink' && <rect x="-1.4" y="10.6" width="6.8" height="2.6" fill="#F472B6" />}
                  {profile.outfitStyle === 'lorelaine-sleepy' && (
                    <rect x="-1.3" y="6.8" width="6.6" height="6.8" rx="1.5" fill={profile.skin} />
                  )}
                  {profile.outfitStyle === 'primo-jose-rizal' && (
                    <>
                      <rect x="-1.3" y="11" width="6.6" height="2.2" fill="#FFFFFF" />
                      {/* Vintage brown leather book tucked under right arm */}
                      <g transform="translate(3.5, 8) rotate(12)">
                        <rect x="-3.5" y="-5" width="8.5" height="11.5" rx="1.3" fill="#6D4325" stroke="#2B1B12" strokeWidth="1.6" />
                        <rect x="2.6" y="-4" width="2" height="9.5" fill="#FEF3C7" />
                        <line x1="-1.5" y1="-2" x2="1.6" y2="-2" stroke="#FBBF24" strokeWidth="1" />
                        <line x1="-1.5" y1="1.2" x2="1.6" y2="1.2" stroke="#FBBF24" strokeWidth="1" />
                      </g>
                    </>
                  )}
                  {profile.outfitStyle === 'primo-el-presidente' && <rect x="-1.3" y="11" width="6.6" height="2.2" fill="#E7DFCA" />}
                  {profile.outfitStyle === 'gehlee-princess' && (
                    <>
                      {/* Off-shoulder ruched crimson satin puff sleeve + ornate gold lace cuff + bare lower arm */}
                      <rect x="-1.4" y="6.6" width="6.8" height="7.2" rx="2.5" fill={profile.skin} />
                      <path d="M8 3.2 C8.4 0.2, 5.2 -1.4, 2 -1.2 C-1.4 -1.4, -3.8 0.6, -3.6 3.5 C-3.8 6.4, -1.2 7.8, 2 7.6 C5.4 7.8, 8.2 6.2, 8 3.2 Z" fill="#A61830" stroke="#2B1B12" strokeWidth="1.75" strokeLinejoin="round" />
                      <path d="M6.4 1.6 Q3.6 4.2 3.4 6.8 M2.2 0.2 Q0.8 3.5 1 7.1 M-1.2 1 Q-2.4 3.8 -1.6 6.5" fill="none" stroke="#620C1C" strokeWidth="1.05" strokeLinecap="round" />
                      <path d="M6.8 6.4 Q4.6 7.8 2.2 6.8 Q-0.2 7.8 -2.4 6.4" fill="none" stroke="#F6DE99" strokeWidth="1.3" strokeLinecap="round" />
                      <circle cx="4.2" cy="4.2" r="0.7" fill="#FFFDF0" />
                      <circle cx="0.4" cy="3.8" r="0.7" fill="#FFFDF0" />
                    </>
                  )}
                  {profile.outfitStyle === 'anthony-ending-fairy' && (
                    <>
                      {/* Sheer lavender puff sleeve + bare lower arm */}
                      <rect x="-1.4" y="6.4" width="6.8" height="7.4" rx="2.5" fill={profile.skin} />
                      <ellipse cx="2.2" cy="3.2" rx="5.2" ry="4.1" fill="rgba(233,213,255,0.88)" stroke="#8B5CF6" strokeWidth="1.4" />
                      <path d="M-1.8 5.8 Q2 7.2 6 5.8" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" />
                    </>
                  )}
                  {profile.outfitStyle === 'gehlee-unicorn' && (
                    <>
                      <rect x="-1.3" y="9.4" width="6.6" height="2.4" fill="#BAE6FD" />
                      <rect x="-1.3" y="11.6" width="6.6" height="2" fill="#F9A8D4" />
                    </>
                  )}
                  {profile.outfitStyle === 'eugene-dolphin' && (
                    <>
                      <path d="M5.8 5.2 L11.5 9.8 L5.8 11.4 Z" fill="#589ED9" stroke="#2B1B12" strokeWidth="1.65" strokeLinejoin="round" />
                      <rect x="-1.3" y="10.2" width="6.6" height="2.8" fill="#CBE5FA" stroke="#2B1B12" strokeWidth="1.1" />
                    </>
                  )}
                  {profile.outfitStyle === 'andrei-godzilla' && (
                    <rect x="-1.3" y="10.2" width="6.6" height="3" rx="0.9" fill="#3A4346" stroke="#2B1B12" strokeWidth="1.1" />
                  )}
                  {profile.outfitStyle === 'nathan-lapu-lapu' && (
                    <>
                      <path d="M-1 3.5 L5 3.5 M-1 6.2 L5 6.2" stroke="#2B1B12" strokeWidth="1.1" opacity="0.55" strokeLinecap="round" />
                      <rect x="-1.3" y="9.8" width="6.6" height="3" rx="0.8" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.35" />
                    </>
                  )}
                  {profile.outfitStyle === 'lans-uchiha-hyuga' && (
                    <rect x="-1.3" y="10.4" width="6.6" height="3.1" rx="1" fill="#262D3B" stroke="#181A20" strokeWidth="1.15" />
                  )}
                  {profile.outfitStyle === 'gehlee-princess-pareh' && (
                    <>
                      <rect x="0.8" y="1" width="2.4" height="12" fill="#FFFFFF" />
                      <rect x="-1.2" y="5" width="6.4" height="2.2" fill="#FFFFFF" />
                      <rect x="-1.2" y="9.5" width="6.4" height="1.8" fill="#3B82F6" />
                    </>
                  )}
                  {isKpopIdol ? (
                    <g transform="translate(2,15.8) scale(0.42)">
                      <path d="M-13 0 C-14 -7, -9 -13, -3 -12 C1 -15, 8 -14, 11 -8 C15 -4, 14 5, 9 10 C4 14, -4 14, -9 10 C-13 8, -14 4, -13 0 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="4.2" strokeLinejoin="round" />
                      <path d="M-9 7 C-4 11, 4 11, 8 7" fill="none" stroke="#E2E8F0" strokeWidth="2.4" strokeLinecap="round" />
                      <ellipse cx="0" cy="3" rx="4.8" ry="3.8" fill="#F9A8D4" />
                      <circle cx="-5.5" cy="-4.5" r="2.2" fill="#F9A8D4" />
                      <circle cx="0" cy="-6.5" r="2.2" fill="#F9A8D4" />
                      <circle cx="5.5" cy="-4.5" r="2.2" fill="#F9A8D4" />
                    </g>
                  ) : profile.outfitStyle === 'andrei-godzilla' ? (
                    <g>
                      <circle cx="2" cy="15.3" r="3.9" fill="#4B5558" stroke="#2B1B12" strokeWidth="1.8" />
                      <polygon points="-0.9,17.6 -1.4,20.2 0.7,18.6" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" strokeLinejoin="round" />
                      <polygon points="0.9,18.7 2,21.2 3.1,18.7" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" strokeLinejoin="round" />
                      <polygon points="3.3,18.6 5.4,20.2 4.9,17.6" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" strokeLinejoin="round" />
                    </g>
                  ) : (
                    <>
                      <circle cx="2" cy="15.5" r="3.8" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.8" />
                      {profile.outfitStyle === 'nathan-lapu-lapu' && (
                        <g transform="translate(5.2, 8.5) rotate(12)">
                          {/* Carved wooden Kalasag shield with tribal diamond trim */}
                          <path d="M0 -13 L6.5 -9.5 L6.5 9.5 L0 13 L-6.5 9.5 L-6.5 -9.5 Z" fill="#8B5A2B" stroke="#2B1B12" strokeWidth="1.75" strokeLinejoin="round" />
                          <polygon points="0,-7.5 3.6,0 0,7.5 -3.6,0" fill="#B47B44" stroke="#5C3A21" strokeWidth="1" />
                          <path d="M-4 -4 L0 -6.5 L4 -4 M-4 4 L0 6.5 L4 4" fill="none" stroke="#5C3A21" strokeWidth="1" strokeLinecap="round" />
                          <circle cx="0" cy="0" r="1.4" fill="#FACC15" stroke="#2B1B12" strokeWidth="0.7" />
                        </g>
                      )}
                      {profile.outfitStyle === 'race-glasses-coffee' && (
                        <g transform="translate(5.5, 13.5) rotate(14)">
                          <polygon points="-3.6,-3.5 3.6,-3.5 2.7,5.5 -2.7,5.5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
                          <rect x="-3.1" y="-0.6" width="6.2" height="3.2" fill="#B45309" />
                          <rect x="-4.1" y="-5" width="8.2" height="2" rx="0.8" fill="#334155" stroke="#2B1B12" strokeWidth="1.2" />
                        </g>
                      )}
                      {(profile.outfitStyle === 'gehlee-unicorn' ||
                        profile.outfitStyle === 'anthony-ending-fairy') && (
                        <g transform="translate(5.5, 14) rotate(26)">
                          {/* Soft warm glow halo behind star */}
                          <circle cx="0" cy="-14.5" r="7.5" fill="#FEF08A" opacity="0.38" />
                          {/* White/silver wand shaft */}
                          <line x1="0" y1="3.5" x2="0" y2="-13" stroke="#94A3B8" strokeWidth="3.2" strokeLinecap="round" />
                          <line x1="0" y1="3.5" x2="0" y2="-13" stroke="#F8FAFC" strokeWidth="1.9" strokeLinecap="round" />
                          {/* Pink ribbon bow with fluttering tails */}
                          <path d="M-1 -8.5 L-4.4 -3.2 L-1.8 -3.8 Z" fill="#F472B6" stroke="#2B1B12" strokeWidth="0.7" strokeLinejoin="round" />
                          <path d="M1 -8.5 L4.4 -3.2 L1.8 -3.8 Z" fill="#EC4899" stroke="#2B1B12" strokeWidth="0.7" strokeLinejoin="round" />
                          <ellipse cx="-2.9" cy="-9.2" rx="2.8" ry="1.5" transform="rotate(-18 -2.9 -9.2)" fill="#F9A8D4" stroke="#2B1B12" strokeWidth="0.85" />
                          <ellipse cx="2.9" cy="-9.2" rx="2.8" ry="1.5" transform="rotate(18 2.9 -9.2)" fill="#F472B6" stroke="#2B1B12" strokeWidth="0.85" />
                          <circle cx="0" cy="-9.1" r="1.15" fill="#F472B6" stroke="#2B1B12" strokeWidth="0.65" />
                          <polygon points="0,-21 1.9,-16.5 6.8,-16.2 3,-13.3 4.2,-8.5 0,-11.2 -4.2,-8.5 -3,-13.3 -6.8,-16.2 -1.9,-16.5" fill="#FDE047" stroke="#B45309" strokeWidth="1.1" strokeLinejoin="round" />
                          <circle cx="0" cy="-14.4" r="1.6" fill="#FFFBEB" />
                          {profile.outfitStyle === 'anthony-ending-fairy' && (
                            <>
                              <path d="M-8.6 -18.5 L-7.8 -20.5 L-7.0 -18.5 L-5.0 -17.7 L-7.0 -16.9 L-7.8 -14.9 L-8.6 -16.9 L-10.6 -17.7 Z" fill="#FFFFFF" opacity="0.95" />
                              <circle cx="8.2" cy="-20.2" r="1.25" fill="#FEF08A" />
                              <circle cx="9.2" cy="-11.4" r="0.95" fill="#FFFFFF" />
                            </>
                          )}
                        </g>
                      )}
                    </>
                  )}
                </g>
              </g>
            </g>
            )}
            </>
            )}
          </>
        )}

        {/* Outfits matching renderer.ts */}
        {profile.outfitStyle === 'cardigan-jeans' && (
          <>
            <rect x="25" y="48" width="30" height="20" rx="5" fill="#E12D39" stroke="#2B1B12" strokeWidth="2.4" />
            <rect x="25" y="65" width="30" height="10" rx="4" fill="#3E5C82" stroke="#2B1B12" strokeWidth="2.4" />
            <circle cx="40" cy="53" r="1.3" fill="#FFFDF8" />
            <circle cx="40" cy="58" r="1.3" fill="#FFFDF8" />
            <circle cx="40" cy="63" r="1.3" fill="#FFFDF8" />
          </>
        )}
        {profile.outfitStyle === 'gehlee-kpop-idol' && (
          <>
            <rect x="27" y="58" width="26" height="9" rx="2" fill={profile.skin} />
            <rect x="25" y="48" width="30" height="13.5" rx="5" fill="#FCE7F3" stroke="#2B1B12" strokeWidth="2.4" />
            <rect x="26" y="58" width="28" height="3" fill="#F5CFE3" />
            <line x1="30" y1="58.2" x2="30" y2="61" stroke="#2B1B12" strokeWidth="1" opacity="0.22" />
            <line x1="35" y1="58.2" x2="35" y2="61" stroke="#2B1B12" strokeWidth="1" opacity="0.22" />
            <line x1="45" y1="58.2" x2="45" y2="61" stroke="#2B1B12" strokeWidth="1" opacity="0.22" />
            <line x1="50" y1="58.2" x2="50" y2="61" stroke="#2B1B12" strokeWidth="1" opacity="0.22" />
            <rect x="25" y="48" width="30" height="13.5" rx="5" fill="none" stroke="#2B1B12" strokeWidth="2.4" />
            <line x1="40" y1="49" x2="40" y2="61.5" stroke="#CBD5E1" strokeWidth="2.1" />
            <rect x="38.7" y="51" width="2.6" height="3" rx="0.7" fill="#94A3B8" />
            <path d="M36.5 49.8 L35.8 55.8 M43.5 49.8 L44.2 55.8" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="35.8" cy="56.1" r="1" fill="#CBD5E1" />
            <circle cx="44.2" cy="56.1" r="1" fill="#CBD5E1" />
            <path d="M31 48.8 Q40 55.5 49 48.8" fill="none" stroke="#2B1B12" strokeWidth="2" strokeLinecap="round" />
            <path d="M25.5 65 L54.5 65 L57 75.5 Q40 78 23 75.5 Z" fill="#FCE7F3" stroke="#2B1B12" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M23.5 73.2 Q40 75.5 56.5 73.2 L57 75.5 Q40 78 23 75.5 Z" fill="#F5CFE3" />
            <line x1="32" y1="69" x2="30.5" y2="75.5" stroke="#2B1B12" strokeWidth="1" opacity="0.28" />
            <line x1="48" y1="69" x2="49.5" y2="75.5" stroke="#2B1B12" strokeWidth="1" opacity="0.28" />
            <rect x="26" y="65.5" width="28" height="3.3" fill="#E0F2FE" stroke="#2B1B12" strokeWidth="1.3" />
            <path d="M40 68.5 L36.5 72.5 M40 68.5 L43.5 72.5" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="40" cy="68.5" r="1.35" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.8" />
          </>
        )}
        {profile.outfitStyle === 'gehlee-princess-pareh' && (
          <>
            <rect x="25" y="65" width="30" height="10" rx="4" fill="#3E5C82" stroke="#2B1B12" strokeWidth="2.4" />
            <rect x="25" y="48" width="30" height="19" rx="5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.4" />
            <ellipse cx="29" cy="49.5" rx="4.2" ry="2.3" transform="rotate(-10 29 49.5)" fill={profile.skin} />
            <rect x="24" y="48.5" width="12" height="19" rx="3.5" fill="#93C5FD" stroke="#2B1B12" strokeWidth="2" />
            <rect x="28.5" y="49.5" width="3" height="17" fill="#FFFFFF" />
            <rect x="25" y="55" width="10" height="2.8" fill="#FFFFFF" />
            <rect x="25" y="61" width="10" height="2.2" fill="#3B82F6" />
            <rect x="44" y="48.5" width="12" height="19" rx="3.5" fill="#93C5FD" stroke="#2B1B12" strokeWidth="2" />
            <rect x="48.5" y="49.5" width="3" height="17" fill="#FFFFFF" />
            <rect x="45" y="55" width="10" height="2.8" fill="#FFFFFF" />
            <rect x="45" y="61" width="10" height="2.2" fill="#3B82F6" />
            <rect x="39.5" y="53.5" width="11.5" height="5.2" rx="1.2" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.3" />
            <rect x="41.2" y="55.3" width="8" height="1.8" fill="#FFFFFF" />
          </>
        )}
        {profile.outfitStyle === 'patchwork-halter' && (
          <>
            <rect x="26" y="65" width="28" height="10" rx="3" fill="#4B6B94" stroke="#2B1B12" strokeWidth="2.2" />
            <polygon points="27,50 53,50 57,68 23,68" fill="#C084FC" stroke="#2B1B12" strokeWidth="2.2" />
            <rect x="28" y="51" width="11" height="8" fill="#FB923C" />
            <rect x="26" y="59" width="13" height="8" fill="#93C5FD" />
            <rect x="40" y="56" width="7" height="11" fill="#FDE047" />
            <rect x="47" y="57" width="7" height="10" fill="#F472B6" />
            <polyline points="35,46 40,51 45,46" fill="none" stroke="#38BDF8" strokeWidth="2.2" />
          </>
        )}
        {profile.outfitStyle === 'shirt-tie' && (
          <>
            <rect x="25" y="48" width="30" height="17" rx="5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.4" />
            <rect x="25" y="64" width="30" height="11" rx="4" fill="#374151" stroke="#2B1B12" strokeWidth="2.4" />
            <polygon points="38,49 42,49 43,62 40,66 37,62" fill="#1E293B" stroke="#2B1B12" strokeWidth="1.5" />
          </>
        )}
        {profile.outfitStyle === 'teal-tunic' && (
          <>
            <rect x="24" y="48" width="32" height="29" rx="7" fill="#0F4C4C" stroke="#2B1B12" strokeWidth="2.5" />
            <rect x="32" y="48" width="16" height="4" fill="#156060" />
          </>
        )}
        {profile.outfitStyle === 'pink-dress' && (
          <>
            <polygon points="27,50 53,50 58,76 22,76" fill="#FBCFE8" stroke="#2B1B12" strokeWidth="2.4" />
            <line x1="30" y1="47" x2="30" y2="51" stroke="#F472B6" strokeWidth="2" />
            <line x1="50" y1="47" x2="50" y2="51" stroke="#F472B6" strokeWidth="2" />
            <path d="M34 48 A6 4 0 0 0 46 48" fill="none" stroke="#FFFFFF" strokeWidth="2.2" />
          </>
        )}
        {profile.outfitStyle === 'white-jumpsuit' && (
          <>
            <rect x="25" y="48" width="30" height="27" rx="6" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="2.5" />
            <rect x="28" y="53" width="8" height="6" fill="none" stroke="#94A3B8" strokeWidth="1.6" />
            <rect x="44" y="53" width="8" height="6" fill="none" stroke="#94A3B8" strokeWidth="1.6" />
            <line x1="25" y1="62" x2="55" y2="62" stroke="#94A3B8" strokeWidth="1.6" />
          </>
        )}
        {profile.outfitStyle === 'tee-khaki' && (
          <>
            <rect x="25" y="48" width="30" height="17" rx="5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.4" />
            <rect x="25" y="63" width="30" height="12" rx="4" fill="#D6C3A5" stroke="#2B1B12" strokeWidth="2.4" />
          </>
        )}
        {profile.outfitStyle === 'gold-coord' && (
          <>
            <rect x="26" y="51" width="28" height="13" rx="4" fill="#D4A738" stroke="#2B1B12" strokeWidth="2.4" />
            <rect x="25" y="65" width="30" height="10" rx="4" fill="#C99B2B" stroke="#2B1B12" strokeWidth="2.4" />
          </>
        )}
        {profile.outfitStyle === 'white-halter-dress' && (
          <>
            <rect x="25" y="64" width="30" height="11.5" rx="4" fill="#1E242D" stroke="#2B1B12" strokeWidth="2.3" />
            <rect x="25" y="49" width="30" height="18" rx="4.5" fill="#1E242D" stroke="#2B1B12" strokeWidth="2.3" />
            <rect x="24" y="47.5" width="32" height="6.2" rx="3" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.1" />
            <rect x="32" y="56.5" width="16" height="4.5" rx="1.2" fill="#DC2626" />
            <text x="40" y="60" textAnchor="middle" fontSize="3.4" fontWeight="900" fill="#FFFFFF">VICTORIA</text>
          </>
        )}
        {profile.outfitStyle === 'pink-tube-dress' && (
          <>
            <rect x="28" y="47" width="24" height="6" rx="3" fill={profile.skin} />
            <polygon points="27,52 53,52 57,76 23,76" fill="#DDA5AA" stroke="#2B1B12" strokeWidth="2.4" />
          </>
        )}
        {profile.outfitStyle === 'rams-tee-jeans' && (
          <>
            <rect x="25" y="48" width="30" height="18" rx="5" fill="#2563EB" stroke="#2B1B12" strokeWidth="2.4" />
            <rect x="32" y="53" width="16" height="7" rx="2" fill="#FACC15" />
            <rect x="25" y="64" width="30" height="11" rx="4" fill="#3B5B8C" stroke="#2B1B12" strokeWidth="2.4" />
          </>
        )}
        {profile.outfitStyle === 'red-hoodie-cross' && (
          <>
            <rect x="24" y="48" width="32" height="20" rx="6" fill="#B9504D" stroke="#2B1B12" strokeWidth="2.4" />
            <rect x="31" y="59" width="18" height="6.5" rx="2.5" fill="#A6413E" stroke="#2B1B12" strokeWidth="1.5" />
            <polyline points="35,48 40,54 45,48" fill="none" stroke="#E2E8F0" strokeWidth="1.8" />
            <line x1="40" y1="52" x2="40" y2="58" stroke="#E2E8F0" strokeWidth="1.8" />
            <line x1="37.5" y1="54.5" x2="42.5" y2="54.5" stroke="#E2E8F0" strokeWidth="1.8" />
            <rect x="25" y="65" width="30" height="10" rx="4" fill="#33353A" stroke="#2B1B12" strokeWidth="2.2" />
          </>
        )}
        {profile.outfitStyle === 'white-sweatshirt-cross' && (
          <>
            <rect x="24" y="48" width="32" height="19" rx="6" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="2.4" />
            <polyline points="35,48 40,54 45,48" fill="none" stroke="#64748B" strokeWidth="1.7" />
            <line x1="40" y1="52" x2="40" y2="58" stroke="#64748B" strokeWidth="1.7" />
            <rect x="43.5" y="49" width="4" height="5" rx="1" fill="#1E293B" />
            <rect x="25" y="65" width="30" height="10" rx="4" fill="#33353A" stroke="#2B1B12" strokeWidth="2.2" />
          </>
        )}
        {profile.outfitStyle === 'ringer-tee-denim' && (
          <>
            <rect x="25" y="48" width="30" height="17" rx="5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.4" />
            <rect x="25" y="63" width="30" height="12" rx="4" fill="#314B6E" stroke="#2B1B12" strokeWidth="2.4" />
            <rect x="25" y="63" width="30" height="3.5" fill="#27272A" />
            <rect x="38" y="63" width="4" height="3.5" fill="#CBD5E1" />
          </>
        )}
        {profile.outfitStyle === 'brown-bomber-tee' && (
          <>
            <rect x="24" y="48" width="32" height="19" rx="6" fill="#9C6B49" stroke="#2B1B12" strokeWidth="2.4" />
            <rect x="35" y="49" width="10" height="17" fill="#262629" stroke="#2B1B12" strokeWidth="1.6" />
            <rect x="25" y="65" width="30" height="10" rx="4" fill="#33353A" stroke="#2B1B12" strokeWidth="2.2" />
          </>
        )}
        {profile.outfitStyle === 'white-tank-pants' && (
          <>
            <rect x="27" y="47" width="26" height="6" rx="3" fill={profile.skin} />
            <rect x="26" y="48" width="28" height="18" rx="5" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="2.4" />
            <path d="M33.5 47 A6.5 5 0 0 0 46.5 47" fill={profile.skin} stroke="#2B1B12" strokeWidth="2" />
            <rect x="25" y="64" width="30" height="11" rx="4" fill="#2D333F" stroke="#2B1B12" strokeWidth="2.2" />
          </>
        )}
        {profile.outfitStyle === 'black-tee-pants' && (
          <>
            <rect x="25" y="48" width="30" height="18" rx="5" fill="#1F2024" stroke="#2B1B12" strokeWidth="2.4" />
            <path d="M34.5 48 A5.5 4 0 0 0 45.5 48" fill="none" stroke="#3F3F46" strokeWidth="1.8" />
            <rect x="25" y="64" width="30" height="11" rx="4" fill="#33353A" stroke="#2B1B12" strokeWidth="2.2" />
          </>
        )}
        {profile.outfitStyle === 'black-longsleeve-white-pants' && (
          <>
            <rect x="24" y="48" width="32" height="19" rx="6" fill="#1F2024" stroke="#2B1B12" strokeWidth="2.4" />
            <path d="M34.5 48 A5.5 4 0 0 0 45.5 48" fill="none" stroke="#3F3F46" strokeWidth="1.8" />
            <rect x="25" y="64" width="30" height="11" rx="4" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="2.3" />
            <line x1="26" y1="67.5" x2="54" y2="67.5" stroke="#CBD5E1" strokeWidth="1.5" />
            <line x1="40" y1="67.5" x2="40" y2="73.5" stroke="#CBD5E1" strokeWidth="1.5" />
          </>
        )}
        {profile.outfitStyle === 'nathan-papa-geng-geng' && (
          <>
            {/* Flowing cream-white robe with diagonal shoulder shawl & tied rope belt */}
            <path
              d="M25 48 L55 48 L59 78 Q40 82 21 78 Z"
              fill="#F8F5EE"
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M34 48 L40 53 L46 48" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.6" />
            <path
              d="M24 63 L49 48 L53 50 L24 67 Z"
              fill="#EFEAE0"
              stroke="#2B1B12"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <rect x="24" y="63.5" width="32" height="4" rx="1.5" fill="#C8A878" stroke="#2B1B12" strokeWidth="1.6" />
            <path d="M43 66 L41 75 M46 66 L48 75" stroke="#A88757" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}
        {profile.outfitStyle === 'gehlee-ball-night' && (
          <>
            {/* Bare neckline + sparkly ice-silver strapless sweetheart slit gown + white heels */}
            <rect x="28" y="47" width="24" height="6" rx="3" fill={profile.skin} />
            <ellipse cx="35.5" cy="88.5" rx="3.8" ry="2" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
            <ellipse cx="45.8" cy="88.5" rx="3.8" ry="2" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
            <path
              d="M27.5 52 Q34 56 40 53.2 Q46 56 52.5 52 C53.8 60, 54 71, 55.2 87.5 L49 87.5 Q47.2 76.5 44.5 72.5 Q42.5 77.5 41.8 87.5 L25.2 87.5 C26.2 71, 26.2 60, 27.5 52 Z"
              fill="#E2E8F0"
              stroke="#334155"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <path d="M27.8 53 Q34 57 40 54.4 Q46 57 52.2 53" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
            {/* Crisp princess seams & waist curve */}
            <path d="M31.5 60.5 Q40 63.5 48.5 60.5 M33.8 54.5 L31 85.8 M40 54 L40 85.8 M46.2 54.5 L47.2 72.8" fill="none" stroke="#94A3B8" strokeWidth="1.15" strokeLinecap="round" />
            {/* Glitter silver dots */}
            <circle cx="31.5" cy="57.5" r="0.95" fill="#FFFFFF" />
            <circle cx="37" cy="59.5" r="0.95" fill="#FFFFFF" />
            <circle cx="43" cy="59.5" r="0.95" fill="#FFFFFF" />
            <circle cx="48.5" cy="57.5" r="0.95" fill="#FFFFFF" />
            <circle cx="29.8" cy="69" r="0.95" fill="#FFFFFF" />
            <circle cx="36" cy="72" r="0.95" fill="#FFFFFF" />
            <circle cx="49" cy="69" r="0.95" fill="#FFFFFF" />
            <circle cx="30" cy="80" r="0.95" fill="#FFFFFF" />
            <circle cx="37.5" cy="82.5" r="0.95" fill="#FFFFFF" />
            <circle cx="51.5" cy="80" r="0.95" fill="#FFFFFF" />
          </>
        )}
        {profile.outfitStyle === 'robbie-paisley' && (
          <>
            <rect x="25" y="48" width="30" height="22" rx="5" fill="#2552B8" stroke="#2B1B12" strokeWidth="2.4" />
            <polygon points="35,48 40,54 45,48" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.5" />
            <circle cx="31" cy="55" r="2.2" fill="#FFFFFF" />
            <circle cx="49" cy="55" r="2.2" fill="#FFFFFF" />
            <circle cx="35" cy="64" r="2.3" fill="#FFFFFF" />
            <circle cx="46" cy="64" r="2.1" fill="#FFFFFF" />
          </>
        )}
        {profile.outfitStyle === 'ethan-maroon-jersey' && (
          <>
            <rect x="25" y="48" width="30" height="22" rx="5" fill="#1E293B" stroke="#2B1B12" strokeWidth="2.4" />
            <rect x="24.5" y="48" width="9.5" height="22" rx="4" fill="#7F1D2C" stroke="#2B1B12" strokeWidth="2.2" />
            <rect x="46" y="48" width="9.5" height="22" rx="4" fill="#7F1D2C" stroke="#2B1B12" strokeWidth="2.2" />
            <text x="40" y="63" textAnchor="middle" fontSize="11" fontWeight="900" fill="#E2E8F0" stroke="#DC2626" strokeWidth="0.8">7</text>
          </>
        )}
        {profile.outfitStyle === 'calix-pageant-suit' && (
          <>
            <rect x="25" y="48" width="30" height="23" rx="5" fill="#5C4332" stroke="#2B1B12" strokeWidth="2.4" />
            <polygon points="34,48 40,58 46,48" fill="#FFFFFF" />
            <polygon points="39,50 41,50 41.5,58 38.5,58" fill="#0F766E" />
            <path d="M26 49 L33 49 L54 70 L47 70 Z" fill="#F8FAFC" stroke="#059669" strokeWidth="1.8" />
          </>
        )}
        {profile.outfitStyle === 'nicole-pink-tiedye' && (
          <>
            <rect x="29" y="48" width="22" height="6" rx="3" fill={profile.skin} />
            <rect x="28" y="52" width="24" height="12" rx="4" fill="#F472B6" stroke="#2B1B12" strokeWidth="2.2" />
            <circle cx="34" cy="57" r="2.8" fill="#FB923C" />
            <circle cx="45" cy="59" r="2.5" fill="#FDE047" />
            <path d="M27 63 L53 63 L57 76 Q48 78 40 76 Q32 78 23 76 Z" fill="#FFFDF8" stroke="#2B1B12" strokeWidth="2.2" />
          </>
        )}
        {profile.outfitStyle === 'raheel-boxer' && (
          <>
            <rect x="28" y="48" width="24" height="6" rx="3" fill={profile.skin} />
            <path d="M27 50 L33 50 Q40 55 47 50 L53 50 L54 66 L26 66 Z" fill="#18181B" stroke="#2B1B12" strokeWidth="2.3" />
            <rect x="25.5" y="65" width="29" height="12" rx="3.5" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="2.2" />
            <rect x="26.5" y="65.5" width="27" height="2.8" fill="#DC2626" />
            {/* Prominent red boxing gloves on both hands */}
            <g transform="translate(18, 67)">
              <rect x="-4.2" y="-4.5" width="8.4" height="3.5" rx="1.4" fill="#18181B" stroke="#2B1B12" strokeWidth="1.6" />
              <ellipse cx="0" cy="1.2" rx="6" ry="5.4" fill="#DC2626" stroke="#2B1B12" strokeWidth="2" />
              <ellipse cx="1.6" cy="-0.8" rx="2" ry="1.2" fill="#FFFFFF" opacity="0.45" />
            </g>
            <g transform="translate(62, 67)">
              <rect x="-4.2" y="-4.5" width="8.4" height="3.5" rx="1.4" fill="#18181B" stroke="#2B1B12" strokeWidth="1.6" />
              <ellipse cx="0" cy="1.2" rx="6" ry="5.4" fill="#DC2626" stroke="#2B1B12" strokeWidth="2" />
              <ellipse cx="-1.6" cy="-0.8" rx="2" ry="1.2" fill="#FFFFFF" opacity="0.45" />
            </g>
          </>
        )}
        {profile.outfitStyle === 'cianne-red-ruffle' && (
          <>
            <rect x="29" y="48" width="22" height="6" rx="3" fill={profile.skin} />
            <path d="M27 51 Q40 48 53 51 L56 77 Q40 80 24 77 Z" fill="#DC2626" stroke="#2B1B12" strokeWidth="2.3" />
            <path d="M27 58 Q40 62 53 58 M26 67 Q40 70 54 67" fill="none" stroke="#991B1B" strokeWidth="1.6" />
          </>
        )}
        {profile.outfitStyle === 'shea-silver-corset' && (
          <>
            <rect x="29" y="48" width="22" height="6" rx="3" fill={profile.skin} />
            <path d="M27 51 Q33 49 40 52.5 Q47 49 53 51 L57 81 Q40 84 23 81 Z" fill="#94A3B8" stroke="#2B1B12" strokeWidth="2.3" />
            <circle cx="31" cy="53" r="1.3" fill="#FFFFFF" />
            <circle cx="40" cy="55" r="1.3" fill="#FFFFFF" />
            <circle cx="49" cy="53" r="1.3" fill="#FFFFFF" />
            <circle cx="35" cy="65" r="1.3" fill="#FFFFFF" />
            <circle cx="45" cy="65" r="1.3" fill="#FFFFFF" />
          </>
        )}
        {profile.outfitStyle === 'ahtisa-muph-sash' && (
          <>
            <rect x="29" y="48" width="22" height="6" rx="3" fill={profile.skin} />
            <path d="M27 51 L53 51 L55 78 Q40 81 25 78 Z" fill="#18181B" stroke="#2B1B12" strokeWidth="2.3" />
            <path d="M26 49.5 L34 49.5 L54.5 76 L46.5 76 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.6" />
            <line x1="31" y1="54" x2="49" y2="73" stroke="#1E293B" strokeWidth="1.6" strokeDasharray="3 2" />
          </>
        )}
        {profile.outfitStyle === 'andrei-converge-9' && (
          <>
            <rect x="29" y="48" width="22" height="5" rx="2.5" fill={profile.skin} />
            <path d="M27 49 L34 49 Q40 54 46 49 L53 49 L54 67 L26 67 Z" fill="#4C2A85" stroke="#2B1B12" strokeWidth="2.3" />
            <rect x="27" y="50" width="2.5" height="16" fill="#2DD4BF" />
            <rect x="50.5" y="50" width="2.5" height="16" fill="#2DD4BF" />
            <text x="40" y="63" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">9</text>
            <rect x="25.5" y="66" width="29" height="10" rx="3" fill="#3B1E6E" stroke="#2B1B12" strokeWidth="2.2" />
          </>
        )}
        {profile.outfitStyle === 'gehlee-pink' && (
          <>
            {/* Light blue denim shorts */}
            <rect x="25" y="66.5" width="30" height="10" rx="3.5" fill="#93C5FD" stroke="#2B1B12" strokeWidth="2.2" />
            <line x1="40" y1="68" x2="40" y2="76" stroke="#3B82F6" strokeWidth="1.4" />
            {/* Oversized pastel pink knit sweater with crimson ribbon bow prints */}
            <rect x="23" y="48" width="34" height="20.5" rx="6.5" fill="#F9A8D4" stroke="#2B1B12" strokeWidth="2.4" />
            <rect x="25" y="64.5" width="30" height="3.2" rx="1.2" fill="#F472B6" />
            <path d="M33 48.5 Q40 53 47 48.5" fill="none" stroke="#EC4899" strokeWidth="1.8" />
            {/* Upper-right crimson ribbon bow print */}
            <g transform="translate(45, 55.5)">
              <ellipse cx="-2.8" cy="0" rx="2.7" ry="1.6" fill="none" stroke="#DC2626" strokeWidth="1.4" />
              <ellipse cx="2.8" cy="0" rx="2.7" ry="1.6" fill="none" stroke="#DC2626" strokeWidth="1.4" />
              <path d="M-0.8 1 L-2.4 4.2 M0.8 1 L2.4 4.2" stroke="#DC2626" strokeWidth="1.3" strokeLinecap="round" />
              <circle cx="0" cy="0" r="1.2" fill="#DC2626" />
            </g>
            {/* Lower-left crimson ribbon bow print */}
            <g transform="translate(33, 61) scale(0.82)">
              <ellipse cx="-2.8" cy="0" rx="2.7" ry="1.6" fill="none" stroke="#DC2626" strokeWidth="1.4" />
              <ellipse cx="2.8" cy="0" rx="2.7" ry="1.6" fill="none" stroke="#DC2626" strokeWidth="1.4" />
              <path d="M-0.8 1 L-2.4 4.2 M0.8 1 L2.4 4.2" stroke="#DC2626" strokeWidth="1.3" strokeLinecap="round" />
              <circle cx="0" cy="0" r="1.2" fill="#DC2626" />
            </g>
          </>
        )}
        {profile.outfitStyle === 'race-glasses-coffee' && (
          <>
            {/* Wide baggy charcoal/slate shorts */}
            <path
              d="M23.5 64 L56.5 64 L58 78.5 L42 78.5 L40 73 L38 78.5 L22 78.5 Z"
              fill="#334155"
              stroke="#2B1B12"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <line x1="25" y1="75" x2="37" y2="75" stroke="#475569" strokeWidth="1.3" />
            <line x1="43" y1="75" x2="55" y2="75" stroke="#475569" strokeWidth="1.3" />
            {/* Relaxed white sweatshirt */}
            <rect x="24" y="48" width="32" height="19" rx="6" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="2.4" />
            <path d="M33.5 48.5 Q40 53 46.5 48.5" fill="none" stroke="#94A3B8" strokeWidth="1.8" />
            <rect x="26" y="63.2" width="28" height="3" rx="1" fill="#E2E8F0" />
          </>
        )}
        {profile.outfitStyle === 'lorelaine-sleepy' && (
          <>
            {/* Bright hot-pink/magenta casual shorts (NO box!) */}
            <path
              d="M25 65.5 L55 65.5 L56.5 76.5 L41.5 76.5 L40 73 L38.5 76.5 L23.5 76.5 Z"
              fill="#EC4899"
              stroke="#2B1B12"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M38 66.5 L36.5 71 M42 66.5 L43.5 71" stroke="#FBCFE8" strokeWidth="1.4" strokeLinecap="round" />
            {/* Relaxed black V-neck t-shirt */}
            <rect x="24.5" y="48" width="31" height="19" rx="5.5" fill="#1F2024" stroke="#2B1B12" strokeWidth="2.4" />
            <polygon points="34,48 40,54.5 46,48" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.6" />
          </>
        )}
        {profile.outfitStyle === 'primo-jose-rizal' && (
          <>
            {/* Dark charcoal Victorian trousers */}
            <rect x="25" y="66" width="30" height="10" rx="3.5" fill="#1F2024" stroke="#2B1B12" strokeWidth="2.2" />
            {/* Charcoal Victorian overcoat + waistcoat + crisp white collar & cravat */}
            <path
              d="M24 48 L56 48 L57.5 73 L43 73 L40 67 L37 73 L22.5 73 Z"
              fill="#2D2D30"
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <polygon points="34.5,48 45.5,48 43.5,67 36.5,67" fill="#3F3F46" stroke="#2B1B12" strokeWidth="1.4" />
            <polygon points="35.5,48 44.5,48 42.5,56.5 37.5,56.5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.3" />
            {/* Black cravat / Victorian bowtie */}
            <polygon points="37,51.5 43,51.5 42,54.5 38,54.5" fill="#18181B" />
            <circle cx="40" cy="53" r="1.4" fill="#18181B" />
            <path d="M32 48 L36.5 59 M48 48 L43.5 59" stroke="#52525B" strokeWidth="1.6" />
            <circle cx="40" cy="59.5" r="1.1" fill="#A1A1AA" />
            <circle cx="40" cy="63.5" r="1.1" fill="#A1A1AA" />
          </>
        )}
        {profile.outfitStyle === 'primo-el-presidente' && (
          <>
            {/* Formal charcoal-gray slacks */}
            <rect x="25" y="66" width="30" height="10" rx="3.5" fill="#4B5563" stroke="#2B1B12" strokeWidth="2.2" />
            {/* Embroidered ivory/cream Barong Tagalog */}
            <rect x="24" y="48" width="32" height="23.5" rx="5.5" fill="#F6F1E2" stroke="#2B1B12" strokeWidth="2.4" />
            {/* Callado vertical chest embroidery bands */}
            <rect x="31.5" y="51.5" width="4.2" height="18.5" rx="1" fill="#E3DAC3" stroke="#C8BC9D" strokeWidth="0.9" />
            <rect x="44.3" y="51.5" width="4.2" height="18.5" rx="1" fill="#E3DAC3" stroke="#C8BC9D" strokeWidth="0.9" />
            {/* Pointed white collar + 3 dark buttons */}
            <polygon points="33,48 39.5,53.5 40,48" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="47,48 40.5,53.5 40,48" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
            <line x1="40" y1="53" x2="40" y2="63" stroke="#C8BC9D" strokeWidth="1.2" />
            <circle cx="40" cy="55.2" r="1.1" fill="#2B1B12" />
            <circle cx="40" cy="58.5" r="1.1" fill="#2B1B12" />
            <circle cx="40" cy="61.8" r="1.1" fill="#2B1B12" />
          </>
        )}
        {profile.outfitStyle === 'gehlee-princess' && (
          <>
            {/* Bare off-shoulder neckline + gold chain ruby teardrop & pearl necklace */}
            <rect x="28" y="45.8" width="24" height="6.8" rx="3" fill={profile.skin} />
            <path d="M32.2 46.3 Q40 50.8 47.8 46.3" fill="none" stroke="#EAB85E" strokeWidth="1.15" />
            <circle cx="34.8" cy="47.8" r="0.8" fill="#FFFDF0" />
            <circle cx="37.4" cy="48.9" r="0.7" fill="#C8102E" />
            <circle cx="42.6" cy="48.9" r="0.7" fill="#C8102E" />
            <circle cx="45.2" cy="47.8" r="0.8" fill="#FFFDF0" />
            <path d="M40 48.2 Q41.8 50.2 40 51.8 Q38.2 50.2 40 48.2 Z" fill="#C8102E" stroke="#F6DE99" strokeWidth="0.75" />
            {/* Tiny ivory princess heels barely peeking beneath front hem */}
            <ellipse cx="35.8" cy="91.2" rx="3.4" ry="2.2" fill="#FFF9EE" stroke="#5A4223" strokeWidth="1.15" />
            <ellipse cx="44.2" cy="91.2" rx="3.4" ry="2.2" fill="#FFF9EE" stroke="#5A4223" strokeWidth="1.15" />
            {/* HUGE floor-length 3-tier heavily ruffled crimson satin & ornate gold lace ballgown */}
            <path
              d="M31 59.5 L49 59.5 C61.5 67.5, 70 77.5, 69 89.2 Q55 94 40 91.6 Q25 94 11 89.2 C10 77.5, 18.5 67.5, 31 59.5 Z"
              fill="#8B1228"
              stroke="#2B1B12"
              strokeWidth="2.25"
              strokeLinejoin="round"
            />
            {/* Tier 3 (Bottom billowing ruffled tier w/ rich crimson pleats & ornate scalloped gold lace embroidery) */}
            <path
              d="M14 80 C20 84, 28 81.2, 34 85 C37.5 82.2, 42.5 82.2, 46 85 C52 81.2, 60 84, 66 80 L68.6 88.4 Q64 92 58 89.2 Q52 93 46 89.8 Q40 93.2 34 89.8 Q28 93 22 89.2 Q16 92 11.4 88.4 Z"
              fill="#B21B35"
              stroke="#2B1B12"
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
            <path d="M11.8 87.8 Q16 91.2 21.8 88.2 Q27.5 92.2 34 88.8 Q40 92.4 46 88.8 Q52.5 92.2 58.2 88.2 Q64 91.2 68.2 87.8" fill="none" stroke="#F6DE99" strokeWidth="2.7" strokeLinecap="round" />
            <path d="M12.4 87.4 Q16.2 90.4 22 87.7 Q27.8 91.2 34 88.3 Q40 91.6 46 88.3 Q52.2 91.2 58 87.7 Q63.8 90.4 67.6 87.4" fill="none" stroke="#FFF9DC" strokeWidth="1.25" strokeDasharray="1.8 1.3" strokeLinecap="round" />
            {/* Tier 3 vertical pleat depth creases */}
            <path d="M21 81.6 L17.5 88.2 M28 82.6 L27 89.5 M35.5 83.4 L35 89.8 M44.5 83.4 L45 89.8 M52 82.6 L53 89.5 M59 81.6 L62.5 88.2" fill="none" stroke="#620C1C" strokeWidth="1.1" strokeLinecap="round" opacity="0.82" />
            {/* Tier 2 (Middle sweeping ruffle w/ bright satin pleats & thick gold lace border) */}
            <path
              d="M19 69.8 C25 74.2, 32 71.5, 40 75.8 C48 71.5, 55 74.2, 61 69.8 L65.2 79.4 Q59 83.2 52.5 80 Q46.5 84 40 80.8 Q33.5 84 27.5 80 Q21 83.2 14.8 79.4 Z"
              fill="#C82640"
              stroke="#2B1B12"
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
            <path d="M15.2 78.8 Q21 82.3 27.4 79.2 Q33.5 83.1 40 79.9 Q46.5 83.1 52.6 79.2 Q59 82.3 64.8 78.8" fill="none" stroke="#F6DE99" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M15.8 78.4 Q21.2 81.4 27.5 78.7 Q33.6 82.2 40 79.4 Q46.4 82.2 52.5 78.7 Q58.8 81.4 64.2 78.4" fill="none" stroke="#FFF9DC" strokeWidth="1.2" strokeDasharray="1.7 1.25" strokeLinecap="round" />
            <path d="M26 72 L23.5 78.8 M33.5 73.2 L32.5 80.2 M40 74.8 L40 80.4 M46.5 73.2 L47.5 80.2 M54 72 L56.5 78.8" fill="none" stroke="#620C1C" strokeWidth="1.1" strokeLinecap="round" opacity="0.78" />
            {/* Tier 1 (Upper cascading hip swag ruffle w/ ornate gold lace trim) */}
            <path
              d="M27.2 60 L52.8 60 L60 69.2 Q53 73.2 46.5 69.8 Q40 73.8 33.5 69.8 Q27 73.2 20 69.2 Z"
              fill="#B21B35"
              stroke="#2B1B12"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path d="M20.5 68.7 Q27 72.3 33.4 69 Q40 72.9 46.6 69 Q53 72.3 59.5 68.7" fill="none" stroke="#F6DE99" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M21 68.3 Q27.2 71.4 33.5 68.6 Q40 72 46.5 68.6 Q52.8 71.4 59 68.3" fill="none" stroke="#FFF9DC" strokeWidth="1.1" strokeDasharray="1.6 1.15" strokeLinecap="round" />
            <path d="M31.5 61.8 L28.5 68.6 M40 61.8 L40 70.5 M48.5 61.8 L51.5 68.6" fill="none" stroke="#620C1C" strokeWidth="1.05" strokeLinecap="round" opacity="0.78" />
            {/* Ornate crimson satin & gold corset bodice: scalloped ivory lace top, vertical diamond pearl buttons & double pearl swags */}
            <path
              d="M29 50.5 Q34.5 52.8 40 51.2 Q45.5 52.8 51 50.5 L48.2 60.6 Q40 62.8 31.8 60.6 Z"
              fill="#B21B35"
              stroke="#2B1B12"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path d="M29.4 51 Q32.5 53.3 35.2 51.7 Q37.8 53.3 40 51.4 Q42.2 53.3 44.8 51.7 Q47.5 53.3 50.6 51" fill="none" stroke="#FFF9DC" strokeWidth="1.55" strokeLinecap="round" />
            <path d="M33.2 52.2 L35.8 60.2 M46.8 52.2 L44.2 60.2" stroke="#620C1C" strokeWidth="1.05" opacity="0.78" strokeLinecap="round" />
            <path d="M30.5 52.1 Q35.2 56.8 40 51.9 Q44.8 56.8 49.5 52.1" fill="none" stroke="#FFFDF0" strokeWidth="1.35" strokeDasharray="1.3 0.95" strokeLinecap="round" />
            <path d="M31.6 53.5 Q35.6 58.6 40 52.7 Q44.4 58.6 48.4 53.5" fill="none" stroke="#F6DE99" strokeWidth="1.2" strokeDasharray="1.25 0.9" strokeLinecap="round" />
            <path d="M32.4 55 Q36 59.8 40 53.8 Q44 59.8 47.6 55" fill="none" stroke="#FFFDF0" strokeWidth="1" strokeDasharray="1.05 0.85" strokeLinecap="round" />
            <circle cx="40" cy="53.6" r="1.05" fill="#FFFDF0" stroke="#C59B38" strokeWidth="0.5" />
            <circle cx="40" cy="56.1" r="1.05" fill="#F6DE99" stroke="#C59B38" strokeWidth="0.5" />
            <circle cx="40" cy="58.7" r="1.05" fill="#FFFDF0" stroke="#C59B38" strokeWidth="0.5" />
            <path d="M31.4 60.5 Q40 62.9 48.6 60.5" fill="none" stroke="#F6DE99" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M40 59.6 L41.2 61.1 L40 62.6 L38.8 61.1 Z" fill="#C8102E" stroke="#F6DE99" strokeWidth="0.6" />
            {/* Foreground lush S-wave blonde side ponytail (`buntot`) draping IN FRONT of her right shoulder (viewer's left) */}
            <g>
              <path d="M23 34 C19.2 38.5, 17 44, 19.6 48.8 C17.8 52.8, 20.6 57.5, 24.4 60 C27.2 61.8, 29.8 62.6, 31.6 63.2 C30 59.8, 31.8 56.2, 30 52 C32 47.8, 30 43.2, 30.2 38.6 C30.2 36.2, 29 34.4, 27.4 33.8 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.85" strokeLinejoin="round" />
              <path d="M21.4 40.5 Q25.4 42.6 28.8 40 M20.5 47 Q25 49.4 29 46.8 M21.8 53.5 Q26 56.2 29.4 53.2 M24.4 58.6 Q27.5 60.4 29.8 59.2" fill="none" stroke="#C9AD75" strokeWidth="1.3" strokeLinecap="round" />
              <path d="M21.4 38.8 Q23 42.8 21.6 46.4 M22 50 Q24 53.6 25.8 57" fill="none" stroke="#FFFDF0" strokeWidth="1.35" strokeLinecap="round" opacity="0.92" />
            </g>
          </>
        )}
        {profile.outfitStyle === 'victoria-josephine-bracken' && (
          <>
            {/* Dark brown slippers barely peeking beneath floor-length gingham saya hem */}
            <ellipse cx="35.5" cy="91" rx="3.6" ry="2.2" fill="#5C3A21" stroke="#2B1B12" strokeWidth="1.2" />
            <ellipse cx="44.5" cy="91" rx="3.6" ry="2.2" fill="#5C3A21" stroke="#2B1B12" strokeWidth="1.2" />
            <defs>
              <clipPath id={sayaClipId}>
                <path d="M27.5 61.5 L52.5 61.5 C57.5 70.5, 60.8 80.5, 62.5 89.2 Q50 92.6 40 91 Q30 92.6 20.5 89.2 C19 80, 22.5 70, 27.5 61.5 Z" />
              </clipPath>
            </defs>
            {/* Floor-length crimson & cream checkered gingham saya */}
            <path
              d="M27.5 61.5 L52.5 61.5 C57.5 70.5, 60.8 80.5, 62.5 89.2 Q50 92.6 40 91 Q30 92.6 20.5 89.2 C19 80, 22.5 70, 27.5 61.5 Z"
              fill="#F8F0E2"
            />
            <g clipPath={`url(#${sayaClipId})`}>
              {[8, 17, 26, 35, 44, 53, 62, 71].map((gx) => (
                <rect key={`gv-${gx}`} x={gx} y={60} width={4.5} height={34} fill="rgba(184,57,59,0.44)" />
              ))}
              {[60.5, 69.5, 78.5, 87.5].map((gy) => (
                <rect key={`gh-${gy}`} x={8} y={gy} width={66} height={4.5} fill="rgba(184,57,59,0.44)" />
              ))}
              {[8, 17, 26, 35, 44, 53, 62, 71].map((gx) =>
                [60.5, 69.5, 78.5, 87.5].map((gy) => (
                  <rect key={`gi-${gx}-${gy}`} x={gx} y={gy} width={4.5} height={4.5} fill="#B8393B" />
                )),
              )}
              <rect x={8} y={61} width={66} height={3.2} fill="rgba(127,29,29,0.16)" />
              <path
                d="M28 62.5 L25.36 89.5 M34 62.5 L32.68 89.5 M40 62.5 L40 89.5 M46 62.5 L47.32 89.5 M52 62.5 L54.64 89.5"
                fill="none"
                stroke="rgba(105,22,24,0.28)"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              <line x1="10" y1="89.9" x2="70" y2="89.9" stroke="rgba(255,249,236,0.52)" strokeWidth="1.2" />
            </g>
            <path
              d="M27.5 61.5 L52.5 61.5 C57.5 70.5, 60.8 80.5, 62.5 89.2 Q50 92.6 40 91 Q30 92.6 20.5 89.2 C19 80, 22.5 70, 27.5 61.5 Z"
              fill="none"
              stroke="#2B1B12"
              strokeWidth="2.25"
              strokeLinejoin="round"
            />
            {/* Cream baro blouse torso */}
            <rect x="25" y="47.8" width="30" height="15.5" rx="4.8" fill="#FFF9EC" stroke="#2B1B12" strokeWidth="2.2" />
            {/* Draped scalloped ivory-lace pañuelo shawl w/ lower tails */}
            <path
              d="M24 48.2 Q31 47 36.5 50.5 L40 56.5 L43.5 50.5 Q49 47 56 48.2 L56.5 55 Q50.5 59 43.8 59 L46.2 62.8 L40 58.6 L33.8 62.8 L36.2 59 Q29.5 59 23.5 55 Z"
              fill="#FFFDF6"
              stroke="#9C7A54"
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path d="M24.5 54.4 Q30.5 58.2 36.8 58.2 M55.5 54.4 Q49.5 58.2 43.2 58.2" fill="none" stroke="#D6C29F" strokeWidth="1.15" strokeLinecap="round" />
            <circle cx="27.5" cy="54.5" r="0.8" fill="#D6C29F" />
            <circle cx="32" cy="56.4" r="0.8" fill="#D6C29F" />
            <circle cx="48" cy="56.4" r="0.8" fill="#D6C29F" />
            <circle cx="52.5" cy="54.5" r="0.8" fill="#D6C29F" />
            {/* Round gold filigree brooch */}
            <circle cx="40" cy="56.2" r="2.45" fill="#FACC15" stroke="#B45309" strokeWidth="1.15" />
            <circle cx="39.4" cy="55.5" r="0.9" fill="#FEF9C3" />
            {/* Small white sampaguita floral corsage on upper-right chest/shoulder */}
            <g transform="translate(46.2, 52)">
              <ellipse cx="-2" cy="0.6" rx="2.6" ry="1.15" transform="rotate(-28 -2 0.6)" fill="#4ADE80" stroke="#166534" strokeWidth="0.65" />
              <ellipse cx="2" cy="0.2" rx="2.4" ry="1.1" transform="rotate(26 2 0.2)" fill="#4ADE80" stroke="#166534" strokeWidth="0.65" />
              <circle cx="0" cy="-1.55" r="1.2" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.7" />
              <circle cx="1.47" cy="-0.48" r="1.2" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.7" />
              <circle cx="0.91" cy="1.25" r="1.2" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.7" />
              <circle cx="-0.91" cy="1.25" r="1.2" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.7" />
              <circle cx="-1.47" cy="-0.48" r="1.2" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.7" />
              <circle cx="0" cy="0" r="0.85" fill="#FACC15" />
            </g>
          </>
        )}
        {profile.outfitStyle === 'gehlee-majorette' && (
          <>
            <polygon points="26,62 54,62 59.5,74.5 20.5,74.5" fill="#1D4ED8" stroke="#2B1B12" strokeWidth="2.3" />
            <polygon points="29,64 33,64 34.4,74 27.6,74" fill="#FFFFFF" />
            <polygon points="38,64 42,64 43.4,74 36.6,74" fill="#FFFFFF" />
            <polygon points="47,64 51,64 52.4,74 45.6,74" fill="#FFFFFF" />
            <rect x="24.5" y="47.5" width="31" height="16" rx="4.5" fill="#1E40AF" stroke="#2B1B12" strokeWidth="2.3" />
            <line x1="31" y1="52" x2="49" y2="52" stroke="#E2E8F0" strokeWidth="1.7" />
            <line x1="31" y1="56.5" x2="49" y2="56.5" stroke="#E2E8F0" strokeWidth="1.7" />
            <rect x="24.5" y="60.5" width="31" height="4" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.6" />
            <rect x="33" y="52.5" width="14" height="4" rx="1" fill="#DC2626" />
            <text x="40" y="55.6" textAnchor="middle" fontSize="3.2" fontWeight="900" fill="#FFFFFF">GEHLEE</text>
          </>
        )}
        {profile.outfitStyle === 'gehlee-unicorn' && (
          <>
            {/* Plush white kigurumi with pastel collar ruff, zipper placket, pink bow, stitched belly & star/heart prints */}
            <rect x="23" y="47" width="34" height="29.5" rx="9.5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.4" />
            <path d="M25 49 Q30 53.5 35 50.5 Q40 54 45 50.5 Q50 53.5 55 49" fill="none" stroke="#F9A8D4" strokeWidth="2.1" strokeLinecap="round" />
            <line x1="40" y1="48" x2="40" y2="53.5" stroke="#CBD5E1" strokeWidth="1.3" />
            <ellipse cx="40" cy="63" rx="10" ry="10.8" fill="#FCE7F3" stroke="#F9A8D4" strokeWidth="1.15" strokeDasharray="2.4 1.5" />
            {/* Mini pastel neck bow */}
            <ellipse cx="37.4" cy="50.4" rx="2.5" ry="1.4" transform="rotate(-14 37.4 50.4)" fill="#F472B6" stroke="#2B1B12" strokeWidth="0.9" />
            <ellipse cx="42.6" cy="50.4" rx="2.5" ry="1.4" transform="rotate(14 42.6 50.4)" fill="#F472B6" stroke="#2B1B12" strokeWidth="0.9" />
            <circle cx="40" cy="50.5" r="1.2" fill="#FDE047" stroke="#2B1B12" strokeWidth="0.7" />
            {/* Crisp pastel 4-point/5-point stars & center heart on kigurumi */}
            <polygon points="29.5,53.8 30.5,56.2 33,56.4 31,58 31.6,60.4 29.5,59 27.4,60.4 28,58 26,56.4 28.5,56.2" fill="#FDE047" stroke="#EAB308" strokeWidth="0.5" />
            <polygon points="50.2,55.2 51.1,57.3 53.3,57.5 51.6,58.9 52.1,61 50.2,59.8 48.3,61 48.8,58.9 47.1,57.5 49.3,57.3" fill="#93C5FD" stroke="#3B82F6" strokeWidth="0.5" />
            <path d="M40 60.8 C38.6 58.6, 35.6 59.8, 36.8 62.6 L40 65.8 L43.2 62.6 C44.4 59.8, 41.4 58.6, 40 60.8 Z" fill="#F9A8D4" stroke="#EC4899" strokeWidth="0.6" />
            <path d="M36 68 L37 70 L39 71 L37 72 L36 74 L35 72 L33 71 L35 70 Z" fill="#C4B5FD" />
            <path d="M45 67.5 L45.7 69.2 L47.4 69.9 L45.7 70.6 L45 72.3 L44.3 70.6 L42.6 69.9 L44.3 69.2 Z" fill="#6EE7B7" />
          </>
        )}
        {profile.outfitStyle === 'eugene-george' && (
          <>
            <rect x="23.5" y="47" width="33" height="29" rx="9" fill="#60A5FA" stroke="#2B1B12" strokeWidth="2.4" />
            <path d="M26 49 Q40 53.5 54 49" fill="none" stroke="#93C5FD" strokeWidth="1.5" strokeLinecap="round" />
            <ellipse cx="40" cy="63.5" rx="9.8" ry="10.2" fill="#BFDBFE" stroke="#60A5FA" strokeWidth="1.1" />
            {/* Foreground Mr. Dinosaur plush drawn clearly IN FRONT of blue outfit */}
            <g transform="translate(52.2, 68.5) rotate(4) scale(1.18)">
              <path d="M-2.5 -1.5 Q-10.5 -2.5 -9.8 -6.5 Q-6.8 -3.5 -2 -4.5 Z" fill="#16A34A" stroke="#2B1B12" strokeWidth="1.3" strokeLinejoin="round" />
              <polygon points="-5.2,-3.2 -3.8,-6.2 -2.2,-3.2" fill="#15803D" stroke="#2B1B12" strokeWidth="0.9" strokeLinejoin="round" />
              <polygon points="-2.5,-5.2 -1.2,-8.2 0.2,-5.2" fill="#15803D" stroke="#2B1B12" strokeWidth="0.9" strokeLinejoin="round" />
              <polygon points="-0.2,-7.2 1.2,-10.2 2.4,-7.2" fill="#15803D" stroke="#2B1B12" strokeWidth="0.9" strokeLinejoin="round" />
              <ellipse cx="-0.4" cy="-2.2" rx="5.3" ry="4.7" transform="rotate(-10 -0.4 -2.2)" fill="#22C55E" stroke="#2B1B12" strokeWidth="1.35" />
              <ellipse cx="2" cy="-1.5" rx="2.2" ry="3.1" transform="rotate(6 2 -1.5)" fill="#86EFAC" />
              <rect x="-3.8" y="1.5" width="2.8" height="3.4" rx="1.2" fill="#22C55E" stroke="#2B1B12" strokeWidth="1.25" />
              <rect x="1" y="1.5" width="2.8" height="3.4" rx="1.2" fill="#22C55E" stroke="#2B1B12" strokeWidth="1.25" />
              <rect x="3.2" y="-3.5" width="3" height="1.6" rx="0.8" fill="#22C55E" stroke="#2B1B12" strokeWidth="1.1" />
              <ellipse cx="4.8" cy="-8.2" rx="5.5" ry="3.5" transform="rotate(5 4.8 -8.2)" fill="#22C55E" stroke="#2B1B12" strokeWidth="1.3" />
              <path d="M3.2 -6.5 Q6.5 -5.6 9.2 -6.8" fill="none" stroke="#2B1B12" strokeWidth="1" strokeLinecap="round" />
              <polygon points="5.6,-6.3 6.3,-5.2 7,-6.2" fill="#FFFFFF" />
              <circle cx="6.6" cy="-9.2" r="0.95" fill="#1E1B18" />
            </g>
          </>
        )}
        {profile.outfitStyle === 'eugene-dolphin' && (
          <>
            <rect x="23.5" y="47" width="33" height="29.5" rx="9" fill="#589ED9" stroke="#2B1B12" strokeWidth="2.4" />
            <path d="M26 49 Q40 54 54 49" fill="none" stroke="#CBE5FA" strokeWidth="2.2" strokeLinecap="round" />
            <ellipse cx="40" cy="63.8" rx="9.6" ry="10.4" fill="#F8FAFC" stroke="#93C5FD" strokeWidth="1.2" />
            <line x1="40" y1="48" x2="40" y2="54.2" stroke="#CBD5E1" strokeWidth="1.6" />
            <rect x="38.9" y="51.5" width="2.2" height="2.8" rx="0.6" fill="#94A3B8" />
          </>
        )}
        {profile.outfitStyle === 'andrei-godzilla' && (
          <>
            {/* Plush charcoal-slate Godzilla kigurumi onesie w/ ribbed light-gray belly panel & zipper */}
            <rect x="23" y="47" width="34" height="29.5" rx="9.5" fill="#4B5558" stroke="#2B1B12" strokeWidth="2.4" />
            <path d="M26 49 Q40 53.6 54 49" fill="none" stroke="#3A4346" strokeWidth="1.8" strokeLinecap="round" />
            <ellipse cx="40" cy="63.4" rx="10" ry="10.8" fill="#9FA8AA" stroke="#3A4346" strokeWidth="1.3" />
            {/* Horizontal kaiju belly ribs */}
            <path d="M32.4 56.2 Q40 57.5 47.6 56.2 M30.8 60 Q40 61.3 49.2 60 M30.4 63.8 Q40 65.1 49.6 63.8 M31.2 67.6 Q40 68.9 48.8 67.6 M33.2 71.2 Q40 72.3 46.8 71.2" fill="none" stroke="#6B7578" strokeWidth="1.25" strokeLinecap="round" />
            {/* Center vertical zipper + silver pull tab */}
            <line x1="40" y1="48.4" x2="40" y2="73.8" stroke="#3A4346" strokeWidth="1.35" />
            <rect x="38.8" y="49.8" width="2.4" height="3.2" rx="0.7" fill="#CBD5E1" stroke="#3A4346" strokeWidth="0.75" />
          </>
        )}
        {profile.outfitStyle === 'nathan-lapu-lapu' && (
          <>
            {/* Shirtless tan torso + gold torque collar + Pintados tribal chest/waist tattoos */}
            <rect x="25" y="48" width="30" height="20" rx="5.5" fill={profile.skin} stroke="#2B1B12" strokeWidth="2.3" />
            <path d="M31.5 48.2 Q40 54.2 48.5 48.2" fill="none" stroke="#2B1B12" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M31.5 48.2 Q40 54.2 48.5 48.2" fill="none" stroke="#FACC15" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M27.5 54 Q32 56.5 36.5 54 M43.5 54 Q48 56.5 52.5 54" fill="none" stroke="#2B1B12" strokeWidth="1.25" opacity="0.55" strokeLinecap="round" />
            <path d="M27 57 H34 M46 57 H53 M40 56 V63.5" stroke="#2B1B12" strokeWidth="1.15" opacity="0.5" strokeLinecap="round" />
            {/* Crimson bahag wrap + hanging center flap + gold geometric trim */}
            <rect x="24.5" y="63" width="31" height="12.5" rx="3.2" fill="#C81E1E" stroke="#2B1B12" strokeWidth="2.2" />
            <rect x="24.5" y="63" width="31" height="4" rx="1.5" fill="#991B1B" stroke="#2B1B12" strokeWidth="1.4" />
            <path d="M35.2 66.5 L44.8 66.5 L44 79.5 L36 79.5 Z" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M26 73.2 H34.8 M45.2 73.2 H54 M36.8 77.2 H43.2" stroke="#FACC15" strokeWidth="1.4" strokeDasharray="1.8 1.2" />
          </>
        )}
        {profile.outfitStyle === 'nicole-peppa' && (
          <>
            {/* Softened rounded classic Peppa red dress */}
            <path
              d="M27.5 48.0 Q40 45.8 52.5 48.0 C56.5 56.0 59.5 65.5 59.2 71.5 Q59.0 75.5 54.0 76.0 Q40.0 77.6 26.0 76.0 Q21.0 75.5 20.8 71.5 C20.5 65.5 23.5 56.0 27.5 48.0 Z"
              fill="#EF4444"
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M23.5 73.0 Q40 74.8 56.5 73.0" fill="none" stroke="#DC2626" strokeWidth="1.9" strokeLinecap="round" />
            <path d="M29.8 49.6 Q40 52.6 50.2 49.6" fill="none" stroke="#FCA5A5" strokeWidth="1.35" strokeLinecap="round" />
            {/* Foreground yellow Teddy bear drawn completely IN FRONT of red dress */}
            <g transform="translate(25.2, 68.2) rotate(-7) scale(1.02)">
              <rect x="-4.6" y="2.2" width="3.2" height="3.4" rx="1.4" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.25" />
              <rect x="1.4" y="2.2" width="3.2" height="3.4" rx="1.4" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.25" />
              <rect x="-7" y="-3.5" width="3.4" height="2.6" rx="1.2" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.25" />
              <rect x="3.6" y="-3.5" width="3.4" height="2.6" rx="1.2" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.25" />
              <ellipse cx="0" cy="-1" rx="5.1" ry="5.3" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.3" />
              <ellipse cx="0" cy="-0.5" rx="2.8" ry="3.1" fill="#FEF08A" />
              <circle cx="-3.6" cy="-11.4" r="2.05" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.2" />
              <circle cx="-3.6" cy="-11.4" r="1.05" fill="#FEF08A" />
              <circle cx="3.6" cy="-11.4" r="2.05" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.2" />
              <circle cx="3.6" cy="-11.4" r="1.05" fill="#FEF08A" />
              <circle cx="0" cy="-8.2" r="4.7" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.3" />
              <ellipse cx="0" cy="-6.9" rx="2.1" ry="1.45" fill="#FEF08A" />
              <circle cx="0" cy="-7.2" r="0.72" fill="#1E1B18" />
              <circle cx="-1.8" cy="-8.8" r="0.75" fill="#1E1B18" />
              <circle cx="1.8" cy="-8.8" r="0.75" fill="#1E1B18" />
            </g>
          </>
        )}
        {profile.outfitStyle === 'anthony-ending-fairy' && (
          <>
            {/* Sparkly 2-tier lavender tulle fairy dress w/ floral neckline garland, waist belt & pearl vines */}
            <path
              d="M29 59.5 L51 59.5 L61 75 Q52 78.5 40 77.5 Q28 78.5 19 75 Z"
              fill="#C4B5FD"
              stroke="#7C3AED"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Scalloped lilac bottom ruffle hem */}
            <path d="M19.5 74.5 Q24.5 77.5 29.5 75.5 Q34.8 78.5 40 76.2 Q45.2 78.5 50.5 75.5 Q55.5 77.5 60.5 74.5" fill="none" stroke="#DDD6FE" strokeWidth="2.1" strokeLinecap="round" />
            {/* Upper sheer tulle tier */}
            <path
              d="M29.5 59.5 L50.5 59.5 L56.8 68.5 Q49 72 40 70.2 Q31 72 23.2 68.5 Z"
              fill="#DDD6FE"
              stroke="#8B5CF6"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Subtle vertical tulle drape creases */}
            <path d="M35 61 L31 75 M40 61 L40 76 M45 61 L49 75" fill="none" stroke="#A78BFA" strokeWidth="0.95" opacity="0.6" strokeLinecap="round" />
            {/* Fitted sparkly lavender bodice */}
            <path
              d="M29 48.2 Q34.5 51 40 49.5 Q45.5 51 51 48.2 L49.5 60 L30.5 60 Z"
              fill="#C4B5FD"
              stroke="#2B1B12"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Sweetheart floral neckline garland */}
            <path d="M30 48.8 Q40 53.8 50 48.8" fill="none" stroke="#8B5CF6" strokeWidth="1" />
            {[
              [31.5, 49.8, '#F9A8D4'],
              [35.8, 51.4, '#C084FC'],
              [40, 51.8, '#F472B6'],
              [44.2, 51.4, '#DDD6FE'],
              [48.5, 49.8, '#F9A8D4'],
            ].map(([fx, fy, col], i) => (
              <g key={`nb-${i}`}>
                <circle cx={fx as number} cy={fy as number} r="1.8" fill={col as string} stroke="#2B1B12" strokeWidth="0.45" />
                <circle cx={fx as number} cy={fy as number} r="0.65" fill="#FDE047" />
              </g>
            ))}
            {/* Vertical sparkle center seam + delicate criss-cross pearl swag */}
            <line x1="40" y1="53.5" x2="40" y2="59.2" stroke="#FFFFFF" strokeWidth="1" strokeDasharray="1.2 1" />
            <path d="M33.5 53.2 Q40 57.5 46.5 53.2" fill="none" stroke="#FFFFFF" strokeWidth="0.9" strokeDasharray="1.1 0.9" />
            {/* Floral waist belt + dangling pearl vines */}
            {[
              [32, 59.8, '#F9A8D4'],
              [36, 60.4, '#C084FC'],
              [40, 60.6, '#F472B6'],
              [44, 60.4, '#DDD6FE'],
              [48, 59.8, '#F9A8D4'],
            ].map(([wx, wy, col], i) => (
              <g key={`wb-${i}`}>
                <circle cx={wx as number} cy={wy as number} r="2.1" fill={col as string} stroke="#2B1B12" strokeWidth="0.55" />
                <circle cx={wx as number} cy={wy as number} r="0.75" fill="#FDE047" />
              </g>
            ))}
            <path d="M34 62 Q35 65.5 34.2 68.5 M46 62 Q45 65.5 45.8 68.5" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeDasharray="1.2 1.2" strokeLinecap="round" />
            {/* Crisp scattered tulle micro-sparkles */}
            <circle cx="28" cy="65.5" r="0.85" fill="#FFFFFF" />
            <circle cx="52" cy="65.5" r="0.85" fill="#FFFFFF" />
            <circle cx="33" cy="72.5" r="0.9" fill="#FFFFFF" />
            <circle cx="47" cy="72.5" r="0.9" fill="#FFFFFF" />
            <path d="M40 66 L40.6 67.4 L42 68 L40.6 68.6 L40 70 L39.4 68.6 L38 68 L39.4 67.4 Z" fill="#FFFFFF" />
          </>
        )}
        {profile.outfitStyle === 'daniela-we-dont-want-it' && (
          <>
            <rect x="25" y="64" width="30" height="11.5" rx="4" fill="#60A5FA" stroke="#2B1B12" strokeWidth="2.3" />
            <line x1="25.5" y1="67" x2="54.5" y2="67" stroke="#2563EB" strokeWidth="1" />
            <rect x="25" y="49.5" width="30" height="16" rx="4.5" fill="#18181B" stroke="#2B1B12" strokeWidth="2.3" />
            <line x1="31" y1="46.5" x2="31.5" y2="50.5" stroke="#DC2626" strokeWidth="1.8" />
            <line x1="49" y1="46.5" x2="48.5" y2="50.5" stroke="#DC2626" strokeWidth="1.8" />
            <rect x="32" y="54" width="16" height="4.5" rx="1.2" fill="#DC2626" />
            <text x="40" y="57.4" textAnchor="middle" fontSize="3.4" fontWeight="900" fill="#FFFFFF">DANIELA</text>
          </>
        )}
        {(profile.outfitStyle === 'ethan-dino' || profile.outfitStyle === 'calix-dino') && (
          <>
            <rect x="23.5" y="47" width="33" height="29" rx="9" fill={profile.outfitStyle === 'ethan-dino' ? '#3B82F6' : '#4ADE80'} stroke="#2B1B12" strokeWidth="2.4" />
            <ellipse cx="40" cy="63" rx="9.5" ry="10.5" fill={profile.outfitStyle === 'ethan-dino' ? '#DBEAFE' : '#DCFCE7'} />
          </>
        )}
        {profile.outfitStyle === 'race-marlboro' && (
          <>
            <rect x="25" y="65" width="30" height="11" rx="3.5" fill="#18181B" stroke="#2B1B12" strokeWidth="2.3" />
            <rect x="25" y="65.5" width="3" height="10" fill="#DC2626" />
            <rect x="52" y="65.5" width="3" height="10" fill="#DC2626" />
            <rect x="24" y="47.5" width="32" height="20" rx="5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.3" />
            <polygon points="24,47.5 56,47.5 56,58 40,51.5 24,58" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.6" />
            <rect x="24.5" y="65" width="31" height="3" fill="#18181B" />
            <rect x="32" y="46.5" width="16" height="3.4" fill="#18181B" />
            <text x="40" y="63" textAnchor="middle" fontSize="5.6" fontWeight="900" fill="#18181B">Marlboro</text>
          </>
        )}
        {profile.outfitStyle === 'race-disappointed' && (
          <>
            {/* Dark charcoal pants */}
            <rect x="25" y="65.5" width="30" height="11" rx="3.2" fill="#2E3038" stroke="#2B1B12" strokeWidth="2.2" />
            {/* Center red/navy/white plaid flannel shirt placket */}
            <rect x="33.5" y="46.8" width="13" height="21.5" fill="#9B2C3E" stroke="#2B1B12" strokeWidth="1.6" />
            <line x1="36.5" y1="47.5" x2="36.5" y2="68" stroke="#1E2B45" strokeWidth="1.6" />
            <line x1="43.5" y1="47.5" x2="43.5" y2="68" stroke="#1E2B45" strokeWidth="1.6" />
            <line x1="40" y1="47.5" x2="40" y2="68" stroke="#F1F5F9" strokeWidth="1.15" />
            <line x1="34" y1="51.5" x2="46" y2="51.5" stroke="#1E2B45" strokeWidth="1.4" />
            <line x1="34" y1="56.5" x2="46" y2="56.5" stroke="#F1F5F9" strokeWidth="1" />
            <line x1="34" y1="61.5" x2="46" y2="61.5" stroke="#1E2B45" strokeWidth="1.5" />
            <line x1="34" y1="65.5" x2="46" y2="65.5" stroke="#F1F5F9" strokeWidth="0.9" />
            <circle cx="40" cy="51.5" r="0.85" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.4" />
            <circle cx="40" cy="56.5" r="0.85" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.4" />
            <circle cx="40" cy="61.5" r="0.85" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.4" />
            <circle cx="40" cy="65.5" r="0.85" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.4" />
            {/* Dark navy quilted puffer vest left & right panels + stand collar */}
            <path d="M24 47.6 L34.6 47.6 L35.2 68.5 L24 68.5 Z" fill="#26344B" stroke="#2B1B12" strokeWidth="2.1" strokeLinejoin="round" />
            <path d="M56 47.6 L45.4 47.6 L44.8 68.5 L56 68.5 Z" fill="#26344B" stroke="#2B1B12" strokeWidth="2.1" strokeLinejoin="round" />
            <path d="M24 52.8 L34.6 52.8 M24 58 L34.8 58 M24 63.2 L35 63.2 M45.4 52.8 L56 52.8 M45.2 58 L56 58 M45 63.2 L56 63.2" stroke="#111827" strokeWidth="1.4" />
            <path d="M25.5 49.4 L32.8 49.4 M25.5 54.6 L33 54.6 M25.5 59.8 L33.2 59.8 M47.2 49.4 L54.5 49.4 M47 54.6 L54.5 54.6 M46.8 59.8 L54.5 59.8" stroke="#3A4E6E" strokeWidth="1" strokeLinecap="round" />
            {/* Stand-up navy puffer vest collar wings */}
            <path d="M29.5 46 L35.5 47.5 L34.5 51.5 L29.5 49.2 Z" fill="#1E2B45" stroke="#2B1B12" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M50.5 46 L44.5 47.5 L45.5 51.5 L50.5 49.2 Z" fill="#1E2B45" stroke="#2B1B12" strokeWidth="1.4" strokeLinejoin="round" />
            {/* Hands planted firmly on hips (naka-pamewang) */}
            <circle cx="23.6" cy="65.8" r="3.9" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.9" />
            <circle cx="56.4" cy="65.8" r="3.9" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.9" />
          </>
        )}
        {profile.outfitStyle === 'lans-uchiha-hyuga' && (
          <>
            {/* Dark charcoal shinobi pants waist */}
            <rect x="25" y="66.5" width="30" height="9.5" rx="3.2" fill="#252932" stroke="#1E222B" strokeWidth="2.2" />
            {/* Dark navy-charcoal fleece zip-up jacket */}
            <rect x="24" y="47.5" width="32" height="22" rx="6" fill="#384152" stroke="#1E222B" strokeWidth="2.3" />
            {/* Ribbed darker bottom hem band */}
            <rect x="24.4" y="65.8" width="31.2" height="3.6" rx="1.6" fill="#262D3B" stroke="#1E222B" strokeWidth="1.4" />
            {/* Fluffy high stand-up fleece collar */}
            <path
              d="M28.2 47.8 Q34 52.4 40 51 Q46 52.4 51.8 47.8 L50.2 44.8 Q45 48.2 40 47.4 Q35 48.2 29.8 44.8 Z"
              fill="#475369"
              stroke="#1E222B"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Vertical silver center zipper + pull tab */}
            <line x1="40" y1="50.6" x2="40" y2="69" stroke="#CBD5E1" strokeWidth="1.75" />
            <rect x="38.9" y="51.8" width="2.2" height="3.1" rx="0.6" fill="#E2E8F0" stroke="#475569" strokeWidth="0.65" />
            {/* Slanted fleece side pockets */}
            <path d="M26.8 59.5 L31.2 64.5 M53.2 59.5 L48.8 64.5" stroke="#1E2430" strokeWidth="1.55" strokeLinecap="round" />
            <path d="M27.6 58.6 L32 63.6 M52.4 58.6 L48 63.6" stroke="#53617A" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
          </>
        )}

        {/* Head & Ear Accessories */}
        <g transform={isChristmasYoga ? 'translate(0, 3)' : 'translate(0, -2)'}>
          {profile.outfitStyle === 'gehlee-princess' && (
            <>
              <circle cx="18.6" cy="34.2" r="1.15" fill="#F6DE99" stroke="#2B1B12" strokeWidth="0.65" />
              <path d="M18.6 35.4 Q21.2 38.6 18.6 41.8 Q16 38.6 18.6 35.4 Z" fill="#C8102E" stroke="#F6DE99" strokeWidth="1.25" />
              <circle cx="18" cy="37.7" r="0.55" fill="#FCA5A5" />
              <circle cx="61.4" cy="34.2" r="1.15" fill="#F6DE99" stroke="#2B1B12" strokeWidth="0.65" />
              <path d="M61.4 35.4 Q64 38.6 61.4 41.8 Q58.8 38.6 61.4 35.4 Z" fill="#C8102E" stroke="#F6DE99" strokeWidth="1.25" />
              <circle cx="60.8" cy="37.7" r="0.55" fill="#FCA5A5" />
            </>
          )}
          {(profile.outfitStyle === 'daniela-we-dont-want-it' ||
            profile.outfitStyle === 'nathan-lapu-lapu') && (
            <>
              <circle cx="19" cy="36" r="3.2" fill="none" stroke="#2B1B12" strokeWidth="2.6" />
              <circle cx="19" cy="36" r="3.2" fill="none" stroke="#FACC15" strokeWidth="1.6" />
              <circle cx="61" cy="36" r="3.2" fill="none" stroke="#2B1B12" strokeWidth="2.6" />
              <circle cx="61" cy="36" r="3.2" fill="none" stroke="#FACC15" strokeWidth="1.6" />
            </>
          )}
          {profile.outfitStyle === 'gehlee-ball-night' && (
            <>
              <circle cx="20" cy="31.5" r="3.8" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.8" />
              <circle cx="60" cy="31.5" r="3.8" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.8" />
              <circle cx="18.6" cy="34.4" r="1" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
              <path d="M18.6 35.4 Q21 38.2 18.6 40.6 Q16.2 38.2 18.6 35.4 Z" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.05" />
              <circle cx="18" cy="37.4" r="0.55" fill="#E0F2FE" />
              <circle cx="61.4" cy="34.4" r="1" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
              <path d="M61.4 35.4 Q63.8 38.2 61.4 40.6 Q59 38.2 61.4 35.4 Z" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.05" />
              <circle cx="60.8" cy="37.4" r="0.55" fill="#E0F2FE" />
            </>
          )}
          {profile.outfitStyle === 'shirt-tie' && (
            <>
              <circle cx="19" cy="34" r="4" fill="none" stroke="#CBD5E1" strokeWidth="2" />
              <circle cx="61" cy="34" r="4" fill="none" stroke="#CBD5E1" strokeWidth="2" />
            </>
          )}
          {(profile.outfitStyle === 'pink-dress' ||
            profile.outfitStyle === 'gold-coord' ||
            profile.outfitStyle === 'tee-khaki') && (
            <>
              <circle cx="19" cy="33" r="2.3" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.2" />
              <circle cx="61" cy="33" r="2.3" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.2" />
            </>
          )}

          {/* Face */}
          <ellipse cx="40" cy="30" rx="20" ry="16.5" fill={profile.skin} stroke="#2B1B12" strokeWidth="2.5" />

          {/* Front Crown Hair */}
          {profile.hairStyle === 'allen-bald' ? (
            <path
              d="M27 21 Q31 15 37 16"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.68"
            />
          ) : profile.hairStyle === 'gehlee-ball-night' ? (
            <>
              <path
                d="M19 29.5 C17 13, 27 5, 40 5 C53 5, 63 13, 61 29.5 Q56.5 19.5 49 18 L45.8 24.5 L42.5 17.5 L39 24.8 L35.2 17.5 L30.8 24.5 Q23.8 19.5 19 29.5 Z"
                fill={profile.hair}
                stroke="#2B1B12"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path d="M29 9.5 Q35.5 6.8 41.5 8.6 M51 9.5 Q45 6.8 39 8.6" fill="none" stroke="#6E5B54" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M21.5 22.5 C17.5 29.5, 18.8 36, 22.5 39.2" fill="none" stroke="#2B1B12" strokeWidth="3.4" strokeLinecap="round" />
              <path d="M21.5 22.5 C17.5 29.5, 18.8 36, 22.5 39.2" fill="none" stroke={profile.hair} strokeWidth="1.7" strokeLinecap="round" />
              <path d="M58.5 22.5 C62.5 29.5, 61.2 36, 57.5 39.2" fill="none" stroke="#2B1B12" strokeWidth="3.4" strokeLinecap="round" />
              <path d="M58.5 22.5 C62.5 29.5, 61.2 36, 57.5 39.2" fill="none" stroke={profile.hair} strokeWidth="1.7" strokeLinecap="round" />
            </>
          ) : profile.id === 'gehlee' &&
            (profile.hairStyle === 'wavy-long' ||
              profile.hairStyle === 'gehlee-princess-cap' ||
              profile.hairStyle === 'gehlee-pink-ribbon') ? (
            <>
              {/* Puffy lifted crown with rounded center part & swooping curtain bangs (matches reference) */}
              <path
                d="M17.5 34 C12 23, 14 11, 24.5 6.5 C30 3.5, 36.5 4.2, 40 7.2 C43.5 4.2, 50 3.5, 55.5 6.5 C66 11, 68 23, 62.5 34 Q57.5 29.5 54.5 23.5 Q50.5 18.5 43 18.5 Q41 18.5 40 14 Q39 18.5 37 18.5 Q29.5 18.5 25.5 23.5 Q22.5 29.5 17.5 34 Z"
                fill={profile.hair}
                stroke="#2B1B12"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              {/* Left & right swept cheek-framing curtain bangs */}
              <path
                d="M28 13.5 C19 15.5, 13.5 26, 17 37 Q20 31.5 21.5 24.5 Q25.5 18.5 34.5 16 Q31 14 28 13.5 Z"
                fill={profile.hair}
                stroke="#2B1B12"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <path
                d="M52 13.5 C61 15.5, 66.5 26, 63 37 Q60 31.5 58.5 24.5 Q54.5 18.5 45.5 16 Q49 14 52 13.5 Z"
                fill={profile.hair}
                stroke="#2B1B12"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              {/* Subtle inner part/bang crease lines & tiny center wispy strands */}
              <path
                d="M38.5 8.5 Q28 10 20.5 21.5 M41.5 8.5 Q52 10 59.5 21.5 M39.5 9 Q37 13 35 15.5 M40.5 9 Q43 13 45 15.5"
                fill="none"
                stroke="#2B1B12"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </>
          ) : profile.hairStyle === 'pixie-part' || profile.hairStyle === 'mikee-christmas-yoga' ? (
            <>
              {/* Feminine layered pixie-bob crown + wispy swept bangs & cheek wisps */}
              <path
                d="M19 27 C17 13, 27 4, 41 4 C55 4, 63 13, 61 27 Q55 16 46 17 Q40 12 33 19 Q25 17 19 27 Z"
                fill={profile.hair}
                stroke="#2B1B12"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path d="M21 22 Q18 31 24 36" fill="none" stroke={profile.hair} strokeWidth="2.4" strokeLinecap="round" />
              <path d="M59 22 Q62 31 56 36" fill="none" stroke={profile.hair} strokeWidth="2.4" strokeLinecap="round" />
            </>
          ) : profile.hairStyle === 'high-side-ponytail' ? (
            <path
              d="M19 29 C17 13, 27 5, 40 5 C53 5, 63 13, 61 29 Q56 17 45 16 Q40 21 35 16 Q24 17 19 29 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          ) : profile.hairStyle === 'parted-wavy-long' ||
            profile.hairStyle === 'lorelaine-sleepy' ||
            profile.hairStyle === 'gehlee-kpop-buns' ||
            profile.hairStyle === 'nathan-papa-geng-geng' ||
            profile.hairStyle === 'nicole-halfup' ||
            profile.hairStyle === 'cianne-glam-waves' ||
            profile.hairStyle === 'shea-sleek-straight' ||
            profile.hairStyle === 'ahtisa-crown-waves' ||
            profile.hairStyle === 'ethan-wavy-part' ||
            profile.hairStyle === 'calix-parted' ? (
            <path
              d="M18 30 C15 13, 26 4, 40 5 C54 4, 65 13, 62 30 Q57 17 42 16 L40 11 L38 16 Q23 17 18 30 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          ) : profile.hairStyle === 'primo-rizal-hair' ? (
            <>
              <path
                d="M18 28.5 C14.5 13, 24.5 3.5, 40 4.5 C55.5 3.5, 65.5 13, 62 28.5 Q56 17 47 16.5 Q41 12 36 17 Q26 16.5 18 28.5 Z"
                fill={profile.hair}
                stroke="#2B1B12"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path d="M33 9.5 Q41 7 49 10" fill="none" stroke="#5A4234" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M39 14.5 Q42.5 20 37.5 21" fill="none" stroke="#2B1B12" strokeWidth="1.9" strokeLinecap="round" />
            </>
          ) : profile.hairStyle === 'primo-presidente-hair' ? (
            <>
              <path
                d="M19 27.5 C17 12.5, 27 4.5, 41 5.5 C55 6, 63 13.5, 61 27.5 Q54 17 44 16 Q33 14.5 26 19.5 Q22 22 19 27.5 Z"
                fill={profile.hair}
                stroke="#2B1B12"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path d="M29 10.5 Q41 8 53 12" fill="none" stroke="#4B382D" strokeWidth="1.5" strokeLinecap="round" />
            </>
          ) : profile.hairStyle === 'andrei-buzz' ? (
            <path
              d="M20 26 C19 13, 28 6.5, 40 6.5 C52 6.5, 61 13, 60 26 Q54 17 40 16.5 Q26 17 20 26 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
          ) : profile.hairStyle === 'robbie-swept' ? (
            <path
              d="M19 27 C17 12, 27 4.5, 42 5.5 C55 6, 63 14, 61 27 Q55 17 44 17 Q33 14 24 21 Q21 23 19 27 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          ) : profile.hairStyle === 'raheel-tousled' ? (
            <path
              d="M18.5 28 C15 11, 26 3.5, 40 5 C54 3.5, 65 11, 61.5 28 Q55 19 48 22 Q44 15 39 20 Q33 15 28 22 Q22 19 18.5 28 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          ) : profile.hairStyle === 'nathan-headband' ? (
            <>
              <path
                d="M19 27 C18 12, 28 5, 40 6 C52 5, 62 12, 61 27 Q52 19 40 19 Q28 19 19 27 Z"
                fill={profile.hair}
                stroke="#2B1B12"
                strokeWidth="2.4"
              />
              <path
                d="M19 24 Q40 15 61 24 L61 17 Q40 9 19 17 Z"
                fill="#FACC15"
                stroke="#2B1B12"
                strokeWidth="2.1"
              />
            </>
          ) : profile.hairStyle === 'nathan-lapu-lapu-hair' ? (
            <>
              <path
                d="M18 28.5 C15.5 13.5, 25 4.5, 40 5 C55 4.5, 64.5 13.5, 62 28.5 Q56 18.5 47 17 L42 12 L36.5 17 Q24.5 18.5 18 28.5 Z"
                fill={profile.hair}
                stroke="#2B1B12"
                strokeWidth="2.35"
                strokeLinejoin="round"
              />
              <path d="M21 19 C16.5 25, 17.5 34, 21 39.5" fill="none" stroke={profile.hair} strokeWidth="2.8" strokeLinecap="round" />
              <path d="M59 19 C63.5 25, 62.5 34, 59 39.5" fill="none" stroke={profile.hair} strokeWidth="2.8" strokeLinecap="round" />
              <path
                d="M18.5 23 Q40 14.5 61.5 23 L61.5 16.2 Q40 8.5 18.5 16.2 Z"
                fill="#DC2626"
                stroke="#2B1B12"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              <path d="M20.5 19 Q40 12.2 59.5 19" fill="none" stroke="#991B1B" strokeWidth="1.35" strokeLinecap="round" />
            </>
          ) : profile.hairStyle === 'primo-shaggy' || profile.hairStyle === 'allen-curtain' ? (
            <path
              d="M18 28 C15 13, 25 4, 40 6 C55 4, 65 13, 62 28 Q55 16 44 18 L40 11 L35 18 Q24 16 18 28 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          ) : profile.hairStyle === 'race-spiky-fade' ? (
            <path
              d="M20 28 L19 17 L24 11 L29 7 L35 10 L40 5 L46 10 L52 7 L58 13 L61 18 L60 28 Q54 18 48 20 L43 16 L38 20 L33 16 Q26 18 20 28 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          ) : profile.hairStyle === 'race-disappointed-hair' ? (
            <>
              {/* Dark brown side-swept short hair matching Race Disappointed Fan sheet */}
              <path
                d="M19 28 C17.5 18, 19.5 10, 26.8 6 C32.8 2.8, 42.5 2.4, 51 5.6 C58 8.2, 62 15.8, 61 28 Q57.8 19.8 53.2 15.8 Q44.8 13.8 31.8 16.5 Q24.2 17.8 19 28 Z"
                fill={profile.hair}
                stroke="#2B1B12"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path d="M29.2 8.4 Q38.5 4.8 49.2 7.8 M26 12.6 Q35.8 9.2 45 11.2" fill="none" stroke="#5E473B" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M21.8 17.5 Q24.5 12.8 30.2 10.2" fill="none" stroke="#2B1B12" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
            </>
          ) : profile.hairStyle === 'eugene-wolfcut' ? (
            <path
              d="M18 29 C15 12, 25 4, 40 5 C55 4, 65 12, 62 29 L55 21 L49 24 L44 18 L39 23 L34 18 L27 24 L23 20 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          ) : profile.hairStyle === 'anthony-part' ? (
            <path
              d="M19 28 C17 13, 27 4, 40 6 C53 4, 63 13, 61 28 Q56 17 49 17 Q50 23 46 26 Q46 19 41 16 L40 11 L37 16 Q26 16 19 28 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          ) : profile.hairStyle === 'gehlee-princess-tiara' ? (
            <>
              {/* Sculpted center-parted blonde updo w/ billowing S-curve curtain bangs matching 4-way sheet */}
              <path
                d="M19.2 31.8 C16.4 24, 18.2 14.8, 22.8 9.8 C27.2 4.8, 35 3.6, 40 6.8 C45 3.6, 52.8 4.8, 57.2 9.8 C61.8 14.8, 63.6 24, 60.8 31.8 Q58 27.6 57.4 21.2 Q54.5 15.2 48.6 12 Q43.4 9.5 40 12 Q36.6 9.5 31.4 12 Q25.5 15.2 22.6 21.2 Q22 27.6 19.2 31.8 Z"
                fill={profile.hair}
                stroke="#2B1B12"
                strokeWidth="2.25"
                strokeLinejoin="round"
              />
              {/* Soft billowing left & right S-curve cheek-framing curtain bangs */}
              <path d="M37.4 8.6 C29.5 9.4, 22.8 16.5, 21.5 24.4 C20.6 28, 19.2 30.8, 18.4 33.4 Q22.8 30.2 25.2 24.8 Q28 18.5 33.8 15 Q36.8 13.2 39.5 11 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.65" strokeLinejoin="round" />
              <path d="M42.6 8.6 C50.5 9.4, 57.2 16.5, 58.5 24.4 C59.4 28, 60.8 30.8, 61.6 33.4 Q57.2 30.2 54.8 24.8 Q52 18.5 46.2 15 Q43.2 13.2 40.5 11 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.65" strokeLinejoin="round" />
              {/* Glossy cream sheen arcs + delicate blonde strand depth lines */}
              <path d="M27.8 11.4 Q33.2 7.8 38 9.6 M52.2 11.4 Q46.8 7.8 42 9.6" fill="none" stroke="#FFFDF0" strokeWidth="1.9" strokeLinecap="round" />
              <path d="M25.6 15.6 Q22.4 21.8 22 27.6 M54.4 15.6 Q57.6 21.8 58 27.6" fill="none" stroke="#FFFDF0" strokeWidth="1.25" strokeLinecap="round" opacity="0.88" />
              <path d="M40 6.8 L40 11.6 M34.5 9.8 Q28.2 14.2 25 21.6 M45.5 9.8 Q51.8 14.2 55 21.6" fill="none" stroke="#C9AD75" strokeWidth="1.2" strokeLinecap="round" />
            </>
          ) : profile.hairStyle === 'daniela-ponytail-glasses' ? (
            <>
              {/* Sleek tied-back hair parted on viewer's right and swept diagonally to the LEFT side + front pieces out */}
              <path
                d="M19 29 C16.5 13.5, 26.5 5, 40 5 C53.5 5, 63.5 13.5, 61 29 Q57 18.5 49.5 14.2 Q40 19.5 24 21.5 Q20.5 24.5 19 29 Z"
                fill={profile.hair}
                stroke="#2B1B12"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path d="M46.5 8.5 Q35.5 10.8 24.5 18.2 M49.8 9.4 Q54.8 12.6 58 19" fill="none" stroke="#6A483B" strokeWidth="1.45" strokeLinecap="round" />
              <path d="M48.8 7.6 Q47.2 11.4 48.2 14.8 M47 9.6 Q38.5 14 26.8 18.8" fill="none" stroke="#24150F" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
              {/* Loose front face-framing pieces out */}
              <path d="M23.5 18.5 C18.5 22.8, 16.5 31.2, 19.6 39.2 Q21.4 34.4 21.6 27.6 Q22.4 22.8 26.2 19.2 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.55" strokeLinejoin="round" />
              <path d="M56.5 18.5 C61.5 22.8, 63.5 31.2, 60.4 38.6 Q58.6 33.8 58.4 27.4 Q57.6 22.8 53.8 19.2 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.55" strokeLinejoin="round" />
              <path d="M21.2 21.8 Q19.2 27.8 19.8 34 M58.8 21.8 Q60.8 27.8 60.2 33.8" fill="none" stroke="#6A483B" strokeWidth="1.05" strokeLinecap="round" />
            </>
          ) : profile.hairStyle === 'gehlee-majorette-hat' ? (
            <>
              {/* Center-parted wispy front hair & feathered cheek strands peeking cleanly below shako hat */}
              <path
                d="M18.6 31.2 C16.8 20.5, 21.8 11.5, 40 11.2 C58.2 11.5, 63.2 20.5, 61.4 31.2 Q58 26 56.6 21.6 Q53 16.2 45.2 15.2 L40 13 L34.8 15.2 Q27 16.2 23.4 21.6 Q22 26 18.6 31.2 Z"
                fill={profile.hair}
                stroke="#2B1B12"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              {/* Feathered cheek-framing wispy front strands */}
              <path d="M23.8 16.4 Q21.4 24 23 33.4 Q25 26.8 26 19 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.25" strokeLinejoin="round" />
              <path d="M56.2 16.4 Q58.6 24 57 33.4 Q55 26.8 54 19 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.25" strokeLinejoin="round" />
              <path d="M33.6 15 Q29 18.4 26.8 22.4 M46.4 15 Q51 18.4 53.2 22.4" fill="none" stroke="#2B1B12" strokeWidth="1.15" strokeLinecap="round" opacity="0.7" />
              <path d="M26.6 17.2 Q23.8 22 23.4 27.6 M53.4 17.2 Q56.2 22 56.6 27.6" fill="none" stroke="#755440" strokeWidth="1.35" strokeLinecap="round" />
            </>
          ) : profile.hairStyle === 'gehlee-unicorn-hood' ? (
            <>
              {/* Lush wavy dark brown hair draping cleanly inside & past Unicorn hood */}
              <path d="M21 23 C16.2 30.5, 16.5 41.5, 21.5 48.5 Q24.2 42 24.5 28 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.75" strokeLinejoin="round" />
              <path d="M59 23 C63.8 30.5, 63.5 41.5, 58.5 48.5 Q55.8 42 55.5 28 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.75" strokeLinejoin="round" />
              <path d="M22.2 21.2 Q30 17.5 36.8 24 Q30.8 20.6 24 26.2 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.45" strokeLinejoin="round" />
              <path d="M57.8 21.2 Q50 17.5 43.2 24 Q49.2 20.6 56 26.2 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.45" strokeLinejoin="round" />
              <path d="M20.2 29 Q19 37 20.8 43.5 M59.8 29 Q61 37 59.2 43.5" fill="none" stroke="#755440" strokeWidth="1.2" strokeLinecap="round" />
            </>
          ) : profile.hairStyle === 'eugene-salmon-hood' ? null : profile.hairStyle ===
            'eugene-dolphin-hood' ? (
            <path
              d="M24.8 28.5 C25.2 19.2, 32.0 17.6, 40.0 17.6 C48.0 17.6, 54.8 19.2, 55.2 28.5 L50.8 23.2 L46.2 26.0 L42.2 20.8 L38.2 25.5 L34.0 21.0 L29.2 25.8 L26.6 23.2 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
          ) : profile.hairStyle === 'andrei-godzilla-hood' ? (
            <path
              d="M20.5 25 C20.5 16.5, 29 12.5, 40 12.5 C51 12.5, 59.5 16.5, 59.5 25 Q53 19.5 40 19.2 Q27 19.5 20.5 25 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
          ) : profile.hairStyle === 'victoria-josephine-hair' ? (
            <>
              {/* Half-up twisted crown with soft center part & curtain bangs framing face */}
              <path
                d="M18 31.5 C15 13.5, 25.5 4.5, 40 5.2 C54.5 4.5, 65 13.5, 62 31.5 Q57.5 23 53.5 18.2 Q47.5 15.2 41.8 16.4 L40 11.5 L38.2 16.4 Q32.5 15.2 26.5 18.2 Q22.5 23 18 31.5 Z"
                fill={profile.hair}
                stroke="#2B1B12"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path d="M26.5 10.2 Q32.5 7 38 9.2 M53.5 10.2 Q47.5 7 42 9.2" fill="none" stroke="#5C4335" strokeWidth="1.65" strokeLinecap="round" />
              <path d="M40 5.4 L40 11.4 M32.5 10.5 Q25.5 14.5 22 22.5 M47.5 10.5 Q54.5 14.5 58 22.5" fill="none" stroke="#251812" strokeWidth="1.2" strokeLinecap="round" />
              <path d="M20.8 20.5 C16.8 25.5, 17.2 33.5, 20.8 39.5 Q21.8 33.5 22.2 24.5 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.65" strokeLinejoin="round" />
              <path d="M59.2 20.5 C63.2 25.5, 62.8 33.5, 59.2 39.5 Q58.2 33.5 57.8 24.5 Z" fill={profile.hair} stroke="#2B1B12" strokeWidth="1.65" strokeLinejoin="round" />
            </>
          ) : (
            <path
              d="M19 28 C16 13, 26 5, 40 5 C54 5, 64 13, 61 28 Q55 18 46 19 Q40 14 34 19 Q25 18 19 28 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          )}

          {profile.hairStyle === 'gehlee-kpop-buns' && (
            <>
              <path d="M26 11.5 Q32 7.5 38 10.5 M54 11.5 Q48 7.5 42 10.5" fill="none" stroke="#FFFDE8" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
              <path d="M29 8.5 Q27 12.5 28.5 16.5 M51 8.5 Q53 12.5 51.5 16.5" fill="none" stroke="#DFD090" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="40" y1="6.5" x2="40" y2="16.5" stroke="#2B1B12" strokeWidth="1.3" opacity="0.52" strokeLinecap="round" />
              {/* Wavy S-curve face-framing tendrils */}
              <path d="M20.5 22 C14.5 30, 25 35, 18.5 44" fill="none" stroke="#2B1B12" strokeWidth="4" strokeLinecap="round" />
              <path d="M20.5 22 C14.5 30, 25 35, 18.5 44" fill="none" stroke={profile.hair} strokeWidth="1.9" strokeLinecap="round" />
              <path d="M59.5 22 C65.5 30, 55 35, 61.5 44" fill="none" stroke="#2B1B12" strokeWidth="4" strokeLinecap="round" />
              <path d="M59.5 22 C65.5 30, 55 35, 61.5 44" fill="none" stroke={profile.hair} strokeWidth="1.9" strokeLinecap="round" />
              {/* Layered pink + white X hairclips + tiny 4-point sparkle */}
              <g transform="translate(52.5,12) rotate(-4) scale(0.39)">
                <g transform="translate(11,7) rotate(16)">
                  <path d="M-5.5 -5.5 L5.5 5.5 M5.5 -5.5 L-5.5 5.5" stroke="#2B1B12" strokeWidth="5.4" strokeLinecap="round" />
                  <path d="M-5.5 -5.5 L5.5 5.5 M5.5 -5.5 L-5.5 5.5" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
                </g>
                <g transform="rotate(-14)">
                  <path d="M-6 -6 L6 6 M6 -6 L-6 6" stroke="#2B1B12" strokeWidth="5.8" strokeLinecap="round" />
                  <path d="M-6 -6 L6 6 M6 -6 L-6 6" stroke="#F9A8D4" strokeWidth="3.1" strokeLinecap="round" />
                </g>
                <path d="M5 -12 Q5 -7 10 -7 Q5 -7 5 -2 Q5 -7 0 -7 Q5 -7 5 -12 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.4" />
              </g>
            </>
          )}

          {profile.hairStyle === 'gehlee-princess-cap' && (
            <>
              {/* Wider, snugger royal blue backwards snapback cap sitting flush over her wavy hair */}
              <circle cx="40" cy="2.6" r="2.6" fill="#1E3A8A" stroke="#2B1B12" strokeWidth="1.7" />
              <path
                d="M14.5 23.5 C15 7.2, 25.5 3.2, 40 3.2 C54.5 3.2, 65 7.2, 65.5 23.5 L52 23.5 A12 9.8 0 0 0 28 23.5 Z"
                fill="#1D4ED8"
                stroke="#2B1B12"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path d="M19.5 16 Q23.8 8.8 32.5 6.2 M60.5 16 Q56.2 8.8 47.5 6.2" fill="none" stroke="#1E3A8A" strokeWidth="1.2" opacity="0.55" strokeLinecap="round" />
              <rect x="28.8" y="20.4" width="22.4" height="3.5" rx="1.6" fill="#1E3A8A" stroke="#2B1B12" strokeWidth="1.45" />
            </>
          )}

          {profile.hairStyle === 'gehlee-pink-ribbon' && (
            <g transform="translate(55, 11.5) rotate(24)">
              <path d="M-1.5 1.5 L-6.5 10.5 L-1.5 8 Z" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M1.5 1.5 L7 10.5 L2 8 Z" fill="#B91C1C" stroke="#2B1B12" strokeWidth="1.6" strokeLinejoin="round" />
              <ellipse cx="-6.2" cy="-1.5" rx="6.6" ry="4" fill="#EF4444" stroke="#2B1B12" strokeWidth="1.8" />
              <ellipse cx="6.2" cy="-1.5" rx="6.6" ry="4" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.8" />
              <circle cx="0" cy="-1" r="2.6" fill="#B91C1C" stroke="#2B1B12" strokeWidth="1.5" />
            </g>
          )}
          {profile.hairStyle === 'victoria-josephine-hair' && (
            <g transform="translate(54.5, 13.8) rotate(16)">
              <path d="M-1 1.5 L-4.8 10.2 L-1 8.6 L0.2 2 Z" fill="#FFFDF6" stroke="#2B1B12" strokeWidth="1.25" strokeLinejoin="round" />
              <path d="M1 1.5 L5.2 10 L1.5 8.8 L-0.2 2 Z" fill="#FFFDF6" stroke="#2B1B12" strokeWidth="1.25" strokeLinejoin="round" />
              <ellipse cx="-4.8" cy="-1.5" rx="3.2" ry="1.4" transform="rotate(-28 -4.8 -1.5)" fill="#4ADE80" stroke="#166534" strokeWidth="0.85" />
              <ellipse cx="4.6" cy="1.8" rx="3.2" ry="1.4" transform="rotate(34 4.6 1.8)" fill="#4ADE80" stroke="#166534" strokeWidth="0.85" />
              <circle cx="0" cy="-2.4" r="1.9" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.05" />
              <circle cx="2.3" cy="-0.75" r="1.9" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.05" />
              <circle cx="1.4" cy="1.95" r="1.9" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.05" />
              <circle cx="-1.4" cy="1.95" r="1.9" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.05" />
              <circle cx="-2.3" cy="-0.75" r="1.9" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.05" />
              <circle cx="0" cy="0" r="1.45" fill="#FACC15" stroke="#B45309" strokeWidth="0.6" />
              <g transform="translate(-3.4, 2.5)">
                <circle cx="0" cy="-1.35" r="1.1" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" />
                <circle cx="1.3" cy="-0.4" r="1.1" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" />
                <circle cx="0.8" cy="1.1" r="1.1" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" />
                <circle cx="-0.8" cy="1.1" r="1.1" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" />
                <circle cx="-1.3" cy="-0.4" r="1.1" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="0.85" />
                <circle cx="0" cy="0" r="0.85" fill="#FACC15" />
              </g>
            </g>
          )}
          {profile.hairStyle === 'high-side-ponytail' && (
            <path d="M20 20 Q40 6 60 20 L58 13.5 Q40 1.5 22 13.5 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.1" strokeLinejoin="round" />
          )}
          {profile.hairStyle === 'gehlee-princess-tiara' && (
            <g transform="translate(40, 10.2)">
              {/* Delicate openwork filigree champagne-gold princess tiara */}
              <path d="M-15.6 5.2 Q-13.8 -0.6 -10.5 0.6 Q-9 -4 -6.2 -1.8 Q-4.6 -6.8 -2.2 -3.8 Q0 -12 2.2 -3.8 Q4.6 -6.8 6.2 -1.8 Q9 -4 10.5 0.6 Q13.8 -0.6 15.6 5.2 Q7.5 2.6 0 3.2 Q-7.5 2.6 -15.6 5.2 Z" fill="#F6DE99" stroke="#5A4223" strokeWidth="1.3" strokeLinejoin="round" />
              <path d="M-13.4 3.4 Q-10.4 0.8 -7.4 1.9 Q-4.6 -1 0 1 Q4.6 -1 7.4 1.9 Q10.4 0.8 13.4 3.4" fill="none" stroke="#FFFDF0" strokeWidth="1.15" strokeLinecap="round" />
              <circle cx="-5.4" cy="0.2" r="1.2" fill="#F3E3B3" stroke="#5A4223" strokeWidth="0.55" />
              <circle cx="5.4" cy="0.2" r="1.2" fill="#F3E3B3" stroke="#5A4223" strokeWidth="0.55" />
              <circle cx="0" cy="-4.2" r="1.85" fill="#C8102E" stroke="#FFFDF0" strokeWidth="0.8" />
              <circle cx="-10.5" cy="0.2" r="0.85" fill="#FFFDF0" stroke="#5A4223" strokeWidth="0.45" />
              <circle cx="-6.1" cy="-2.2" r="0.95" fill="#FFFDF0" stroke="#5A4223" strokeWidth="0.45" />
              <circle cx="0" cy="-11.5" r="1.3" fill="#FFFDF0" stroke="#5A4223" strokeWidth="0.5" />
              <circle cx="6.1" cy="-2.2" r="0.95" fill="#FFFDF0" stroke="#5A4223" strokeWidth="0.45" />
              <circle cx="10.5" cy="0.2" r="0.85" fill="#FFFDF0" stroke="#5A4223" strokeWidth="0.45" />
            </g>
          )}
          {profile.hairStyle === 'gehlee-majorette-hat' && (
            <g transform="translate(40, 14.5)">
              {/* Tall royal blue shako hat with silver glitter top rim, braided silver band & 5-point star badge */}
              <path d="M-15.6 3 L-18.8 -16.8 Q0 -20.5 18.8 -16.8 L15.6 3 Z" fill="#1D4ED8" stroke="#1E293B" strokeWidth="2.1" strokeLinejoin="round" />
              <path d="M-18.6 -16 Q0 -19.5 18.6 -16 L18.1 -12.6 Q0 -16 -18.1 -12.6 Z" fill="#E2E8F0" stroke="#475569" strokeWidth="1.15" />
              <path d="M-12 -16 L-10.8 -14.8 M-4 -17.2 L-2.8 -15.8 M5 -16.9 L6.2 -15.5 M12.4 -15.5 L13.4 -14.4" stroke="#FFFFFF" strokeWidth="1.25" strokeLinecap="round" />
              {/* Curved dark blue visor brim */}
              <path d="M-15.4 2.6 Q0 6.8 15.4 2.6 Q0 0.8 -15.4 2.6 Z" fill="#1E3A8A" stroke="#1E293B" strokeWidth="1.8" strokeLinejoin="round" />
              {/* Braided silver front band + side buttons */}
              <path d="M-15.6 1 Q0 3.6 15.6 1" fill="none" stroke="#F1F5F9" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M-15.2 1 Q0 3.6 15.2 1" fill="none" stroke="#64748B" strokeWidth="1.5" strokeDasharray="2.2 1.8" />
              <circle cx="-15.4" cy="0.8" r="1.5" fill="#E2E8F0" stroke="#334155" strokeWidth="0.75" />
              <circle cx="15.4" cy="0.8" r="1.5" fill="#E2E8F0" stroke="#334155" strokeWidth="0.75" />
              {/* Silver glitter 5-point star badge */}
              <polygon points="0,-13.6 2,-8.6 7.4,-8.2 3.3,-4.8 4.6,0.4 0,-2.6 -4.6,0.4 -3.3,-4.8 -7.4,-8.2 -2,-8.6" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.3" strokeLinejoin="round" />
              <polygon points="0,-10.8 1.2,-7.6 4.6,-7.4 2,-5.2 2.8,-2 0,-3.8 -2.8,-2 -2,-5.2 -4.6,-7.4 -1.2,-7.6" fill="#475569" />
            </g>
          )}
          {profile.hairStyle === 'anthony-fairy-crown' && (
            <g transform="translate(40, 11.5)">
              <path d="M-16 4.8 Q0 -6.2 16 4.8" fill="none" stroke="#22C55E" strokeWidth="3.2" strokeLinecap="round" />
              {/* Green leaves tucked along flower wreath */}
              {[[-16.5, 2, -35], [-10, -3.2, -20], [0, -5.8, 0], [10, -3.2, 20], [16.5, 2, 35]].map(([lx, ly, r], i) => (
                <ellipse key={`fl-${i}`} cx={lx} cy={ly} rx="3.8" ry="1.6" transform={`rotate(${r} ${lx} ${ly})`} fill="#4ADE80" stroke="#166534" strokeWidth="0.7" />
              ))}
              {/* Full lush wreath of alternating lavender & soft pink daisy blossoms */}
              {[
                [-14.5, 2.8, '#F9A8D4'],
                [-9.8, -1, '#C084FC'],
                [-5, -3.2, '#F472B6'],
                [0, -4, '#DDD6FE'],
                [5, -3.2, '#F9A8D4'],
                [9.8, -1, '#A78BFA'],
                [14.5, 2.8, '#F472B6'],
              ].map(([fx, fy, col], i) => (
                <g key={`ff-${i}`} transform={`translate(${fx}, ${fy})`}>
                  <circle cx="0" cy="-2.1" r="1.75" fill={col as string} stroke="#2B1B12" strokeWidth="0.55" />
                  <circle cx="2" cy="-0.65" r="1.75" fill={col as string} stroke="#2B1B12" strokeWidth="0.55" />
                  <circle cx="1.25" cy="1.75" r="1.75" fill={col as string} stroke="#2B1B12" strokeWidth="0.55" />
                  <circle cx="-1.25" cy="1.75" r="1.75" fill={col as string} stroke="#2B1B12" strokeWidth="0.55" />
                  <circle cx="-2" cy="-0.65" r="1.75" fill={col as string} stroke="#2B1B12" strokeWidth="0.55" />
                  <circle cx="0" cy="0" r="1.3" fill="#FDE047" stroke="#B45309" strokeWidth="0.4" />
                </g>
              ))}
            </g>
          )}
          {profile.hairStyle === 'gehlee-unicorn-hood' && (
            <g>
              {/* Plush white unicorn hood w/ muzzle puff, sleepy lashed eyes, blush, pink inner ears, spiral gold horn & flowing rainbow mane */}
              <path d="M17.2 27.5 A22.8 22.2 0 0 1 62.8 27.5 Q56 18.2 40 18.2 Q24 18.2 17.2 27.5 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.4" strokeLinejoin="round" />
              <path d="M19.5 25 Q40 17 60.5 25" fill="none" stroke="#E9D5FF" strokeWidth="1.5" strokeDasharray="2.4 1.8" />
              {/* Perky plush unicorn ears w/ soft pink inner ears */}
              <path d="M21.2 12.2 L19.2 -1.2 L30.2 9.2 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.85" strokeLinejoin="round" />
              <path d="M23 10.2 L21.8 2.4 L28 8.6 Z" fill="#FBCFE8" />
              <path d="M58.8 12.2 L60.8 -1.2 L49.8 9.2 Z" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.85" strokeLinejoin="round" />
              <path d="M57 10.2 L58.2 2.4 L52 8.6 Z" fill="#FBCFE8" />
              {/* Sculpted flowing pastel rainbow mane tufts tucked beneath horn */}
              <path d="M29.8 13.8 C29 6.5, 35 4.8, 37.2 9.2 C39 4, 45 4.8, 45.5 9.5 C48 6, 52 8.8, 50.2 14 Z" fill="#C4B5FD" stroke="#2B1B12" strokeWidth="1.35" strokeLinejoin="round" />
              <path d="M35 12.8 Q35.6 7.4 39.8 8.5 Q41.5 5.6 44 10" fill="none" stroke="#F472B6" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M40.5 12.4 Q43 7.6 47.6 10.4" fill="none" stroke="#67E8F9" strokeWidth="2.4" strokeLinecap="round" />
              {/* Spiral metallic gold horn */}
              <path d="M35.4 10.5 L40 -8.5 L44.6 10.5 Z" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M36.8 5.8 L43.2 4 M37.8 0.8 L42.2 -0.6" stroke="#B45309" strokeWidth="1.2" strokeLinecap="round" />
              {/* Cute unicorn muzzle puff + pink nostrils */}
              <ellipse cx="40" cy="17.2" rx="7.6" ry="3.8" fill="#FCE7F3" stroke="#2B1B12" strokeWidth="1.35" />
              <circle cx="37.2" cy="17.3" r="1.05" fill="#F472B6" />
              <circle cx="42.8" cy="17.3" r="1.05" fill="#F472B6" />
              {/* Cute dark bead/lashed hood eyes & pink blush dots */}
              <circle cx="29.4" cy="14.6" r="1.5" fill="#2B1B12" />
              <circle cx="50.6" cy="14.6" r="1.5" fill="#2B1B12" />
              <path d="M27.8 13.4 L26.5 12.4 M52.2 13.4 L53.5 12.4" stroke="#2B1B12" strokeWidth="1" strokeLinecap="round" />
              <ellipse cx="26" cy="17.6" rx="2.1" ry="1.25" fill="#FBCFE8" />
              <ellipse cx="54" cy="17.6" rx="2.1" ry="1.25" fill="#FBCFE8" />
              <path d="M47 -4 L47.8 -2 L49.8 -1.2 L47.8 -0.4 L47 1.6 L46.2 -0.4 L44.2 -1.2 L46.2 -2 Z" fill="#FDE047" />
            </g>
          )}
          {(profile.hairStyle === 'eugene-george-hood' || profile.hairStyle === 'nicole-peppa-hood') && (
            <g>
              {/* Fuller upright rounded pink pig ears behind hood */}
              <ellipse cx="26.0" cy="4.6" rx="5.6" ry="7.4" transform="rotate(-15 26.0 4.6)" fill="#FBBAD3" stroke="#2B1B12" strokeWidth="2.25" />
              <ellipse cx="26.0" cy="5.0" rx="2.6" ry="4.1" transform="rotate(-15 26.0 5.0)" fill="#F9A8D4" />
              <ellipse cx="54.0" cy="4.6" rx="5.6" ry="7.4" transform="rotate(15 54.0 4.6)" fill="#FBBAD3" stroke="#2B1B12" strokeWidth="2.25" />
              <ellipse cx="54.0" cy="5.0" rx="2.6" ry="4.1" transform="rotate(15 54.0 5.0)" fill="#F9A8D4" />
              {/* Snug plump rounded pink pig hood (solid dark outline, no dashed stitch line) */}
              <path
                fillRule="evenodd"
                d="M24.5 48.2 C13.8 41.0 12.6 21.5 21.0 11.2 Q29.5 3.0 40.0 3.0 Q50.5 3.0 59.0 11.2 C67.4 21.5 66.2 41.0 55.5 48.2 Q40.0 52.0 24.5 48.2 Z M57.6 31.2 A17.6 15.0 0 1 0 22.4 31.2 A17.6 15.0 0 1 0 57.6 31.2 Z"
                fill="#FBBAD3"
              />
              <path
                d="M24.5 48.2 C13.8 41.0 12.6 21.5 21.0 11.2 Q29.5 3.0 40.0 3.0 Q50.5 3.0 59.0 11.2 C67.4 21.5 66.2 41.0 55.5 48.2 Q40.0 52.0 24.5 48.2 Z"
                fill="none"
                stroke="#2B1B12"
                strokeWidth="2.35"
                strokeLinejoin="round"
              />
              <ellipse cx="40.0" cy="31.2" rx="17.6" ry="15.0" fill="none" stroke="#2B1B12" strokeWidth="2.35" />
              {/* Subtle glossy crown highlight on upper-left */}
              <path d="M25.6 13.4 Q29.0 8.2 33.4 7.8" fill="none" stroke="#FCE7F3" strokeWidth="2.0" strokeLinecap="round" />
              {/* Bright rosy pink cheek circles */}
              <circle cx="24.2" cy="14.6" r="2.9" fill="#FF7DA8" />
              <circle cx="55.8" cy="14.6" r="2.9" fill="#FF7DA8" />
              {/* Centered pink oval snout with darker oval inner ring & 2 distinct vertical nostril dots */}
              <ellipse cx="40.0" cy="10.2" rx="6.7" ry="4.7" fill="#F48FB1" stroke="#2B1B12" strokeWidth="1.8" />
              <ellipse cx="40.0" cy="10.2" rx="5.1" ry="3.3" fill="#F472B6" />
              <ellipse cx="37.9" cy="10.2" rx="1.0" ry="1.65" fill="#2B1B12" />
              <ellipse cx="42.1" cy="10.2" rx="1.0" ry="1.65" fill="#2B1B12" />
              {/* Two small cute pig eyes symmetrically flanking the snout */}
              <circle cx="29.8" cy="10.5" r="1.6" fill="#1E1B18" />
              <circle cx="50.2" cy="10.5" r="1.6" fill="#1E1B18" />
              <circle cx="29.3" cy="9.9" r="0.52" fill="#FFFFFF" />
              <circle cx="49.7" cy="9.9" r="0.52" fill="#FFFFFF" />
            </g>
          )}
          {(profile.hairStyle === 'ethan-dino-hood' || profile.hairStyle === 'calix-dino-hood') && (() => {
            const isBlue = profile.hairStyle === 'ethan-dino-hood';
            const bodyCol = isBlue ? '#3B82F6' : '#4ADE80';
            const spikeCol = isBlue ? '#BFDBFE' : '#FACC15';
            return (
              <g>
                {/* Single centered top triangular crest spike */}
                <polygon points="35.8,6.2 40,-2.5 44.2,6.2" fill={spikeCol} stroke="#2B1B12" strokeWidth="1.55" strokeLinejoin="round" />
                {/* Cute white rounded-triangle felt teeth along top inner rim */}
                {[27.0, 33.5, 40.0, 46.5, 53.0].map((tx) => (
                  <path
                    key={tx}
                    d={`M${tx - 3.0} 15.8 Q${tx} 22.8 ${tx + 3.0} 15.8 Z`}
                    fill="#FFFFFF"
                    stroke="#2B1B12"
                    strokeWidth="1.25"
                    strokeLinejoin="round"
                  />
                ))}
                {/* Snug plump rounded dino hood with evenodd face cutout */}
                <path
                  d="M24.5 48.2 C13.8 41.0, 12.6 21.2, 21.0 10.8 Q29.5 2.8 40.0 2.8 Q50.5 2.8 59.0 10.8 C67.4 21.2, 66.2 41.0, 55.5 48.2 Q40.0 51.8 24.5 48.2 Z M57.6 31.2 A17.6 14.8 0 1 0 22.4 31.2 A17.6 14.8 0 1 0 57.6 31.2 Z"
                  fill={bodyCol}
                  fillRule="evenodd"
                  stroke="#2B1B12"
                  strokeWidth="2.35"
                  strokeLinejoin="round"
                />
                {/* Upper-left glossy highlight */}
                <path d="M25.6 13.4 Q29.0 8.2 33.4 7.8" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2.0" strokeLinecap="round" />
                {/* Two spaced cute round dino eyes (no connecting line) */}
                <circle cx="30.2" cy="10.6" r="3.05" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.4" />
                <circle cx="30.5" cy="10.8" r="1.7" fill="#1E1B18" />
                <circle cx="29.5" cy="9.9" r="0.62" fill="#FFFFFF" />
                <circle cx="49.8" cy="10.6" r="3.05" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.4" />
                <circle cx="49.5" cy="10.8" r="1.7" fill="#1E1B18" />
                <circle cx="49.1" cy="9.9" r="0.62" fill="#FFFFFF" />
              </g>
            );
          })()}
          {profile.hairStyle === 'eugene-dolphin-hood' && (
            <g>
              {/* Centered curved sky-blue dorsal fin on top of hood */}
              <path d="M35.8 8.2 Q38.6 -4.0 40.0 -4.0 Q41.4 -4.0 44.2 8.2 Z" fill="#589ED9" stroke="#2B1B12" strokeWidth="1.95" strokeLinejoin="round" />
              {/* Snug rounded sky-blue dolphin kigurumi hood wrapping full face opening */}
              <path
                fillRule="evenodd"
                d="M25.8 49.2 C14.8 43.0 13.4 24.0 21.0 13.4 Q29.0 5.2 40.0 5.2 Q51.0 5.2 59.0 13.4 C66.6 24.0 65.2 43.0 54.2 49.2 Q40.0 52.8 25.8 49.2 Z M22.6 32.0 A17.4 15.0 0 1 0 57.4 32.0 A17.4 15.0 0 1 0 22.6 32.0 Z"
                fill="#589ED9"
                stroke="#2B1B12"
                strokeWidth="2.35"
                strokeLinejoin="round"
              />
              {/* Smooth white inner face-cutout rim matching white belly patch */}
              <ellipse cx="40.0" cy="32.0" rx="17.4" ry="15.0" fill="none" stroke="#F8FAFC" strokeWidth="3.4" />
              <ellipse cx="40.0" cy="32.0" rx="15.8" ry="13.4" fill="none" stroke="#2B1B12" strokeWidth="1.65" />
              {/* Glossy upper-left arch highlight */}
              <path d="M25.8 19.2 Q28.2 13.2 32.8 12.0" fill="none" stroke="#93C5FD" strokeWidth="2.1" strokeLinecap="round" />
              {/* Soft rounded dolphin snout arch / gentle smile crease */}
              <path d="M33.4 13.6 Q40.0 11.4 46.6 13.6" fill="none" stroke="#1E3A5F" strokeWidth="1.25" strokeLinecap="round" />
              {/* Two spaced cute round dolphin eyes */}
              <circle cx="29.4" cy="13.0" r="2.0" fill="#1E1B18" />
              <circle cx="50.6" cy="13.0" r="2.0" fill="#1E1B18" />
              <circle cx="28.8" cy="12.3" r="0.72" fill="#FFFFFF" />
              <circle cx="50.0" cy="12.3" r="0.72" fill="#FFFFFF" />
            </g>
          )}
          {profile.hairStyle === 'eugene-salmon-hood' && (
            <g>
              {/* Centered dorsal crest fin */}
              <path d="M35.8 9.0 Q38.2 -3.0 40.0 -3.0 Q41.8 -3.0 44.2 9.0 Z" fill="#E06353" stroke="#2B1B12" strokeWidth="1.9" strokeLinejoin="round" />
              <path d="M38.8 -0.4 L38.8 6.8 M41.2 -0.4 L41.2 6.8" fill="none" stroke="#99362C" strokeWidth="0.95" strokeLinecap="round" />
              {/* Snug rounded salmon kigurumi hood wrapping full face opening */}
              <path
                fillRule="evenodd"
                d="M26.5 49.4 C15.2 43.5 14.0 24.5 22.0 13.5 Q29.5 5.6 40.0 5.6 Q50.5 5.6 58.0 13.5 C66.0 24.5 64.8 43.5 53.5 49.4 Q40.0 52.8 26.5 49.4 Z M22.5 32.2 A17.5 15.2 0 1 0 57.5 32.2 A17.5 15.2 0 1 0 22.5 32.2 Z"
                fill="#F27D6B"
                stroke="#2B1B12"
                strokeWidth="2.35"
                strokeLinejoin="round"
              />
              {/* Smooth cream circular face cutout border */}
              <ellipse cx="40.0" cy="32.2" rx="17.5" ry="15.2" fill="none" stroke="#FCEAD7" strokeWidth="3.2" />
              <ellipse cx="40.0" cy="32.2" rx="15.8" ry="13.5" fill="none" stroke="#2B1B12" strokeWidth="1.55" />
              {/* Glossy upper-left arch highlight */}
              <path d="M25.8 19.2 Q28.2 13.2 32.8 12.0" fill="none" stroke="#FDB2A4" strokeWidth="2.1" strokeLinecap="round" />
              {/* Soft tiny fish lip curve */}
              <path d="M36.2 13.4 Q40.0 11.4 43.8 13.4" fill="none" stroke="#99362C" strokeWidth="1.15" strokeLinecap="round" />
              {/* Symmetrical white-ringed salmon eyes */}
              <circle cx="29.4" cy="13.6" r="2.75" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.4" />
              <circle cx="50.6" cy="13.6" r="2.75" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.4" />
              <circle cx="29.6" cy="13.6" r="1.5" fill="#1E1B18" />
              <circle cx="50.4" cy="13.6" r="1.5" fill="#1E1B18" />
              <circle cx="29.0" cy="12.9" r="0.58" fill="#FFFFFF" />
              <circle cx="49.8" cy="12.9" r="0.58" fill="#FFFFFF" />
            </g>
          )}
          {profile.hairStyle === 'andrei-godzilla-hood' && (
            <g>
              {/* Top jagged crystalline icy-blue Godzilla dorsal plate */}
              <path d="M34.6 5.2 L36.8 -0.6 L38.6 0.8 L40 -4.8 L41.4 0.8 L43.2 -0.6 L45.4 5.2 Z" fill="#C8E7FA" stroke="#2B1B12" strokeWidth="1.65" strokeLinejoin="round" />
              <path d="M40 -3 L41.5 4 L40 4 Z" fill="#EFF8FF" />
              {/* Plush charcoal-slate kaiju hood dome wrapping smoothly around face */}
              <path d="M16.5 28 A23.5 22.8 0 0 1 63.5 28 Q56 18.2 40 18.2 Q24 18.2 16.5 28 Z" fill="#4B5558" stroke="#2B1B12" strokeWidth="2.4" strokeLinejoin="round" />
              {/* Mini front crystalline dorsal spike on hood brow */}
              <path d="M38.2 8.2 L40 2.5 L41.8 8.2 Z" fill="#C8E7FA" stroke="#2B1B12" strokeWidth="1.25" strokeLinejoin="round" />
              {/* Subtle scale texture arcs */}
              <path d="M21 19 Q22.8 21.4 24.6 19 M55.4 19 Q57.2 21.4 59 19" fill="none" stroke="#3A4346" strokeWidth="1.2" strokeLinecap="round" />
              {/* Protruding bumpy Godzilla snout + 2 dark nostrils */}
              <path d="M30.5 14.8 C33.5 9.2, 46.5 9.2, 49.5 14.8 Q40 16.8 30.5 14.8 Z" fill="#5A666A" stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
              <circle cx="36.8" cy="13" r="1.2" fill="#1E2426" />
              <circle cx="43.2" cy="13" r="1.2" fill="#1E2426" />
              {/* Fierce angled Godzilla hood brows + dark eyes with crisp white glints */}
              <circle cx="29.4" cy="12.2" r="2.55" fill="#1E2426" stroke="#2B1B12" strokeWidth="1.2" />
              <circle cx="50.6" cy="12.2" r="2.55" fill="#1E2426" stroke="#2B1B12" strokeWidth="1.2" />
              <circle cx="28.5" cy="11.3" r="0.85" fill="#FFFFFF" />
              <circle cx="49.7" cy="11.3" r="0.85" fill="#FFFFFF" />
              <path d="M25.8 8.6 L32.8 11.4 M54.2 8.6 L47.2 11.4" stroke="#2B1B12" strokeWidth="1.85" strokeLinecap="round" />
              {/* Row of crisp jagged white upper kaiju teeth along hood opening */}
              <polygon points="23.2,20.4 26.2,24.8 29.2,19 32.6,23.6 36.2,18.4 40,22.8 43.8,18.4 47.4,23.6 50.8,19 53.8,24.8 56.8,20.4 55.6,18 24.4,18" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.15" strokeLinejoin="round" />
            </g>
          )}

          {profile.hairStyle === 'mikee-christmas-yoga' && (
            <>
              <path
                d="M18 19 C18 3, 32 -4, 46 -1 C57 2, 63 14, 62 23 L56 21 Q51 12 42 12 L18 19 Z"
                fill="#DC2626"
                stroke="#2B1B12"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M17 18 Q25 12 33 16 Q40 11 47 16 Q55 12 62 18 Q63 23 57 23 Q49 19 40 21 Q31 19 22 23 Q16 23 17 18 Z"
                fill="#FFFFFF"
                stroke="#2B1B12"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <circle cx="63" cy="26" r="4.8" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2" />
            </>
          )}

          {/* Blonde front streaks for Bela */}
          {profile.hairStyle === 'blonde-ponytail' && (
            <>
              <path d="M31 14 Q21 22 22 35 Q26 30 33 19 Z" fill="#E5CA8E" stroke="#2B1B12" strokeWidth="1.6" />
              <path d="M49 14 Q59 22 58 35 Q54 30 47 19 Z" fill="#E5CA8E" stroke="#2B1B12" strokeWidth="1.6" />
            </>
          )}

          {profile.hairStyle === 'lans-uchiha-hyuga-hair' && (
            <g>
              {/* Dark charcoal cloth Konoha ninja headband + curved silver metal forehead plate & leaf swirl */}
              <path
                d="M17.8 21.8 Q40 16.4 62.2 21.8 L61.9 14.2 Q40 9 18.1 14.2 Z"
                fill="#2D323B"
                stroke="#181A20"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              <path
                d="M26.8 19.3 Q40 16.4 53.2 19.3 L52.8 12.2 Q40 9.4 27.2 12.2 Z"
                fill="#CBD5E1"
                stroke="#181A20"
                strokeWidth="1.65"
                strokeLinejoin="round"
              />
              <path d="M29 13.5 Q40 11.2 51 13.5" fill="none" stroke="#F8FAFC" strokeWidth="1.25" strokeLinecap="round" opacity="0.85" />
              {/* Metal corner rivets */}
              <circle cx="29.4" cy="14" r="0.85" fill="#475569" />
              <circle cx="29.4" cy="17.2" r="0.85" fill="#475569" />
              <circle cx="50.6" cy="14" r="0.85" fill="#475569" />
              <circle cx="50.6" cy="17.2" r="0.85" fill="#475569" />
              {/* Konoha Hidden Leaf swirl emblem */}
              <path
                d="M43.6 16.9 L40.2 16.9 C38 16.9, 37 14.8, 38.5 13.4 C40 12.1, 42.5 13.1, 42.1 14.9 C41.9 15.9, 40.6 16.1, 40.2 15.3 C39.8 14.7, 40.4 14.1, 41 14.3"
                fill="none"
                stroke="#334155"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M37.5 14.4 L35.4 16 L37.8 16.1" fill="none" stroke="#334155" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}

          {/* Eyes & Smile */}
          {isHug ? (
            <>
              <path d="M27.5 30 Q31 26 34.5 30" fill="none" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M45.5 30 Q49 26 52.5 30" fill="none" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
              <ellipse cx="24.5" cy="34" rx="3.8" ry="2.3" fill="#E83663" opacity="0.5" />
              <ellipse cx="55.5" cy="34" rx="3.8" ry="2.3" fill="#E83663" opacity="0.5" />
              <path d="M35.5 34.5 Q40 39 44.5 34.5" fill="none" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
            </>
          ) : profile.outfitStyle === 'race-disappointed' ? (
            <>
              {/* Disappointed fan meme face: thick furrowed brows, heavy-lidded unimpressed eyes & frown */}
              <ellipse cx="24.5" cy="33.8" rx="3.4" ry="2" fill="#E8796A" opacity="0.4" />
              <ellipse cx="55.5" cy="33.8" rx="3.4" ry="2" fill="#E8796A" opacity="0.4" />
              <path d="M26.5 24.4 L35.2 27.2 M53.5 24.4 L44.8 27.2" fill="none" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="31" cy="30.4" r="3.1" fill="#2B1B12" />
              <circle cx="49" cy="30.4" r="3.1" fill="#2B1B12" />
              <circle cx="32" cy="29.5" r="1.05" fill="#FFFFFF" />
              <circle cx="50" cy="29.5" r="1.05" fill="#FFFFFF" />
              <rect x="27.2" y="26.5" width="7.6" height="2.4" fill={profile.skin} />
              <rect x="45.2" y="26.5" width="7.6" height="2.4" fill={profile.skin} />
              <line x1="27.5" y1="28.9" x2="34.5" y2="29.3" stroke="#2B1B12" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="52.5" y1="28.9" x2="45.5" y2="29.3" stroke="#2B1B12" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M36 37.2 Q40 34 44 37.2" fill="none" stroke="#2B1B12" strokeWidth="2.2" strokeLinecap="round" />
            </>
          ) : profile.outfitStyle === 'lans-uchiha-hyuga' ? (
            <>
              {/* Viewer's Left Eye: Crimson Sharingan (red iris, inner ring, pupil & 3 tomoe) */}
              <circle cx="31" cy="30" r="3.6" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.5" />
              <circle cx="31" cy="30" r="2.2" fill="none" stroke="#1F120E" strokeWidth="0.65" opacity="0.85" />
              <circle cx="31" cy="30" r="1.05" fill="#180D0B" />
              <circle cx="31" cy="27.8" r="0.65" fill="#180D0B" />
              <circle cx="29.1" cy="31.1" r="0.65" fill="#180D0B" />
              <circle cx="32.9" cy="31.1" r="0.65" fill="#180D0B" />
              <circle cx="32.2" cy="28.7" r="0.95" fill="#FFFFFF" />
              <path d="M26.5 27.6 Q31 25.1 35.3 27.6" fill="none" stroke="#2B1B12" strokeWidth="1.6" strokeLinecap="round" />
              {/* Viewer's Right Eye: Pale Lavender-Pearl Byakugan (no dark pupil) */}
              <circle cx="49" cy="30" r="3.6" fill="#EDE9F7" stroke="#2B1B12" strokeWidth="1.5" />
              <circle cx="49" cy="30" r="2.35" fill="none" stroke="#A79BC6" strokeWidth="0.95" />
              <circle cx="49" cy="30" r="1.25" fill="#F8F7FC" />
              <circle cx="50.2" cy="28.7" r="1" fill="#FFFFFF" />
              <path d="M44.7 27.6 Q49 25.1 53.5 27.6" fill="none" stroke="#2B1B12" strokeWidth="1.6" strokeLinecap="round" />
              <ellipse cx="24.5" cy="34.2" rx="3.4" ry="2" fill="#FF7680" opacity="0.42" />
              <ellipse cx="55.5" cy="34.2" rx="3.4" ry="2" fill="#FF7680" opacity="0.42" />
              <path d="M36.5 35.2 Q40 37.8 43.5 35.2" fill="none" stroke="#2B1B12" strokeWidth="2.1" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="31" cy="30" r="3.2" fill="#23160E" />
              <circle cx="49" cy="30" r="3.2" fill="#23160E" />
              <circle cx="32.1" cy="28.7" r="1.1" fill="#FFFFFF" />
              <circle cx="50.1" cy="28.7" r="1.1" fill="#FFFFFF" />
              <ellipse cx="24.5" cy="33.8" rx="3.4" ry="2" fill="#FF7680" opacity="0.45" />
              <ellipse cx="55.5" cy="33.8" rx="3.4" ry="2" fill="#FF7680" opacity="0.45" />
              <path d="M36 35 Q40 38.2 44 35" fill="none" stroke="#2B1B12" strokeWidth="2.2" strokeLinecap="round" />
            </>
          )}
          {showPrimoMustache && (
            <path
              d="M34.2 33.4 Q37.1 31.6 40 32.8 Q42.9 31.6 45.8 33.4"
              fill="none"
              stroke="#2B1B12"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          )}

          {/* Thin dark-rimmed eyeglasses for Race Coffee skin */}
          {(profile.outfitStyle === 'race-glasses-coffee' ||
            profile.hairStyle === 'daniela-ponytail-glasses') && (
            <g>
              <rect x="24.5" y="25.6" width="12.6" height="8.6" rx="3" fill="#FFFFFF" fillOpacity="0.18" stroke="#1F2937" strokeWidth="1.75" />
              <rect x="42.9" y="25.6" width="12.6" height="8.6" rx="3" fill="#FFFFFF" fillOpacity="0.18" stroke="#1F2937" strokeWidth="1.75" />
              <line x1="37.1" y1="29.5" x2="42.9" y2="29.5" stroke="#1F2937" strokeWidth="1.7" />
              <line x1="20.5" y1="28.4" x2="24.5" y2="28.4" stroke="#1F2937" strokeWidth="1.5" />
              <line x1="55.5" y1="28.4" x2="59.5" y2="28.4" stroke="#1F2937" strokeWidth="1.5" />
            </g>
          )}

          {/* Contoured black sleep eye mask for Sleepy Lorelaine */}
          {profile.outfitStyle === 'lorelaine-sleepy' && (
            <g>
              <line x1="20" y1="28.8" x2="60" y2="28.8" stroke="#18181B" strokeWidth="2.5" />
              <path
                d="M23 26.2 Q31 22.8 40 26 Q49 22.8 57 26.2 Q58 33.2 50.5 34.8 Q44 35.4 40 32.2 Q36 35.4 29.5 34.8 Q22 33.2 23 26.2 Z"
                fill="#18181B"
                stroke="#09090B"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path d="M27.2 28.4 Q31 26.8 34.8 28.4 M45.2 28.4 Q49 26.8 52.8 28.4" fill="none" stroke="#52525B" strokeWidth="1.3" strokeLinecap="round" />
            </g>
          )}
        </g>
        </g>
      </g>
    </svg>
  );
}

