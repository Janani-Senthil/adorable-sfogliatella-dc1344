import { memo } from 'react'

export const CalmBackground = memo(function CalmBackground({
  intensity = 'strong',
}: {
  intensity?: 'strong' | 'subtle'
}) {
  const blobOpacity = intensity === 'strong' ? 'opacity-90' : 'opacity-65'
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[var(--bg-base)] transition-colors duration-300"
    >
      {/* Draped fabric-like diffused tonal shapes */}
      <div
        className={`calm-blob-a absolute -left-[18%] -top-[20%] h-[78vh] w-[78vw] rounded-full blur-3xl ${blobOpacity}`}
        style={{
          background: 'radial-gradient(circle at center, var(--blob-a) 0%, transparent 70%)',
        }}
      />
      <div
        className={`calm-blob-b absolute -bottom-[22%] -right-[16%] h-[82vh] w-[82vw] rounded-full blur-3xl ${blobOpacity}`}
        style={{
          background: 'radial-gradient(circle at center, var(--blob-b) 0%, transparent 72%)',
        }}
      />
      <div
        className={`calm-blob-a absolute left-[24%] top-[28%] h-[62vh] w-[62vw] rounded-full blur-3xl ${blobOpacity}`}
        style={{
          background: 'radial-gradient(circle at center, var(--blob-c) 0%, transparent 72%)',
        }}
      />
      {/* Subtle organic grain */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.04] mix-blend-multiply dark:opacity-[0.06] dark:mix-blend-screen">
        <filter id="berry-noise">
          <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#berry-noise)" />
      </svg>
    </div>
  )
})
