import logoUrl from '@/assets/logo.png';
import { cn } from '@/lib/utils';

/** The Life OS app icon. Pass a Tailwind size class, e.g. "size-8". */
export function Logo({ className }: { className?: string }) {
  return (
    <img
      src={logoUrl}
      alt="Life OS"
      width={128}
      height={128}
      draggable={false}
      className={cn('size-8 shrink-0 select-none drop-shadow-[0_4px_14px_rgba(147,51,234,0.35)]', className)}
    />
  );
}
