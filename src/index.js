import { GoogleOAuthProvider } from '@react-oauth/google';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import reportWebVitals from './reportWebVitals';

if (!sessionStorage.getItem('login_user')) {
  sessionStorage.setItem('login_user', 'false');
}
if (!sessionStorage.getItem('selected_menu')) {
  sessionStorage.setItem('selected_menu', 'Map');
  sessionStorage.setItem('selected_menu1', 'Map');
}
if (!sessionStorage.getItem('selected_menu2')) {
  sessionStorage.setItem('selected_menu2', 'City/Provinces');
}
if (!sessionStorage.getItem('selected_menu3')) {
  sessionStorage.setItem('selected_menu3', 'All');
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID}>
      <App />
    </GoogleOAuthProvider>
  </React.StrictMode>
);

reportWebVitals();