import React from 'react';

export const NeonButton: React.FC<{
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  color?: 'cyan' | 'purple' | 'red';
  className?: string;
}> = ({ onClick, children, disabled, color = 'cyan', className = '' }) => {
  const colorMap = {
    cyan: 'border-neon-g text-neon-g hover:bg-neon-g/10',
    purple: 'border-neon-b text-neon-b hover:bg-neon-b/10',
    red: 'border-neon-r text-neon-r hover:bg-neon-r/10'
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        px-6 py-3 rounded-none border-2 ${colorMap[color]}
        font-mono font-bold uppercase tracking-wider transition-all duration-300
        disabled:opacity-50 disabled:cursor-not-allowed
        shadow-[0_0_10px_rgba(0,0,0,0.5)] hover:shadow-[0_0_20px_currentColor]
        backdrop-blur-sm
        ${className}
      `}
    >
      {children}
    </button>
  );
};

export const GlitchText: React.FC<{ text: string; className?: string }> = ({ text, className }) => {
  return (
    <div className={`relative inline-block group ${className}`}>
      <span className="relative z-10">{text}</span>
      <span className="absolute top-0 left-0 -ml-0.5 translate-x-[2px] text-neon-r opacity-0 group-hover:opacity-70">
        {text}
      </span>
      <span className="absolute top-0 left-0 -ml-0.5 -translate-x-[2px] text-neon-g opacity-0 group-hover:opacity-70">
        {text}
      </span>
    </div>
  );
};

export const Panel: React.FC<{ children: React.ReactNode; className?: string, title?: string }> = ({ children, className, title }) => {
  return (
    <div className={`bg-black/40 border border-white/10 backdrop-blur-md p-6 relative overflow-hidden ${className}`}>
      {/* Corner accents */}
      <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-neon-g"></div>
      <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-neon-g"></div>
      <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-neon-g"></div>
      <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-neon-g"></div>
      
      {title && (
        <div className="mb-4 flex items-center gap-2">
          <div className="w-2 h-2 bg-neon-r rounded-full"></div>
          <h3 className="text-neon-g font-mono uppercase tracking-widest text-sm">{title}</h3>
          <div className="flex-grow h-[1px] bg-gradient-to-r from-neon-g/50 to-transparent"></div>
        </div>
      )}
      
      {children}
    </div>
  );
};
