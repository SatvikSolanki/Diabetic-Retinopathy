/**
 * Clinical Backend API Service
 *
 * Real HTTP fetch calls to the Flask + SQLite JSON API:
 * - POST /upload      -> accepts a retinal fundus image
 * - POST /predict     -> returns { severity_level, confidence, class_name }
 * - POST /gradcam     -> returns base64 heatmap overlay image
 * - GET  /history/:id -> returns past screenings for a patient
 */

import { toImageDataUrl } from '../utils/drScale'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN_ERROR', isOffline = false, isTimeout = false } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.isOffline = isOffline
    this.isTimeout = isTimeout
  }
}

const buildUrl = (path) => `${API_BASE}${path}`

const fetchWithTimeout = async (url, options = {}, timeoutMs = 15000) => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiError(
      'Device is offline. Please verify clinic Wi-Fi or local server connection before screening.',
      { code: 'OFFLINE', isOffline: true },
    )
  }

  const controller = new AbortController()
  const timerId = window.setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    })

    let payload = null
    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      try {
        payload = await response.json()
      } catch {
        payload = null
      }
    } else {
      try {
        const text = await response.text()
        payload = text ? { message: text } : null
      } catch {
        payload = null
      }
    }

    if (!response.ok) {
      const serverMsg =
        payload?.error ||
        payload?.message ||
        `Server returned error (${response.status} ${response.statusText || ''}).`
      throw new ApiError(serverMsg, {
        status: response.status,
        code: `HTTP_${response.status}`,
      })
    }

    return payload
  } catch (err) {
    if (err instanceof ApiError) {
      throw err
    }
    if (err?.name === 'AbortError') {
      throw new ApiError(
        'Request timed out on slow connection. Please try again.',
        { code: 'TIMEOUT', isTimeout: true },
      )
    }
    throw new ApiError(
      'Unable to reach the screening server. Check that the clinic Flask server is running and reachable.',
      { code: 'NETWORK_ERROR', isOffline: typeof navigator !== 'undefined' && !navigator.onLine },
    )
  } finally {
    window.clearTimeout(timerId)
  }
}

/**
 * POST /upload — Upload retinal fundus image and patient metadata.
 * @param {{ file: File, patientId: string, eyeSide: string }} params
 */
export const uploadFundusImage = async ({ file, patientId, eyeSide }) => {
  const formData = new FormData()
  formData.append('image', file)
  formData.append('file', file)
  formData.append('patient_id', patientId)
  formData.append('eye_side', eyeSide)

  const data = await fetchWithTimeout(
    buildUrl('/upload'),
    {
      method: 'POST',
      body: formData,
    },
    20000,
  )

  return {
    raw: data,
    imageId: data?.image_id || data?.id || data?.filename || file.name,
    filename: data?.filename || file.name,
    patientId: data?.patient_id || patientId,
  }
}

/**
 * POST /predict — Run DR severity classification model.
 * @param {{ imageId: string, patientId: string, eyeSide: string }} params
 */
export const predictDR = async ({ imageId, patientId, eyeSide }) => {
  const data = await fetchWithTimeout(
    buildUrl('/predict'),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_id: imageId,
        patient_id: patientId,
        eye_side: eyeSide,
      }),
    },
    20000,
  )

  if (data === null || typeof data !== 'object') {
    throw new ApiError('Prediction endpoint returned an unexpected empty response.', {
      code: 'INVALID_RESPONSE',
    })
  }

  return {
    severity_level: data.severity_level,
    confidence: data.confidence,
    class_name: data.class_name,
    screening_id: data.screening_id || data.id || null,
    referral_status: data.referral_status || null,
    timestamp: data.timestamp || data.created_at || new Date().toISOString(),
  }
}

/**
 * POST /gradcam — Generate Grad-CAM heatmap overlay image (base64).
 * @param {{ imageId: string, patientId: string, eyeSide: string, severityLevel?: number }} params
 */
export const generateGradcam = async ({ imageId, patientId, eyeSide, severityLevel }) => {
  const data = await fetchWithTimeout(
    buildUrl('/gradcam'),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_id: imageId,
        patient_id: patientId,
        eye_side: eyeSide,
        severity_level: severityLevel,
      }),
    },
    25000,
  )

  const rawHeatmap =
    typeof data === 'string'
      ? data
      : data?.heatmap_image ||
        data?.gradcam_image ||
        data?.heatmap ||
        data?.overlay ||
        data?.image ||
        ''

  const dataUrl = toImageDataUrl(rawHeatmap)
  if (!dataUrl) {
    throw new ApiError('Grad-CAM endpoint did not return a valid heatmap image.', {
      code: 'INVALID_GRADCAM',
    })
  }

  return dataUrl
}

/**
 * GET /history/:id — Fetch past screenings for a given patient ID.
 * @param {string} patientId
 */
export const fetchPatientHistory = async (patientId) => {
  const cleanId = encodeURIComponent((patientId || '').trim())
  if (!cleanId) {
    throw new ApiError('Please enter a valid Patient ID before searching.', {
      code: 'VALIDATION_ERROR',
    })
  }

  const data = await fetchWithTimeout(
    buildUrl(`/history/${cleanId}`),
    {
      method: 'GET',
      headers: { Accept: 'application/json' },
    },
    12000,
  )

  const records = Array.isArray(data)
    ? data
    : Array.isArray(data?.screenings)
      ? data.screenings
      : Array.isArray(data?.history)
        ? data.history
        : []

  return records
}
