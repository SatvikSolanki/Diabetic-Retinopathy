import React, { Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { CContainer, CSpinner } from '@coreui/react'

import { routes } from '../routes'

const AppContent = () => {
  return (
    <CContainer className="px-3 px-md-4 pb-4" lg>
      <Suspense
        fallback={
          <div className="py-5 text-center">
            <CSpinner color="primary" />
            <p className="mt-2 text-body-secondary">Loading clinical view...</p>
          </div>
        }
      >
        <Routes>
          {routes.map((route, idx) => {
            return (
              route.element && (
                <Route
                  key={idx}
                  path={route.path}
                  exact={route.exact}
                  name={route.name}
                  element={<route.element />}
                />
              )
            )
          })}
          <Route path="/" element={<Navigate to="/screen" replace />} />
          <Route path="*" element={<Navigate to="/screen" replace />} />
        </Routes>
      </Suspense>
    </CContainer>
  )
}

export default React.memo(AppContent)
