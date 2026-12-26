'use client'

import { useState } from 'react'

interface ScanMetricsMap {
  oiliness: number
  dryness: number
  redness: number
  pigmentation: number
  texture?: number
  poreAppearance?: number
  [key: string]: number | undefined
}

interface ScanRecord {
  id: string
  skin_type: string
  confidence_score: number
  metrics: ScanMetricsMap
  created_at: string
}

interface ScanComparisonModalProps {
  isOpen: boolean
  onClose: () => void
  scans: ScanRecord[]
}

export default function ScanComparisonModal({ isOpen, onClose, scans }: ScanComparisonModalProps) {
  const [scanAId, setScanAId] = useState<string>(scans[scans.length - 1]?.id || '')
  const [scanBId, setScanBId] = useState<string>(scans[0]?.id || '')

  if (!isOpen) return null

  const scanA = scans.find((s) => s.id === scanAId) || scans[1] || scans[0]
  const scanB = scans.find((s) => s.id === scanBId) || scans[0]

  const calculateDiff = (valA: number = 0, valB: number = 0) => {
    const diff = valB - valA
    return {
      diff,
      text: diff > 0 ? `+${diff}%` : `${diff}%`,
      isImprovement: diff <= 0,
    }
  }

  return (
    <div className="fixed inset-0 bg-neutral-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 max-w-lg w-full space-y-6 text-left shadow-2xl relative overflow-hidden">
        <div className="flex justify-between items-center border-b border-neutral-800 pb-3">
          <div>
            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">Skin Progress Tracker</span>
            <h3 className="text-base font-bold text-white">Side-by-Side Scan Comparison</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold text-xs flex items-center justify-center transition"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-neutral-400 uppercase">Baseline Scan (Older)</label>
            <select
              value={scanAId}
              onChange={(e) => setScanAId(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 text-white rounded-xl p-2.5 text-xs font-semibold focus:outline-none focus:border-amber-500"
            >
              {scans.map((s, idx) => (
                <option key={s.id} value={s.id}>
                  #{scans.length - idx}: {new Date(s.created_at).toLocaleDateString()} ({s.skin_type})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-teal-400 uppercase">Current Scan (Newer)</label>
            <select
              value={scanBId}
              onChange={(e) => setScanBId(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 text-white rounded-xl p-2.5 text-xs font-semibold focus:outline-none focus:border-teal-500"
            >
              {scans.map((s, idx) => (
                <option key={s.id} value={s.id}>
                  #{scans.length - idx}: {new Date(s.created_at).toLocaleDateString()} ({s.skin_type})
                </option>
              ))}
            </select>
          </div>
        </div>

        {scanA && scanB ? (
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-3 text-center text-xs font-bold border-b border-neutral-800 pb-2">
              <span className="text-neutral-400 text-left">Metric</span>
              <span className="text-amber-400">Baseline</span>
              <span className="text-teal-400">Current</span>
            </div>

            {Object.keys(scanB.metrics || {}).map((metricKey) => {
              const valA = scanA.metrics[metricKey] ?? 0
              const valB = scanB.metrics[metricKey] ?? 0
              const diffObj = calculateDiff(valA, valB)

              return (
                <div key={metricKey} className="grid grid-cols-3 items-center text-xs py-1.5 border-b border-neutral-800/50">
                  <span className="capitalize font-semibold text-neutral-300">
                    {metricKey.replace(/([A-Z])/g, ' $1')}
                  </span>
                  <span className="text-center font-bold text-amber-200">{valA}%</span>
                  <div className="flex items-center justify-center space-x-1.5">
                    <span className="font-extrabold text-teal-300">{valB}%</span>
                    <span
                      className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md ${
                        diffObj.isImprovement
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      {diffObj.text}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="text-center py-6 text-neutral-500 text-xs">
            At least two scan records are required to calculate comparison diffs.
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold py-3 rounded-xl text-xs transition shadow-lg shadow-teal-500/10"
        >
          Done Comparing
        </button>
      </div>
    </div>
  )
}
