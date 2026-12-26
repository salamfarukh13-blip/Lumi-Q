'use client'

interface IngredientModalProps {
  isOpen: boolean
  onClose: () => void
  product: {
    name: string
    brand: string
    category: string
    price: string | number
    image_url?: string
    reason?: string
    key_ingredients?: string[]
    safety_badges?: string[]
    clinical_purpose?: string
  } | null
}

export default function IngredientModal({ isOpen, onClose, product }: IngredientModalProps) {
  if (!isOpen || !product) return null

  const ingredients = product.key_ingredients || ['Active Formulation', 'Barrier Repair Complex', 'Botanical Extracts']
  const badges = product.safety_badges || ['Non-Comedogenic', 'Paraben-Free', 'Dermatologically Tested']
  const purpose = product.clinical_purpose || product.reason || 'Specially formulated to balance hydration and support skin barrier recovery.'

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-5 text-left shadow-2xl relative overflow-hidden">
        
        {/* Header */}
        <div className="flex justify-between items-start border-b border-slate-800 pb-3">
          <div>
            <span className="text-[10px] font-bold text-teal-400 uppercase tracking-widest">{product.brand}</span>
            <h3 className="text-base font-bold text-white leading-snug">{product.name}</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center transition"
          >
            ✕
          </button>
        </div>

        {/* Product Packshot */}
        {product.image_url && (
          <div className="relative w-full h-36 bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center">
            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
          </div>
        )}

        {/* Clinical Purpose Note */}
        <div className="bg-teal-950/40 border border-teal-500/30 p-3.5 rounded-2xl space-y-1">
          <span className="text-[10px] font-bold text-teal-300 uppercase tracking-wider flex items-center space-x-1">
            <span>🧬</span>
            <span>Clinical Purpose</span>
          </span>
          <p className="text-xs text-slate-200 leading-relaxed font-medium">
            {purpose}
          </p>
        </div>

        {/* Key Actives Section */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">Key Active Formulations</h4>
          <div className="flex flex-wrap gap-2">
            {ingredients.map((ing, idx) => (
              <span
                key={idx}
                className="bg-slate-800 text-slate-200 border border-slate-700 text-xs font-semibold px-3 py-1 rounded-xl"
              >
                🧪 {ing}
              </span>
            ))}
          </div>
        </div>

        {/* Safety & Dermatological Badges */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Safety & Compatibility</h4>
          <div className="flex flex-wrap gap-1.5">
            {badges.map((badge, idx) => (
              <span
                key={idx}
                className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase"
              >
                ✓ {badge}
              </span>
            ))}
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold py-3 rounded-xl text-xs transition shadow-lg shadow-teal-500/10"
        >
          Close Deep-Dive Analysis
        </button>
      </div>
    </div>
  )
}