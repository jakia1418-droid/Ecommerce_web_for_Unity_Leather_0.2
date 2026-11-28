import React, { useState } from 'react';
import { ShieldEmblem } from './UnityLogo';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  fallbackTitle,
  className = '',
  ...rest
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#E9DFD1]/60 text-[#382318] p-4 text-center ${className}`}
        role="img"
        aria-label={alt || fallbackTitle || 'Unity Leather footwear'}
      >
        <ShieldEmblem className="w-8 h-8 opacity-75 mb-1.5" />
        <span className="text-[11px] font-medium text-[#24150F]/80 line-clamp-2">
          {fallbackTitle || alt || 'Unity Leather'}
        </span>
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
      {...rest}
    />
  );
};
