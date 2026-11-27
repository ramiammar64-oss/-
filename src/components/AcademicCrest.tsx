import React, { useState } from 'react';

export const AcademicCrest: React.FC<{ className?: string }> = ({
  className = 'w-16 h-16',
}) => {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <div
        className={`${className} flex items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-950/60 text-xs font-bold text-emerald-300`}
        aria-label="شعار جامعة القدس المفتوحة"
      >
        QOU
      </div>
    );
  }

  return (
    <div className={`${className} relative flex items-center justify-center shrink-0`}>
      <img
        src="/assets/aistudio/3D_Logo120_942446e9.png"
        alt="شعار جامعة القدس المفتوحة"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="h-full w-full object-contain drop-shadow-[0_4px_12px_rgba(16,185,129,0.22)]"
      />
    </div>
  );
};
