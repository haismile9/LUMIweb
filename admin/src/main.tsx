import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import { store, persistor } from './store/store';
import App from './App';
import 'antd/dist/reset.css';
import './index.css';

// Global fetch interceptor for 401 handling
const originalFetch = window.fetch;
window.fetch = async (...args) => {
  const response = await originalFetch(...args);
  
  // Handle 401 Unauthorized
  if (response.status === 401) {
    // Clear persisted auth state
    try {
      const persistRoot = localStorage.getItem('persist:root');
      if (persistRoot) {
        const parsed = JSON.parse(persistRoot);
        const authState = JSON.parse(parsed.auth);
        authState.accessToken = null;
        authState.refreshToken = null;
        authState.user = null;
        authState.expiresIn = null;
        parsed.auth = JSON.stringify(authState);
        localStorage.setItem('persist:root', JSON.stringify(parsed));
      }
    } catch (error) {
      console.error('Error clearing auth:', error);
    }
    
    // Redirect to login
    if (!window.location.pathname.includes('/login')) {
      window.location.href = '/login';
    }
  }
  
  return response;
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <ConfigProvider
          locale={viVN}
          theme={{
            token: {
              colorPrimary: '#2563eb',
              borderRadius: 6,
            },
          }}
        >
          <BrowserRouter
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true,
            }}
          >
            <App />
            <Toaster position="top-right" />
          </BrowserRouter>
        </ConfigProvider>
      </PersistGate>
    </Provider>
  </StrictMode>,
);
