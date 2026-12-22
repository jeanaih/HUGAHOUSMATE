import type { SVGProps } from 'react';

/**
 * Custom bold flexed-arm / bunong-braso icon matching lucide-react icon sizing
 * and the PBB game's chunky cartoon visual language.
 */
export function FlexedArmIcon({ className = 'w-4 h-4', ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {/* Clenched fist */}
      <path
        d="M8.4 4.3C9.6 3.5 11.4 4.1 11.7 5.5C12.1 6.7 11.1 8 9.7 8.2L7.4 8.4C6.2 8.4 5.4 7.4 5.7 6.1C5.9 5.2 7.1 4.8 8.4 4.3Z"
        fill="currentColor"
        fillOpacity={0.22}
      />
      {/* Forearm curving down to elbow, flexed bicep bulge, and shoulder */}
      <path
        d="M7.2 8.4L5.2 14.3C4.4 16.8 6.1 19.5 8.8 19.8H15.8C18.5 19.8 20.5 17.7 20.5 15.1C20.5 12.6 18.6 10.7 16.1 10.7C14.7 10.7 13.5 11.3 12.6 12.2C12 11.1 10.7 10.5 9.4 10.9L8.9 12.6"
        fill="currentColor"
        fillOpacity={0.14}
      />
      {/* Flexed bicep peak contour */}
      <path d="M12.6 12.2C13.6 11.1 15.2 10.6 16.8 11.2" />
      {/* Subtle power crease at inner elbow */}
      <path d="M9.4 15.6C10.5 15.2 11.6 15.3 12.5 15.8" />
    </svg>
  );
}
