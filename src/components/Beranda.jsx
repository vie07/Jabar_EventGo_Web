import { useState, useEffect } from "react";
import KartuEvent from "./KartuEvent";
import Loading from "./Loading";
import ErrorMessage from "./ErrorMessage";
import EmptyState from "./EmptyState";
import "../styles/beranda.css";

const daftarKategori = ["Seminar", "Musik", "Olahraga", "Budaya"];
const daftarKota = [
  "Kota Bandung",
  "Kota Bogor",
  "Kota Bekasi",
  "Kabupaten Pangandaran",
];

const API_URL = import.meta.env.VITE_API_URL;

function Beranda() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cari, setCari] = useState("");
  const [kategori, setKategori] = useState("");
  const [kota, setKota] = useState("");
  const [tanggal, setTanggal] = useState("");

  const [kalimat, setKalimat] = useState("");
  const [mencari, setMencari] = useState(false);
  const [pesanAi, setPesanAi] = useState("");
  const [diluarJabar, setDiluarJabar] = useState(false);

  const muatEvent = () => {
    setLoading(true);
    setError("");
    fetch(`${API_URL}/events`)
      .then((res) => {
        if (!res.ok) throw new Error("Gagal memuat data event");
        return res.json();
      })
      .then((data) => {
        setEvents(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Gagal memuat data event");
        setLoading(false);
      });
  };

  useEffect(() => {
    muatEvent();
  }, []);

  useEffect(() => {
    setDiluarJabar(false);
  }, [cari, kategori, kota, tanggal]);

  const cariDenganAi = async (e) => {
    e.preventDefault();
    if (kalimat.trim() === "") {
      setPesanAi("Tulis dulu kalimat pencariannya");
      return;
    }
    const token = localStorage.getItem("token");
    if (!token) {
      setPesanAi("Login dulu untuk memakai pencarian AI");
      return;
    }
    setMencari(true);
    setPesanAi("");
    setDiluarJabar(false);
    try {
      const res = await fetch(`${API_URL}/ai/cari-event`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ kalimat: kalimat }),
      });
      if (res.status === 401) {
        setPesanAi("Sesi login habis, silakan login lagi");
        setMencari(false);
        return;
      }
      if (!res.ok) throw new Error("Gagal");
      const data = await res.json();
      if (data.luarJabar) {
        setDiluarJabar(true);
        setPesanAi("Jabar EventGo hanya menyediakan event di Jawa Barat");
        setMencari(false);
        return;
      }
      setCari("");
      setTanggal("");
      setKategori(data.kategori);
      setKota(data.kota);
      const pilihan = [data.kategori, data.kota].filter((p) => p !== "");
      setPesanAi(
        pilihan.length > 0
          ? `AI memilih: ${pilihan.join(" · ")}`
          : "Kategori dan kota tidak dikenali, semua event ditampilkan",
      );
    } catch {
      setPesanAi("Pencarian AI gagal, gunakan filter manual");
    }
    setMencari(false);
  };

  const hasil = events.filter((event) => {
    const cocokNama = event.nama.toLowerCase().includes(cari.toLowerCase());
    const cocokKategori = kategori === "" || event.kategori === kategori;
    const cocokKota = kota === "" || event.kota === kota;
    const cocokTanggal = tanggal === "" || event.tanggal === tanggal;
    return (
      !diluarJabar && cocokNama && cocokKategori && cocokKota && cocokTanggal
    );
  });

  return (
    <main className="container py-4">
      <h1>Temukan Event di Jawa Barat</h1>

      <form className="input-group mb-2" onSubmit={cariDenganAi}>
        <input
          type="text"
          className="form-control"
          placeholder="Contoh: konser musik di Bandung"
          aria-label="Cari event pakai kalimat"
          maxLength="200"
          value={kalimat}
          onChange={(e) => setKalimat(e.target.value)}
        />
        <button type="submit" className="btn btn-primary" disabled={mencari}>
          {mencari ? "Mencari..." : "Cari dengan AI"}
        </button>
      </form>
      {pesanAi && <p className="text-muted">{pesanAi}</p>}

      <div className="filter">
        <input
          id="cari"
          type="text"
          className="form-control form-control-lg"
          placeholder="Cari nama event..."
          aria-label="Cari nama event"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
        />

        <select
          id="kategori"
          className="form-select form-select-lg"
          aria-label="Filter kategori"
          value={kategori}
          onChange={(e) => setKategori(e.target.value)}
        >
          <option value="">Semua kategori</option>
          {daftarKategori.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>

        <select
          id="kota"
          className="form-select form-select-lg"
          aria-label="Filter kota"
          value={kota}
          onChange={(e) => setKota(e.target.value)}
        >
          <option value="">Semua kota</option>
          {daftarKota.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>

        <input
          id="tanggal"
          type="date"
          className="form-control form-control-lg"
          aria-label="Filter tanggal"
          value={tanggal}
          onChange={(e) => setTanggal(e.target.value)}
        />
      </div>

      {loading && <Loading pesan="Memuat event..." />}
      {error && <ErrorMessage pesan={error} onCobaLagi={muatEvent} />}
      {!loading && !error && hasil.length === 0 && (
        <EmptyState pesan="Event tidak ditemukan" />
      )}

      <section className="grid-event">
        {hasil.map((event) => (
          <KartuEvent key={event.id} event={event} />
        ))}
      </section>
    </main>
  );
}

export default Beranda;
