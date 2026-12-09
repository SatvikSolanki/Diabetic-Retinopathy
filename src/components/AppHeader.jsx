import React, { useEffect, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import {
  CBadge,
  CContainer,
  CDropdown,
  CDropdownItem,
  CDropdownMenu,
  CDropdownToggle,
  CHeader,
  CHeaderNav,
  CHeaderToggler,
  useColorModes,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilContrast,
  cilMenu,
  cilMoon,
  cilSun,
  cilUser,
  cilWifiSignal4,
  cilWifiSignalOff,
} from '@coreui/icons'

import { AppBreadcrumb } from './index'

const AppHeader = () => {
  const headerRef = useRef()
  const { colorMode, setColorMode } = useColorModes('drishtiscan-clinical-theme')
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )

  const dispatch = useDispatch()
  const sidebarShow = useSelector((state) => state.sidebarShow)
  const activePatientId = useSelector((state) => state.activePatientId)

  useEffect(() => {
    const handleScroll = () => {
      headerRef.current &&
        headerRef.current.classList.toggle('shadow-sm', document.documentElement.scrollTop > 0)
    }
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    document.addEventListener('scroll', handleScroll)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      document.removeEventListener('scroll', handleScroll)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  return (
    <CHeader position="sticky" className="mb-4 p-0" ref={headerRef}>
      <CContainer
        className="border-bottom px-3 px-md-4 py-2 d-flex flex-wrap align-items-center justify-content-between gap-2"
        fluid
      >
        <div className="d-flex align-items-center gap-2 me-auto">
          <CHeaderToggler
            onClick={() => dispatch({ type: 'set', sidebarShow: !sidebarShow })}
            className="d-inline-flex align-items-center gap-2 px-2 py-2"
            aria-label="Toggle navigation menu"
            style={{ minHeight: 44 }}
          >
            <CIcon icon={cilMenu} size="lg" />
            <span className="fw-semibold d-none d-sm-inline">Menu</span>
          </CHeaderToggler>

          <div className="d-flex flex-column">
            <span className="fw-bold text-body" style={{ fontSize: '0.98rem' }}>
              Explainable AI Diabetic Retinopathy Screening
            </span>
            <small className="text-body-secondary d-none d-md-inline" style={{ fontSize: '0.78rem' }}>
              Rural Clinic Point-of-Care Triage · MathWorks SIH26038
            </small>
          </div>
        </div>

        <CHeaderNav className="align-items-center gap-2 flex-wrap">
          {activePatientId && (
            <CBadge
              color="secondary"
              className="d-none d-md-inline-flex align-items-center gap-1 px-3 py-2 fw-semibold"
              style={{ fontSize: '0.85rem' }}
            >
              <CIcon icon={cilUser} size="sm" />
              <span>Patient: {activePatientId}</span>
            </CBadge>
          )}

          <CBadge
            color={isOnline ? 'success' : 'danger'}
            className="d-inline-flex align-items-center gap-1 px-3 py-2"
            style={{ fontSize: '0.85rem' }}
            role="status"
            aria-live="polite"
          >
            <CIcon icon={isOnline ? cilWifiSignal4 : cilWifiSignalOff} size="sm" />
            <span>{isOnline ? 'Online · Clinic Sync' : 'Offline · No Network'}</span>
          </CBadge>

          <CDropdown variant="nav-item" placement="bottom-end">
            <CDropdownToggle
              caret={false}
              className="btn btn-outline-secondary d-inline-flex align-items-center gap-2 px-3 py-2"
              style={{ minHeight: 42 }}
            >
              {colorMode === 'dark' ? (
                <CIcon icon={cilMoon} size="md" />
              ) : colorMode === 'auto' ? (
                <CIcon icon={cilContrast} size="md" />
              ) : (
                <CIcon icon={cilSun} size="md" />
              )}
              <span className="d-none d-sm-inline fw-medium">
                {colorMode === 'dark' ? 'Dark' : colorMode === 'auto' ? 'Auto' : 'Light'}
              </span>
            </CDropdownToggle>
            <CDropdownMenu>
              <CDropdownItem
                active={colorMode === 'light'}
                className="d-flex align-items-center"
                as="button"
                type="button"
                onClick={() => setColorMode('light')}
              >
                <CIcon className="me-2" icon={cilSun} size="lg" /> Light Mode
              </CDropdownItem>
              <CDropdownItem
                active={colorMode === 'dark'}
                className="d-flex align-items-center"
                as="button"
                type="button"
                onClick={() => setColorMode('dark')}
              >
                <CIcon className="me-2" icon={cilMoon} size="lg" /> Dark Mode
              </CDropdownItem>
              <CDropdownItem
                active={colorMode === 'auto'}
                className="d-flex align-items-center"
                as="button"
                type="button"
                onClick={() => setColorMode('auto')}
              >
                <CIcon className="me-2" icon={cilContrast} size="lg" /> System Auto
              </CDropdownItem>
            </CDropdownMenu>
          </CDropdown>
        </CHeaderNav>
      </CContainer>
      <CContainer className="px-3 px-md-4" fluid>
        <AppBreadcrumb />
      </CContainer>
    </CHeader>
  )
}

export default AppHeader
