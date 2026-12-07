import React from 'react';
import {F} from '../theme';
import {useSvgId} from './util';

const blobPath = (r: number) => {
  const pts: string[] = [];
  for (let i = 0; i <= 200; i++) {
    const a = (i / 200) * Math.PI * 2;
    const rr = r + 4.5 * Math.sin(7 * a + 0.6) + 2.6 * Math.sin(13 * a + 2.1) + 1.8 * Math.sin(23 * a);
    pts.push(`${(Math.cos(a) * rr).toFixed(2)},${(Math.sin(a) * rr).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
};

/** Premium gold wax seal with embossed script initials. `glint` 0–1 moves a highlight across. */
export const WaxSeal: React.FC<{size: number; initials: [string, string]; glint?: number}> = ({size, initials, glint = -1}) => {
  const id = useSvgId('seal');
  const gx = -140 + glint * 280;
  return (
    <svg width={size} height={size} viewBox="-110 -110 220 220" style={{overflow: 'visible'}}>
      <defs>
        <radialGradient id={`${id}-wax`} cx="-35" cy="-40" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F8E7B0" />
          <stop offset="0.3" stopColor="#DDBA6C" />
          <stop offset="0.65" stopColor="#B88D3F" />
          <stop offset="1" stopColor="#7E5D22" />
        </radialGradient>
        <radialGradient id={`${id}-pool`} cx="25" cy="30" r="110" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#E9CB82" />
          <stop offset="0.6" stopColor="#D0AA5B" />
          <stop offset="1" stopColor="#A57D35" />
        </radialGradient>
        <linearGradient id={`${id}-txt`} x1="0" y1="-40" x2="0" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFF0C2" />
          <stop offset="0.5" stopColor="#E2C077" />
          <stop offset="1" stopColor="#A9823A" />
        </linearGradient>
        <linearGradient id={`${id}-glint`} x1={gx - 30} y1="-110" x2={gx + 30} y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}-shadow`} x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="4" dy="10" stdDeviation="9" floodColor="#4a3410" floodOpacity="0.35" />
        </filter>
        <filter id={`${id}-emboss`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="2" dy="2.5" stdDeviation="1.2" floodColor="#5E4416" floodOpacity="0.85" result="a" />
          <feDropShadow dx="-1.2" dy="-1.2" stdDeviation="0.6" floodColor="#FFF6D6" floodOpacity="0.9" />
        </filter>
        <clipPath id={`${id}-clip`}>
          <path d={blobPath(96)} />
        </clipPath>
      </defs>
      <g filter={`url(#${id}-shadow)`}>
        <path d={blobPath(96)} fill={`url(#${id}-wax)`} />
      </g>
      <circle r="74" fill={`url(#${id}-pool)`} />
      <circle r="75.5" fill="none" stroke="#7E5D22" strokeWidth="3" opacity="0.55" />
      <circle r="73" fill="none" stroke="#FBEBBE" strokeWidth="1.4" opacity="0.9" />
      {Array.from({length: 40}, (_, i) => {
        const a = (i / 40) * Math.PI * 2;
        return <circle key={i} cx={Math.cos(a) * 66} cy={Math.sin(a) * 66} r="1.7" fill="#F5DE9E" stroke="#8A6A2A" strokeWidth="0.5" />;
      })}
      {/* laurel sprigs */}
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side},1)`}>
          {Array.from({length: 6}, (_, i) => {
            const a = (100 + i * 11) * (Math.PI / 180);
            return (
              <ellipse key={i} cx={Math.cos(a) * 52} cy={Math.sin(a) * 52} rx="7" ry="2.8" fill="#E9CD86" stroke="#8A6A2A"
                strokeWidth="0.6" transform={`rotate(${(a * 180) / Math.PI + 70} ${Math.cos(a) * 52} ${Math.sin(a) * 52})`} />
            );
          })}
        </g>
      ))}
      <g filter={`url(#${id}-emboss)`} fill={`url(#${id}-txt)`} fontFamily={F.script} textAnchor="middle">
        <text x="-17" y="20" fontSize="86">{initials[0]}</text>
        <text x="22" y="30" fontSize="86">{initials[1]}</text>
      </g>
      {glint >= 0 && glint <= 1 && (
        <rect x="-110" y="-110" width="220" height="220" fill={`url(#${id}-glint)`} clipPath={`url(#${id}-clip)`} style={{mixBlendMode: 'screen'}} />
      )}
    </svg>
  );
};
