import { useState } from "react";

function FormUbahTiket({ tiket, onSimpan }) {
  const [buka, setBuka] = useState(false);
  const [noHp, setNoHp] = useState(tiket.noHp || "");
  const [instansi, setInstansi] = useState(tiket.instansi || "");

  return (
    <>
      <button
        type="button"
        className="btn btn-outline-primary btn-sm position-absolute top-0 end-0 m-3"
        onClick={() => setBuka(!buka)}
        aria-label="Ubah data tiket"
        aria-expanded={buka}
        title="Ubah data tiket"
      >
        ✏️
      </button>

      {buka && (
        <div className="text-start border rounded p-3 mt-3">
          <label htmlFor="ubah-hp" className="form-label">Nomor HP</label>
          <input id="ubah-hp" className="form-control mb-2" value={noHp}
            onChange={(e) => setNoHp(e.target.value)} />

          <label htmlFor="ubah-instansi" className="form-label">Instansi / komunitas</label>
          <input id="ubah-instansi" className="form-control mb-3" value={instansi}
            onChange={(e) => setInstansi(e.target.value)} />

          <button type="button" className="btn btn-primary w-100"
            onClick={() => onSimpan(tiket.kode, { noHp, instansi })}>
            Simpan Perubahan
          </button>
        </div>
      )}
    </>
  );
}

export default FormUbahTiket;