// Utilitas Kelola Event (Anggota E) — terhubung ke backend NestJS.
// Fungsi peserta/check-in di bawah tetap dipertahankan untuk anggota lain.
import { ambilSemuaTiket, KUNCI_TIKET } from "./tiket";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "");
export const POSTER_BAWAAN = "/images/desain.jpg";
export const kategoriList = ["Seminar", "Musik", "Olahraga", "Budaya"];
export const kotaList = [
  "Kota Bandung",
  "Kota Bogor",
  "Kota Bekasi",
  "Kabupaten Pangandaran",
];
export const JALUR_PESERTA = "/peserta";

export function ambilUser() {
  try {
    return JSON.parse(localStorage.getItem("user")) || null;
  } catch {
    return null;
  }
}

async function requestAPI(endpoint, options = {}) {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Sesi login tidak ditemukan. Silakan login kembali.");

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(data?.message)
      ? data.message.join(", ")
      : data?.message;
    throw new Error(message || `Permintaan gagal (${response.status})`);
  }
  return data;
}

// Backend sudah memfilter event berdasarkan ownerId pengguna yang login.
export async function muatDashboardEvent() {
  return requestAPI("/events/mine/dashboard");
}

export async function muatSemuaEvent() {
  const dashboard = await muatDashboardEvent();
  return dashboard.events || [];
}

// Tetap diekspor untuk kompatibilitas komponen lain; tidak perlu filter email.
export function milikPenyelenggara(event) {
  return Boolean(event?.id);
}

export function hitungTerisi(event) {
  return Number(event?.terdaftar || 0);
}

export async function unggahPoster(file) {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Sesi login tidak ditemukan. Silakan login kembali.");
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(`${API_URL}/events/upload-poster`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
    throw new Error(message || `Upload poster gagal (${response.status})`);
  }
  return `${API_URL}${data.poster}`;
}

export async function simpanEvent(data, eventLama = null) {
  const payload = {
    nama: String(data.nama || "").trim(),
    deskripsi: String(data.deskripsi || "").trim(),
    kategori: data.kategori,
    tanggal: data.tanggal,
    jamMulai: data.jamMulai,
    jamSelesai: data.jamSelesai,
    kota: data.kota,
    venue: String(data.venue || "").trim(),
    alamat: String(data.alamat || "").trim(),
    kuota: Number(data.kuota),
    poster: data.poster || "",
  };

  if (eventLama?.id !== undefined && eventLama?.id !== null) {
    return requestAPI(`/events/${eventLama.id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  }

  return requestAPI("/events", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function hapusEvent(id) {
  return requestAPI(`/events/${id}`, { method: "DELETE" });
}

// Daftar peserta satu event = peserta bawaan (public/data/pesertaBawaan.json,
// sebanyak event.terdaftar) + tiket yang dibuat lewat aplikasi (localStorage).
// Jumlahnya selalu sama dengan kuota terisi di kartu (hitungTerisi).
export async function muatPesertaEvent(event) {
  let bawaan = [];

  if ((event.terdaftar || 0) > 0) {
    const res = await fetch("/data/pesertaBawaan.json");

    if (!res.ok) {
      throw new Error("Gagal memuat data peserta");
    }

    const semua = await res.json();

    bawaan = semua
      .filter((p) => p.eventId === event.id)
      .slice(0, event.terdaftar);
  }

  // Ambil status check-in peserta bawaan
  let statusTersimpan = {};

  try {
    statusTersimpan = JSON.parse(
      localStorage.getItem("statusCheckInPeserta") || "{}"
    );
  } catch {
    statusTersimpan = {};
  }

  bawaan = bawaan.map((p) => ({
    ...p,
    statusCheckIn: Boolean(
      statusTersimpan[p.kode] || p.statusCheckIn
    ),
  }));

  // Ambil peserta hasil pendaftaran aplikasi
  const baru = ambilSemuaTiket().filter(
    (t) => String(t.eventId) === String(event.id)
  );

  return [...bawaan, ...baru];
}

// Key untuk menyimpan status check-in peserta bawaan
const KUNCI_CHECKIN_BAWAAN = "statusCheckInPeserta";

// Memproses check-in berdasarkan event dan kode tiket
export async function prosesCheckIn(eventId, kode) {
  const kodeBersih = String(kode).trim().toUpperCase();

  // Validasi format kode tiket
  if (!/^EVG-\d{3}-[A-Z0-9]{6}$/.test(kodeBersih)) {
    return {
      berhasil: false,
      pesan: "Format kode tiket tidak valid. Contoh: EVG-001-96RAFH",
    };
  }

  // Periksa tiket hasil pendaftaran dari localStorage
  const semuaTiket = ambilSemuaTiket();

  const indeksTiket = semuaTiket.findIndex(
    (t) =>
      String(t.kode).toUpperCase() === kodeBersih &&
      String(t.eventId) === String(eventId)
  );

  if (indeksTiket !== -1) {
    if (semuaTiket[indeksTiket].statusCheckIn) {
      return {
        berhasil: false,
        pesan: "Tiket sudah digunakan",
      };
    }

    semuaTiket[indeksTiket] = {
      ...semuaTiket[indeksTiket],
      statusCheckIn: true,
    };

    localStorage.setItem(KUNCI_TIKET, JSON.stringify(semuaTiket));

    return {
      berhasil: true,
      pesan: "Check-in berhasil",
    };
  }

  // Periksa peserta bawaan dari JSON
  const response = await fetch("/data/pesertaBawaan.json");

  if (!response.ok) {
    throw new Error("Gagal memuat data peserta");
  }

  const pesertaBawaan = await response.json();

  const peserta = pesertaBawaan.find(
    (p) =>
      String(p.kode).toUpperCase() === kodeBersih &&
      String(p.eventId) === String(eventId)
  );

  if (!peserta) {
    return {
      berhasil: false,
      pesan: "Kode tiket tidak ditemukan",
    };
  }

  // Ambil status check-in peserta bawaan
  let statusTersimpan = {};

  try {
    statusTersimpan = JSON.parse(
      localStorage.getItem(KUNCI_CHECKIN_BAWAAN) || "{}"
    );
  } catch {
    statusTersimpan = {};
  }

  if (statusTersimpan[kodeBersih]) {
    return {
      berhasil: false,
      pesan: "Tiket sudah digunakan",
    };
  }

  // Simpan status check-in
  statusTersimpan[kodeBersih] = true;

  localStorage.setItem(
    KUNCI_CHECKIN_BAWAAN,
    JSON.stringify(statusTersimpan)
  );

  return {
    berhasil: true,
    pesan: "Check-in berhasil",
  };
}
