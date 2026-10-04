import { useState } from "react";
import { collection, doc, orderBy, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useCollectionQuery, useDocument } from "../hooks/useFirestore";
import { totalSemanas, trilhaDaTurma } from "../lib/trilha";
import { Link } from "react-router-dom";
import { FalaCoruja } from "../components/Jogo";
import Topbar from "../components/Topbar";
import Loading from "../components/Loading";

export default function DiarioBordo() {
  const { profile } = useAuth();
  const { data: equipe, loading: equipeLoading } = useDocument(
    profile?.equipeId ? ["equipes", profile.equipeId] : [null]
  );
  const { data: turma } = useDocument(equipe?.turmaId ? ["turmas", equipe.turmaId] : [null]);
  const semanasTrilha = totalSemanas(trilhaDaTurma(turma));
  const { data: diarios } = useCollectionQuery(
    () =>
      profile?.equipeId
        ? query(collection(db, "diarios"), where("equipeId", "==", profile.equipeId), orderBy("semana", "desc"))
        : null,
    [profile?.equipeId]
  );

  const [semana, setSemana] = useState(1);
  const [fizemos, setFizemos] = useState("");
  const [travou, setTravou] = useState("");
  const [decidimos, setDecidimos] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!equipe) return;
    setBusy(true);
    try {
      await setDoc(doc(db, "diarios", `${profile.equipeId}_semana${semana}`), {
        equipeId: profile.equipeId,
        turmaId: equipe.turmaId,
        professorId: equipe.professorId,
        semana: Number(semana),
        fizemos,
        travou,
        decidimos,
        criadoEm: serverTimestamp(),
      });
      setFizemos("");
      setTravou("");
      setDecidimos("");
    } finally {
      setBusy(false);
    }
  }

  if (equipeLoading) return <Loading />;

  return (
    <div className="jogo">
      <Topbar subtitle="diário de bordo" />
      <div className="page" style={{ maxWidth: 640 }}>
        <Link to="/equipe" className="guia-voltar px-placa">← Mapa da jornada</Link>
        <FalaCoruja titulo="Grimório da guilda">
          <p>Um registro curto por semana: o que a equipe fez, o que travou e o que foi decidido. Cada página escrita vale XP!</p>
        </FalaCoruja>

        <form onSubmit={handleSubmit} className="card" style={{ marginBottom: 28 }}>
          <div className="field">
            <label htmlFor="semana">Semana</label>
            <select id="semana" value={semana} onChange={(e) => setSemana(e.target.value)}>
              {Array.from({ length: semanasTrilha }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>Semana {n}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="fizemos">O que fizemos</label>
            <textarea id="fizemos" value={fizemos} onChange={(e) => setFizemos(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="travou">O que travou</label>
            <textarea id="travou" value={travou} onChange={(e) => setTravou(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="decidimos">O que decidimos</label>
            <textarea id="decidimos" value={decidimos} onChange={(e) => setDecidimos(e.target.value)} />
          </div>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "Salvando…" : "Salvar entrada da semana"}
          </button>
        </form>

        <h4>Entradas anteriores</h4>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {diarios.map((d) => (
            <div key={d.id} className="card">
              <span className="eyebrow">Semana {d.semana}</span>
              <p style={{ marginTop: 8, marginBottom: 4 }}><strong>Fizemos:</strong> {d.fizemos}</p>
              <p style={{ marginBottom: 4 }}><strong>Travou:</strong> {d.travou || "—"}</p>
              <p style={{ marginBottom: 0 }}><strong>Decidimos:</strong> {d.decidimos || "—"}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
