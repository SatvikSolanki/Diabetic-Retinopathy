import React from 'react'
import CIcon from '@coreui/icons-react'
import { cilCamera, cilHistory, cilLayers } from '@coreui/icons'
import { CNavItem, CNavTitle } from '@coreui/react'

const _nav = [
  {
    component: CNavTitle,
    name: 'DR Screening Workflow',
  },
  {
    component: CNavItem,
    name: 'Upload & Capture',
    to: '/screen',
    icon: <CIcon icon={cilCamera} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Screening Results',
    to: '/results',
    icon: <CIcon icon={cilLayers} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Patient History',
    to: '/history',
    icon: <CIcon icon={cilHistory} customClassName="nav-icon" />,
  },
]

export default _nav
