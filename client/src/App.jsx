import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import ControlPage from './pages/ControlPage.jsx';
import DisplayPage from './pages/DisplayPage.jsx';
import RemotePage from './pages/RemotePage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/control" element={<ControlPage />} />
      <Route path="/display" element={<DisplayPage />} />
      <Route path="/remote" element={<RemotePage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
