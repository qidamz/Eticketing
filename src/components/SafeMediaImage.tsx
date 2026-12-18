import React, { useState } from 'react';
import { Building2, TrainFront, Trophy } from 'lucide-react';
import type { BookingModule } from '../types/booking';

interface SafeMediaImageProps {
  src: string;
  alt: string;
  module: BookingModule;
  className?: string;
}

export function SafeMediaImage({ src, alt, module, className = '' }: SafeMediaImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const Icon = module === 'hotel' ? Building2 : module === 'stadium' ? Trophy : TrainFront;
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-[#0f1f33] to-teal-950/60 text-slate-300 ${className}`}
      >
        <Icon className="w-8 h-8 text-teal-400/80 mb-2" />
        <span className="text-xs font-medium text-slate-400 px-4 text-center">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
