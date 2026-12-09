import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import {
  CAlert,
  CBadge,
  CButton,
  CButtonGroup,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CFormLabel,
  CFormRange,
  CFormSwitch,
  CListGroup,
  CListGroupItem,
  CProgress,
  CRow,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilCamera,
  cilCheckCircle,
  cilHistory,
  cilInfo,
  cilLayers,
  cilReload,
  cilUser,
  cilWarning,
  cilZoomIn,
  cilZoomOut,
} from '@coreui/icons'

import { generateGradcam } from '../../services/api'
import { DR_STAGES, getStageMeta, normalizeConfidencePercent } from '../../utils/drScale'

const ResultsScreen = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const screening = useSelector((state) => state.currentScreening)

  const [showOverlay, setShowOverlay] = useState(true)
  const [viewMode, setViewMode] = useState('overlay') // 'overlay' | 'side-by-side' | 'original'
  const [overlayOpacity, setOverlayOpacity] = useState(72)
  const [zoom, setZoom] = useState(1)
  const [gradcamLoading, setGradcamLoading] = useState(false)
  const [gradcamError, setGradcamError] = useState('')

  if (!screening || !screening.prediction) {
    return (
      <CCard className="clinical-card">
        <CCardBody className="p-4 p-md-5 text-center">
          <CIcon icon={cilLayers} size="3xl" className="text-primary mb-3" />
          <h1 className="h4 fw-bold mb-2">No Active Screening Result</h1>
          <p className="text-body-secondary mx-auto mb-4" style={{ maxWidth: 520 }}>
            Upload and screen a patient&apos;s retinal fundus photograph first, or look up a
            previously saved screening in Patient History.
          </p>
          <div className="d-flex flex-wrap justify-content-center gap-3">
            <CButton
              color="primary"
              className="btn-tablet text-white"
              onClick={() => navigate('/screen')}
            >
              <CIcon icon={cilCamera} />
              <span>Start New Screening</span>
            </CButton>
            <CButton
              color="secondary"
              variant="outline"
              className="btn-tablet"
              onClick={() => navigate('/history')}
            >
              <CIcon icon={cilHistory} />
              <span>Open Patient History</span>
            </CButton>
          </div>
        </CCardBody>
      </CCard>
    )
  }

  const { patientId, eyeSide, originalPreviewUrl, imageId, fileName, prediction, gradcamImage, gradcamWarning, timestamp } =
    screening

  const stage = getStageMeta(prediction.severity_level, prediction.class_name)
  const confidencePct = normalizeConfidencePercent(prediction.confidence)
  const displayClassName = prediction.class_name || stage.className
  const formattedTime = timestamp
    ? new Date(timestamp).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Just now'

  const handleRegenerateGradcam = async () => {
    setGradcamLoading(true)
    setGradcamError('')
    try {
      const heatmapUrl = await generateGradcam({
        imageId: imageId || fileName,
        patientId,
        eyeSide,
        severityLevel: stage.level,
      })
      dispatch({ type: 'UPDATE_GRADCAM', gradcamImage: heatmapUrl })
    } catch (err) {
      setGradcamError(err?.message || 'Unable to generate Grad-CAM heatmap. Please retry.')
    } finally {
      setGradcamLoading(false)
    }
  }

  const handleOpenHistory = () => {
    dispatch({ type: 'SET_ACTIVE_PATIENT', patientId })
    navigate('/history')
  }

  return (
    <div className="pb-3">
      {/* Page Header & Actions */}
      <CRow className="mb-3 align-items-center g-2">
        <CCol>
          <h1 className="h3 fw-bold mb-1">Screening Results &amp; Grad-CAM</h1>
          <div className="text-body-secondary d-flex flex-wrap align-items-center gap-2">
            <span className="d-inline-flex align-items-center gap-1 fw-semibold text-body">
              <CIcon icon={cilUser} size="sm" />
              Patient {patientId}
            </span>
            <span>·</span>
            <span>{eyeSide}</span>
            <span>·</span>
            <span>{formattedTime}</span>
          </div>
        </CCol>
        <CCol xs="auto" className="d-flex flex-wrap gap-2">
          <CButton
            color="secondary"
            variant="outline"
            className="btn-tablet"
            onClick={handleOpenHistory}
          >
            <CIcon icon={cilHistory} />
            <span>Patient History</span>
          </CButton>
          <CButton
            color="primary"
            className="btn-tablet text-white"
            onClick={() => navigate('/screen')}
          >
            <CIcon icon={cilCamera} />
            <span>New Screening</span>
          </CButton>
        </CCol>
      </CRow>

      {/* Top Clinical Assessment & 5-Stage Severity Scale */}
      <CCard className="clinical-card mb-4">
        <CCardHeader className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2">
            <CIcon icon={stage.requiresReferral ? cilWarning : cilCheckCircle} className="text-primary" />
            <span>Diabetic Retinopathy Severity Classification</span>
          </div>
          <CBadge color={stage.badgeColor} className="px-3 py-2 fs-6">
            {stage.referralStatus}
          </CBadge>
        </CCardHeader>
        <CCardBody className="p-3 p-md-4">
          <CRow className="g-4 align-items-center mb-4">
            <CCol xs={12} lg={7}>
              <div
                className="p-3 p-md-4 rounded-3 border"
                style={{
                  borderLeftWidth: 6,
                  borderLeftColor: stage.accentHex,
                  backgroundColor: stage.softBgHex,
                  color: '#1a2730',
                }}
              >
                <div className="small text-uppercase fw-bold" style={{ color: stage.accentHex }}>
                  Grade {stage.level} of 4 · {displayClassName}
                </div>
                <h2 className="h3 fw-bold mt-1 mb-2">{stage.clinicalTitle}</h2>
                <div className="d-flex align-items-start gap-2">
                  <CIcon
                    icon={stage.requiresReferral ? cilWarning : cilCheckCircle}
                    className="mt-1 flex-shrink-0"
                    style={{ color: stage.accentHex }}
                  />
                  <span className="fw-medium">{stage.actionText}</span>
                </div>
              </div>
            </CCol>

            <CCol xs={12} lg={5}>
              <div className="p-3 rounded-3 border bg-body-tertiary">
                <div className="d-flex justify-content-between align-items-baseline mb-2">
                  <span className="fw-semibold">Model Confidence Score</span>
                  <span className="fs-3 fw-bold text-primary">{confidencePct}%</span>
                </div>
                <CProgress
                  value={confidencePct}
                  color={confidencePct >= 75 ? 'primary' : 'warning'}
                  height={14}
                  className="mb-2"
                />
                <div className="small text-body-secondary">
                  {confidencePct >= 75
                    ? 'High model certainty. Always correlate with patient symptoms and visual acuity.'
                    : 'Moderate/low confidence — consider recapturing a clearer fundus photo or referring for specialist review.'}
                </div>
              </div>
            </CCol>
          </CRow>

          {/* 5-Stage Visual Scale */}
          <div>
            <div className="small fw-semibold text-body-secondary text-uppercase mb-2">
              5-Stage ICDR Retinopathy Scale
            </div>
            <div className="dr-scale-grid" role="list" aria-label="Diabetic Retinopathy severity scale">
              {DR_STAGES.map((item) => {
                const isActive = item.level === stage.level
                return (
                  <div
                    key={item.level}
                    role="listitem"
                    aria-current={isActive ? 'step' : undefined}
                    className={`dr-scale-step ${isActive ? 'is-active' : ''}`}
                    style={
                      isActive
                        ? {
                            borderColor: item.accentHex,
                            backgroundColor: item.softBgHex,
                            color: '#1a2730',
                          }
                        : undefined
                    }
                  >
                    <div className="d-flex align-items-center justify-content-between mb-1">
                      <span className="fw-bold small">Stage {item.level}</span>
                      {isActive && (
                        <CBadge color={item.badgeColor} size="sm">
                          Detected
                        </CBadge>
                      )}
                    </div>
                    <div className="fw-bold">{item.shortLabel}</div>
                    <div className="small" style={{ opacity: isActive ? 0.92 : 0.72 }}>
                      {item.referralStatus}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </CCardBody>
      </CCard>

      {/* Grad-CAM Heatmap Overlay & Clinical Details */}
      <CRow className="g-4">
        <CCol xs={12} xl={8}>
          <CCard className="clinical-card h-100">
            <CCardHeader className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2">
                <CIcon icon={cilLayers} className="text-primary" />
                <span>Explainable AI — Grad-CAM Retinal Attention Map</span>
              </div>

              <CButtonGroup role="group" aria-label="Image view mode">
                {[
                  { id: 'overlay', label: 'Overlay View' },
                  { id: 'side-by-side', label: 'Side-by-Side' },
                  { id: 'original', label: 'Original Only' },
                ].map((mode) => (
                  <CButton
                    key={mode.id}
                    type="button"
                    color={viewMode === mode.id ? 'primary' : 'secondary'}
                    variant={viewMode === mode.id ? undefined : 'outline'}
                    className={`px-3 py-2 fw-semibold ${viewMode === mode.id ? 'text-white' : 'clinical-toggle-inactive'}`}
                    style={{ minHeight: 42 }}
                    onClick={() => {
                      setViewMode(mode.id)
                      if (mode.id === 'overlay') setShowOverlay(true)
                      if (mode.id === 'original') setShowOverlay(false)
                    }}
                  >
                    <span>{mode.label}</span>
                  </CButton>
                ))}
              </CButtonGroup>
            </CCardHeader>

            <CCardBody className="p-3 p-md-4 d-flex flex-column gap-3">
              {/* Interactive Controls Toolbar */}
              <div className="p-3 rounded-3 border bg-body-tertiary d-flex flex-wrap align-items-center justify-content-between gap-3">
                <div className="d-flex align-items-center gap-3 flex-wrap">
                  <CFormSwitch
                    id="gradcam-overlay-toggle"
                    size="xl"
                    label="Show Grad-CAM Heatmap Overlay"
                    checked={viewMode !== 'original' && showOverlay}
                    disabled={!gradcamImage || viewMode === 'original'}
                    onChange={(e) => setShowOverlay(e.target.checked)}
                    className="fw-semibold mb-0"
                  />

                  {viewMode === 'overlay' && showOverlay && gradcamImage && (
                    <div className="d-flex align-items-center gap-2" style={{ minWidth: 210 }}>
                      <CFormLabel htmlFor="heatmap-opacity" className="mb-0 small fw-semibold text-nowrap">
                        Opacity: {overlayOpacity}%
                      </CFormLabel>
                      <CFormRange
                        id="heatmap-opacity"
                        min={15}
                        max={100}
                        step={5}
                        value={overlayOpacity}
                        onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                      />
                    </div>
                  )}
                </div>

                <div className="d-flex flex-wrap align-items-center gap-2">
                  <CButton
                    type="button"
                    color="secondary"
                    variant="outline"
                    className="px-3 py-2"
                    style={{ minHeight: 42 }}
                    onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                    disabled={zoom <= 1}
                  >
                    <CIcon icon={cilZoomOut} size="sm" className="me-1" />
                    <span>Zoom Out</span>
                  </CButton>
                  <span className="fw-semibold px-1">{Math.round(zoom * 100)}%</span>
                  <CButton
                    type="button"
                    color="secondary"
                    variant="outline"
                    className="px-3 py-2"
                    style={{ minHeight: 42 }}
                    onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                    disabled={zoom >= 2.5}
                  >
                    <CIcon icon={cilZoomIn} size="sm" className="me-1" />
                    <span>Zoom In</span>
                  </CButton>
                  <CButton
                    type="button"
                    color="secondary"
                    variant="outline"
                    className="px-3 py-2"
                    style={{ minHeight: 42 }}
                    onClick={handleRegenerateGradcam}
                    disabled={gradcamLoading}
                  >
                    {gradcamLoading ? (
                      <CSpinner size="sm" className="me-1" />
                    ) : (
                      <CIcon icon={cilReload} size="sm" className="me-1" />
                    )}
                    <span>Regenerate Heatmap</span>
                  </CButton>
                </div>
              </div>

              {(gradcamWarning || gradcamError) && !gradcamImage && (
                <CAlert color="warning" className="d-flex align-items-center justify-content-between gap-2 mb-0">
                  <div className="d-flex align-items-center gap-2">
                    <CIcon icon={cilWarning} />
                    <span>{gradcamError || gradcamWarning}</span>
                  </div>
                  <CButton
                    color="dark"
                    variant="outline"
                    className="btn-tablet flex-shrink-0"
                    onClick={handleRegenerateGradcam}
                    disabled={gradcamLoading}
                  >
                    <CIcon icon={cilReload} />
                    <span>Retry Grad-CAM</span>
                  </CButton>
                </CAlert>
              )}

              {/* Viewport */}
              {viewMode === 'side-by-side' ? (
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <div className="fw-semibold small text-body-secondary mb-2">
                      Original Fundus Photograph
                    </div>
                    <div className="gradcam-viewport">
                      <div className="gradcam-stack" style={{ transform: `scale(${zoom})` }}>
                        {originalPreviewUrl ? (
                          <img src={originalPreviewUrl} alt={`Original fundus for ${patientId}`} />
                        ) : (
                          <div className="text-light p-4">Original preview unavailable</div>
                        )}
                      </div>
                    </div>
                  </CCol>
                  <CCol xs={12} md={6}>
                    <div className="fw-semibold small text-body-secondary mb-2">
                      Grad-CAM Lesion Attention Overlay
                    </div>
                    <div className="gradcam-viewport">
                      <div className="gradcam-stack" style={{ transform: `scale(${zoom})` }}>
                        {originalPreviewUrl && (
                          <img src={originalPreviewUrl} alt={`Fundus base for ${patientId}`} />
                        )}
                        {gradcamImage && showOverlay && (
                          <img
                            src={gradcamImage}
                            alt="Grad-CAM heatmap overlay"
                            className="gradcam-overlay-img"
                            style={{ opacity: overlayOpacity / 100 }}
                          />
                        )}
                      </div>
                    </div>
                  </CCol>
                </CRow>
              ) : (
                <div className="gradcam-viewport">
                  <div className="gradcam-stack" style={{ transform: `scale(${zoom})` }}>
                    {originalPreviewUrl ? (
                      <img
                        src={originalPreviewUrl}
                        alt={`Retinal fundus image for patient ${patientId}`}
                      />
                    ) : (
                      <div className="text-light p-4">Original image preview unavailable</div>
                    )}

                    {viewMode === 'overlay' && showOverlay && gradcamImage && (
                      <img
                        src={gradcamImage}
                        alt="Grad-CAM retinal heatmap overlay"
                        className="gradcam-overlay-img"
                        style={{ opacity: overlayOpacity / 100 }}
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Heatmap Attention Legend */}
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 small text-body-secondary">
                <div className="d-flex align-items-center gap-2">
                  <span className="fw-semibold text-body">Heatmap Legend:</span>
                  <span>Low Attention</span>
                  <span
                    aria-hidden="true"
                    style={{
                      width: 120,
                      height: 12,
                      borderRadius: 999,
                      display: 'inline-block',
                      background: 'linear-gradient(90deg, #1eb4f0 0%, #f5d927 50%, #ef2323 100%)',
                    }}
                  />
                  <span>High Lesion Focus</span>
                </div>
                <div>
                  Toggle off the overlay anytime to inspect retinal vessels and exudates unobstructed.
                </div>
              </div>
            </CCardBody>
          </CCard>
        </CCol>

        {/* Clinical Metadata & Guidance Column */}
        <CCol xs={12} xl={4}>
          <CCard className="clinical-card h-100">
            <CCardHeader className="d-flex align-items-center gap-2">
              <CIcon icon={cilInfo} className="text-primary" />
              <span>Screening Record Summary</span>
            </CCardHeader>
            <CCardBody className="p-3 p-md-4 d-flex flex-column gap-3">
              <CListGroup flush>
                <CListGroupItem className="px-0 d-flex justify-content-between">
                  <span className="text-body-secondary">Patient ID</span>
                  <strong className="text-body">{patientId}</strong>
                </CListGroupItem>
                <CListGroupItem className="px-0 d-flex justify-content-between">
                  <span className="text-body-secondary">Eye Examined</span>
                  <strong className="text-body">{eyeSide}</strong>
                </CListGroupItem>
                <CListGroupItem className="px-0 d-flex justify-content-between">
                  <span className="text-body-secondary">Predicted Grade</span>
                  <strong className="text-body">
                    Stage {stage.level} ({displayClassName})
                  </strong>
                </CListGroupItem>
                <CListGroupItem className="px-0 d-flex justify-content-between">
                  <span className="text-body-secondary">Model Confidence</span>
                  <strong className="text-body">{confidencePct}%</strong>
                </CListGroupItem>
                <CListGroupItem className="px-0 d-flex justify-content-between">
                  <span className="text-body-secondary">Referral Status</span>
                  <CBadge color={stage.badgeColor}>{stage.referralStatus}</CBadge>
                </CListGroupItem>
                <CListGroupItem className="px-0 d-flex justify-content-between">
                  <span className="text-body-secondary">Source File</span>
                  <span className="text-truncate ms-2" style={{ maxWidth: 180 }} title={fileName}>
                    {fileName}
                  </span>
                </CListGroupItem>
              </CListGroup>

              <div className="p-3 rounded-3 border clinical-checklist-box mt-auto">
                <div className="fw-semibold mb-1">CHW Triage Note</div>
                <div className="small">
                  Highlighted red/yellow regions indicate pixels that most influenced the AI
                  severity grade (such as suspected microaneurysms, hard exudates, or retinal
                  hemorrhages). Record referral counseling in the clinic register.
                </div>
              </div>

              <CButton
                color="primary"
                className="btn-tablet text-white w-100"
                onClick={handleOpenHistory}
              >
                <CIcon icon={cilHistory} />
                <span>View Past Screenings for {patientId}</span>
              </CButton>
            </CCardBody>
          </CCard>
        </CCol>
      </CRow>
    </div>
  )
}

export default ResultsScreen
