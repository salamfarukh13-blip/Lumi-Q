'use client'

import { useState } from 'react'

export interface ManualAnalysisResult {
  scan_id: string
  confidence_score: number
  skin_type: string
  metrics: {
    oiliness: number
    dryness: number
    redness: number
    pigmentation: number
    texture: number
    poreAppearance: number
  }
  key_observations: Array<{ text: string; severity: string }>
  ai_explanation: string
}

interface QuestionnaireModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmitComplete: (analysisResult: ManualAnalysisResult) => void
}

export default function QuestionnaireModal({ isOpen, onClose, onSubmitComplete }: QuestionnaireModalProps) {
  const [step, setStep] = useState(1)
  const [washSensation, setWashSensation] = useState('oily_tzone')
  const [sensitivity, setSensitivity] = useState('moderate')
  const [primaryConcern, setPrimaryConcern] = useState('pores_texture')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isOpen) return null

  const handleSubmit = async () => {
    setIsSubmitting(true)

    let oiliness = 50
    let dryness = 30
    let redness = 25
    let pigmentation = 35
    const texture = 55
    let poreAppearance = 50
    let skinType = 'Combination Appearance'

    if (washSensation === 'tight_flaky') {
      dryness = 75
      oiliness = 20
      skinType = 'Dry Appearance'
    } else if (washSensation === 'entirely_shiny') {
      oiliness = 80
      dryness = 18
      skinType = 'Oily Appearance'
    } else if (washSensation === 'comfortable') {
      oiliness = 40
      dryness = 30
      skinType = 'Balanced Appearance'
    }

    if (sensitivity === 'high') redness = 70
    if (primaryConcern === 'hyperpigmentation') pigmentation = 70
    if (primaryConcern === 'pores_texture') poreAppearance = 75

    const manualAnalysis: ManualAnalysisResult = {
      scan_id: `manual_${Math.floor(10000 + Math.random() * 90000)}`,
      confidence_score: 0,
      skin_type: skinType,
      metrics: {
        oiliness,
        dryness,
        redness,
        pigmentation,
        texture,
        poreAppearance,
      },
      key_observations: [
        { text: `Self-reported profile aligns with ${skinType} based on post-wash feel.`, severity: 'moderate' },
        { text: `Routine focus selected: ${primaryConcern.replace('_', ' ')}.`, severity: 'low' },
      ],
      ai_explanation: `Based on your self-reported responses, your routine focus aligns with ${skinType}. Gentle barrier-supporting steps are suggested for ${primaryConcern.replace('_', ' ')}.`,
    }

    setIsSubmitting(false)
    onSubmitComplete(manualAnalysis)
  }

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-6 text-left shadow-2xl relative">
        <div className="flex justify-between items-center border-b border-slate-800 pb-3">
          <div>
            <span className="text-[10px] font-bold text-teal-400 uppercase tracking-widest">Fallback Analysis</span>
            <h3 className="text-base font-bold text-white">Manual Skin Assessment</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center transition"
          >
            ✕
          </button>
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Step 1 of 3: Sebum & Hydration</span>
            <p className="text-xs text-slate-300">How does your face feel 2 hours after cleansing without moisturizer?</p>
            <div className="space-y-2 text-xs">
              {[
                { id: 'tight_flaky', label: 'Tight, dry, or slightly flaky' },
                { id: 'oily_tzone', label: 'Oily on forehead/nose, normal on cheeks' },
                { id: 'entirely_shiny', label: 'Shiny and oily all over' },
                { id: 'comfortable', label: 'Balanced, soft, and comfortable' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setWashSensation(opt.id)}
                  className={`w-full text-left p-3 rounded-xl border text-xs font-semibold transition ${
                    washSensation === opt.id
                      ? 'bg-teal-500/10 border-teal-500 text-teal-300'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setStep(2)}
              className="w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold py-3 rounded-xl text-xs transition"
            >
              Next Step →
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Step 2 of 3: Sensitivity & Redness</span>
            <p className="text-xs text-slate-300">Does your skin flush, sting, or react easily to new products or weather?</p>
            <div className="space-y-2 text-xs">
              {[
                { id: 'high', label: 'Frequently — turns red/stings easily' },
                { id: 'moderate', label: 'Occasionally — only with strong active ingredients' },
                { id: 'low', label: 'Rarely/Never — highly resilient' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setSensitivity(opt.id)}
                  className={`w-full text-left p-3 rounded-xl border text-xs font-semibold transition ${
                    sensitivity === opt.id
                      ? 'bg-teal-500/10 border-teal-500 text-teal-300'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setStep(1)}
                className="w-1/3 bg-slate-800 text-slate-300 font-bold py-3 rounded-xl text-xs"
              >
                ← Back
              </button>
              <button
                onClick={() => setStep(3)}
                className="w-2/3 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold py-3 rounded-xl text-xs transition"
              >
                Next Step →
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Step 3 of 3: Primary Focus</span>
            <p className="text-xs text-slate-300">What is the main concern you want your routine to support?</p>
            <div className="space-y-2 text-xs">
              {[
                { id: 'pores_texture', label: 'Enlarged Pores & Rough Texture' },
                { id: 'hyperpigmentation', label: 'Dark Spots & Uneven Tone' },
                { id: 'acne_breakouts', label: 'Breakouts & Blemishes' },
                { id: 'barrier_dryness', label: 'Dryness & Barrier Comfort' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setPrimaryConcern(opt.id)}
                  className={`w-full text-left p-3 rounded-xl border text-xs font-semibold transition ${
                    primaryConcern === opt.id
                      ? 'bg-teal-500/10 border-teal-500 text-teal-300'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setStep(2)}
                className="w-1/3 bg-slate-800 text-slate-300 font-bold py-3 rounded-xl text-xs"
              >
                ← Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="w-2/3 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold py-3 rounded-xl text-xs transition shadow-lg shadow-teal-500/10"
              >
                {isSubmitting ? 'Processing...' : 'Generate Routine'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
