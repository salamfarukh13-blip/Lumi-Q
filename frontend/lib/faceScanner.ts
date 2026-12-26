import type { NormalizedBox } from './scanApi'
import type { ScannerState } from '../components/Scanner/FaceGuide'

export interface NormalizedLandmark {
  x: number
  y: number
  z: number
}

interface FaceMeshResults {
  multiFaceLandmarks?: NormalizedLandmark[][]
}

interface FaceMeshInstance {
  setOptions: (options: Record<string, unknown>) => void
  onResults: (callback: (results: FaceMeshResults) => void) => void
  send: (input: { image: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement }) => Promise<void>
  close?: () => Promise<void> | void
}

interface FaceMeshConstructor {
  new (config: { locateFile: (file: string) => string }): FaceMeshInstance
}

declare global {
  interface Window {
    FaceMesh?: FaceMeshConstructor
  }
}

export interface LiveQualityMetrics {
  brightness: number
  sharpness: number
  lightingStatus: 'too_dark' | 'too_bright' | 'good'
  isBlurry: boolean
}

export interface LiveDetectionSnapshot {
  state: ScannerState
  facesDetected: number
  guidance: string
  readyToCapture: boolean
  quality: LiveQualityMetrics
  faceBox: NormalizedBox | null
  regionBoxes: Record<string, NormalizedBox> | null
  landmarks: NormalizedLandmark[] | null
}

let scriptLoadPromise: Promise<void> | null = null

function loadFaceMeshScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Face detection requires a browser environment.'))
  }
  if (window.FaceMesh) {
    return Promise.resolve()
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise
  }

  scriptLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-lumiq-facemesh="true"]')
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Failed to load MediaPipe Face Mesh.')), {
        once: true,
      })
      return
    }

    const script = document.createElement('script')
    script.src = '/mediapipe/face_mesh/face_mesh.js'
    script.async = true
    script.dataset.lumiqFacemesh = 'true'
    script.onload = () => {
      if (window.FaceMesh) {
        resolve()
      } else {
        scriptLoadPromise = null
        reject(new Error('MediaPipe FaceMesh constructor was not initialized.'))
      }
    }
    script.onerror = () => {
      scriptLoadPromise = null
      reject(new Error('Could not load local MediaPipe Face Mesh assets.'))
    }
    document.head.appendChild(script)
  })

  return scriptLoadPromise
}

export async function createFaceMeshDetector(
  onResults: (results: FaceMeshResults) => void
): Promise<FaceMeshInstance> {
  await loadFaceMeshScript()
  const FaceMeshCtor = window.FaceMesh
  if (!FaceMeshCtor) {
    throw new Error('FaceMesh is unavailable in this browser.')
  }

  const mesh = new FaceMeshCtor({
    locateFile: (file: string) => `/mediapipe/face_mesh/${file}`,
  })
  mesh.setOptions({
    maxNumFaces: 2,
    refineLandmarks: false,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  })
  mesh.onResults(onResults)
  return mesh
}

export function measureFrameQuality(
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  scratchCanvas: HTMLCanvasElement
): LiveQualityMetrics {
  const sampleW = 160
  const sampleH = 120
  if (scratchCanvas.width !== sampleW) scratchCanvas.width = sampleW
  if (scratchCanvas.height !== sampleH) scratchCanvas.height = sampleH

  const ctx = scratchCanvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) {
    return { brightness: 128, sharpness: 25, lightingStatus: 'good', isBlurry: false }
  }

  ctx.drawImage(source, 0, 0, sampleW, sampleH)
  const { data } = ctx.getImageData(0, 0, sampleW, sampleH)

  const gray = new Float32Array(sampleW * sampleH)
  let lumSum = 0
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    gray[p] = lum
    lumSum += lum
  }
  const brightness = Math.round(lumSum / (sampleW * sampleH))

  // Compute Laplacian variance in the central 60% region for sharpness
  const x0 = Math.floor(sampleW * 0.2)
  const x1 = Math.floor(sampleW * 0.8)
  const y0 = Math.floor(sampleH * 0.2)
  const y1 = Math.floor(sampleH * 0.8)

  let lapSum = 0
  let lapSqSum = 0
  let count = 0

  for (let y = y0; y < y1; y += 1) {
    const row = y * sampleW
    for (let x = x0; x < x1; x += 1) {
      const idx = row + x
      const lap =
        gray[idx - 1] +
        gray[idx + 1] +
        gray[idx - sampleW] +
        gray[idx + sampleW] -
        4 * gray[idx]
      lapSum += lap
      lapSqSum += lap * lap
      count += 1
    }
  }

  const meanLap = count > 0 ? lapSum / count : 0
  const variance = count > 0 ? Math.max(0, lapSqSum / count - meanLap * meanLap) : 0
  const sharpness = Math.round(variance * 10) / 10

  const lightingStatus: LiveQualityMetrics['lightingStatus'] =
    brightness < 50 ? 'too_dark' : brightness > 225 ? 'too_bright' : 'good'

  return {
    brightness,
    sharpness,
    lightingStatus,
    isBlurry: sharpness < 18,
  }
}

function boxFromIndices(
  landmarks: NormalizedLandmark[],
  indices: number[],
  padX = 0.02,
  padY = 0.02
): NormalizedBox {
  let minX = 1
  let minY = 1
  let maxX = 0
  let maxY = 0
  for (const idx of indices) {
    const lm = landmarks[idx]
    if (!lm) continue
    if (lm.x < minX) minX = lm.x
    if (lm.y < minY) minY = lm.y
    if (lm.x > maxX) maxX = lm.x
    if (lm.y > maxY) maxY = lm.y
  }
  const x = Math.max(0, minX - padX)
  const y = Math.max(0, minY - padY)
  const width = Math.min(1 - x, Math.max(0.03, maxX - minX + padX * 2))
  const height = Math.min(1 - y, Math.max(0.03, maxY - minY + padY * 2))
  return { x, y, width, height }
}

export function extractRegionBoxes(landmarks: NormalizedLandmark[]): Record<string, NormalizedBox> {
  return {
    Forehead: boxFromIndices(landmarks, [10, 67, 109, 338, 297, 105, 334, 9], 0.015, 0.015),
    'Left Cheek': boxFromIndices(landmarks, [123, 50, 205, 187, 147, 213, 192], 0.01, 0.01),
    'Right Cheek': boxFromIndices(landmarks, [352, 280, 425, 411, 376, 433, 416], 0.01, 0.01),
    Nose: boxFromIndices(landmarks, [6, 197, 195, 5, 4, 1, 2, 129, 358], 0.012, 0.01),
    Chin: boxFromIndices(landmarks, [175, 152, 148, 377, 199, 200, 18, 313, 83], 0.015, 0.01),
    'Under-eye': boxFromIndices(landmarks, [111, 117, 118, 119, 120, 340, 346, 347, 348, 349], 0.01, 0.01),
  }
}

export function mirrorNormalizedBox(box: NormalizedBox): NormalizedBox {
  return {
    x: Math.max(0, Math.min(1 - box.width, 1 - box.x - box.width)),
    y: box.y,
    width: box.width,
    height: box.height,
  }
}

export function mirrorRegionBoxes(
  regions: Record<string, NormalizedBox>
): Record<string, NormalizedBox> {
  const mirrored: Record<string, NormalizedBox> = {}
  for (const [key, box] of Object.entries(regions)) {
    mirrored[key] = mirrorNormalizedBox(box)
  }
  return mirrored
}

export function evaluateDetectionSnapshot(
  faces: NormalizedLandmark[][] | undefined,
  quality: LiveQualityMetrics
): LiveDetectionSnapshot {
  const count = faces?.length ?? 0

  if (count === 0) {
    return {
      state: 'NO_FACE',
      facesDetected: 0,
      guidance: 'No face detected — look straight at the camera in soft light.',
      readyToCapture: false,
      quality,
      faceBox: null,
      regionBoxes: null,
      landmarks: null,
    }
  }

  if (count > 1) {
    return {
      state: 'MULTIPLE_FACES',
      facesDetected: count,
      guidance: `${count} faces detected — please keep only one face in frame.`,
      readyToCapture: false,
      quality,
      faceBox: null,
      regionBoxes: null,
      landmarks: null,
    }
  }

  const landmarks = faces![0]
  let minX = 1
  let minY = 1
  let maxX = 0
  let maxY = 0
  for (const lm of landmarks) {
    if (lm.x < minX) minX = lm.x
    if (lm.y < minY) minY = lm.y
    if (lm.x > maxX) maxX = lm.x
    if (lm.y > maxY) maxY = lm.y
  }

  const faceBox: NormalizedBox = {
    x: Math.max(0, minX),
    y: Math.max(0, minY),
    width: Math.min(1, maxX - minX),
    height: Math.min(1, maxY - minY),
  }
  const regionBoxes = extractRegionBoxes(landmarks)

  const cx = faceBox.x + faceBox.width / 2
  const cy = faceBox.y + faceBox.height / 2
  const leftEye = landmarks[33]
  const rightEye = landmarks[263]
  const tilt = leftEye && rightEye ? Math.abs(leftEye.y - rightEye.y) : 0

  if (faceBox.width < 0.2) {
    return {
      state: 'ALIGNING_FACE',
      facesDetected: 1,
      guidance: 'Move slightly closer so your face fills the guide oval.',
      readyToCapture: false,
      quality,
      faceBox,
      regionBoxes,
      landmarks,
    }
  }

  if (faceBox.width > 0.78) {
    return {
      state: 'ALIGNING_FACE',
      facesDetected: 1,
      guidance: 'Move back slightly so your full face fits inside the frame.',
      readyToCapture: false,
      quality,
      faceBox,
      regionBoxes,
      landmarks,
    }
  }

  if (Math.abs(cx - 0.5) > 0.17 || Math.abs(cy - 0.5) > 0.18) {
    return {
      state: 'ALIGNING_FACE',
      facesDetected: 1,
      guidance: 'Center your face inside the oval guide.',
      readyToCapture: false,
      quality,
      faceBox,
      regionBoxes,
      landmarks,
    }
  }

  if (tilt > 0.08) {
    return {
      state: 'ALIGNING_FACE',
      facesDetected: 1,
      guidance: 'Keep your head level and look straight ahead.',
      readyToCapture: false,
      quality,
      faceBox,
      regionBoxes,
      landmarks,
    }
  }

  if (quality.lightingStatus === 'too_dark') {
    return {
      state: 'ALIGNING_FACE',
      facesDetected: 1,
      guidance: `Low lighting (${quality.brightness}/255) — move toward brighter soft light.`,
      readyToCapture: false,
      quality,
      faceBox,
      regionBoxes,
      landmarks,
    }
  }

  if (quality.lightingStatus === 'too_bright') {
    return {
      state: 'ALIGNING_FACE',
      facesDetected: 1,
      guidance: `Too bright (${quality.brightness}/255) — avoid direct harsh light.`,
      readyToCapture: false,
      quality,
      faceBox,
      regionBoxes,
      landmarks,
    }
  }

  if (quality.isBlurry) {
    return {
      state: 'ALIGNING_FACE',
      facesDetected: 1,
      guidance: 'Hold steady — frame appears slightly blurry.',
      readyToCapture: false,
      quality,
      faceBox,
      regionBoxes,
      landmarks,
    }
  }

  return {
    state: 'READY',
    facesDetected: 1,
    guidance: 'Face aligned & lighting usable — ready to capture.',
    readyToCapture: true,
    quality,
    faceBox,
    regionBoxes,
    landmarks,
  }
}

const FACE_OVAL_PATH = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152,
  148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10,
]
const LEFT_EYE_PATH = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246, 33]
const RIGHT_EYE_PATH = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466, 263]
const LEFT_BROW_PATH = [70, 63, 105, 66, 107]
const RIGHT_BROW_PATH = [300, 293, 334, 296, 336]
const NOSE_PATH = [168, 6, 197, 195, 5, 4, 1, 2]
const LIPS_PATH = [
  61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185, 61,
]

function drawPath(
  ctx: CanvasRenderingContext2D,
  landmarks: NormalizedLandmark[],
  indices: number[],
  width: number,
  height: number
) {
  ctx.beginPath()
  indices.forEach((idx, i) => {
    const lm = landmarks[idx]
    if (!lm) return
    const px = lm.x * width
    const py = lm.y * height
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  })
  ctx.stroke()
}

export function drawLandmarkOverlay(
  canvas: HTMLCanvasElement,
  snapshot: LiveDetectionSnapshot
) {
  const width = canvas.width
  const height = canvas.height
  if (!width || !height) return

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.clearRect(0, 0, width, height)

  // Draw guide oval
  const strokeColor =
    snapshot.state === 'READY'
      ? 'rgba(85, 168, 116, 0.92)'
      : snapshot.state === 'MULTIPLE_FACES'
      ? 'rgba(220, 82, 74, 0.9)'
      : 'rgba(218, 174, 92, 0.85)'

  ctx.save()
  ctx.strokeStyle = strokeColor
  ctx.lineWidth = 2.5
  ctx.setLineDash([7, 6])
  ctx.beginPath()
  ctx.ellipse(width / 2, height / 2, width * 0.22, height * 0.36, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()

  if (!snapshot.landmarks) return

  const landmarks = snapshot.landmarks

  // Facial contours
  ctx.save()
  ctx.strokeStyle =
    snapshot.state === 'READY' ? 'rgba(130, 224, 165, 0.78)' : 'rgba(255, 255, 255, 0.6)'
  ctx.lineWidth = 1.4
  drawPath(ctx, landmarks, FACE_OVAL_PATH, width, height)
  drawPath(ctx, landmarks, LEFT_EYE_PATH, width, height)
  drawPath(ctx, landmarks, RIGHT_EYE_PATH, width, height)
  drawPath(ctx, landmarks, LEFT_BROW_PATH, width, height)
  drawPath(ctx, landmarks, RIGHT_BROW_PATH, width, height)
  drawPath(ctx, landmarks, NOSE_PATH, width, height)
  drawPath(ctx, landmarks, LIPS_PATH, width, height)

  // Subtle key landmark dots (forehead, cheeks, nose, chin, under-eye)
  const keyPoints = [10, 67, 297, 1, 152, 123, 352, 50, 280, 118, 347]
  ctx.fillStyle = snapshot.state === 'READY' ? '#8de3ae' : '#f7d894'
  for (const idx of keyPoints) {
    const lm = landmarks[idx]
    if (!lm) continue
    ctx.beginPath()
    ctx.arc(lm.x * width, lm.y * height, 2.3, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export async function detectFaceInImageFile(
  file: File
): Promise<{
  faceBox: NormalizedBox | null
  regionBoxes: Record<string, NormalizedBox> | null
  facesDetected: number
  quality: LiveQualityMetrics
}> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not decode uploaded image.'))
      el.src = url
    })

    const scratch = document.createElement('canvas')
    const quality = measureFrameQuality(img, scratch)

    try {
      let latest: FaceMeshResults = {}
      const mesh = await createFaceMeshDetector((res) => {
        latest = res
      })
      await mesh.send({ image: img })
      await mesh.close?.()
      const faces = latest.multiFaceLandmarks ?? []
      if (faces.length === 1) {
        const snap = evaluateDetectionSnapshot(faces, quality)
        return {
          faceBox: snap.faceBox,
          regionBoxes: snap.regionBoxes,
          facesDetected: 1,
          quality,
        }
      }
      return {
        faceBox: null,
        regionBoxes: null,
        facesDetected: faces.length,
        quality,
      }
    } catch {
      return {
        faceBox: null,
        regionBoxes: null,
        facesDetected: 0,
        quality,
      }
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}
