import { Link } from "react-router-dom";

export default function LoginSelect() {
  return (
    <div className="page-narrow">
      <div style={{ textAlign: "center", marginBottom: 40 }}>
        <svg width="44" height="44" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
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
        <h1 style={{ fontSize: "2rem", marginTop: 12 }}>Estufa</h1>
        <p className="muted">onde ideias sustentáveis crescem</p>
      </div>

      <div className="grid" style={{ gap: 14 }}>
        <Link to="/professor" className="card card-link">
          <span className="eyebrow">Professor</span>
          <h4 style={{ marginTop: 6 }}>Conduzir uma turma</h4>
          <p className="muted" style={{ marginBottom: 0, fontSize: ".88rem" }}>
            Criar turmas, acompanhar equipes e revisar entregas.
          </p>
        </Link>
        <Link to="/aluno" className="card card-link">
          <span className="eyebrow">Aluno</span>
          <h4 style={{ marginTop: 6 }}>Entrar com o código da turma</h4>
          <p className="muted" style={{ marginBottom: 0, fontSize: ".88rem" }}>
            Sem senha — só o seu nome e o código que o professor passou.
          </p>
        </Link>
      </div>
    </div>
  );
}
