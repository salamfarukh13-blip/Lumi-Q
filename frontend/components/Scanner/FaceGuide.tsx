'use client'

export type ScannerState =
  | 'INITIALIZING'
  | 'NO_FACE'
  | 'MULTIPLE_FACES'
  | 'FACE_DETECTED'
  | 'ALIGNING_FACE'
  | 'READY'
  | 'CAPTURING'

interface FaceGuideProps {
  state: ScannerState
  guidance?: string
}

export default function FaceGuide({ state, guidance }: FaceGuideProps) {
  const ringColor =
    state === 'READY' || state === 'CAPTURING'
      ? 'border-emerald-400 shadow-[0_0_28px_rgba(52,211,153,0.35)]'
      : state === 'MULTIPLE_FACES'
      ? 'border-rose-400 shadow-[0_0_24px_rgba(244,63,94,0.3)]'
      : 'border-amber-300/90 shadow-[0_0_20px_rgba(251,191,36,0.2)]'

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-4">
      <div
        className={`h-[72%] w-[54%] max-w-[260px] rounded-[48%] border-2 border-dashed transition-colors duration-200 ${ringColor}`}
      />
      {guidance && (
        <span className="mt-3 rounded-full bg-black/65 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
          {guidance}
        </span>
      )}
    </div>
  )
}
