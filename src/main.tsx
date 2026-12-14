import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Amplify } from 'aws-amplify'

import outputs from '../amplify_outputs.json'
import { configureLocation } from './lib/location'
import './theme/global.css'
import App from './App.tsx'

Amplify.configure(outputs)
configureLocation(outputs)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)