import React, { useEffect, useRef, useState } from 'react'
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
  CForm,
  CFormFeedback,
  CFormInput,
  CFormLabel,
  CProgress,
  CRow,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilArrowRight,
  cilCamera,
  cilCheckCircle,
  cilCloudUpload,
  cilFolderOpen,
  cilHistory,
  cilImage,
  cilInfo,
  cilReload,
  cilTrash,
  cilUser,
  cilWarning,
  cilWifiSignalOff,
} from '@coreui/icons'

import { generateGradcam, predictDR, uploadFundusImage } from '../../services/api'

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.bmp', '.webp']

const formatBytes = (bytes) => {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  return `${(bytes / 1024 ** idx).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`
}

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Could not read image preview from device storage.'))
    reader.readAsDataURL(file)
  })

const validatePatientId = (value) => {
  const trimmed = (value || '').trim()
  if (!trimmed) {
    return 'Patient ID is required before running screening.'
  }
  if (trimmed.length < 3) {
    return 'Patient ID must be at least 3 characters (e.g., PT-1042).'
  }
  if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) {
    return 'Use only letters, numbers, hyphens (-), or underscores (_).'
  }
  return ''
}

const validateImageFile = (file) => {
  if (!file) {
    return 'Please select or capture a retinal fundus image.'
  }
  const lowerName = (file.name || '').toLowerCase()
  const hasValidType = file.type?.startsWith('image/')
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))
  if (!hasValidType && !hasValidExt) {
    return 'Unsupported file type. Choose a JPG, PNG, BMP, or WEBP retinal fundus image.'
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `Image size (${formatBytes(file.size)}) exceeds the 15 MB limit for clinic upload.`
  }
  return ''
}

const UploadScreen = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const activePatientId = useSelector((state) => state.activePatientId)
  const recentPatientIds = useSelector((state) => state.recentPatientIds)

  const [patientId, setPatientId] = useState(activePatientId || '')
  const [eyeSide, setEyeSide] = useState('Right Eye (OD)')
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [imageDimensions, setImageDimensions] = useState(null)
  const [dragActive, setDragActive] = useState(false)

  const [touchedSubmit, setTouchedSubmit] = useState(false)
  const [fileError, setFileError] = useState('')
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )

  const [pipelineStage, setPipelineStage] = useState('idle') // 'idle' | 'uploading' | 'predicting' | 'gradcam'
  const [apiError, setApiError] = useState(null)

  const fileInputRef = useRef(null)
  const cameraInputRef = useRef(null)

  useEffect(() => {
    const onOnline = () => setIsOnline(true)
    const onOffline = () => setIsOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  const patientIdError = touchedSubmit ? validatePatientId(patientId) : ''
  const isBusy = pipelineStage !== 'idle'

  const handleSelectFile = async (file) => {
    setApiError(null)
    const err = validateImageFile(file)
    if (err) {
      setFileError(err)
      setSelectedFile(null)
      setPreviewUrl('')
      setImageDimensions(null)
      return
    }

    setFileError('')
    let resolvedUrl = ''
    try {
      resolvedUrl = await readFileAsDataUrl(file)
    } catch {
      resolvedUrl = URL.createObjectURL(file)
    }
    setPreviewUrl(resolvedUrl)
    setSelectedFile(file)
  }

  const handleFileInputChange = async (e) => {
    const file = e.target.files?.[0]
    if (file) {
      await handleSelectFile(file)
    }
    e.target.value = ''
  }

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    const dropped = e.dataTransfer?.files?.[0]
    if (dropped) {
      await handleSelectFile(dropped)
    }
  }

  const clearSelectedFile = () => {
    setSelectedFile(null)
    setPreviewUrl('')
    setImageDimensions(null)
    setFileError('')
    setApiError(null)
  }

  const handleSubmit = async (e) => {
    e?.preventDefault()
    setTouchedSubmit(true)
    setApiError(null)

    const idErr = validatePatientId(patientId)
    const imgErr = validateImageFile(selectedFile)
    if (imgErr) setFileError(imgErr)

    if (idErr || imgErr) {
      return
    }

    if (!isOnline) {
      setApiError({
        title: 'Tablet is Offline',
        message:
          'No network connection detected. Connect to the clinic Wi-Fi or local server, then tap "Retry Screening". Your selected image is kept ready.',
        isOffline: true,
      })
      return
    }

    const cleanPatientId = patientId.trim()
    dispatch({ type: 'SET_ACTIVE_PATIENT', patientId: cleanPatientId })

    try {
      setPipelineStage('uploading')
      const uploadRes = await uploadFundusImage({
        file: selectedFile,
        patientId: cleanPatientId,
        eyeSide,
      })

      setPipelineStage('predicting')
      const predictionRes = await predictDR({
        imageId: uploadRes.imageId,
        patientId: cleanPatientId,
        eyeSide,
      })

      setPipelineStage('gradcam')
      let gradcamDataUrl = ''
      let gradcamWarning = ''
      try {
        gradcamDataUrl = await generateGradcam({
          imageId: uploadRes.imageId,
          patientId: cleanPatientId,
          eyeSide,
          severityLevel: predictionRes.severity_level,
        })
      } catch (gradErr) {
        gradcamWarning =
          gradErr?.message ||
          'Grad-CAM heatmap could not be generated on this attempt. You can retry from the Results screen.'
      }

      dispatch({
        type: 'SET_SCREENING_RESULT',
        screening: {
          patientId: cleanPatientId,
          eyeSide,
          imageId: uploadRes.imageId,
          fileName: selectedFile.name,
          fileSize: selectedFile.size,
          originalPreviewUrl: previewUrl,
          prediction: predictionRes,
          gradcamImage: gradcamDataUrl,
          gradcamWarning,
          timestamp: predictionRes.timestamp || new Date().toISOString(),
        },
      })

      setPipelineStage('idle')
      navigate('/results')
    } catch (err) {
      setPipelineStage('idle')
      setApiError({
        title: err?.isOffline
          ? 'Connection Lost'
          : err?.isTimeout
            ? 'Slow Network Timeout'
            : 'Screening Request Failed',
        message:
          err?.message ||
          'Could not complete retinal screening. Please check connection and retry.',
        isOffline: Boolean(err?.isOffline),
      })
    }
  }

  const stageProgress =
    pipelineStage === 'uploading'
      ? 33
      : pipelineStage === 'predicting'
        ? 68
        : pipelineStage === 'gradcam'
          ? 92
          : 0

  const stageLabel =
    pipelineStage === 'uploading'
      ? 'Step 1 of 3: Uploading retinal fundus image to clinic server...'
      : pipelineStage === 'predicting'
        ? 'Step 2 of 3: Evaluating Diabetic Retinopathy severity...'
        : pipelineStage === 'gradcam'
          ? 'Step 3 of 3: Generating Grad-CAM explainability heatmap...'
          : ''

  return (
    <div className="pb-3">
      <CRow className="mb-3 align-items-center g-2">
        <CCol>
          <h1 className="h3 fw-bold mb-1">New Retinal Screening</h1>
          <p className="text-body-secondary mb-0">
            Enter a Patient ID, select or capture a fundus photograph, and run AI severity triage.
          </p>
        </CCol>
        <CCol xs="auto">
          <CButton
            color="secondary"
            variant="outline"
            className="btn-tablet"
            onClick={() => navigate('/history')}
          >
            <CIcon icon={cilHistory} />
            <span>Patient History</span>
          </CButton>
        </CCol>
      </CRow>

      {!isOnline && (
        <CAlert
          color="warning"
          className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2 mb-3 border-2"
          role="alert"
        >
          <div className="d-flex align-items-start gap-2">
            <CIcon icon={cilWifiSignalOff} size="lg" className="mt-1 flex-shrink-0" />
            <div>
              <strong>Clinic Tablet Offline — Patchy Connectivity Mode</strong>
              <div className="small">
                You can still prepare the Patient ID and preview the fundus image below. Screening
                submission requires connection to the Flask inference server.
              </div>
            </div>
          </div>
          <CButton
            color="dark"
            variant="outline"
            className="btn-tablet flex-shrink-0"
            onClick={() => setIsOnline(navigator.onLine)}
          >
            <CIcon icon={cilReload} />
            <span>Check Connection</span>
          </CButton>
        </CAlert>
      )}

      {apiError && (
        <CAlert
          color="danger"
          className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2 mb-3"
          role="alert"
        >
          <div className="d-flex align-items-start gap-2">
            <CIcon icon={cilWarning} size="lg" className="mt-1 flex-shrink-0" />
            <div>
              <strong>{apiError.title}</strong>
              <div>{apiError.message}</div>
            </div>
          </div>
          <CButton
            color="danger"
            className="btn-tablet flex-shrink-0 text-white"
            onClick={handleSubmit}
            disabled={isBusy}
          >
            <CIcon icon={cilReload} />
            <span>Retry Screening</span>
          </CButton>
        </CAlert>
      )}

      <CForm noValidate onSubmit={handleSubmit}>
        <CRow className="g-4">
          {/* Left Column: Patient Identification & Capture Guidance */}
          <CCol xs={12} lg={5}>
            <CCard className="clinical-card h-100">
              <CCardHeader className="d-flex align-items-center gap-2">
                <CIcon icon={cilUser} className="text-primary" />
                <span>1. Patient &amp; Eye Details</span>
              </CCardHeader>
              <CCardBody className="p-3 p-md-4 d-flex flex-column gap-4">
                <div>
                  <CFormLabel htmlFor="patient-id-input" className="fw-semibold fs-6 mb-2">
                    Patient ID <span className="text-danger">*</span>
                  </CFormLabel>
                  <CFormInput
                    id="patient-id-input"
                    type="text"
                    className="form-control-tablet"
                    placeholder="e.g., PT-1042"
                    value={patientId}
                    invalid={Boolean(patientIdError)}
                    valid={touchedSubmit && !patientIdError}
                    disabled={isBusy}
                    autoComplete="off"
                    onChange={(e) => {
                      setPatientId(e.target.value)
                      setApiError(null)
                    }}
                  />
                  {patientIdError ? (
                    <CFormFeedback invalid className="fs-6 mt-1">
                      {patientIdError}
                    </CFormFeedback>
                  ) : (
                    <div className="form-text mt-1">
                      Minimal entry: enter clinic registration ID or tap a recent patient below.
                    </div>
                  )}

                  {recentPatientIds.length > 0 && (
                    <div className="mt-3">
                      <div className="small fw-semibold text-body-secondary mb-2">
                        Recent Clinic Patients (Tap to fill):
                      </div>
                      <div className="d-flex flex-wrap gap-2">
                        {recentPatientIds.slice(0, 5).map((recentId) => (
                          <CButton
                            key={recentId}
                            type="button"
                            color={patientId.trim() === recentId ? 'primary' : 'secondary'}
                            variant={patientId.trim() === recentId ? undefined : 'outline'}
                            className={`px-3 py-2 fw-semibold ${patientId.trim() === recentId ? 'text-white' : ''}`}
                            style={{ minHeight: 42 }}
                            disabled={isBusy}
                            onClick={() => setPatientId(recentId)}
                          >
                            <CIcon icon={cilUser} size="sm" className="me-1" />
                            <span>{recentId}</span>
                          </CButton>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <CFormLabel className="fw-semibold fs-6 mb-2 d-block">
                    Eye Examined (Laterality)
                  </CFormLabel>
                  <CButtonGroup
                    role="group"
                    aria-label="Eye examined selection"
                    className="w-100"
                  >
                    {['Right Eye (OD)', 'Left Eye (OS)'].map((side) => {
                      const active = eyeSide === side
                      return (
                        <CButton
                          key={side}
                          type="button"
                          color={active ? 'primary' : 'secondary'}
                          variant={active ? undefined : 'outline'}
                          className={`btn-tablet ${active ? 'text-white' : 'clinical-toggle-inactive'}`}
                          disabled={isBusy}
                          onClick={() => setEyeSide(side)}
                        >
                          <CIcon icon={cilCheckCircle} className={active ? 'opacity-100' : 'opacity-25'} />
                          <span>{side}</span>
                        </CButton>
                      )
                    })}
                  </CButtonGroup>
                </div>

                <div className="p-3 rounded-3 border mt-auto clinical-checklist-box">
                  <div className="d-flex align-items-center gap-2 fw-semibold mb-2">
                    <CIcon icon={cilInfo} className="text-primary" />
                    <span>Fundus Capture Checklist</span>
                  </div>
                  <ul className="mb-0 ps-3 small d-flex flex-column gap-1">
                    <li>Center the optic disc and macula inside the circular frame.</li>
                    <li>Ensure even illumination with minimal glare or eyelid blur.</li>
                    <li>Accepted formats: JPG, PNG, BMP, WEBP (max 15 MB).</li>
                  </ul>
                </div>
              </CCardBody>
            </CCard>
          </CCol>

          {/* Right Column: Drag-and-Drop Fundus Upload & Live Preview */}
          <CCol xs={12} lg={7}>
            <CCard className="clinical-card h-100">
              <CCardHeader className="d-flex align-items-center justify-content-between">
                <div className="d-flex align-items-center gap-2">
                  <CIcon icon={cilImage} className="text-primary" />
                  <span>2. Retinal Fundus Image</span>
                </div>
                {selectedFile && (
                  <CBadge color="success" className="px-3 py-2">
                    <CIcon icon={cilCheckCircle} size="sm" className="me-1" />
                    <span>Image Ready</span>
                  </CBadge>
                )}
              </CCardHeader>
              <CCardBody className="p-3 p-md-4 d-flex flex-column gap-3">
                {/* Hidden native file & tablet camera inputs */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.bmp,.webp,image/*"
                  className="d-none"
                  onChange={handleFileInputChange}
                  disabled={isBusy}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="d-none"
                  onChange={handleFileInputChange}
                  disabled={isBusy}
                />

                {!selectedFile ? (
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Drop retinal fundus image here or press Enter to choose file"
                    className={`fundus-dropzone ${dragActive ? 'is-drag-active' : ''}`}
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => !isBusy && fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && !isBusy) {
                        e.preventDefault()
                        fileInputRef.current?.click()
                      }
                    }}
                  >
                    <CIcon icon={cilCloudUpload} size="3xl" className="text-primary" />
                    <div className="fs-5 fw-bold">
                      {dragActive
                        ? 'Drop Retinal Image Here'
                        : 'Drag & Drop Fundus Photo Here'}
                    </div>
                    <div className="text-body-secondary">
                      Or use the large tablet buttons below to browse or capture directly
                    </div>
                    <div
                      className="d-flex flex-wrap justify-content-center gap-3 mt-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <CButton
                        type="button"
                        color="primary"
                        className="btn-tablet text-white"
                        disabled={isBusy}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <CIcon icon={cilFolderOpen} />
                        <span>Choose Image File</span>
                      </CButton>
                      <CButton
                        type="button"
                        color="secondary"
                        variant="outline"
                        className="btn-tablet"
                        disabled={isBusy}
                        onClick={() => cameraInputRef.current?.click()}
                      >
                        <CIcon icon={cilCamera} />
                        <span>Take Camera Photo</span>
                      </CButton>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="fundus-preview-frame mb-3">
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt={`Retinal fundus preview for ${eyeSide}`}
                          onLoad={(e) =>
                            setImageDimensions({
                              width: e.currentTarget.naturalWidth,
                              height: e.currentTarget.naturalHeight,
                            })
                          }
                        />
                      ) : (
                        <CSpinner color="light" />
                      )}
                    </div>
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-3 rounded border bg-body-tertiary">
                      <div>
                        <div className="fw-semibold text-break">{selectedFile.name}</div>
                        <div className="small text-body-secondary">
                          Size: {formatBytes(selectedFile.size)}
                          {imageDimensions
                            ? ` · Resolution: ${imageDimensions.width} × ${imageDimensions.height} px`
                            : ''}
                          {` · ${eyeSide}`}
                        </div>
                      </div>
                      <CButton
                        type="button"
                        color="danger"
                        variant="outline"
                        className="btn-tablet"
                        disabled={isBusy}
                        onClick={clearSelectedFile}
                      >
                        <CIcon icon={cilTrash} />
                        <span>Remove / Replace</span>
                      </CButton>
                    </div>
                  </div>
                )}

                {fileError && (
                  <CAlert color="danger" className="d-flex align-items-center gap-2 mb-0" role="alert">
                    <CIcon icon={cilWarning} />
                    <span>{fileError}</span>
                  </CAlert>
                )}

                {isBusy && (
                  <div className="p-3 rounded border bg-body-tertiary" role="status" aria-live="polite">
                    <div className="d-flex align-items-center gap-2 mb-2 fw-semibold text-primary">
                      <CSpinner size="sm" color="primary" />
                      <span>{stageLabel}</span>
                    </div>
                    <CProgress value={stageProgress} color="primary" animated height={10} />
                    <div className="small text-body-secondary mt-2">
                      Please keep the tablet steady until screening completes.
                    </div>
                  </div>
                )}

                <div className="mt-auto pt-2 d-flex flex-column flex-sm-row gap-3">
                  <CButton
                    type="submit"
                    color="primary"
                    className="btn-tablet-lg text-white flex-grow-1"
                    disabled={isBusy}
                  >
                    {isBusy ? (
                      <>
                        <CSpinner size="sm" />
                        <span>Running AI Screening...</span>
                      </>
                    ) : (
                      <>
                        <CIcon icon={cilArrowRight} />
                        <span>Upload &amp; Screen Retinal Image</span>
                      </>
                    )}
                  </CButton>
                </div>
              </CCardBody>
            </CCard>
          </CCol>
        </CRow>
      </CForm>
    </div>
  )
}

export default UploadScreen
