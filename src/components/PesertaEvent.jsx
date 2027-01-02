import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Loading from "./Loading";
import ErrorMessage from "./ErrorMessage";
import EmptyState from "./EmptyState";
import { formatTanggal } from "../utils/format";
import "../styles/kelola.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:3000";

// Fungsi untuk mengakses API backend
async function api(path, options = {}) {
  const res = await fetch(API + path, {
    ...options,
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
      "Content-Type": "application/json",
    },
  });

  const data = await res.json();

  if (!res.ok) {
    const pesan = Array.isArray(data.message)
      ? data.message.join(" ")
      : data.message;

    throw new Error(pesan || "Permintaan gagal");
  }

  return data;
}

// Mengambil data dari backend
function useData(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [versi, setVersi] = useState(0);

  function muatUlang() {
    setError("");
    setData(null);
    setVersi((v) => v + 1);
  }

  useEffect(() => {
    let aktif = true;

    api(path)
      .then((hasil) => {
        if (aktif) setData(hasil);
      })
      .catch((err) => {
        if (aktif) setError(err.message);
      });

    return () => {
      aktif = false;
    };
  }, [path, versi]);

  return { data, error, muatUlang };
}

// Halaman utama peserta
export default function PesertaEvent() {
  const [params, setParams] = useSearchParams();
  const id = params.get("event") || "";

  const {
  data: dashboard,
  error,
  muatUlang,
} = useData("/events/mine/dashboard");

const events = dashboard?.events ?? [];

const event = events.find((e) => String(e.id) === id);

  return (
    <div className="container py-4 kelola-event">
      <Link to="/kelola-event" className="link-kembali-kelola">
        ← Kembali
      </Link>

      <h1 className="judul-kelola mb-3">
        Peserta & Check-in
      </h1>

      {error && (
        <ErrorMessage pesan={error} onCobaLagi={muatUlang} />
      )}

      {!dashboard && !error && (
        <Loading pesan="Memuat event..." />
      )}

      {dashboard && (
        <>
          <label
            htmlFor="pilih-event"
            className="form-label fw-bold"
          >
            Pilih event
          </label>

          <select
            id="pilih-event"
            className="form-select mb-3"
            value={id}
            onChange={(e) =>
              setParams(
                e.target.value ? { event: e.target.value } : {}
              )
            }
          >
            <option value="">-- Pilih event --</option>

            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nama}
              </option>
            ))}
          </select>

          {id && !event && <p>Event tidak ditemukan.</p>}

          {event && (
            <DaftarPeserta key={event.id} event={event} />
          )}
        </>
      )}
    </div>
  );
}

// Komponen daftar peserta dan check-in
function DaftarPeserta({ event }) {
  const path = `/peserta/${event.id}`;

  const {
    data: peserta,
    error,
    muatUlang,
  } = useData(path);

  const [kode, setKode] = useState("");
  const [pesan, setPesan] = useState(null);
  const [proses, setProses] = useState(false);

  // Proses check-in peserta
  async function handleCheckIn(e) {
    e.preventDefault();

    if (proses || !kode.trim()) return;

    setProses(true);
    setPesan(null);

    try {
      const hasil = await api(path + "/check-in", {
        method: "POST",
        body: JSON.stringify({
          kode: kode.trim().toUpperCase(),
        }),
      });

      setPesan({
        jenis: "success",
        teks: hasil.message,
      });

      setKode("");
      muatUlang();
    } catch (err) {
      setPesan({
        jenis: "danger",
        teks: err.message,
      });
    } finally {
      setProses(false);
    }
  }

  return (
    <>
      <p className="teks-redup">
        {formatTanggal(event.tanggal)} · {event.venue}, {event.kota}
      </p>

      <p className="fw-bold">
        {event.terdaftar}/{event.kuota} kuota terisi
      </p>

      {pesan && (
        <div
          role="alert"
          className={`alert alert-${pesan.jenis}`}
        >
          {pesan.teks}
        </div>
      )}

      {error && (
        <ErrorMessage pesan={error} onCobaLagi={muatUlang} />
      )}

      {!peserta && !error && (
        <Loading pesan="Memuat peserta..." />
      )}

      {peserta && (
        <>
          <form
            onSubmit={handleCheckIn}
            className="card p-3 mb-4"
          >
            <label
              htmlFor="kode"
              className="form-label fw-bold"
            >
              Kode tiket peserta
            </label>

            <div className="input-group">
              <input
                id="kode"
                className="form-control"
                placeholder="Contoh EVG-001-96RAFH"
                value={kode}
                onChange={(e) => setKode(e.target.value)}
                disabled={proses}
                required
              />

              <button
                type="submit"
                className="btn btn-primary"
                disabled={proses || !kode.trim()}
              >
                {proses ? "Memproses..." : "Check-in"}
              </button>
            </div>
          </form>

          {peserta.length === 0 ? (
            <EmptyState pesan="Belum ada peserta yang mendaftar" />
          ) : (
            <div className="table-responsive">
              <table className="table table-striped align-middle">
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Nama</th>
                    <th>Email</th>
                    <th>No. HP</th>
                    <th>Kode tiket</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {peserta.map((t, i) => (
                    <tr key={t.kode}>
                      <td>{i + 1}</td>
                      <td>{t.nama}</td>
                      <td>{t.email}</td>
                      <td>{t.noHp}</td>
                      <td>{t.kode}</td>
                      <td>
                        <span
                          className={`badge ${
                            t.statusCheckIn
                              ? "text-bg-success"
                              : "text-bg-warning"
                          }`}
                        >
                          {t.statusCheckIn
                            ? "Sudah check-in"
                            : "Belum check-in"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}