import type { HousemateProfile } from '../game/types';

interface RonnieFigureProps {
  pose?: 'wave' | 'hug' | 'tired' | 'walk';
  skinId?: string;
  className?: string;
}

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

export function RonniePortrait({
  skinId,
  className = 'w-9 h-9',
}: {
  skinId?: string;
  className?: string;
}) {
  const isMangKanor = skinId === 'ronnie-mang-kanor';
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#DBEAFE" />
      {isMangKanor ? (
        <>
          <path d="M15 58 C17 47, 47 47, 49 58 Z" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2.4" />
          <circle cx="25" cy="54.2" r="1.2" fill="#D49A6A" />
          <circle cx="39" cy="54.2" r="1.2" fill="#D49A6A" />
          <path d="M22.5 56 Q25 57.6 27.5 56" fill="none" stroke="#D49A6A" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M36.5 56 Q39 57.6 41.5 56" fill="none" stroke="#D49A6A" strokeWidth="1.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M15 58 C17 47, 47 47, 49 58 Z" fill="#1D4ED8" stroke="#2B1B12" strokeWidth="2.4" />
          <path d="M17.5 53.5 H46.5 V56.5 H17.5 Z" fill="#60A5FA" />
          <path d="M25 48.5 L29 53 L32 50 L35 53 L39 48.5 Z" fill="#172554" stroke="#2B1B12" strokeWidth="1.6" />
          <circle cx="32" cy="55" r="1.4" fill="#FBBF24" />
        </>
      )}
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
      <circle cx="32" cy="32" r="30" fill="none" stroke="#244EC2" strokeWidth="3.2" />
    </svg>
  );
}

interface HousematePortraitProps {
  profile: HousemateProfile;
  hugged?: boolean;
  goldOutline?: boolean;
  className?: string;
}

export function HousematePortrait({
  profile,
  hugged = false,
  goldOutline = profile.id === 'gehlee',
  className = 'w-8 h-8',
}: HousematePortraitProps) {
  const isGehleeGold = goldOutline || profile.id === 'gehlee';
  const bgFill = hugged
    ? isGehleeGold
      ? '#FEF08A'
      : '#FFE4EC'
    : isGehleeGold
      ? '#FFFBEB'
      : '#F3E5CA';

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill={bgFill} />
      {isGehleeGold && hugged && (
        <circle cx="32" cy="32" r="26.5" fill="none" stroke="#F59E0B" strokeWidth="1.6" strokeDasharray="3 2.5" opacity="0.85" />
      )}

      {/* Back hair matching each housemate */}
      {profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (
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
          profile.hairStyle === 'gehlee-princess-cap' ||
          profile.hairStyle === 'nathan-papa-geng-geng') && (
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
          <ellipse cx="32" cy="10.5" rx="8.5" ry="6.2" fill={profile.hair} stroke="#2B1B12" strokeWidth="2.1" />
          <path d="M27.5 9.5 A4.5 3.2 0 0 1 36.5 9.5" fill="none" stroke="#524642" strokeWidth="1.3" />
          {/* Translucent icy-white sheer bow on upper-left */}
          <g transform="translate(17, 13) rotate(-28)">
            <ellipse cx="-4.5" cy="-2" rx="6.5" ry="4" fill="#E0F2FE" fillOpacity="0.92" stroke="#64748B" strokeWidth="1.4" />
            <ellipse cx="4.5" cy="-2" rx="6.5" ry="4" fill="#F8FAFC" fillOpacity="0.92" stroke="#64748B" strokeWidth="1.4" />
            <path d="M-2 1 L-6 8 L-1 6 Z" fill="#BAE6FD" fillOpacity="0.85" stroke="#64748B" strokeWidth="1.2" />
            <path d="M2 1 L6 8 L1 6 Z" fill="#E0F2FE" fillOpacity="0.85" stroke="#64748B" strokeWidth="1.2" />
            <circle cx="0" cy="-1.5" r="2.3" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.3" />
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
      {profile.hairStyle === 'straight-long' && (
        <path
          d="M12.5 23 C11.5 34, 12 45, 16 51.5 Q24 53 32 52 Q40 53 48 51.5 C52 45, 52.5 34, 51.5 23 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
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
        <>
          <path
            d="M22 15 C10 10, 7 28, 12 43 Q18 45 22 37 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <ellipse
            cx="20"
            cy="16"
            rx="3.8"
            ry="2.2"
            transform="rotate(-25 20 16)"
            fill="#D7B98E"
            stroke="#2B1B12"
            strokeWidth="1.4"
          />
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

      {/* Shoulders / Outfit */}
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
          <path d="M23 49 Q32 52 41 49" fill="none" stroke="#2B1B12" strokeWidth="1.8" />
          <line x1="29" y1="51" x2="28" y2="55" stroke="#CBD5E1" strokeWidth="1.3" />
          <line x1="35" y1="51" x2="36" y2="55" stroke="#CBD5E1" strokeWidth="1.3" />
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
          <path d="M20 58 C22 49, 42 49, 44 58 Z" fill={profile.skin} stroke="#2B1B12" strokeWidth="2" />
          <path d="M21 53 Q27 56 32 54 Q37 56 43 53 L45 58 L19 58 Z" fill="#F1F5F9" stroke="#2B1B12" strokeWidth="1.8" />
          <path d="M10.5 58 C10 49, 16.5 47.5, 22.5 52 L21.5 58 Z" fill="#FBCFE8" stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M13 58 C13 53, 16.5 51, 20.5 54" fill="none" stroke="#A7F3D0" strokeWidth="2" strokeLinecap="round" />
          <path d="M53.5 58 C54 49, 47.5 47.5, 41.5 52 L42.5 58 Z" fill="#BAE6FD" stroke="#2B1B12" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M51 58 C51 53, 47.5 51, 43.5 54" fill="none" stroke="#DDD6FE" strokeWidth="2" strokeLinecap="round" />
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

      {/* Ear accessories */}
      {profile.outfitStyle === 'white-halter-dress' && (
        <>
          <circle cx="15" cy="32" r="3" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.6" />
          <circle cx="49" cy="32" r="3" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.6" />
          <ellipse cx="14" cy="37.5" rx="1.8" ry="3.4" fill="#FBBF24" stroke="#2B1B12" strokeWidth="1.2" />
          <ellipse cx="50" cy="37.5" rx="1.8" ry="3.4" fill="#FBBF24" stroke="#2B1B12" strokeWidth="1.2" />
        </>
      )}
      {profile.outfitStyle === 'gehlee-ball-night' && (
        <>
          <circle cx="15" cy="32" r="3" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.6" />
          <circle cx="49" cy="32" r="3" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.6" />
          <ellipse cx="14" cy="36.5" rx="1.7" ry="2.4" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.1" />
          <ellipse cx="50" cy="36.5" rx="1.7" ry="2.4" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.1" />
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
      ) : profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (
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
      ) : profile.hairStyle === 'parted-wavy-long' ||
        profile.hairStyle === 'gehlee-kpop-buns' ||
        profile.hairStyle === 'nathan-papa-geng-geng' ? (
        <path
          d="M14 30 C12 16, 20 9, 32 9 C44 9, 52 16, 50 30 Q45 19 34 18 L32 14 L30 18 Q19 19 14 30 Z"
          fill={profile.hair}
          stroke="#2B1B12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      ) : profile.hairStyle === 'gehlee-ball-night' ? (
        <>
          <path
            d="M14 29 C13 15, 21 9, 32 9 C43 9, 51 15, 50 29 Q45 19 37 19 L34 25 L31 18 L27 25 Q19 19 14 29 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M16 25 Q13 33 17.5 37" fill="none" stroke={profile.hair} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M48 25 Q51 33 46.5 37" fill="none" stroke={profile.hair} strokeWidth="2.2" strokeLinecap="round" />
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
          <path
            d="M14 22 C14 10, 22 6, 32 6 C42 6, 50 10, 50 22 L40 22 A8 8 0 0 0 24 22 Z"
            fill="#1D4ED8"
            stroke="#2B1B12"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <rect x="24.5" y="19.5" width="15" height="2.8" rx="1.2" fill="#1E3A8A" stroke="#2B1B12" strokeWidth="1.2" />
        </>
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

      {/* Eyes */}
      {hugged ? (
        <>
          <path d="M21.5 31 Q24.5 27.5 27.5 31" fill="none" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M36.5 31 Q39.5 27.5 42.5 31" fill="none" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="19.5" cy="34.5" rx="3.4" ry="2" fill="#E83663" opacity="0.45" />
          <ellipse cx="44.5" cy="34.5" rx="3.4" ry="2" fill="#E83663" opacity="0.45" />
          <path d="M28 35 Q32 39 36 35" fill="none" stroke="#2B1B12" strokeWidth="2.2" strokeLinecap="round" />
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

      {/* Ring border */}
      <circle
        cx="32"
        cy="32"
        r="30"
        fill="none"
        stroke={isGehleeGold ? (hugged ? '#F59E0B' : '#D97706') : hugged ? '#E83663' : '#2B1B12'}
        strokeWidth={isGehleeGold ? (hugged ? '4' : '3.6') : '3.2'}
      />
    </svg>
  );
}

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
  className?: string;
}

export function JeoFigure({
  pose = 'mop',
  skinId,
  flipX = false,
  className = 'w-24 h-28',
}: JeoFigureProps) {
  const isMop = pose === 'mop';
  const showFrown = pose !== 'mop';
  const isIpisSkin = skinId === 'jeo-ipis';
  const isBallNight = skinId === 'jeo-ball-night';
  const pantFill = isBallNight ? '#FFFFFF' : '#3E5C82';
  const shoeFill = isBallNight ? '#1F2024' : '#F8FAFC';

  return (
    <svg
      viewBox="0 0 100 112"
      className={className}
      role="img"
      aria-label={
        isBallNight
          ? 'Jeo wearing Jeo Ball Night white tuxedo suit'
          : isIpisSkin
            ? 'Jeo in full red bandana Ipis skin'
            : 'Jeo mopping the floor in a maroon bandana and white tee'
      }
    >
      <g transform={flipX ? 'translate(90, 6) scale(-1, 1)' : 'translate(10, 6)'}>
        {isBallNight ? (
          /* Sleek low back ponytail peeking left behind neck */
          <ellipse cx="20" cy="40" rx="7" ry="6" transform="rotate(-18 20 40)" fill="#25211F" stroke="#2B1B12" strokeWidth="2.2" />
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
            <path d="M20 26 L10.5 34.5 L18 37.5 Z" fill={isIpisSkin ? '#DC2626' : '#7C2332'} stroke="#2B1B12" strokeWidth="2" strokeLinejoin="round" />
            <path d="M60 26 L69.5 34.5 L62 37.5 Z" fill={isIpisSkin ? '#DC2626' : '#7C2332'} stroke="#2B1B12" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="15.5" cy="33.8" r="1.1" fill={isIpisSkin ? '#FFF7F7' : '#FCE7F3'} />
            <circle cx="64.5" cy="33.8" r="1.1" fill={isIpisSkin ? '#FFF7F7' : '#FCE7F3'} />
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

        {/* Left Arm holding mop upper grip */}
        <g transform="translate(27, 53) rotate(-28)">
          <rect x="-4" y="0" width="8" height="13" rx="3.5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2" />
          {!isBallNight && <rect x="0.5" y="4.5" width="4" height="2.4" rx="0.8" fill="#FDE68A" stroke="#2B1B12" strokeWidth="0.9" />}
          <circle cx="0" cy="14.5" r="3.8" fill="#FAD3B6" stroke="#2B1B12" strokeWidth="1.8" />
        </g>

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
        ) : (
          <>
            {/* White Tee + Brown Belt & Silver Buckle */}
            <rect x="25" y="48" width="30" height="26" rx="6" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.5" />
            <rect x="25" y="68" width="30" height="5" fill="#78350F" stroke="#2B1B12" strokeWidth="1.8" />
            <rect x="38" y="68" width="4" height="5" fill="#CBD5E1" />
          </>
        )}

        {/* Wooden Mop with Blue Clip & White Mop Head */}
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

        {/* Right Arm holding mop lower grip */}
        <g transform="translate(52, 53) rotate(14)">
          <rect x="-4" y="0" width="8" height="14" rx="3.5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2" />
          <circle cx="0" cy="15.5" r="3.8" fill="#FAD3B6" stroke="#2B1B12" strokeWidth="1.8" />
        </g>

        {/* Head */}
        <g transform="translate(0, -2)">
          <circle cx="19" cy="31" r="4.6" fill="#FAD3B6" stroke="#2B1B12" strokeWidth="2.2" />
          <circle cx="61" cy="31" r="4.6" fill="#FAD3B6" stroke="#2B1B12" strokeWidth="2.2" />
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
          ) : isIpisSkin ? (
            <>
              <circle cx="17.5" cy="32" r="1.35" fill="#2B1B12" />
              {/* Full Bright Red Paisley Bandana covering smooth upper head dome (no curly wisps) */}
              <path
                d="M19 25 C18 9, 28 3.5, 40 3.5 C52 3.5, 62 9, 61 25 Q40 20.5 19 25 Z"
                fill="#DC2626"
                stroke="#2B1B12"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <circle cx="40" cy="12.5" r="2.2" fill="none" stroke="#FFF7F7" strokeWidth="1.25" />
              <path
                d="M40 7 V9.5 M40 15.5 V18 M34.4 12.5 H37 M43 12.5 H45.6 M36 8.8 L37.9 10.6 M42.1 14.4 L44 16.2 M44 8.8 L42.1 10.6 M37.9 14.4 L36 16.2"
                stroke="#FFF7F7"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <circle cx="26.5" cy="14.5" r="1.35" fill="#FFF7F7" />
              <circle cx="30.5" cy="9.5" r="1.25" fill="#FFF7F7" />
              <circle cx="24" cy="20" r="1.35" fill="#FFF7F7" />
              <circle cx="49.5" cy="9.5" r="1.25" fill="#FFF7F7" />
              <circle cx="53.5" cy="14.5" r="1.35" fill="#FFF7F7" />
              <circle cx="56" cy="20" r="1.35" fill="#FFF7F7" />
              <circle cx="33.5" cy="19" r="1.2" fill="#FFF7F7" />
              <circle cx="46.5" cy="19" r="1.2" fill="#FFF7F7" />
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
          <circle cx="31" cy="30" r="3.2" fill="#1E1B18" />
          <circle cx="49" cy="30" r="3.2" fill="#1E1B18" />
          <circle cx="32" cy="28.8" r="1.1" fill="#FFFFFF" />
          <circle cx="50" cy="28.8" r="1.1" fill="#FFFFFF" />

          {showFrown ? (
            <>
              <line x1="26" y1="22.8" x2="35" y2="25.6" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="54" y1="22.8" x2="45" y2="25.6" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M34.5 37 Q40 33 45.5 37" fill="none" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d="M26 25 Q31 23.5 35 25" fill="none" stroke="#2B1B12" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M54 25 Q49 23.5 45 25" fill="none" stroke="#2B1B12" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M36 34.5 Q40 37.5 44 34.5" fill="none" stroke="#2B1B12" strokeWidth="2.2" strokeLinecap="round" />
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
  className?: string;
}

export function HousemateFigure({
  profile,
  pose = 'idle',
  flipX = false,
  className = 'w-24 h-28',
}: HousemateFigureProps) {
  const isWalk = pose === 'walk';
  const isHug = pose === 'hug';
  const bareLegs =
    profile.outfitStyle === 'pink-dress' ||
    profile.outfitStyle === 'white-halter-dress' ||
    profile.outfitStyle === 'pink-tube-dress' ||
    profile.outfitStyle === 'gehlee-kpop-idol' ||
    profile.outfitStyle === 'nathan-papa-geng-geng';
  const shoeColor =
    profile.outfitStyle === 'nathan-papa-geng-geng'
      ? '#7C4A26'
      : profile.outfitStyle === 'pink-dress' ||
          profile.outfitStyle === 'pink-tube-dress' ||
          profile.outfitStyle === 'white-halter-dress' ||
          profile.outfitStyle === 'gold-coord'
        ? '#FFF8EA'
        : '#FFFFFF';
  const sleeveColor =
    profile.outfitStyle === 'patchwork-halter' ||
    profile.outfitStyle === 'white-halter-dress' ||
    profile.outfitStyle === 'pink-tube-dress' ||
    profile.outfitStyle === 'pink-dress' ||
    profile.outfitStyle === 'white-tank-pants' ||
    profile.outfitStyle === 'gehlee-ball-night'
      ? profile.skin
      : profile.primary;
  const isKpopIdol = profile.outfitStyle === 'gehlee-kpop-idol';
  const isChristmasYoga = profile.outfitStyle === 'mikee-christmas-yoga';
  const leftArmAngle = isHug ? 68 : isKpopIdol ? (isWalk ? 92 : 114) : 14;
  const rightArmAngle = isHug ? -68 : isKpopIdol ? (isWalk ? -92 : -114) : -14;

  return (
    <svg
      viewBox="0 0 100 112"
      className={className}
      role="img"
      aria-label={`${profile.name} chibi character`}
    >
      <g transform={flipX ? 'translate(90, 6) scale(-1, 1)' : 'translate(10, 6)'}>
        <g className={isWalk ? 'animate-chibi-walk-bob' : ''}>
        {/* Back Hair */}
        {profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (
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
            profile.hairStyle === 'gehlee-princess-cap' ||
            profile.hairStyle === 'nathan-papa-geng-geng') && (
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
            {/* High updo top-knot bun + sheer icy-white chiffon bow on upper-left */}
            <ellipse cx="40" cy="6.5" rx="10.5" ry="7" fill={profile.hair} stroke="#2B1B12" strokeWidth="2.3" />
            <path d="M35 5.5 A5.5 3.5 0 0 1 45 5.5" fill="none" stroke="#524642" strokeWidth="1.5" />
            <g transform="translate(22, 10.5) rotate(-32)">
              <ellipse cx="-6" cy="-2.5" rx="8.2" ry="5" fill="#E0F2FE" fillOpacity="0.92" stroke="#64748B" strokeWidth="1.6" />
              <ellipse cx="6" cy="-2.5" rx="8.2" ry="5" fill="#F8FAFC" fillOpacity="0.92" stroke="#64748B" strokeWidth="1.6" />
              <path d="M-2.5 1 L-7 10 L-1 7 Z" fill="#BAE6FD" fillOpacity="0.88" stroke="#64748B" strokeWidth="1.3" />
              <path d="M2.5 1 L7 10 L1 7 Z" fill="#E0F2FE" fillOpacity="0.88" stroke="#64748B" strokeWidth="1.3" />
              <circle cx="0" cy="-2" r="2.8" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.4" />
            </g>
            {/* Flowing pastel rainbow iridescent shawl train behind arms & floor-length gown */}
            <path d="M22 50 C8 48, 5 67, 11 86.5 Q19 89.5 28 84 L30 56 Z" fill="#FBCFE8" stroke="#2B1B12" strokeWidth="2.1" strokeLinejoin="round" />
            <path d="M17 55 C10 60, 9 74, 14 84.5 Q20 86 25 78 Z" fill="#A7F3D0" opacity="0.9" stroke="#2B1B12" strokeWidth="1.4" />
            <path d="M13 60 C11 66, 12 75, 17 80" fill="none" stroke="#FEF08A" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M58 50 C72 48, 75 67, 69 86.5 Q61 89.5 52 84 L50 56 Z" fill="#BAE6FD" stroke="#2B1B12" strokeWidth="2.1" strokeLinejoin="round" />
            <path d="M63 55 C70 60, 71 74, 66 84.5 Q60 86 55 78 Z" fill="#DDD6FE" opacity="0.88" stroke="#2B1B12" strokeWidth="1.4" />
            <path d="M67 60 C69 66, 68 75, 63 80" fill="none" stroke="#FBCFE8" strokeWidth="3.2" strokeLinecap="round" />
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
        {profile.hairStyle === 'straight-long' && (
          <path
            d="M17.5 23 C16 36, 16.5 49, 21 58 Q30 60 40 59 Q50 60 59 58 C63.5 49, 64 36, 62.5 23 Z"
            fill={profile.hair}
            stroke="#2B1B12"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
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
          <>
            <path
              d="M27 13 C10 6, 4 28, 12 48 Q21 52 27 42 Z"
              fill={profile.hair}
              stroke="#2B1B12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <ellipse
              cx="24"
              cy="15"
              rx="4.5"
              ry="2.6"
              transform="rotate(-26 24 15)"
              fill="#D7B98E"
              stroke="#2B1B12"
              strokeWidth="1.6"
            />
          </>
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
            {/* Legs & Shoes */}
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
              <ellipse cx="34.5" cy="89" rx="7" ry="4" fill={shoeColor} stroke="#2B1B12" strokeWidth="2.2" />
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
              <ellipse cx="45.5" cy="89" rx="7" ry="4" fill={shoeColor} stroke="#2B1B12" strokeWidth="2.2" />
            </g>

            {/* Left & Right Arms */}
            <g transform="translate(26, 53)">
              <g transform={`rotate(${leftArmAngle})`}>
                <g
                  className={isWalk && !isHug ? 'animate-chibi-leg-r' : ''}
                  style={{ transformOrigin: '0px 0px' }}
                >
                  {profile.outfitStyle === 'gehlee-ball-night' ? (
                    <>
                      {/* Rainbow chiffon shawl draping over left arm so only hand peeks out */}
                      <path
                        d="M-7.5 0 C-10 4, -9.5 11, -6.5 13.8 L2 13.8 C3 9, 2.5 3, 1 -1 Q-3.5 -2.5 -7.5 0 Z"
                        fill="#FBCFE8"
                        stroke="#2B1B12"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                      <path d="M-6 3.5 C-7 7.5, -6 11, -3.5 13" fill="none" stroke="#A7F3D0" strokeWidth="2.4" strokeLinecap="round" />
                      <path d="M-2.5 2.5 C-3 6.5, -2.5 10, -0.5 12.5" fill="none" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" />
                    </>
                  ) : (
                    <rect x="-6" y="0" width="8" height="14" rx="3.5" fill={sleeveColor} stroke="#2B1B12" strokeWidth="2" />
                  )}
                  {profile.outfitStyle === 'rams-tee-jeans' && <rect x="-5.4" y="10.5" width="6.8" height="3" fill="#FACC15" />}
                  {profile.outfitStyle === 'ringer-tee-denim' && <rect x="-5.4" y="10.5" width="6.8" height="2.5" fill="#2B1B12" />}
                  {isKpopIdol && <rect x="-3.2" y="1.5" width="2.2" height="11.5" rx="1" fill="#F9A8D4" />}
                  {profile.outfitStyle === 'black-longsleeve-white-pants' && <rect x="-5.4" y="10.8" width="6.8" height="2.4" fill="#3F3F46" />}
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
                  ) : (
                    <circle cx="-2" cy="15.5" r="3.8" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.8" />
                  )}
                </g>
              </g>
            </g>
            <g transform="translate(54, 53)">
              <g transform={`rotate(${rightArmAngle})`}>
                <g
                  className={isWalk && !isHug ? 'animate-chibi-leg-l' : ''}
                  style={{ transformOrigin: '0px 0px' }}
                >
                  {profile.outfitStyle === 'gehlee-ball-night' ? (
                    <>
                      {/* Rainbow chiffon shawl draping over right arm so only hand peeks out */}
                      <path
                        d="M7.5 0 C10 4, 9.5 11, 6.5 13.8 L-2 13.8 C-3 9, -2.5 3, -1 -1 Q3.5 -2.5 7.5 0 Z"
                        fill="#BAE6FD"
                        stroke="#2B1B12"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                      <path d="M6 3.5 C7 7.5, 6 11, 3.5 13" fill="none" stroke="#DDD6FE" strokeWidth="2.4" strokeLinecap="round" />
                      <path d="M2.5 2.5 C3 6.5, 2.5 10, 0.5 12.5" fill="none" stroke="#FBCFE8" strokeWidth="2" strokeLinecap="round" />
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
                  ) : (
                    <circle cx="2" cy="15.5" r="3.8" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.8" />
                  )}
                </g>
              </g>
            </g>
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
            <polygon points="30,48 50,48 58,76 22,76" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.4" />
            <line x1="36" y1="49" x2="35" y2="55" stroke="#CBD5E1" strokeWidth="1.4" />
            <line x1="40" y1="49" x2="40" y2="56" stroke="#CBD5E1" strokeWidth="1.4" />
            <line x1="44" y1="49" x2="45" y2="55" stroke="#CBD5E1" strokeWidth="1.4" />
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
            {/* Bare neckline + fitted floor-length silver sequined gown with single-leg slit peek */}
            <rect x="28" y="47" width="24" height="6" rx="3" fill={profile.skin} />
            <path
              d="M27 52 Q34 56 40 53.5 Q46 56 53 52 C54.5 60, 54 70, 53 86.5 L48.5 86.5 Q47 78 44 76.5 Q43 80.5 42.5 86.5 L27 86.5 C26 70, 25.5 60, 27 52 Z"
              fill="#F1F5F9"
              stroke="#2B1B12"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <line x1="34" y1="54.5" x2="32.5" y2="83.5" stroke="#CBD5E1" strokeWidth="1.3" />
            <line x1="40" y1="54" x2="40" y2="83.5" stroke="#CBD5E1" strokeWidth="1.3" />
            <line x1="46" y1="54.5" x2="47.5" y2="75" stroke="#CBD5E1" strokeWidth="1.3" />
            <circle cx="31" cy="58" r="0.95" fill="#94A3B8" />
            <circle cx="37" cy="60" r="0.95" fill="#94A3B8" />
            <circle cx="43" cy="60" r="0.95" fill="#94A3B8" />
            <circle cx="49" cy="58" r="0.95" fill="#94A3B8" />
            <circle cx="33" cy="69" r="0.95" fill="#94A3B8" />
            <circle cx="46.5" cy="69" r="0.95" fill="#94A3B8" />
            <circle cx="31.5" cy="78" r="0.95" fill="#94A3B8" />
            <circle cx="37.5" cy="81" r="0.95" fill="#94A3B8" />
            <circle cx="50.5" cy="78" r="0.95" fill="#94A3B8" />
          </>
        )}

        {/* Head & Ear Accessories */}
        <g transform={isChristmasYoga ? 'translate(0, 3)' : 'translate(0, -2)'}>
          {profile.outfitStyle === 'white-halter-dress' && (
            <>
              <circle cx="20" cy="31.5" r="3.8" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.8" />
              <circle cx="60" cy="31.5" r="3.8" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.8" />
              <ellipse cx="18.5" cy="38" rx="2.1" ry="4.2" fill="#FBBF24" stroke="#2B1B12" strokeWidth="1.3" />
              <ellipse cx="61.5" cy="38" rx="2.1" ry="4.2" fill="#FBBF24" stroke="#2B1B12" strokeWidth="1.3" />
            </>
          )}
          {profile.outfitStyle === 'gehlee-ball-night' && (
            <>
              <circle cx="20" cy="31.5" r="3.8" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.8" />
              <circle cx="60" cy="31.5" r="3.8" fill={profile.skin} stroke="#2B1B12" strokeWidth="1.8" />
              <ellipse cx="18.5" cy="37" rx="2" ry="2.8" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.2" />
              <ellipse cx="61.5" cy="37" rx="2" ry="2.8" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="1.2" />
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
                d="M19 29 C17 13, 27 5, 40 5 C53 5, 63 13, 61 29 Q55 18 46 17 L43 24 L39 17 L35 24 Q25 18 19 29 Z"
                fill={profile.hair}
                stroke="#2B1B12"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path d="M21 23 Q17 31 22 36" fill="none" stroke={profile.hair} strokeWidth="2.4" strokeLinecap="round" />
              <path d="M59 23 Q63 31 58 36" fill="none" stroke={profile.hair} strokeWidth="2.4" strokeLinecap="round" />
            </>
          ) : profile.id === 'gehlee' && profile.hairStyle === 'wavy-long' ? (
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
            profile.hairStyle === 'gehlee-kpop-buns' ||
            profile.hairStyle === 'nathan-papa-geng-geng' ? (
            <path
              d="M18 30 C15 13, 26 4, 40 5 C54 4, 65 13, 62 30 Q57 17 42 16 L40 11 L38 16 Q23 17 18 30 Z"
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
              <path
                d="M19 20 C19 5, 28 1, 40 1 C52 1, 61 5, 61 20 L50 20 A10 10 0 0 0 30 20 Z"
                fill="#1D4ED8"
                stroke="#2B1B12"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <rect x="31" y="17.5" width="18" height="3.2" rx="1.5" fill="#1E3A8A" stroke="#2B1B12" strokeWidth="1.4" />
            </>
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

          {/* Eyes & Smile */}
          {isHug ? (
            <>
              <path d="M27.5 30 Q31 26 34.5 30" fill="none" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M45.5 30 Q49 26 52.5 30" fill="none" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
              <ellipse cx="24.5" cy="34" rx="3.8" ry="2.3" fill="#E83663" opacity="0.5" />
              <ellipse cx="55.5" cy="34" rx="3.8" ry="2.3" fill="#E83663" opacity="0.5" />
              <path d="M35.5 34.5 Q40 39 44.5 34.5" fill="none" stroke="#2B1B12" strokeWidth="2.4" strokeLinecap="round" />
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
        </g>
        </g>
      </g>
    </svg>
  );
}

