import React, { useState } from 'react';
import { getVisualMeta } from '../data/employees';

interface PortraitAvatarProps {
  agentId: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-lg',
};

export const PortraitAvatar: React.FC<PortraitAvatarProps> = ({
  agentId,
  name,
  size = 'md',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const meta = getVisualMeta(agentId);

  if (failed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-lg border border-white/15 font-display font-semibold text-white ${SIZE_CLASSES[size]} ${className}`}
        style={{ backgroundColor: meta.shirtColor }}
        aria-label={name}
      >
        {name.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={meta.portraitUrl}
      alt={`${name} pixel portrait`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`pixel-art shrink-0 rounded-lg border border-white/15 object-cover bg-[#1E2536] ${SIZE_CLASSES[size]} ${className}`}
    />
  );
};
