import { ImageResponse } from 'next/og';

export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          background: 'linear-gradient(135deg, #1550c8 0%, #0f3270 100%)',
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '7px',
          fontFamily: 'sans-serif',
        }}
      >
        <span style={{ color: '#f5a623', fontSize: 23, fontWeight: 900, lineHeight: 1, letterSpacing: '-0.03em' }}>
          A
        </span>
      </div>
    ),
    { ...size },
  );
}
