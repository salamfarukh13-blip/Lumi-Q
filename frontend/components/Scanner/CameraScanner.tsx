'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createFaceMeshDetector,
  detectFaceInImageFile,
  drawLandmarkOverlay,
  evaluateDetectionSnapshot,
  measureFrameQuality,
  mirrorNormalizedBox,
  mirrorRegionBoxes,
  type LiveDetectionSnapshot,
} from '../../lib/faceScanner'
import type { NormalizedBox } from '../../lib/scanApi'
import type { ScannerState } from './FaceGuide'

export interface CapturedScanPayload {
  file: File
  faceBox?: NormalizedBox | null
  regionBoxes?: Record<string, NormalizedBox> | null
}

interface CameraScannerProps {
  busy?: boolean
  onAnalyze: (payload: CapturedScanPayload) => Promise<void> | void
  variant?: 'botanical' | 'dark'
}

const INITIAL_SNAPSHOT: LiveDetectionSnapshot = {
  state: 'INITIALIZING',
  facesDetected: 0,
  guidance: 'Start live camera or upload a front-facing photo.',
  readyToCapture: false,
  quality: {
    brightness: 0,
    sharpness: 0,
    lightingStatus: 'good',
    isBlurry: false,
  },
  faceBox: null,
  regionBoxes: null,
  landmarks: null,
}

export default function CameraScanner({
  busy = false,
  onAnalyze,
  variant = 'botanical',
}: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const meshRef = useRef<Awaited<ReturnType<typeof createFaceMeshDetector>> | null>(null)
  const meshBusyRef = useRef(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [cameraActive, setCameraActive] = useState(false)
  const [cameraStarting, setCameraStarting] = useState(false)
  const [meshStatus, setMeshStatus] = useState<'idle' | 'loading' | 'ready' | 'fallback'>('idle')
  const [snapshot, setSnapshot] = useState<LiveDetectionSnapshot>(INITIAL_SNAPSHOT)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [uploadedDetection, setUploadedDetection] = useState<{
    faceBox: NormalizedBox | null
    regionBoxes: Record<string, NormalizedBox> | null
    facesDetected: number
  } | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    const overlay = overlayRef.current
    if (overlay) {
      const ctx = overlay.getContext('2d')
      ctx?.clearRect(0, 0, overlay.width, overlay.height)
    }
    setCameraActive(false)
  }, [])

  useEffect(() => {
    return () => {
      stopCamera()
      meshRef.current?.close?.()
      meshRef.current = null
    }
  }, [stopCamera])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  // Real-time MediaPipe Face Mesh detection loop while camera is active
  useEffect(() => {
    if (!cameraActive) return
    const video = videoRef.current
    const stream = streamRef.current
    if (!video || !stream) return

    let cancelled = false
    video.srcObject = stream
    video.play().catch(() => {
      if (!cancelled) {
        setError('The camera preview could not start. Please upload a photo instead.')
        stopCamera()
      }
    })

    if (!scratchCanvasRef.current) {
      scratchCanvasRef.current = document.createElement('canvas')
    }

    const setupMesh = async () => {
      if (meshRef.current) {
        setMeshStatus('ready')
        return
      }
      setMeshStatus('loading')
      try {
        const detector = await createFaceMeshDetector((results) => {
          if (cancelled || !videoRef.current || !scratchCanvasRef.current) return
          const quality = measureFrameQuality(videoRef.current, scratchCanvasRef.current)
          const next = evaluateDetectionSnapshot(results.multiFaceLandmarks, quality)
          setSnapshot(next)
          if (overlayRef.current) {
            if (
              overlayRef.current.width !== videoRef.current.videoWidth &&
              videoRef.current.videoWidth > 0
            ) {
              overlayRef.current.width = videoRef.current.videoWidth
              overlayRef.current.height = videoRef.current.videoHeight
            }
            drawLandmarkOverlay(overlayRef.current, next)
          }
        })
        if (cancelled) {
          detector.close?.()
          return
        }
        meshRef.current = detector
        setMeshStatus('ready')
      } catch {
        if (!cancelled) {
          setMeshStatus('fallback')
          setNotice(
            'Live landmark overlay could not load in this browser; basic camera capture and backend face detection remain active.'
          )
        }
      }
    }

    setupMesh()

    let lastProcessTime = 0
    const tick = (now: number) => {
      if (cancelled) return
      const v = videoRef.current
      if (v && v.readyState >= 2 && v.videoWidth > 0 && now - lastProcessTime > 90) {
        lastProcessTime = now
        if (meshRef.current && !meshBusyRef.current) {
          meshBusyRef.current = true
          meshRef.current
            .send({ image: v })
            .catch(() => {})
            .finally(() => {
              meshBusyRef.current = false
            })
        } else if (!meshRef.current && scratchCanvasRef.current) {
          const quality = measureFrameQuality(v, scratchCanvasRef.current)
          setSnapshot((prev) => ({
            ...prev,
            state: quality.lightingStatus === 'good' && !quality.isBlurry ? 'READY' : 'ALIGNING_FACE',
            readyToCapture: quality.lightingStatus === 'good' && !quality.isBlurry,
            guidance:
              quality.lightingStatus === 'too_dark'
                ? 'Low lighting — move to brighter soft light.'
                : quality.lightingStatus === 'too_bright'
                ? 'Too bright — avoid direct harsh light.'
                : 'Center your face inside the oval guide.',
            quality,
          }))
        }
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)

    return () => {
      cancelled = true
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [cameraActive, stopCamera])

  const startCamera = async () => {
    setError('')
    setNotice('')

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError(
        'Live camera is not supported in this browser or context. Use localhost/HTTPS or upload a photo below.'
      )
      return
    }

    setCameraStarting(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      })

      streamRef.current = stream
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      setPreviewUrl('')
      setSelectedFile(null)
      setUploadedDetection(null)
      setSnapshot({ ...INITIAL_SNAPSHOT, guidance: 'Detecting face landmarks...' })
      setCameraActive(true)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Camera permission was denied.'
      setError(`Could not access camera (${msg}). You can upload a photo below instead.`)
      stopCamera()
    } finally {
      setCameraStarting(false)
    }
  }

  const captureFrame = async () => {
    const video = videoRef.current
    if (!video || !video.videoWidth || !video.videoHeight) {
      setError('Camera is still starting. Please wait a moment and try again.')
      return
    }

    if (meshStatus === 'ready' && !snapshot.readyToCapture) {
      setNotice(snapshot.guidance)
      return
    }

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      setError('Could not capture a camera frame. Please upload a photo instead.')
      return
    }

    // Mirror captured frame to match the user's selfie preview
    ctx.translate(canvas.width, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.92)
    )
    if (!blob) {
      setError('Could not create the captured photo. Please try again.')
      return
    }

    const captured = new File([blob], `lumiq-live-${Date.now()}.jpg`, {
      type: 'image/jpeg',
    })

    const mirroredFaceBox = snapshot.faceBox ? mirrorNormalizedBox(snapshot.faceBox) : null
    const mirroredRegions = snapshot.regionBoxes
      ? mirrorRegionBoxes(snapshot.regionBoxes)
      : null

    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setSelectedFile(captured)
    setPreviewUrl(URL.createObjectURL(captured))
    setUploadedDetection({
      faceBox: mirroredFaceBox,
      regionBoxes: mirroredRegions,
      facesDetected: snapshot.facesDetected || 1,
    })
    stopCamera()
    setError('')
    setNotice('Frame captured cleanly. Select Start analysis to inspect facial regions.')
  }

  const handleFileChange = async (file?: File) => {
    if (!file) return
    setError('')
    setNotice('')

    if (!file.type.match(/^image\/(jpeg|jpg|png|webp)$/i)) {
      setError('Please choose a JPG, PNG, or WEBP image.')
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('This image is larger than 8 MB. Please choose a smaller image.')
      return
    }

    stopCamera()
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    setNotice('Checking face landmarks and image quality...')

    try {
      const detected = await detectFaceInImageFile(file)
      setUploadedDetection({
        faceBox: detected.faceBox,
        regionBoxes: detected.regionBoxes,
        facesDetected: detected.facesDetected,
      })
      if (detected.facesDetected > 1) {
        setError('Multiple faces detected in this photo. Please choose a photo with one face.')
        setNotice('')
      } else if (detected.facesDetected === 1) {
        setNotice(
          `1 face detected (Brightness ${detected.quality.brightness}/255). Ready to analyze.`
        )
      } else {
        setNotice('Photo loaded. Server will verify face position during analysis.')
      }
    } catch {
      setUploadedDetection(null)
      setNotice('Photo loaded. Select Start analysis to continue.')
    }
  }

  const clearSelection = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl('')
    setSelectedFile(null)
    setUploadedDetection(null)
    setError('')
    setNotice('')
  }

  const handleAnalyzeClick = () => {
    if (!selectedFile || busy) return
    onAnalyze({
      file: selectedFile,
      faceBox: uploadedDetection?.faceBox ?? null,
      regionBoxes: uploadedDetection?.regionBoxes ?? null,
    })
  }

  const statusLabel = (state: ScannerState) => {
    switch (state) {
      case 'READY':
        return 'Face aligned'
      case 'MULTIPLE_FACES':
        return 'Multiple faces'
      case 'NO_FACE':
        return 'No face'
      case 'ALIGNING_FACE':
        return 'Aligning'
      default:
        return 'Initializing'
    }
  }

  const isDark = variant === 'dark'

  return (
    <div className={isDark ? 'space-y-4' : 'scan-panel'}>
      <div className="panel-head">
        <div>
          <span className="eyebrow">STEP 01</span>
          <h2>Live camera face scan</h2>
        </div>
        <span className="soft-pill">
          {cameraActive
            ? `${statusLabel(snapshot.state)} · ${snapshot.facesDetected} face`
            : 'Camera stays on device'}
        </span>
      </div>

      <div className="upload-zone scanner-viewport">
        {cameraActive ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="scanner-media mirrored"
            />
            <canvas ref={overlayRef} className="scanner-overlay mirrored" />
            <div className="scanner-hud">
              <span
                className={`hud-pill ${
                  snapshot.readyToCapture
                    ? 'good'
                    : snapshot.state === 'MULTIPLE_FACES'
                    ? 'warn'
                    : ''
                }`}
              >
                {snapshot.guidance}
              </span>
              <span className="hud-metrics">
                Light {snapshot.quality.brightness}/255 · Sharpness {snapshot.quality.sharpness}
              </span>
            </div>
          </>
        ) : previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt="Captured or uploaded face preview"
            className="scanner-media"
          />
        ) : (
          <div className="face-placeholder">
            <div className="face-oval">
              <span>◎</span>
            </div>
            <p className="placeholder-caption">
              Start live camera to align your face with real-time landmark tracking
            </p>
            <i className="corner tl" />
            <i className="corner tr" />
            <i className="corner bl" />
            <i className="corner br" />
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        hidden
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          handleFileChange(e.target.files?.[0])
          e.target.value = ''
        }}
      />

      <div className="upload-meta">
        <span>
          {cameraActive
            ? meshStatus === 'ready'
              ? '◎ MediaPipe 468-point landmarks active'
              : '◎ Live camera stream active'
            : '◎ Front camera recommended'}
        </span>
        <span>JPG, PNG or WEBP · Max 8 MB</span>
      </div>

      <div className="scanner-actions">
        <button
          type="button"
          className="primary-button"
          disabled={busy || cameraActive || cameraStarting}
          onClick={startCamera}
        >
          {cameraStarting ? 'Starting camera…' : cameraActive ? 'Camera active' : '◎ Start live camera'}
        </button>

        {cameraActive && (
          <button
            type="button"
            className="primary-button"
            disabled={busy || (meshStatus === 'ready' && !snapshot.readyToCapture)}
            onClick={captureFrame}
          >
            {snapshot.readyToCapture || meshStatus !== 'ready'
              ? 'Capture frame'
              : 'Align face to capture'}
          </button>
        )}

        {cameraActive && (
          <button type="button" className="secondary-button" onClick={stopCamera}>
            Stop camera
          </button>
        )}

        {previewUrl && !cameraActive && (
          <button type="button" className="secondary-button" onClick={clearSelection}>
            Retake / choose another
          </button>
        )}
      </div>

      <div className="upload-fallback">
        <b>Camera unavailable or prefer a photo?</b>
        <p>You can upload a clear front-facing photo from your device instead.</p>
        <button
          type="button"
          className="secondary-button"
          disabled={busy}
          onClick={() => fileInputRef.current?.click()}
        >
          Upload a photo instead
        </button>
      </div>

      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
      {notice && !error && <p className="notice">{notice}</p>}

      {selectedFile && !error && (
        <button
          type="button"
          className="primary-button full"
          disabled={busy}
          onClick={handleAnalyzeClick}
        >
          {busy ? 'Analyzing facial regions…' : 'Start facial analysis →'}
        </button>
      )}
    </div>
  )
}
