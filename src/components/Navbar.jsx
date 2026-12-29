import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import logoEventGo from "../assets/Logo2.png";
import "../styles/navbar.css";

const menuPeserta = [
  { ke: "/", teks: "Beranda" },
  { ke: "/tiket-saya", teks: "Tiket Saya" },
];
const menuPenyelenggara = [
  { ke: "/kelola-event", teks: "Kelola Event" },
  { ke: "/peserta", teks: "Peserta & Check-in" },
];

function ambilUser() {
  try {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");
    return token ? user : null;
  } catch {
    return null;
  }
}

// Halaman detail event tetap dihitung sebagai bagian dari Beranda
function sedangAktif(ke, pathname) {
  if (ke === "/") return pathname === "/" || pathname.startsWith("/event/");
  return pathname === ke || pathname.startsWith(`${ke}/`);
}

function Navbar() {
  const [menuTerbuka, setMenuTerbuka] = useState(false);
  const [akunTerbuka, setAkunTerbuka] = useState(false);
  const akunRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Dibaca ulang setiap render, termasuk saat pindah halaman
  const user = ambilUser();

  const tutupMenu = () => {
    setMenuTerbuka(false);
    setAkunTerbuka(false);
  };

  // Tutup menu akun saat klik di luar atau menekan Escape
  useEffect(() => {
    if (!akunTerbuka) return;
    const klikLuar = (e) => {
      if (!akunRef.current?.contains(e.target)) setAkunTerbuka(false);
    };
    const tekanEscape = (e) => {
      if (e.key === "Escape") setAkunTerbuka(false);
    };
    document.addEventListener("mousedown", klikLuar);
    document.addEventListener("keydown", tekanEscape);
    return () => {
      document.removeEventListener("mousedown", klikLuar);
      document.removeEventListener("keydown", tekanEscape);
    };
  }, [akunTerbuka]);

  const keluar = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    tutupMenu();
    navigate("/login");
  };

  const penyelenggara = user?.role === "penyelenggara";
  let menu = menuPeserta.slice(0, 1); // tamu hanya melihat Beranda
  if (user) menu = penyelenggara ? menuPenyelenggara : menuPeserta;

  return (
    <nav className="nav-utama" aria-label="Navigasi utama">
      <div className="container nav-isi">
        <Link
          to={penyelenggara ? "/kelola-event" : "/"}
          className="nav-merek"
          onClick={tutupMenu}
        >
          <img src={logoEventGo} alt="" />
          <span>
            Jabar <span>EventGo</span>
          </span>
        </Link>

        <button
          type="button"
          className="nav-buka"
          aria-expanded={menuTerbuka}
          aria-controls="menu-utama"
          onClick={() => setMenuTerbuka(!menuTerbuka)}
        >
          {menuTerbuka ? "Tutup" : "Menu"}
        </button>

        <div
          id="menu-utama"
          className={`nav-menu ${menuTerbuka ? "terbuka" : ""}`}
        >
          <ul className="nav-tautan">
            {menu.map(({ ke, teks }) => {
              const aktif = sedangAktif(ke, pathname);
              return (
                <li key={ke}>
                  <Link
                    to={ke}
                    className={aktif ? "aktif" : ""}
                    onClick={tutupMenu}
                    aria-current={aktif ? "page" : undefined}
                  >
                    {teks}
                  </Link>
                </li>
              );
            })}
          </ul>

          {!user && pathname !== "/login" && (
            <Link to="/login" className="nav-login" onClick={tutupMenu}>
              Masuk
            </Link>
          )}

          {user && (
            <div className="nav-akun" ref={akunRef}>
              <button
                type="button"
                className="nav-akun-tombol"
                aria-expanded={akunTerbuka}
                aria-controls="menu-akun"
                onClick={() => setAkunTerbuka(!akunTerbuka)}
              >
                <span className="nav-inisial" aria-hidden="true">
                  {(user.name || "U").charAt(0).toUpperCase()}
                </span>
                <span className="nav-nama">{user.name || "Akun"}</span>
                <span aria-hidden="true">▾</span>
              </button>

              {akunTerbuka && (
                <div id="menu-akun" className="nav-akun-panel">
                  <div className="nav-akun-info">
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                    <span>{penyelenggara ? "Penyelenggara" : "Peserta"}</span>
                  </div>
                  <Link to="/profil" onClick={tutupMenu}>
                    Profil Saya
                  </Link>
                  <button type="button" onClick={keluar}>
                    Keluar
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;