import React from 'react';

interface LogoProps {
  size?: number;
  showText?: boolean;
  whiteText?: boolean;
  lightBackground?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ 
  size = 32, 
  showText = true, 
  whiteText = false,
  lightBackground = false 
}) => {
  const logoColor = whiteText ? '#ffffff' : 'var(--secondary-color)';
  const textColor = whiteText ? '#ffffff' : 'var(--text-primary)';

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }} className="lifevault-logo">
      <svg 
        width={size} 
        height={size} 
        viewBox="0 0 100 100" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        style={{ 
          backgroundColor: lightBackground ? '#ffffff' : 'transparent',
          borderRadius: lightBackground ? '6px' : '0',
          padding: lightBackground ? `${size * 0.1}px` : '0',
          boxShadow: lightBackground ? 'var(--shadow-sm)' : 'none',
          color: logoColor
        }}
      >
        {/* Minimalist Outlined Medical Cross */}
        <rect 
          x="38" 
          y="12" 
          width="24" 
          height="76" 
          rx="12" 
          stroke="currentColor" 
          strokeWidth="8" 
          fill="none"
        />
        <rect 
          x="12" 
          y="38" 
          width="76" 
          height="24" 
          rx="12" 
          stroke="currentColor" 
          strokeWidth="8" 
          fill="none"
        />
      </svg>
      
      {showText && (
        <span 
          style={{ 
            fontFamily: 'var(--font-sans)', 
            fontSize: `${size * 0.55}px`, 
            fontWeight: 700, 
            color: textColor, 
            letterSpacing: '-0.03em',
            lineHeight: 1
          }}
        >
          LifeVault
        </span>
      )}
    </div>
  );
};
