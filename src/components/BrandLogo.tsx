import React, { useState } from 'react';
import emblemImg from '../assets/images/aryan_ai_emblem_1797797106218.jpg';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

const EMBLEM_SRC = emblemImg;

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 32, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        className={`shrink-0 rounded-lg ${className}`}
        aria-label="ARYAN AI logo"
      >
        <rect width="64" height="64" rx="12" fill="#0B1220" />
        <polygon points="32,10 38,22 26,22" fill="#3B82F6" />
        <polygon points="32,10 26,22 14,52 22,52 28,36 32,22" fill="#60A5FA" />
        <polygon points="32,10 38,22 50,52 42,52 36,36 32,22" fill="#F8FAFC" />
        <polygon points="25,40 39,40 42,47 22,47" fill="#2563EB" />
      </svg>
    );
  }

  return (
    <img
      src={EMBLEM_SRC}
      alt="ARYAN AI logo"
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`shrink-0 rounded-lg object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  );
};
