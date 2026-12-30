import { EyeOff } from 'lucide-react';

interface AnonAvatarProps {
  seed: string;
  handle: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isConfession?: boolean;
}

// Warm non-blue pastel avatar palette inspired by chatalya.com
const TONE_MAP: Record<string, string> = {
  peach: 'bg-[#FFE0D2] text-[#A24D14] dark:bg-[#3A2218] dark:text-[#FFB899]',
  blush: 'bg-[#FBDCE6] text-[#A03A5C] dark:bg-[#381C27] dark:text-[#FF9EBC]',
  mint: 'bg-[#DFF1E4] text-[#1F8A63] dark:bg-[#163024] dark:text-[#7CE0B0]',
  plum: 'bg-[#EDE3F8] text-[#5D4488] dark:bg-[#2B203B] dark:text-[#D1BDF5]',
  butter: 'bg-[#FBEBCB] text-[#8A6410] dark:bg-[#362B14] dark:text-[#F5D281]',
  sage: 'bg-[#E3EEDC] text-[#3D6B2E] dark:bg-[#1E2E19] dark:text-[#A9D697]',
  terracotta: 'bg-[#FADED6] text-[#A0432F] dark:bg-[#3B201B] dark:text-[#F7A894]',
  stone: 'bg-[#F2F2F2] text-[#3C3939] dark:bg-[#2A2627] dark:text-[#DDD7D8]',
};

const TONE_KEYS = Object.keys(TONE_MAP);

const SIZE_MAP = {
  xs: 'w-5 h-5 text-[10px]',
  sm: 'w-7 h-7 text-xs',
  md: 'w-9 h-9 text-sm',
  lg: 'w-14 h-14 text-lg',
};

function resolveTone(seed: string): string {
  const raw = seed.split('-')[1] || '';
  if (raw && TONE_MAP[raw]) return TONE_MAP[raw];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const key = TONE_KEYS[Math.abs(hash) % TONE_KEYS.length];
  return TONE_MAP[key];
}

export function AnonAvatar({ seed, handle, size = 'sm', isConfession = false }: AnonAvatarProps) {
  if (isConfession || seed === 'mask') {
    const iconSize = size === 'xs' ? 'w-3 h-3' : size === 'lg' ? 'w-6 h-6' : 'w-4 h-4';
    return (
      <div
        aria-hidden="true"
        className={`${SIZE_MAP[size]} rounded-full bg-[#FAF3F6] text-[#8E2C52] border border-[#F2CEDC] dark:bg-[#2E1A24] dark:text-[#FF94B4] dark:border-[#522B3F] flex items-center justify-center shrink-0`}
      >
        <EyeOff className={iconSize} />
      </div>
    );
  }

  const colorClasses = resolveTone(seed);
  const capitals = handle.match(/[A-Z]/g);
  const monogram =
    capitals && capitals.length >= 2
      ? `${capitals[0]}${capitals[1]}`
      : handle.slice(0, 2).toUpperCase();

  return (
    <div
      aria-hidden="true"
      className={`${SIZE_MAP[size]} ${colorClasses} rounded-full flex items-center justify-center font-display font-semibold tracking-tight shrink-0 select-none`}
    >
      {monogram}
    </div>
  );
}
