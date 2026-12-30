import React, {useState} from 'react';
import {WunaIcon, type WunaIconName} from './WunaIcons.tsx';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackIcon?: WunaIconName;
  fallbackLabel?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackIcon = 'archive',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#263D32] to-[#3a5446] text-[#F1E9DC]/85 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <WunaIcon name={fallbackIcon} className="w-8 h-8 mb-2 opacity-80" />
        {fallbackLabel && <span className="text-xs font-medium line-clamp-2">{fallbackLabel}</span>}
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
      className={className}
    />
  );
};
