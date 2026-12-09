import React from 'react'
import { CFooter } from '@coreui/react'

const AppFooter = () => {
  return (
    <CFooter className="px-4 py-2">
      <div className="text-body-secondary">
        <strong className="text-body">DrishtiScan</strong> · Explainable AI Diabetic Retinopathy Screening (SIH26038)
      </div>
      <div className="ms-auto text-body-secondary">
        Screening decision-support tool — confirm diagnosis with a qualified ophthalmologist.
      </div>
    </CFooter>
  )
}

export default React.memo(AppFooter)
