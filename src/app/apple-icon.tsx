import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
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
          color: 'white',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: 78,
            fontWeight: 800,
            letterSpacing: '-2px',
            lineHeight: 1,
          }}
        >
          Ai
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: 20,
            fontWeight: 600,
            marginTop: 8,
            opacity: 0.92,
          }}
        >
          學測辭典
        </div>
      </div>
    ),
    { ...size }
  );
}