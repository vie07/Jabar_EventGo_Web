import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/profil.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function Profil() {
  const navigate = useNavigate();

  const [user, setUser] = useState({ name: '', email: '', role: '' });
  const [formData, setFormData] = useState({ name: '', email: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Ambil data user aktif dari backend -> GET /auth/profile
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    // Tampilkan data sementara dari localStorage agar tidak kosong saat memuat
    const cachedUser = JSON.parse(localStorage.getItem('user') || 'null');
    if (cachedUser) {
      setUser(cachedUser);
      setFormData({
        name: cachedUser.name || '',
        email: cachedUser.email || ''
      });
    }

    const fetchProfile = async () => {
      try {
        const res = await fetch(`${API_URL}/auth/profile`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (res.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          navigate('/login');
          return;
        }

        if (!res.ok) {
          throw new Error('Gagal memuat profil');
        }

        const data = await res.json();
        setUser(data);
        setFormData({
          name: data.name || '',
          email: data.email || ''
        });
        localStorage.setItem('user', JSON.stringify(data));
      } catch {
        setError('Gagal memuat data profil dari server.');
      }
    };

    fetchProfile();
  }, [navigate]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Submit Form Edit Profil -> PATCH /auth/profile
  const handleUpdate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validasi Nama min 3 huruf
    if (formData.name.trim().length < 3) {
      setError('Nama lengkap minimal 3 huruf!');
      return;
    }

    // Validasi format email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      setError('Format email tidak valid!');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim()
        })
      });

      if (res.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        setError(
          Array.isArray(data.message)
            ? data.message[0]
            : data.message || 'Gagal memperbarui profil!'
        );
        return;
      }

      const updatedUser = data.user || data;
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      setFormData({
        name: updatedUser.name || '',
        email: updatedUser.email || ''
      });
      setSuccess(data.message || 'Profil berhasil diperbarui!');
    } catch {
      setError('Gagal terhubung ke server. Pastikan backend sedang berjalan.');
    } finally {
      setLoading(false);
    }
  };

  // Tombol Logout -> hapus sesi user & token, redirect ke /login
  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    navigate('/login');
  };

  // Inisial avatar
  const initial = user.name ? user.name.charAt(0).toUpperCase() : 'U';

  return (
    <div className="profile-page-wrapper">
      <div className="profile-card">
        {/* Header Profil */}
        <div className="text-center mb-4">
          <div className="profile-avatar-circle shadow-sm">{initial}</div>
          <h3 className="fw-bold mb-1" style={{ color: '#1B3B6F' }}>
            {user.name || 'Pengguna'}
          </h3>
          <p className="text-muted small mb-2">{user.email}</p>
          <span className={`profile-header-badge ${user.role || 'peserta'}`}>
            Peran: {user.role || 'Peserta'}
          </span>
        </div>

        {/* Ringkasan Akun */}
        <div className="profile-info-box">
          <div className="row g-3">
            <div className="col-12 col-md-4">
              <span className="profile-info-label">Peran Akun</span>
              <div className="profile-info-value text-capitalize">
                {user.role || 'Peserta'}
              </div>
            </div>
            <div className="col-12 col-md-4">
              <span className="profile-info-label">Nama Terdaftar</span>
              <div className="profile-info-value text-truncate">{user.name}</div>
            </div>
            <div className="col-12 col-md-4">
              <span className="profile-info-label">Email Terdaftar</span>
              <div className="profile-info-value text-truncate">
                {user.email}
              </div>
            </div>
          </div>
        </div>

        {/* Notifikasi Alert */}
        {error && (
          <div
            className="alert alert-danger py-2 mb-3"
            style={{ fontSize: '0.875rem' }}
          >
            {error}
          </div>
        )}
        {success && (
          <div
            className="alert alert-success py-2 mb-3"
            style={{ fontSize: '0.875rem' }}
          >
            {success}
          </div>
        )}

        {/* Form Edit Profil */}
        <form onSubmit={handleUpdate}>
          <h5
            className="fw-bold mb-3"
            style={{ color: '#1E293B', fontSize: '1.1rem' }}
          >
            Edit Data Diri
          </h5>

          <div className="mb-3">
            <label className="form-label-custom">Nama Lengkap</label>
            <input
              type="text"
              name="name"
              className="form-control-custom"
              value={formData.name}
              onChange={handleChange}
              placeholder="Masukkan nama lengkap (min. 3 huruf)"
              required
            />
          </div>

          <div className="mb-4">
            <label className="form-label-custom">Alamat Email</label>
            <input
              type="email"
              name="email"
              className="form-control-custom"
              value={formData.email}
              onChange={handleChange}
              placeholder="nama@email.com"
              required
            />
          </div>

          <div className="d-flex flex-column gap-2">
            <button
              type="submit"
              className="btn-teal-primary w-100"
              disabled={loading}
            >
              {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-logout-custom w-100"
            >
              Keluar (Logout)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Profil;