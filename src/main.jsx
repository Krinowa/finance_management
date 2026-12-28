import { StrictMode } from 'react'
import { ConfigProvider } from 'antd'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ConfigProvider theme={{ token: { colorPrimary: '#235d43', colorText: '#203529', borderRadius: 9, fontFamily: '"Aptos", "Segoe UI", system-ui, sans-serif' } }}>
      <App />
    </ConfigProvider>
  </StrictMode>,
)
