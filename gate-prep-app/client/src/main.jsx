import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Global Fetch Interceptor to inject JWT Token
const originalFetch = window.fetch;
window.fetch = async function (resource, config) {
  if (typeof resource === 'string' && resource.startsWith('/api/')) {
    const isAuthRoute = resource.startsWith('/api/auth/login') || 
                        resource.startsWith('/api/auth/register') || 
                        resource.startsWith('/api/auth/redeem-invite') ||
                        resource.startsWith('/api/auth/refresh');
    if (!isAuthRoute) {
      const token = localStorage.getItem('gate_access_token');
      if (token) {
        config = config || {};
        config.headers = {
          ...config.headers,
          'Authorization': `Bearer ${token}`
        };
      }
    }
  }
  return originalFetch.apply(this, [resource, config]);
};

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
