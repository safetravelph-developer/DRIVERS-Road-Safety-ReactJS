import React, { useState } from 'react';

const MOVEMENT_CODES = [
  {
    code: 'A',
    label: 'A — Vehicles from Adjacent Directions (Intersection)',
  },
  {
    code: 'B',
    label: 'B — Vehicles from Opposing Directions (Head-On / Turning)',
  },
  {
    code: 'C',
    label: 'C — Vehicles from Same Direction (Rear-End / Sideswipe)',
  },
  {
    code: 'D',
    label: 'D — Maneuvering (U-Turn, Reversing, Parking)',
  },
  {
    code: 'E',
    label: 'E — Overtaking',
  },
  {
    code: 'F',
    label: 'F — On Path (Hit Parked Vehicle / Obstruction)',
  },
  {
    code: 'G',
    label: 'G — Off Path on Straight Road',
  },
  {
    code: 'H',
    label: 'H — Off Path on Curve',
  },
  {
    code: 'P',
    label: 'P — Pedestrian / Cyclist / Animal Involvement',
  },
  {
    code: 'O',
    label: 'O — Other / Miscellaneous',
  },
];

export function MovementCodeSvg({ code, size = 44 }) {
  const stroke = '#1a73e8';
  const accent = '#d93025';
  const road = '#e8eaed';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      style={{ flexShrink: 0, borderRadius: 6, background: '#f8f9fa', border: '1px solid #dadce0' }}
      aria-hidden="true"
    >
      <defs>
        <marker id="arrBlue" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill={stroke} />
        </marker>
        <marker id="arrRed" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill={accent} />
        </marker>
      </defs>

      {code === 'A' && (
        <>
          <rect x="24" y="4" width="16" height="56" fill={road} />
          <rect x="4" y="24" width="56" height="16" fill={road} />
          <line x1="10" y1="32" x2="26" y2="32" stroke={stroke} strokeWidth="2.5" markerEnd="url(#arrBlue)" />
          <line x1="32" y1="54" x2="32" y2="38" stroke={accent} strokeWidth="2.5" markerEnd="url(#arrRed)" />
        </>
      )}

      {code === 'B' && (
        <>
          <rect x="4" y="20" width="56" height="24" fill={road} />
          <line x1="8" y1="32" x2="56" y2="32" stroke="#9aa0a6" strokeWidth="1.5" strokeDasharray="3 3" />
          <line x1="10" y1="27" x2="29" y2="27" stroke={stroke} strokeWidth="2.5" markerEnd="url(#arrBlue)" />
          <line x1="54" y1="37" x2="35" y2="37" stroke={accent} strokeWidth="2.5" markerEnd="url(#arrRed)" />
        </>
      )}

      {code === 'C' && (
        <>
          <rect x="4" y="20" width="56" height="24" fill={road} />
          <line x1="10" y1="27" x2="26" y2="27" stroke={stroke} strokeWidth="2.5" markerEnd="url(#arrBlue)" />
          <line x1="34" y1="27" x2="52" y2="27" stroke={accent} strokeWidth="2.5" markerEnd="url(#arrRed)" />
        </>
      )}

      {code === 'D' && (
        <>
          <rect x="4" y="22" width="56" height="20" fill={road} />
          <path
            d="M 16,38 C 16,52 40,52 40,38 L 40,26"
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
            markerEnd="url(#arrBlue)"
          />
          <circle cx="16" cy="36" r="3" fill={accent} />
        </>
      )}

      {code === 'E' && (
        <>
          <rect x="4" y="18" width="56" height="28" fill={road} />
          <line x1="8" y1="36" x2="24" y2="36" stroke="#5f6368" strokeWidth="2.2" markerEnd="url(#arrBlue)" />
          <path
            d="M 14,36 Q 30,12 48,34"
            fill="none"
            stroke={accent}
            strokeWidth="2.4"
            strokeDasharray="3 2"
            markerEnd="url(#arrRed)"
          />
        </>
      )}

      {code === 'F' && (
        <>
          <rect x="4" y="20" width="56" height="24" fill={road} />
          <line x1="10" y1="32" x2="33" y2="32" stroke={stroke} strokeWidth="2.5" markerEnd="url(#arrBlue)" />
          <rect x="40" y="27" width="12" height="10" rx="2" fill={accent} />
        </>
      )}

      {code === 'G' && (
        <>
          <rect x="4" y="18" width="56" height="20" fill={road} />
          <path
            d="M 10,28 L 32,28 L 50,52"
            fill="none"
            stroke={accent}
            strokeWidth="2.5"
            markerEnd="url(#arrRed)"
          />
        </>
      )}

      {code === 'H' && (
        <>
          <path
            d="M 8,54 Q 14,14 56,12"
            fill="none"
            stroke={road}
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            d="M 14,48 Q 18,22 36,16 L 50,28"
            fill="none"
            stroke={accent}
            strokeWidth="2.4"
            markerEnd="url(#arrRed)"
          />
        </>
      )}

      {code === 'P' && (
        <>
          <rect x="4" y="22" width="56" height="20" fill={road} />
          <line x1="10" y1="32" x2="30" y2="32" stroke={stroke} strokeWidth="2.5" markerEnd="url(#arrBlue)" />
          <circle cx="44" cy="24" r="4" fill={accent} />
          <line x1="44" y1="28" x2="44" y2="40" stroke={accent} strokeWidth="2.4" />
        </>
      )}

      {(!code || code === 'O') && (
        <>
          <rect x="4" y="20" width="56" height="24" fill={road} />
          <text
            x="32"
            y="38"
            textAnchor="middle"
            fontSize="18"
            fontWeight="700"
            fill={stroke}
          >
            ?
          </text>
        </>
      )}
    </svg>
  );
}

export default function MovementCodePicker({ value = '', onChange }) {
  const [open, setOpen] = useState(false);

  const selectedItem = MOVEMENT_CODES.find((item) => item.code === value);

  const handleSelect = (code) => {
    onChange(code);
    setOpen(false);
  };

  return (
    <div style={{ position: 'relative', marginTop: 6 }}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '8px 10px',
          background: '#fff',
          border: '1px solid #767676',
          borderRadius: 4,
          cursor: 'pointer',
          textAlign: 'left',
          fontSize: 13,
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {selectedItem ? (
            <>
              <MovementCodeSvg code={selectedItem.code} size={36} />
              <span>{selectedItem.label}</span>
            </>
          ) : (
            <span style={{ color: '#5f6368' }}>-- Select Movement Code --</span>
          )}
        </span>
        <span>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div
          style={{
            position: 'relative',
            zIndex: 20,
            marginTop: 4,
            maxHeight: 300,
            overflowY: 'auto',
            background: '#fff',
            border: '1px solid #5f6368',
            borderRadius: 4,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          }}
        >
          {MOVEMENT_CODES.map((item) => {
            const active = item.code === value;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => handleSelect(item.code)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '8px 10px',
                  border: 'none',
                  borderBottom: '1px solid #f1f3f4',
                  background: active ? '#e8f0fe' : '#fff',
                  color: '#202124',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontSize: 13,
                }}
              >
                <MovementCodeSvg code={item.code} size={42} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}