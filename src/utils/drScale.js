/**
 * Clinical Diabetic Retinopathy Severity Scale (ICDR / ETDRS 5-stage)
 *
 * Shared metadata, color tokens, referral rules, and normalization helpers
 * used across Upload, Results, and Patient History screens.
 */

export const DR_STAGES = [
  {
    level: 0,
    shortLabel: 'No DR',
    className: 'No DR',
    clinicalTitle: 'No Apparent Retinopathy',
    referralStatus: 'Routine Follow-Up',
    requiresReferral: false,
    badgeColor: 'success',
    accentHex: '#157347',
    softBgHex: '#e8f5ee',
    actionText: 'Routine annual retinal screening recommended. Continue diabetes management.',
  },
  {
    level: 1,
    shortLabel: 'Mild',
    className: 'Mild NPDR',
    clinicalTitle: 'Mild Non-Proliferative DR',
    referralStatus: 'Routine Follow-Up',
    requiresReferral: false,
    badgeColor: 'info',
    accentHex: '#0b6fa4',
    softBgHex: '#e7f3fa',
    actionText: 'Schedule follow-up retinal screening in 6–12 months. Monitor blood sugar and BP.',
  },
  {
    level: 2,
    shortLabel: 'Moderate',
    className: 'Moderate NPDR',
    clinicalTitle: 'Moderate Non-Proliferative DR',
    referralStatus: 'Referral Needed',
    requiresReferral: true,
    badgeColor: 'warning',
    accentHex: '#b45309',
    softBgHex: '#fef3c7',
    actionText: 'Refer patient to district ophthalmologist within 3 months for dilated eye exam.',
  },
  {
    level: 3,
    shortLabel: 'Severe',
    className: 'Severe NPDR',
    clinicalTitle: 'Severe Non-Proliferative DR',
    referralStatus: 'Urgent Referral',
    requiresReferral: true,
    badgeColor: 'danger',
    accentHex: '#c2410c',
    softBgHex: '#ffedd5',
    actionText: 'Urgent ophthalmology referral within 2 weeks — high risk of vision-threatening progression.',
  },
  {
    level: 4,
    shortLabel: 'Proliferative',
    className: 'Proliferative DR',
    clinicalTitle: 'Proliferative Diabetic Retinopathy',
    referralStatus: 'Urgent Referral',
    requiresReferral: true,
    badgeColor: 'danger',
    accentHex: '#b91c1c',
    softBgHex: '#fee2e2',
    actionText: 'Immediate specialist referral required for laser photocoagulation or anti-VEGF care.',
  },
]

/**
 * Resolve stage metadata from numeric severity_level (0–4) or class_name string.
 * @param {number|string} levelOrName
 * @param {string} [fallbackName]
 * @returns {typeof DR_STAGES[number]}
 */
export const getStageMeta = (levelOrName, fallbackName = '') => {
  if (typeof levelOrName === 'number' && Number.isFinite(levelOrName)) {
    const clamped = Math.max(0, Math.min(4, Math.round(levelOrName)))
    return DR_STAGES[clamped]
  }

  const parsedNum = Number(levelOrName)
  if (levelOrName !== '' && levelOrName !== null && Number.isFinite(parsedNum)) {
    const clamped = Math.max(0, Math.min(4, Math.round(parsedNum)))
    return DR_STAGES[clamped]
  }

  const text = `${levelOrName || ''} ${fallbackName || ''}`.toLowerCase()
  if (text.includes('proliferative') && !text.includes('non-proliferative') && !text.includes('npdr')) {
    return DR_STAGES[4]
  }
  if (text.includes('severe')) return DR_STAGES[3]
  if (text.includes('moderate')) return DR_STAGES[2]
  if (text.includes('mild')) return DR_STAGES[1]
  return DR_STAGES[0]
}

/**
 * Normalize confidence values whether returned as 0–1 (e.g. 0.92) or 0–100 (e.g. 92.4).
 * @param {number|string} rawConfidence
 * @returns {number} Integer/decimal percentage between 0 and 100
 */
export const normalizeConfidencePercent = (rawConfidence) => {
  const num = Number(rawConfidence)
  if (!Number.isFinite(num) || num < 0) return 0
  if (num <= 1) return Math.round(num * 1000) / 10
  return Math.min(100, Math.round(num * 10) / 10)
}

/**
 * Normalize base64 or data-URI image string returned by Flask backend.
 * @param {string} rawImage
 * @returns {string}
 */
export const toImageDataUrl = (rawImage) => {
  if (!rawImage || typeof rawImage !== 'string') return ''
  const trimmed = rawImage.trim()
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('blob:')) {
    return trimmed
  }
  return `data:image/png;base64,${trimmed}`
}
