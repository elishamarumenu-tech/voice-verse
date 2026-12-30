import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import HomePage from './pages/HomePage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import VoiceAssistantPage from './pages/VoiceAssistantPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import ControlPage from './pages/ControlPage.jsx';
import DisplayPage from './pages/DisplayPage.jsx';
import RemotePage from './pages/RemotePage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<AuthPage defaultMode="login" />} />
        <Route path="/register" element={<AuthPage defaultMode="register" />} />
        <Route path="/forgot-password" element={<AuthPage defaultMode="forgot" />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/voice" element={<VoiceAssistantPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/control" element={<ControlPage />} />
        <Route path="/display" element={<DisplayPage />} />
        <Route path="/remote" element={<RemotePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
