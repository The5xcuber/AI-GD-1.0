import React, { useState } from 'react';
import { audioManager } from '../game/audio';

export interface GDImageProps {
  src: string;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
}

/** Resilient external image with Zero-Broken-Image Policy fallback */
export const GDImage: React.FC<GDImageProps> = ({ src, alt, className, fallback }) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      draggable={false}
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export interface GDIconButtonProps {
  ariaLabel: string;
  onClick: () => void;
  imageSrc?: string;
  variant?: 'green' | 'blue' | 'yellow' | 'pink' | 'red';
  sizeClass?: string;
  shape?: 'circle' | 'rounded';
  fallbackIcon: React.ReactNode;
  dataStart?: boolean;
  className?: string;
  tabIndex?: number;
}

/**
 * Authentic GD 1.0 glossy beveled button.
 * Uses verified GDBrowser PNG buttons when available, or crisp thick-outlined beveled CSS buttons with SVG icons.
 */
export const GDIconButton: React.FC<GDIconButtonProps> = ({
  ariaLabel,
  onClick,
  imageSrc,
  variant = 'green',
  sizeClass = 'w-16 h-16',
  shape = 'circle',
  fallbackIcon,
  dataStart,
  className = '',
  tabIndex,
}) => {
  const [imgFailed, setImgFailed] = useState(!imageSrc);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    audioManager.playClick();
    onClick();
  };

  if (imageSrc && !imgFailed) {
    return (
      <button
        type="button"
        aria-label={ariaLabel}
        data-start={dataStart ? 'true' : undefined}
        tabIndex={tabIndex}
        onClick={handleClick}
        className={`relative inline-flex items-center justify-center cursor-pointer transition-transform duration-100 hover:scale-108 active:scale-92 focus-visible:outline-3 focus-visible:outline-yellow-300 rounded-full shrink-0 ${sizeClass} ${className}`}
      >
        <img
          src={imageSrc}
          alt={ariaLabel}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain pointer-events-none"
        />
      </button>
    );
  }

  const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-2xl';
  const variantClass = `gd-btn-${variant}`;

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      data-start={dataStart ? 'true' : undefined}
      tabIndex={tabIndex}
      onClick={handleClick}
      className={`gd-btn ${variantClass} ${shapeClass} inline-flex items-center justify-center shrink-0 ${sizeClass} ${className}`}
    >
      <span className="relative z-10 flex items-center justify-center drop-shadow-[0_2px_0_rgba(0,0,0,0.85)]">
        {fallbackIcon}
      </span>
    </button>
  );
};
