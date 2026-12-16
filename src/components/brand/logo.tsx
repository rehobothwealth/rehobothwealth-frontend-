import Link from 'next/link';
import { useId } from 'react';
import { cn } from '@/lib/utilities/utils';

export function BrandMark({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 32 32"
      role="img"
      aria-label="RehobothWealth mark"
      className={cn('size-8 shrink-0', className)}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0d9488" />
          <stop offset="0.55" stopColor="#0f766e" />
          <stop offset="1" stopColor="#065f46" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id})`} />
      <path
        d="M9.5 23.5V8.5h6.9c3.1 0 5.2 1.9 5.2 4.8 0 2.1-1.1 3.7-3 4.5l3.9 5.7h-4.4l-3.4-5.1h-1.6v5.1H9.5Zm3.6-8.1h3.1c1.3 0 2.1-.7 2.1-1.9 0-1.2-.8-1.9-2.1-1.9h-3.1v3.8Z"
        fill="white"
        fillOpacity="0.96"
      />
      <circle cx="24.3" cy="10.1" r="2" fill="#a7f3d0" />
    </svg>
  );
}

interface BrandLogoProps {
  href?: string;
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
  accentClassName?: string;
  subtitle?: string;
}

export function BrandLogo({
  href = '/',
  className,
  markClassName,
  wordmarkClassName,
  accentClassName,
  subtitle,
}: BrandLogoProps) {
  const content = (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <BrandMark className={markClassName} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'text-[1.0625rem] font-semibold tracking-[-0.025em] text-foreground',
            wordmarkClassName,
          )}
        >
          Rehoboth<span className={cn('text-primary', accentClassName)}>Wealth</span>
        </span>
        {subtitle ? (
          <span className="mt-1 text-[0.625rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );
  if (!href) {
    return content;
  }
  return (
    <Link
      href={href}
      className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      aria-label="RehobothWealth home"
    >
      {content}
    </Link>
  );
}
