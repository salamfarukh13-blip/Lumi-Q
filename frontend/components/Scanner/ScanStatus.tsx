'use client'

import { ScannerState } from './FaceGuide'

interface ScanStatusProps {
  state: ScannerState
  message?: string
}

export default function ScanStatus({ state, message }: ScanStatusProps) {
  const getBadgeStyle = () => {
    switch (state) {
      case 'READY':
      case 'CAPTURING':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200'
      case 'MULTIPLE_FACES':
        return 'bg-rose-50 text-rose-700 border-rose-200'
      case 'FACE_DETECTED':
      case 'ALIGNING_FACE':
        return 'bg-teal-50 text-teal-700 border-teal-200'
      default:
        return 'bg-amber-50 text-amber-700 border-amber-200'
    }
  }

  return (
    <div className="w-full flex items-center justify-between p-3.5 bg-white border border-slate-200 rounded-xl shadow-sm">
      <div className="flex items-center space-x-2.5">
        <span className={`w-2.5 h-2.5 rounded-full ${state === 'READY' ? 'bg-emerald-500 animate-pulse' : 'bg-teal-500'}`} />
        <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Status:</span>
        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-md border ${getBadgeStyle()}`}>
          {state.replace('_', ' ')}
        </span>
      </div>

      {message && <span className="text-xs font-medium text-slate-500 truncate max-w-[220px]">{message}</span>}
    </div>
  )
}