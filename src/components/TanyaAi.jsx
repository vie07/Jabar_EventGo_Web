import { useState } from "react";
import { Link } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;
const contohPertanyaan = [
  "Cocok buat pemula?",
  "Apa yang perlu dibawa?",
  "Masih ada kuota?",
];

function TanyaAi({ eventId }) {
  const [pertanyaan, setPertanyaan] = useState("");
  const [hasil, setHasil] = useState(null); // { tanya, jawab }
  const [error, setError] = useState("");
  const [menunggu, setMenunggu] = useState(false);
  const token = localStorage.getItem("token");

  const kirim = async (teks) => {
    const tanya = teks.trim();
    if (tanya === "") {
      setError("Tulis dulu pertanyaannya");
      return;
    }
    setPertanyaan(tanya);
    setError("");
    setHasil(null);
    setMenunggu(true);
    try {
      const res = await fetch(`${API_URL}/events/${eventId}/pertanyaan`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pertanyaan: tanya }),
      });
      if (res.status === 401) {
        setError("Sesi login habis, silakan login lagi");
      } else if (!res.ok) {
        setError("Tanya AI sedang tidak bisa dipakai, coba lagi nanti");
      } else {
        const data = await res.json();
        setHasil({ tanya, jawab: data.jawaban });
      }
    } catch {
      setError("Gagal terhubung ke server, coba lagi");
    }
    setMenunggu(false);
  };

  return (
    <section className="tanya-ai" aria-labelledby="judul-tanya">
      <h2 id="judul-tanya" className="detail-subjudul">
        Tanya AI tentang event ini
      </h2>

      {!token ? (
        <p className="mb-0">
          <Link to="/login">Masuk</Link> dulu untuk bertanya tentang event ini.
        </p>
      ) : (
        <>
          <div className="tanya-contoh">
            {contohPertanyaan.map((contoh) => (
              <button
                key={contoh}
                type="button"
                className="btn btn-outline-primary btn-sm"
                disabled={menunggu}
                onClick={() => kirim(contoh)}
              >
                {contoh}
              </button>
            ))}
          </div>

          <form
            className="input-group"
            onSubmit={(e) => {
              e.preventDefault();
              kirim(pertanyaan);
            }}
          >
            <input
              type="text"
              className="form-control"
              placeholder="Tulis pertanyaanmu"
              aria-label="Pertanyaan tentang event"
              maxLength="200"
              value={pertanyaan}
              onChange={(e) => setPertanyaan(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={menunggu}
            >
              Tanya
            </button>
          </form>

          <div aria-live="polite">
            {menunggu && <p className="tanya-info">Sedang menjawab...</p>}
            {error && <p className="tanya-info tanya-error">{error}</p>}
            {hasil && (
              <div className="tanya-jawaban">
                <strong>{hasil.tanya}</strong>
                <p>{hasil.jawab}</p>
                <small>
                  Jawaban dibuat AI dari data event ini dan bisa saja keliru.
                </small>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}

export default TanyaAi;