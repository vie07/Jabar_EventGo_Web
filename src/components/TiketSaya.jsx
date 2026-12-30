import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import EmptyState from "./EmptyState";
import ModalTiket from "./ModalTiket";
import Loading from "./Loading";
import ErrorMessage from "./ErrorMessage";
import { apiTiket } from "../utils/tiket";
import { formatTanggal } from "../utils/format";
import RekomendasiTiket from "./RekomendasiTiket";
import "../styles/tiket.css";

function TiketSaya() {
  const [tiketSaya, setTiketSaya] = useState([]);
  const [terpilih, setTerpilih] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Mengambil tiket milik akun yang login dari backend
  async function muatTiket() {
    setLoading(true);
    setError("");
    try {
      const data = await apiTiket("/saya");
      // Data event digabung ke tiket supaya mudah ditampilkan
      setTiketSaya(
        data.map(({ event, ...t }) => ({
          ...event,
          ...t,
          eventNama: event.nama,
        }))
      );
    } catch {
      setError("Gagal memuat tiket");
    }
    setLoading(false);
  }

  useEffect(() => {
    muatTiket();
  }, []);

  async function ubahTiket(kode, isian) {
    try {
      const data = await apiTiket(`/${kode}`, "PATCH", isian);
      setTiketSaya((lama) =>
        lama.map((t) => (t.kode === kode ? { ...t, ...isian } : t))
      );
      setTerpilih(null);
      alert(data.message);
    } catch (e) {
      alert(e.message);
    }
  }

  async function batalkanTiket(kode) {
    if (!window.confirm("Apakah kamu yakin ingin membatalkan tiket ini?")) return;
    try {
      const data = await apiTiket(`/${kode}`, "DELETE");
      setTiketSaya((lama) => lama.filter((t) => t.kode !== kode));
      setTerpilih(null);
      alert(data.message);
    } catch (e) {
      alert(e.message);
    }
  }

  if (loading) return <Loading pesan="Memuat tiket..." />;
  if (error) return <ErrorMessage pesan={error} onCobaLagi={muatTiket} />;

  return (
    <main className="container py-4 tiket-saya">
      <h1 className="judul-tiket">Tiket Saya</h1>

      {tiketSaya.length === 0 ? (
        <div className="tiket-kosong text-center">
          <div className="ikon-tiket-kosong">🎟️</div>
          <EmptyState pesan="Kamu belum punya tiket" />
          <p>
            Kamu belum melakukan pendaftaran event. Yuk, temukan event menarik
            di Jawa Barat dan daftarkan dirimu sekarang!
          </p>
          <Link to="/" className="btn btn-primary">
            Cari Event
          </Link>
        </div>
      ) : (
        <section>
          <p className="text-muted">
            Berikut daftar tiket event yang sudah kamu daftarkan.
          </p>

          <ul className="list-unstyled tiket-daftar">
            {tiketSaya.map((t) => (
              <li key={t.kode}>
                <button
                  type="button"
                  className="tiket-kartu"
                  onClick={() => setTerpilih(t)}
                  aria-label={`Lihat detail tiket ${t.eventNama}`}
                >
                  <span className="tiket-info">
                    <span className="tiket-nama">{t.eventNama}</span>
                    <span className="tiket-meta">
                      {formatTanggal(t.tanggal)} · {t.kota}
                    </span>
                    <span className="tiket-kode">{t.kode}</span>
                  </span>

                  <span
                    className={`badge ${t.statusCheckIn ? "text-bg-success" : "text-bg-primary"
                      }`}
                  >
                    {t.statusCheckIn ? "Sudah check-in" : "Aktif"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <RekomendasiTiket />
        </section>
      )}

      {terpilih && (
        <ModalTiket
          tiket={terpilih}
          onTutup={() => setTerpilih(null)}
          onBatalkan={batalkanTiket}
          onUbah={ubahTiket}
        />
      )}
    </main>
  );
}

export default TiketSaya;