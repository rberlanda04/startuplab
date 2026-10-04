import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { addDoc, collection, doc, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useCollectionQuery } from "../hooks/useFirestore";
import { garantirIndiceDoCodigo, generateUniqueClassCode } from "../lib/classCode";
import { STATUS } from "../data/stagesData";
import Topbar from "../components/Topbar";
import CopyField from "../components/CopyField";
import EscolherTrilha from "../components/EscolherTrilha";
import { TRILHA_PADRAO } from "../data/trilhas";
import { snapshotParaTurma, trilhaDaTurma } from "../lib/trilha";

export default function ProfessorDashboard() {
  const { user } = useAuth();
  const { data: turmas, loading } = useCollectionQuery(
    () => (user ? query(collection(db, "turmas"), where("professorId", "==", user.uid)) : null),
    [user?.uid]
  );
  const [showForm, setShowForm] = useState(false);

  return (
    <>
      <Topbar subtitle="painel do professor" />
      <div className="page">
        <div className="head-row">
          <div>
            <span className="eyebrow">Minhas turmas</span>
            <h2 style={{ marginTop: 4 }}>Turmas de Laboratório de Ideias</h2>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link to="/professor/trilhas" className="btn btn-secondary">Biblioteca de trilhas</Link>
            <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
              {showForm ? "Cancelar" : "+ Nova turma"}
            </button>
          </div>
        </div>

        {showForm && <NovaTurmaForm professorId={user.uid} onDone={() => setShowForm(false)} />}

        {loading ? (
          <p className="muted">carregando turmas…</p>
        ) : turmas.length === 0 ? (
          <div className="empty-state card">
            <p style={{ marginBottom: 4 }}>Você ainda não criou nenhuma turma.</p>
            <p className="muted" style={{ margin: 0, fontSize: ".88rem" }}>
              Crie uma turma para gerar o código e o link que a turma vai usar para entrar.
            </p>
          </div>
        ) : (
          <div className="grid grid-2">
            {turmas.map((t) => (
              <TurmaCard key={t.id} turma={t} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function TurmaCard({ turma }) {
  const linkConvite = `${window.location.origin}/aluno?codigo=${turma.codigo}`;
  useEffect(() => {
    garantirIndiceDoCodigo(turma).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turma.id, turma.codigo]);

  const { data: equipes } = useCollectionQuery(
    () => query(collection(db, "equipes"), where("turmaId", "==", turma.id)),
    [turma.id]
  );
  const { data: entregas } = useCollectionQuery(
    () => query(collection(db, "entregas"), where("turmaId", "==", turma.id)),
    [turma.id]
  );
  const paraRevisar = useMemo(
    () => entregas.filter((e) => e.status === STATUS.EM_REVISAO).length,
    [entregas]
  );

  return (
    <Link to={`/professor/turmas/${turma.id}`} className="card card-link">
      <span className="eyebrow">{turma.disciplina || "Laboratório de Ideias"}</span>
      <h4 style={{ marginTop: 6 }}>{turma.nome}</h4>
      <p className="muted" style={{ marginBottom: 0, fontSize: ".85rem" }}>
        {[turma.periodo, trilhaDaTurma(turma).nome].filter(Boolean).join(" · ")}
      </p>

      <div className="turma-card-stats">
        <span className="stat">
          <strong>{equipes.length}</strong> {equipes.length === 1 ? "equipe" : "equipes"}
        </span>
        {paraRevisar > 0 && (
          <span className="stat" style={{ color: "var(--review)" }}>
            <strong style={{ color: "var(--review)" }}>{paraRevisar}</strong> para revisar
          </span>
        )}
      </div>

      <CopyField label="Código da turma" value={turma.codigo} />
      <div style={{ height: 8 }} />
      <CopyField label="Link de convite" value={linkConvite} mono={false} />
    </Link>
  );
}

function hojeISO() {
  const d = new Date();
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d - tz).toISOString().slice(0, 10);
}

function NovaTurmaForm({ professorId, onDone }) {
  const [nome, setNome] = useState("");
  const [disciplina, setDisciplina] = useState("Inovação & Sustentabilidade");
  const [periodo, setPeriodo] = useState("");
  const [dataInicio, setDataInicio] = useState(hojeISO());
  const [trilha, setTrilha] = useState(TRILHA_PADRAO);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const codigo = await generateUniqueClassCode();
      const ref = await addDoc(collection(db, "turmas"), {
        nome,
        disciplina,
        periodo,
        dataInicio: dataInicio || null,
        codigo,
        professorId,
        tetoEtapa: 1,
        ...snapshotParaTurma(trilha),
        criadoEm: serverTimestamp(),
      });
      await setDoc(doc(db, "codigos", codigo), { turmaId: ref.id });
      onDone();
    } catch (err) {
      setError("Não foi possível criar a turma. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card" style={{ marginBottom: 24 }}>
      <div className="grid grid-2">
        <div className="field">
          <label htmlFor="nome">Nome da turma</label>
          <input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="disciplina">Disciplina</label>
          <input id="disciplina" value={disciplina} onChange={(e) => setDisciplina(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="periodo">Período letivo</label>
          <input
            id="periodo"
            placeholder="ex.: 3º trimestre de 2026"
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="dataInicio">Início da semana 1</label>
          <input id="dataInicio" type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
        </div>
      </div>
      <div className="field">
        <label>Trilha da turma</label>
        <EscolherTrilha professorId={professorId} valorId={trilha.id} onEscolher={setTrilha} />
      </div>
      {error && <p className="error-text">{error}</p>}
      <button className="btn btn-primary" type="submit" disabled={busy}>
        {busy ? "Gerando código…" : "Criar turma e gerar código"}
      </button>
    </form>
  );
}
