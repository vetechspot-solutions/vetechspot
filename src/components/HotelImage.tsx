import React, { useState } from 'react';
import { HOTEL_INFO } from '../data/hotelData';

interface HotelImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  loading?: 'eager' | 'lazy';
}

export const HotelImage: React.FC<HotelImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  loading = 'lazy',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1C1A17] to-[#0E0D0C] text-[#D8B15B] p-6 text-center ${className}`}
      >
        <span className="font-serif text-xl tracking-wide">{HOTEL_INFO.name}</span>
        {fallbackLabel && (
          <span className="mt-1 text-xs text-[#C6C0B4]">{fallbackLabel}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
