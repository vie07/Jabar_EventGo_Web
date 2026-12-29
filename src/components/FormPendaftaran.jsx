import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { validasiPendaftaran, eventSudahLewat } from "../utils/tiket";

const API_URL = import.meta.env.VITE_API_URL;

function ambilUser() {
  try {
    return JSON.parse(localStorage.getItem("user")) || {};
  } catch {
    return {};
  }
}

function FormPendaftaran({ event, sisaKuota, onPerbaruiKuota }) {
  const user = ambilUser();
  const [form, setForm] = useState({
    nama: user.name || "",
    email: user.email || "",
    noHp: "",
    instansi: "",
    setuju: false,
  });
  const [errors, setErrors] = useState({});
  const [pesan, setPesan] = useState(null);
  const [tiket, setTiket] = useState(null);
  const [mengirim, setMengirim] = useState(false);

  const bolehDaftar = Boolean(user.email) && user.role === "peserta";
  const [memeriksa, setMemeriksa] = useState(bolehDaftar);

  // Saat halaman dibuka: cek apakah akun ini sudah terdaftar
  useEffect(() => {
    if (!bolehDaftar) return;
    fetch(`${API_URL}/events/${event.id}/pendaftaran`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    })
      .then((res) => (res.ok ? res.json() : { tiket: null }))
      .then((data) => setTiket(data.tiket))
      .catch(() => {})
      .finally(() => setMemeriksa(false));
  }, [event.id, bolehDaftar]);

  const kuotaHabis = sisaKuota <= 0;
  const sudahLewat = eventSudahLewat(event);

  const ubah = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const kirim = async (e) => {
    e.preventDefault();
    setPesan(null);

    // 1. Validasi form di browser
    const err = validasiPendaftaran(form);
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    // 2. Kirim ke backend. Kuota, pendaftaran ganda, dan tanggal dicek di sana
    setMengirim(true);
    try {
      const res = await fetch(`${API_URL}/events/${event.id}/pendaftaran`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          nama: form.nama,
          email: form.email,
          noHp: form.noHp,
          instansi: form.instansi,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        setTiket(data.tiket);
        setPesan({ tipe: "success", teks: data.message });
        onPerbaruiKuota();
      } else if (res.status === 401) {
        setPesan({
          tipe: "warning",
          teks: "Sesi login habis, silakan login lagi",
        });
      } else if (res.status >= 500) {
        setPesan({ tipe: "danger", teks: "Server bermasalah, coba lagi nanti" });
      } else {
        // Pesan validasi dari backend berbentuk array
        const teks = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message;
        setPesan({ tipe: res.status === 409 ? "warning" : "danger", teks });
        if (res.status === 409) onPerbaruiKuota();
      }
    } catch {
      setPesan({
        tipe: "danger",
        teks: "Gagal terhubung ke server, coba lagi",
      });
    }
    setMengirim(false);
  };

  // Tamu (belum login) hanya boleh melihat event, tidak boleh mendaftar
  if (!bolehDaftar) {
    return (
      <section className="form-daftar" aria-labelledby="judul-daftar">
        <h2 id="judul-daftar">Daftar Event</h2>
        <div className="alert alert-warning" role="status">
          Kamu perlu masuk terlebih dahulu untuk mendaftar event ini.
        </div>
        <Link
          to="/login"
          className="btn btn-primary w-100"
          onClick={() =>
            sessionStorage.setItem("redirectSetelahLogin", `/event/${event.id}`)
          }
        >
          Masuk / Daftar Akun
        </Link>
      </section>
    );
  }

  if (memeriksa) {
    return (
      <section className="form-daftar" aria-labelledby="judul-daftar">
        <h2 id="judul-daftar">Daftar Event</h2>
        <p role="status">Memeriksa pendaftaran...</p>
      </section>
    );
  }

  // Sudah terdaftar: tampilkan data pendaftaran, bukan form
  if (tiket) {
    return (
      <section className="form-daftar" aria-labelledby="judul-daftar">
        <h2 id="judul-daftar">Pendaftaran Kamu</h2>

        <div className={`alert alert-${pesan?.tipe || "success"}`} role="status">
          {pesan?.teks || "Kamu sudah terdaftar di event ini"}
        </div>

        <dl className="detail-info mb-3">
          <div>
            <dt>Kode tiket</dt>
            <dd>
              <strong>{tiket.kode}</strong>
            </dd>
          </div>
          <div>
            <dt>Nama</dt>
            <dd>{tiket.nama}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{tiket.email}</dd>
          </div>
          <div>
            <dt>Nomor HP</dt>
            <dd>{tiket.noHp}</dd>
          </div>
          {tiket.instansi && (
            <div>
              <dt>Instansi</dt>
              <dd>{tiket.instansi}</dd>
            </div>
          )}
        </dl>

        <Link to="/tiket-saya" className="btn btn-primary w-100">
          Lihat Tiket
        </Link>
      </section>
    );
  }

  return (
    <section className="form-daftar" aria-labelledby="judul-daftar">
      <h2 id="judul-daftar">Daftar Event</h2>

      {(sudahLewat || kuotaHabis) && !pesan && (
        <div className="alert alert-danger" role="alert">
          {sudahLewat
            ? "Event sudah lewat, pendaftaran ditutup"
            : "Kuota event sudah penuh"}
        </div>
      )}

      {pesan && (
        <div className={`alert alert-${pesan.tipe}`} role="alert">
          {pesan.teks}
        </div>
      )}

      <form onSubmit={kirim} noValidate>
        <div className="mb-3">
          <label htmlFor="nama" className="form-label">
            Nama lengkap <span aria-hidden="true">*</span>
          </label>
          <input
            id="nama"
            name="nama"
            type="text"
            className={`form-control ${errors.nama ? "is-invalid" : ""}`}
            value={form.nama}
            onChange={ubah}
            autoComplete="name"
            aria-required="true"
            aria-invalid={Boolean(errors.nama)}
            aria-describedby={errors.nama ? "err-nama" : undefined}
          />
          {errors.nama && (
            <div id="err-nama" className="invalid-feedback">
              {errors.nama}
            </div>
          )}
        </div>

        <div className="mb-3">
          <label htmlFor="email" className="form-label">
            Email <span aria-hidden="true">*</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            className={`form-control ${errors.email ? "is-invalid" : ""}`}
            value={form.email}
            onChange={ubah}
            autoComplete="email"
            aria-required="true"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "err-email" : undefined}
          />
          {errors.email && (
            <div id="err-email" className="invalid-feedback">
              {errors.email}
            </div>
          )}
        </div>

        <div className="mb-3">
          <label htmlFor="noHp" className="form-label">
            Nomor HP <span aria-hidden="true">*</span>
          </label>
          <input
            id="noHp"
            name="noHp"
            type="tel"
            inputMode="numeric"
            placeholder="08xxxxxxxxxx"
            className={`form-control ${errors.noHp ? "is-invalid" : ""}`}
            value={form.noHp}
            onChange={ubah}
            autoComplete="tel"
            aria-required="true"
            aria-invalid={Boolean(errors.noHp)}
            aria-describedby={errors.noHp ? "err-noHp" : "bantuan-noHp"}
          />
          <div id="bantuan-noHp" className="form-text">
            Hanya angka, 10–13 digit, diawali 08.
          </div>
          {errors.noHp && (
            <div id="err-noHp" className="invalid-feedback">
              {errors.noHp}
            </div>
          )}
        </div>

        <div className="mb-3">
          <label htmlFor="instansi" className="form-label">
            Asal instansi / komunitas <span className="text-muted">(opsional)</span>
          </label>
          <input
            id="instansi"
            name="instansi"
            type="text"
            className="form-control"
            value={form.instansi}
            onChange={ubah}
            autoComplete="organization"
          />
        </div>

        <div className="form-check mb-3">
          <input
            id="setuju"
            name="setuju"
            type="checkbox"
            className={`form-check-input ${errors.setuju ? "is-invalid" : ""}`}
            checked={form.setuju}
            onChange={ubah}
            aria-required="true"
            aria-invalid={Boolean(errors.setuju)}
            aria-describedby={errors.setuju ? "err-setuju" : undefined}
          />
          <label htmlFor="setuju" className="form-check-label">
            Saya menyetujui data saya digunakan untuk keperluan pendaftaran event
            ini. <span aria-hidden="true">*</span>
          </label>
          {errors.setuju && (
            <div id="err-setuju" className="invalid-feedback d-block">
              {errors.setuju}
            </div>
          )}
        </div>

        <button
          type="submit"
          className="btn btn-primary w-100"
          disabled={kuotaHabis || sudahLewat || mengirim}
        >
          {mengirim ? "Mendaftar..." : "Daftar Sekarang"}
        </button>
      </form>
    </section>
  );
}

export default FormPendaftaran;