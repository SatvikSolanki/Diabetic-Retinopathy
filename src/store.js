/**
 * Redux Store Configuration
 *
 * Manages global layout preferences and cross-screen clinical screening state:
 * - Layout: sidebarShow, sidebarUnfoldable, theme
 * - Shared Clinical State: activePatientId, currentScreening, recentPatientIds
 *
 * @module store
 */

import { legacy_createStore as createStore } from 'redux'

const RECENT_PATIENTS_KEY = 'drishti_recent_patients'
const CURRENT_SCREENING_KEY = 'drishti_current_screening'

const loadRecentPatients = () => {
  try {
    const raw = localStorage.getItem(RECENT_PATIENTS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const loadCurrentScreening = () => {
  try {
    const raw = sessionStorage.getItem(CURRENT_SCREENING_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const persistRecentPatients = (ids) => {
  try {
    localStorage.setItem(RECENT_PATIENTS_KEY, JSON.stringify(ids))
  } catch {
    // Ignore storage quota errors on constrained tablet browsers
  }
}

const persistCurrentScreening = (screening) => {
  try {
    if (screening) {
      sessionStorage.setItem(CURRENT_SCREENING_KEY, JSON.stringify(screening))
    } else {
      sessionStorage.removeItem(CURRENT_SCREENING_KEY)
    }
  } catch {
    // Ignore quota errors if base64 image exceeds sessionStorage limit
  }
}

const savedScreening = loadCurrentScreening()

const initialState = {
  sidebarShow: true,
  sidebarUnfoldable: false,
  theme: 'light',
  activePatientId: savedScreening?.patientId || '',
  currentScreening: savedScreening,
  recentPatientIds: loadRecentPatients(),
}

const changeState = (state = initialState, action) => {
  const { type, ...rest } = action

  switch (type) {
    case 'set':
      return { ...state, ...rest }

    case 'SET_ACTIVE_PATIENT': {
      const id = (action.patientId || '').trim()
      const updatedRecent = id
        ? [id, ...state.recentPatientIds.filter((item) => item !== id)].slice(0, 8)
        : state.recentPatientIds
      if (id) {
        persistRecentPatients(updatedRecent)
      }
      return {
        ...state,
        activePatientId: id,
        recentPatientIds: updatedRecent,
      }
    }

    case 'SET_SCREENING_RESULT': {
      const screening = action.screening || null
      const id = (screening?.patientId || state.activePatientId || '').trim()
      const updatedRecent = id
        ? [id, ...state.recentPatientIds.filter((item) => item !== id)].slice(0, 8)
        : state.recentPatientIds
      if (id) {
        persistRecentPatients(updatedRecent)
      }
      persistCurrentScreening(screening)
      return {
        ...state,
        activePatientId: id,
        currentScreening: screening,
        recentPatientIds: updatedRecent,
      }
    }

    case 'UPDATE_GRADCAM': {
      if (!state.currentScreening) return state
      const updated = {
        ...state.currentScreening,
        gradcamImage: action.gradcamImage,
      }
      persistCurrentScreening(updated)
      return {
        ...state,
        currentScreening: updated,
      }
    }

    case 'CLEAR_SCREENING':
      persistCurrentScreening(null)
      return {
        ...state,
        currentScreening: null,
      }

    default:
      return state
  }
}

const store = createStore(changeState)
export default store
