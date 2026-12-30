interface BrandLogoProps {
  size?: 'sm' | 'md';
  showWordmark?: boolean;
}

export function BrandLogo({ size = 'md', showWordmark = true }: BrandLogoProps) {
  const iconBox = size === 'sm' ? 'w-7 h-7 rounded-lg' : 'w-8 h-8 rounded-[10px]';
  const svgDim = size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]';
  const textSize = size === 'sm' ? 'text-base' : 'text-[19px]';

  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <span
        aria-hidden="true"
        style={{ background: 'var(--gradient-brand)' }}
        className={`${iconBox} text-white flex items-center justify-center shadow-sm shadow-[#D60045]/30 shrink-0`}
      >
        {/* Minimal overlapping speech spark mark for ss-social */}
        <svg viewBox="0 0 24 24" fill="none" className={svgDim}>
          <path
            d="M5.5 7.5C5.5 5.84 6.84 4.5 8.5 4.5H15.5C17.16 4.5 18.5 5.84 18.5 7.5V12.5C18.5 14.16 17.16 15.5 15.5 15.5H11.4L7.7 18.6C7.18 19.04 6.4 18.67 6.4 17.99V15.5C5.86 15.16 5.5 14.56 5.5 13.88V7.5Z"
            fill="currentColor"
          />
          <circle cx="9.75" cy="10" r="1.2" fill="#D60045" />
          <circle cx="14.25" cy="10" r="1.2" fill="#D60045" />
        </svg>
      </span>
      {showWordmark && (
        <span className={`font-display ${textSize} font-bold tracking-tight text-[var(--text-primary)]`}>
          ss-social
        </span>
      )}
    </span>
  );
}
