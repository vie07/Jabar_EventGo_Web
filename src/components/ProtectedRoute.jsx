import React from 'react';
import { Navigate } from 'react-router-dom';

/**
 * @param {ReactNode} children - Halaman tujuan
 * @param {string} allowedRole - Role yang diizinkan ('peserta' or 'penyelenggara')
 */
function ProtectedRoute({ children, allowedRole }) {
  const token = localStorage.getItem('token');
  let user = null;

  try {
    user = JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    user = null;
  }

  // jika belum login atau token JWT tidak ada, redirect ke /login
  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }

  // jika role tidak sesuai hak akses halaman
  if (allowedRole && user.role !== allowedRole) {
    // Peserta diarahkan ke Beranda, Penyelenggara ke Kelola Event
    const redirectPath = user.role === 'penyelenggara' ? '/kelola-event' : '/';
    return <Navigate to={redirectPath} replace />;
  }

  // izin valid
  return children;
}

export default ProtectedRoute;