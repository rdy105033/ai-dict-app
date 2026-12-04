import { ImageResponse } from 'next/og';

export const size = { width: 512, height: 512 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)',
          borderRadius: '112px',
          color: 'white',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: 210,
            fontWeight: 800,
            letterSpacing: '-6px',
            lineHeight: 1,
          }}
        >
          Ai
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: 48,
            fontWeight: 600,
            marginTop: 18,
            opacity: 0.92,
            letterSpacing: '4px',
          }}
        >
          學測辭典
        </div>
      </div>
    ),
    { ...size }
  );
}