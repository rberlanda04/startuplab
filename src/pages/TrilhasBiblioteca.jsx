import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { addDoc, collection, deleteDoc, doc, query, serverTimestamp, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useCollectionQuery } from "../hooks/useFirestore";
import { MODELOS_DE_TRILHA } from "../data/trilhas";
import { duplicarTrilha } from "../lib/trilha";
import Topbar from "../components/Topbar";
import RoadmapTrilha from "../components/RoadmapTrilha";

// Biblioteca de trilhas do professor: os modelos prontos e as trilhas próprias.
// Um modelo nunca é editado direto: "Duplicar e editar" cria uma cópia do professor.
export default function TrilhasBiblioteca() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: minhas, loading } = useCollectionQuery(
    () => (user ? query(collection(db, "trilhas"), where("autorId", "==", user.uid)) : null),
    [user?.uid]
  );
  const [aberta, setAberta] = useState(null);
  const [apagando, setApagando] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  async function duplicar(origem) {
    setOcupado(true);
    try {
      const ref = await addDoc(collection(db, "trilhas"), { ...duplicarTrilha(origem, user.uid), criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp() });
      navigate(`/professor/trilhas/${ref.id}`);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <Topbar subtitle="biblioteca de trilhas" />
      <div className="page">
        <Link to="/professor/turmas" className="guia-voltar">← Minhas turmas</Link>
        <div className="head-row">
          <div>
            <span className="eyebrow">Trilhas</span>
            <h2 style={{ marginTop: 4 }}>Biblioteca de trilhas</h2>
            <p className="muted" style={{ margin: 0 }}>
              Uma trilha é a jornada da turma: fases, semanas e o que cada equipe entrega. Escolha uma ao criar a turma.
            </p>
          </div>
          <button className="btn btn-primary" disabled={ocupado} onClick={() => navigate("/professor/trilhas/nova")}>+ Trilha do zero</button>
        </div>

        <h3 style={{ fontSize: "1.1rem", margin: "24px 0 12px" }}>Modelos prontos</h3>
        <div className="grid grid-2">
          {MODELOS_DE_TRILHA.map((t) => (
            <article key={t.id} className="card trilha-card">
              <span className="eyebrow">{t.duracaoSemanas} {t.duracaoSemanas === 1 ? "semana" : "semanas"} · {t.fases.length} fases</span>
              <h4 style={{ margin: "6px 0 4px" }}>{t.nome}</h4>
              <p className="muted" style={{ margin: "0 0 10px", fontSize: ".9rem" }}>{t.descricao}</p>
              {aberta === t.id && <RoadmapTrilha trilha={t} />}
              <div className="trilha-acoes">
                <button className="btn btn-secondary" onClick={() => setAberta(aberta === t.id ? null : t.id)}>{aberta === t.id ? "Fechar" : "Ver fases"}</button>
                <button className="btn btn-secondary" disabled={ocupado} onClick={() => duplicar(t)}>Duplicar e editar</button>
              </div>
            </article>
          ))}
        </div>

        <h3 style={{ fontSize: "1.1rem", margin: "28px 0 12px" }}>Minhas trilhas</h3>
        {loading ? (
          <p className="muted">carregando…</p>
        ) : minhas.length === 0 ? (
          <div className="card empty-state">
            <p style={{ margin: 0 }}>Você ainda não tem trilhas próprias. Duplique um modelo para adaptar ao seu jeito, ou comece do zero.</p>
          </div>
        ) : (
          <div className="grid grid-2">
            {minhas.map((t) => (
              <article key={t.id} className="card trilha-card">
                <span className="eyebrow">{t.duracaoSemanas} semanas · {t.fases?.length || 0} fases · versão {t.versao || 1}</span>
                <h4 style={{ margin: "6px 0 4px" }}>{t.nome}</h4>
                {t.descricao && <p className="muted" style={{ margin: "0 0 10px", fontSize: ".9rem" }}>{t.descricao}</p>}
                {apagando === t.id ? (
                  <div className="guia-aviso is-ajuste" style={{ margin: "8px 0 0" }}>
                    <span>Apagar esta trilha? As turmas que já usam continuam com a cópia delas.</span>
                    <div className="trilha-acoes">
                      <button className="btn btn-secondary" onClick={async () => { await deleteDoc(doc(db, "trilhas", t.id)); setApagando(null); }}>Apagar</button>
                      <button className="btn btn-secondary" onClick={() => setApagando(null)}>Manter</button>
                    </div>
                  </div>
                ) : (
                  <div className="trilha-acoes">
                    <Link to={`/professor/trilhas/${t.id}`} className="btn btn-primary">Editar</Link>
                    <button className="btn btn-secondary" disabled={ocupado} onClick={() => duplicar({ ...t, id: t.id })}>Duplicar</button>
                    <button className="btn btn-secondary" onClick={() => setApagando(t.id)}>Apagar</button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
