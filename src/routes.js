import React from 'react'

const UploadScreen = React.lazy(() => import('./views/screening/UploadScreen'))
const ResultsScreen = React.lazy(() => import('./views/results/ResultsScreen'))

export const routes = [
  { path: '/', exact: true, name: 'Clinic Home' },
  { path: '/screen', name: 'Upload & Capture', element: UploadScreen },
  { path: '/results', name: 'Screening Results', element: ResultsScreen },
]

export default routes
