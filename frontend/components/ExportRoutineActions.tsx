'use client'

import { useState } from 'react'

interface ExportRoutineActionsProps {
  skinType: string
  confidenceScore: number
  metrics: Record<string, number>
  routine: Array<{ category: string; description: string; frequency: string }>
}

export default function ExportRoutineActions({
  skinType,
  confidenceScore,
  metrics,
  routine,
}: ExportRoutineActionsProps) {
  const [isExporting, setIsExporting] = useState(false)

  // 1. WhatsApp Share Handler
  const handleWhatsAppShare = () => {
    const message =
      `*My Lumi Q AI Skin Diagnostic Report* 🩺\n\n` +
      `*Skin Type:* ${skinType} (${confidenceScore}% Confidence)\n` +
      `*Oiliness:* ${metrics.oiliness || 0}% | *Dryness:* ${metrics.dryness || 0}%\n` +
      `*Redness:* ${metrics.redness || 0}% | *Pigmentation:* ${metrics.pigmentation || 0}%\n\n` +
      `*Recommended Routine Highlights:*\n` +
      routine.map((r) => `• *${r.category}:* ${r.description} (${r.frequency})`).join('\n') +
      `\n\n_Generated via Lumi Q AI Skincare Platform_`

    const encodedMsg = encodeURIComponent(message)
    window.open(`https://api.whatsapp.com/send?text=${encodedMsg}`, '_blank')
  }

  // 2. PDF Download Handler
  const handleDownloadPDF = async () => {
    setIsExporting(true)
    try {
      const html2pdf = (await import('html2pdf.js')).default

      const reportElement = document.getElementById('lumiq-pdf-report')
      if (!reportElement) {
        alert('Report element not found for PDF export.')
        setIsExporting(false)
        return
      }

      const opt = {
        margin: 10,
        filename: `LumiQ_Skin_Diagnostic_${skinType.replace(/\s+/g, '_')}.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2, logging: false, backgroundColor: '#020617' },
        jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const },
      }

      await html2pdf().set(opt).from(reportElement).save()
    } catch (err) {
      console.error('PDF export error:', err)
      alert('Unable to generate PDF. You can also print the page directly using Ctrl+P.')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-800">
      <button
        onClick={handleDownloadPDF}
        disabled={isExporting}
        className="w-full bg-slate-900 hover:bg-slate-800 text-teal-300 font-bold py-3 rounded-2xl text-xs border border-teal-500/30 transition flex items-center justify-center space-x-2 shadow-md"
      >
        <span>📄</span>
        <span>{isExporting ? 'Generating Clinical PDF...' : 'Download PDF Report'}</span>
      </button>

      <button
        onClick={handleWhatsAppShare}
        className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-2xl text-xs transition flex items-center justify-center space-x-2 shadow-lg shadow-emerald-600/20"
      >
        <span>📲</span>
        <span>Share via WhatsApp</span>
      </button>
    </div>
  )
}