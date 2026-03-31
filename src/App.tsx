/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './hooks/useAuth';
import Landing from './pages/index';
import Setup from './pages/setup';
import SwipeDeck from './pages/swipe';
import Calendar from './pages/calendar';
import Scripts from './pages/scripts';
import Profile from './pages/profile';
import Upgrade from './pages/upgrade';
import Share from './pages/share';

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center"><div className="animate-pulse text-white font-display">Loading...</div></div>;
  if (!user) return <Navigate to="/" />;
  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="bottom-center" toastOptions={{
          style: {
            background: '#13131A',
            color: '#fff',
            border: '1px solid rgba(255,255,255,0.08)',
          }
        }} />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/setup" element={<ProtectedRoute><Setup /></ProtectedRoute>} />
          <Route path="/swipe" element={<ProtectedRoute><SwipeDeck /></ProtectedRoute>} />
          <Route path="/calendar" element={<ProtectedRoute><Calendar /></ProtectedRoute>} />
          <Route path="/scripts" element={<ProtectedRoute><Scripts /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/upgrade" element={<ProtectedRoute><Upgrade /></ProtectedRoute>} />
          <Route path="/share/:scriptId" element={<Share />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

