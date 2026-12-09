import React from 'react'
import { useSelector, useDispatch } from 'react-redux'
import {
  CCloseButton,
  CSidebar,
  CSidebarBrand,
  CSidebarFooter,
  CSidebarHeader,
  CSidebarToggler,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'

import { AppSidebarNav } from './AppSidebarNav'
import { eye } from 'src/assets/icons/eye'
import navigation from '../_nav'

const AppSidebar = () => {
  const dispatch = useDispatch()
  const unfoldable = useSelector((state) => state.sidebarUnfoldable)
  const sidebarShow = useSelector((state) => state.sidebarShow)

  return (
    <CSidebar
      className="border-end"
      colorScheme="dark"
      position="fixed"
      unfoldable={unfoldable}
      visible={sidebarShow}
      onVisibleChange={(visible) => {
        dispatch({ type: 'set', sidebarShow: visible })
      }}
    >
      <CSidebarHeader className="border-bottom px-3">
        <CSidebarBrand to="/screen" className="text-decoration-none d-flex align-items-center gap-2">
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-2"
            style={{
              width: 36,
              height: 36,
              backgroundColor: '#0f6b6e',
              color: '#ffffff',
              flexShrink: 0,
            }}
          >
            <CIcon icon={eye} height={22} />
          </span>
          <span className="sidebar-brand-full d-flex flex-column lh-sm text-white">
            <span className="fw-bold fs-6">DrishtiScan</span>
            <small style={{ fontSize: '0.72rem', opacity: 0.78 }}>
              DR Screening · SIH26038
            </small>
          </span>
        </CSidebarBrand>
        <CCloseButton
          className="d-lg-none"
          dark
          aria-label="Close navigation menu"
          onClick={() => dispatch({ type: 'set', sidebarShow: false })}
        />
      </CSidebarHeader>
      <AppSidebarNav items={navigation} />
      <CSidebarFooter className="border-top d-none d-lg-flex">
        <CSidebarToggler
          aria-label="Toggle compact sidebar"
          onClick={() => dispatch({ type: 'set', sidebarUnfoldable: !unfoldable })}
        />
      </CSidebarFooter>
    </CSidebar>
  )
}

export default React.memo(AppSidebar)
