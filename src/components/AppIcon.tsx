import React, { useState } from 'react';
import { Package } from 'lucide-react';
import { cn } from '../lib/utils';

export function AppIcon({
  src,
  alt,
  size = 'md',
  className,
}: {
  src?: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  const dims = {
    sm: 'h-10 w-10 rounded-lg',
    md: 'h-14 w-14 rounded-xl',
    lg: 'h-20 w-20 rounded-2xl',
    xl: 'h-24 w-24 rounded-2xl',
  }[size];

  const showImage = Boolean(src) && !failed;

  if (!showImage) {
    const initial = (alt || 'A').trim().charAt(0).toUpperCase();
    return (
      <div
        className={cn(
          'flex shrink-0 items-center justify-center border border-slate-200 bg-gradient-to-br from-[#0F172A] to-[#1E3A5F] font-display font-semibold text-white',
          dims,
          size === 'sm' ? 'text-sm' : size === 'md' ? 'text-lg' : 'text-2xl',
          className
        )}
        aria-label={alt}
      >
        {initial || <Package className="h-5 w-5" />}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn('shrink-0 border border-slate-200/80 bg-white object-cover', dims, className)}
    />
  );
}
