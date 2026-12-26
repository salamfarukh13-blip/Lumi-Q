export interface NormalizedBox {
  x: number
  y: number
  width: number
  height: number
}

export interface ImageQualityResult {
  label: string
  brightness: number
  brightness_pct: number
  sharpness: number
  sharpness_score: number
  contrast: number
  is_valid: boolean
  issues: string[]
}

export interface FaceDetectionInfo {
  faces_detected: number
  method: string
  landmarks_used: boolean
  face_box?: {
    x: number
    y: number
    width: number
    height: number
  } | null
}

export interface VisualSignals {
  red_channel_share: number
  contrast: number
  shine_index: number
  tone_variation: number
  texture_variation: number
}

export interface SkinMetrics {
  oiliness: number
  dryness: number
  redness: number
  pigmentation: number
  texture: number
  poreAppearance: number
  underEyeContrast?: number
  brightnessIndex?: number
  hydrationGlow?: number
  tZoneBalance?: number
}

export interface SkinCategoryScore {
  key: string
  name: string
  score: number
  level: string
  target_region: string
  summary: string
}

export interface KeyObservation {
  text: string
  severity: 'low' | 'moderate' | 'high' | string
}

export interface FacialRegionAnalysis {
  region: string
  status: string
  shine_level: number
  redness_level: number
  tone_variation: number
  texture_variation: number
  brightness: number
  observation: string
}

export interface RoutineStep {
  time: string
  category: string
  name: string
  description: string
  frequency: string
}

export interface RecommendedProduct {
  id: number
  slug: string
  name: string
  brand: string
  category: string
  price_inr: number
  tag: string
  desc: string
  ingredients: string[]
  reason: string
  safety_badges: string[]
  is_sample: boolean
}

export interface ScanAnalysisResponse {
  scan_id: string
  confidence_score: number
  image_quality_score: number
  skin_type: string
  appearance_summary: string
  quality: ImageQualityResult
  face_detection: FaceDetectionInfo
  visual_signals: VisualSignals
  metrics: SkinMetrics
  categories: SkinCategoryScore[]
  key_observations: KeyObservation[]
  facial_regions: FacialRegionAnalysis[]
  routine: RoutineStep[]
  products: RecommendedProduct[]
  ai_explanation: string
  note: string
  disclaimer: string
  dimensions: { width: number; height: number }
}

export function getApiBase(): string {
  return (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000')
    .trim()
    .replace(/\/+$/, '')
}

export async function analyzeScanImage(
  file: File,
  detection?: {
    faceBox?: NormalizedBox | null
    regionBoxes?: Record<string, NormalizedBox> | null
  }
): Promise<ScanAnalysisResponse> {
  const formData = new FormData()
  formData.append('image', file, file.name)

  if (detection?.faceBox) {
    formData.append('face_box', JSON.stringify(detection.faceBox))
  }
  if (detection?.regionBoxes) {
    formData.append('region_boxes', JSON.stringify(detection.regionBoxes))
  }

  const base = getApiBase()
  let response: Response
  try {
    response = await fetch(`${base}/api/v1/scan/analyze`, {
      method: 'POST',
      body: formData,
    })
  } catch {
    throw new Error(
      `Could not reach the Lumi Q backend at ${base}. Make sure FastAPI is running on port 8000.`
    )
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const detail =
      typeof payload?.detail === 'string'
        ? payload.detail
        : `HTTP ${response.status} ${response.statusText}`
    throw new Error(detail)
  }

  if (!payload?.scan_id || !payload?.quality || !payload?.visual_signals) {
    throw new Error('The backend returned an unexpected scan response format.')
  }

  return payload as ScanAnalysisResponse
}
