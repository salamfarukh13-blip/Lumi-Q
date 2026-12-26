'use client'

import Image from 'next/image'
import Link from 'next/link'

interface ScanProgressProps {
  currentStep: number
  totalSteps: number
  userEmail?: string
}

export default function ScanProgress({ currentStep, totalSteps, userEmail }: ScanProgressProps) {
  return (
    <header className="w-full bg-slate-900/90 backdrop-blur-md border-b border-slate-800 sticky top-0 z-50 px-6 py-3.5 flex items-center justify-between">
      {/* Brand Logo */}
      <Link href="/" className="flex items-center space-x-3">
        <Image
          src="/lumiq-logo.jpeg"
          alt="Lumi Q AI"
          width={140}
          height={40}
          className="h-9 w-auto object-contain"
          priority
        />
      </Link>

      {/* Pipeline Step Tracker */}
      <div className="hidden md:flex items-center space-x-6 text-xs font-semibold text-slate-400">
        <span className="text-[11px] uppercase tracking-wider text-slate-500">
          Step {Math.min(currentStep, totalSteps)}/{totalSteps}
        </span>
        <span className={currentStep >= 1 ? 'text-teal-400 font-bold' : ''}>1. Alignment & Scan</span>
        <span>→</span>
        <span className={currentStep >= 2 ? 'text-teal-400 font-bold' : ''}>2. Vision AI Processing</span>
        <span>→</span>
        <span className={currentStep >= 3 ? 'text-teal-400 font-bold' : ''}>3. Personal Routine</span>
      </div>

      {/* User Session Info */}
      <div className="flex items-center space-x-3 text-xs">
        <span className="text-slate-400 truncate max-w-[150px]">{userEmail || 'Guest Mode'}</span>
        <Link
          href="/auth"
          className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700 transition"
        >
          Exit
        </Link>
      </div>
    </header>
  )
}
