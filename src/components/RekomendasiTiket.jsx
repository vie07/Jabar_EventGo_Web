import { useState } from "react";
import { Link } from "react-router-dom";
import { apiTiket } from "../utils/tiket";

function RekomendasiTiket() {
  const [daftar, setDaftar] = useState(null);
  const [memuat, setMemuat] = useState(false);
  const [error, setError] = useState("");

  async function minta() {
    setMemuat(true);
    setError("");
    try {
      const data = await apiTiket("/rekomendasi", "POST");
      setDaftar(data.rekomendasi);
    } catch (e) {
      setError(e.message);
    }
    setMemuat(false);
  }

  return (
    <div className="mt-4">
      <button type="button" className="btn btn-outline-primary" onClick={minta} disabled={memuat}>
        {memuat ? "Mencari..." : "Rekomendasi untukmu (AI)"}
      </button>

      {error && <p className="alert alert-danger mt-3">{error}</p>}
      {daftar?.length === 0 && <p className="mt-3">Belum ada event lain yang bisa disarankan.</p>}

      <ul className="list-group mt-3">
        {daftar?.map((e) => (
          <li key={e.id} className="list-group-item">
            <Link to={`/event/${e.id}`} className="fw-bold">{e.nama}</Link>
            <p className="mb-0">{e.alasan}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default RekomendasiTiket;