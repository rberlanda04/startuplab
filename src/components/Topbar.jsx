import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Topbar({ subtitle }) {
  const { user, role, profile, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <header className="topbar">
      <Link to={role === "professor" ? "/professor/turmas" : "/"} className="brand">
        <svg width="26" height="26" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M20 2 L37 11 V29 L20 38 L3 29 V11 Z"
            stroke="var(--forest)"
            strokeWidth="2"
            fill="var(--forest-soft)"
          />
          <path d="M20 27c0-8-6-11-9-11 0 8 4 11 9 11Z" fill="var(--forest)" />
          <path d="M20 27c0-10 6-14 9-14 0 9-4 14-9 14Z" fill="var(--forest)" opacity=".7" />
          <line x1="20" y1="27" x2="20" y2="33" stroke="var(--forest)" strokeWidth="2" />
        </svg>
        <span>Estufa</span>
      </Link>
      {subtitle && <span className="muted mono" style={{ fontSize: ".8rem" }}>{subtitle}</span>}
      <div className="topbar-actions">
        {user && profile && (
          <span className="muted" style={{ fontSize: ".85rem" }}>{profile.nome}</span>
        )}
        {user && (
          <button className="btn btn-secondary" onClick={handleLogout}>
            Sair
          </button>
        )}
      </div>
    </header>
  );
}
