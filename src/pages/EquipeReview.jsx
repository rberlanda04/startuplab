import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import {
  addDoc,
  collection,
  doc,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useCollectionQuery, useDocument } from "../hooks/useFirestore";
import { STATUS } from "../data/stagesData";
import { etapasDaTrilha, idEntrega, trilhaDaTurma } from "../lib/trilha";
import { roteiroDaEtapa } from "../lib/roteiro";
import RespostasView from "../components/RespostasView";
import { Link } from "react-router-dom";
import Topbar from "../components/Topbar";
import Loading from "../components/Loading";
import StatusPill from "../components/StatusPill";

export default function EquipeReview() {
  const { turmaId, equipeId } = useParams();
  const [searchParams] = useSearchParams();
  const etapaAlvo = Number(searchParams.get("etapa")) || null;
  const { data: equipe, loading: equipeLoading } = useDocument(["equipes", equipeId]);
  const { data: turma } = useDocument(["turmas", turmaId]);
  const trilha = useMemo(() => trilhaDaTurma(turma), [turma]);
  const STAGES = useMemo(() => etapasDaTrilha(trilha), [trilha]);
  const { data: entregas } = useCollectionQuery(
    () => query(collection(db, "entregas"), where("equipeId", "==", equipeId)),
    [equipeId]
  );
  const { data: diarios } = useCollectionQuery(
    () => query(collection(db, "diarios"), where("equipeId", "==", equipeId), orderBy("semana")),
    [equipeId]
  );

  const entregaByEtapa = useMemo(() => {
    const map = {};
    for (const e of entregas) map[e.etapaId] = e;
    return map;
  }, [entregas]);

  if (equipeLoading) return <Loading />;
  if (!equipe) return <p className="page muted">Equipe não encontrada.</p>;

  return (
    <>
      <Topbar subtitle={equipe.nome} />
      <div className="page">
        <span className="eyebrow">Equipe</span>
        <div className="head-row">
          <h2 style={{ marginTop: 4 }}>{equipe.nome}</h2>
          <Link to={`/professor/turmas/${turmaId}/equipes/${equipeId}/projeto`} className="btn btn-secondary">Documento do projeto</Link>
        </div>
        <p className="muted">
          Integrantes: {equipe.integrantes?.map((i) => i.nome).join(", ") || "—"}
          {equipe.ods ? ` · ODS ${equipe.ods}` : ""} · etapa atual: {equipe.etapaAtual || 1}
        </p>

        <hr className="divider" />

        <h3 style={{ fontSize: "1.1rem", marginBottom: 16 }}>Entregas por etapa</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {STAGES.map((stage) => (
            <EntregaCard
              key={stage.id}
              stage={stage}
              equipeId={equipeId}
              turmaId={turmaId}
              equipe={equipe}
              entrega={entregaByEtapa[stage.id]}
              autoAbrir={stage.id === etapaAlvo}
              ultimaEtapaId={STAGES[STAGES.length - 1].id}
              roteiro={roteiroDaEtapa(trilha, stage.id)}
            />
          ))}
        </div>

        <hr className="divider" />

        <h3 style={{ fontSize: "1.1rem", marginBottom: 16 }}>Diário de bordo</h3>
        {diarios.length === 0 ? (
          <p className="muted">A equipe ainda não escreveu nenhuma entrada.</p>
        ) : (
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
        )}
      </div>
    </>
  );
}

function EntregaCard({ stage, equipeId, turmaId, equipe, entrega, autoAbrir, ultimaEtapaId, roteiro }) {
  const { profile } = useAuth();
  const [open, setOpen] = useState(autoAbrir);
  const [nota, setNota] = useState(entrega?.nota ?? "");
  const [comentario, setComentario] = useState("");
  const entregaId = idEntrega(equipeId, stage.id);
  const cardRef = useRef(null);

  useEffect(() => {
    setNota(entrega?.nota ?? "");
  }, [entrega?.nota]);

  // Rolagem até o cartão certo quando se chega aqui pela matriz da turma
  // (clicou numa célula específica) — sem isso, a pessoa cai no topo da
  // página e precisa procurar entre todas as etapas pela que queria revisar.
  useEffect(() => {
    if (autoAbrir) cardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { data: feedbacks } = useCollectionQuery(
    () => (open ? query(collection(db, "entregas", entregaId, "feedbacks"), orderBy("criadoEm")) : null),
    [open, entregaId]
  );

  async function handleStatusChange(novoStatus) {
    await setDoc(
      doc(db, "entregas", entregaId),
      {
        equipeId,
        turmaId,
        professorId: equipe.professorId,
        etapaId: stage.id,
        status: novoStatus,
        atualizadoEm: serverTimestamp(),
      },
      { merge: true }
    );
    if (novoStatus === STATUS.CONCLUIDO && (equipe.etapaAtual || 1) <= stage.id) {
      await updateDoc(doc(db, "equipes", equipeId), { etapaAtual: Math.min(stage.id + 1, ultimaEtapaId) });
    }
  }

  async function handleNotaBlur() {
    if (nota === "" || nota === entrega?.nota) return;
    await setDoc(
      doc(db, "entregas", entregaId),
      { nota: Number(nota), equipeId, turmaId: equipe.turmaId, professorId: equipe.professorId, etapaId: stage.id },
      { merge: true }
    );
  }

  async function handleComentario(e) {
    e.preventDefault();
    if (!comentario.trim()) return;
    await addDoc(collection(db, "entregas", entregaId, "feedbacks"), {
      autorUid: profile?.id,
      autorNome: profile?.nome || "Professor(a)",
      papel: "professor",
      texto: comentario.trim(),
      criadoEm: serverTimestamp(),
    });
    setComentario("");
  }

  const status = entrega?.status || STATUS.A_FAZER;

  return (
    <div className="card" ref={cardRef} style={autoAbrir ? { borderColor: "var(--forest)" } : undefined}>
      <div
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}
        onClick={() => setOpen((v) => !v)}
      >
        <div>
          <span className="mono muted" style={{ fontSize: ".72rem" }}>{stage.semana}</span>
          <h4 style={{ margin: "2px 0 0" }}>
            {String(stage.id).padStart(2, "0")} · {stage.nome}
          </h4>
        </div>
        <StatusPill status={status} />
      </div>

      {open && (
        <div style={{ marginTop: 16 }}>
          {entrega ? (
            <div style={{ marginBottom: 14 }}>
              <RespostasView roteiro={roteiro} entrega={entrega} equipe={equipe} />
            </div>
          ) : (
            <p className="muted">A equipe ainda não iniciou esta etapa.</p>
          )}

          {status === STATUS.EM_REVISAO && (
            <div className="guia-aviso is-revisao" style={{ marginTop: 0 }}>
              <div>A equipe enviou esta etapa. Aprove ou peça ajustes com um comentário abaixo.</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button className="btn btn-primary" onClick={() => handleStatusChange(STATUS.CONCLUIDO)}>Aprovar</button>
                <button
                  className="btn btn-secondary"
                  disabled={!comentario.trim()}
                  title={comentario.trim() ? "" : "Escreva o que ajustar no campo de feedback"}
                  onClick={async () => { await handleStatusChange(STATUS.EM_ANDAMENTO); await handleComentario({ preventDefault() {} }); }}
                >
                  Pedir ajustes
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-2" style={{ marginBottom: 8 }}>
            <div className="field">
              <label htmlFor={`status-${stage.id}`}>Status</label>
              <select id={`status-${stage.id}`} value={status} onChange={(e) => handleStatusChange(e.target.value)}>
                <option value={STATUS.A_FAZER}>A fazer</option>
                <option value={STATUS.EM_ANDAMENTO}>Em andamento</option>
                <option value={STATUS.EM_REVISAO}>Em revisão</option>
                <option value={STATUS.CONCLUIDO}>Concluído</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor={`nota-${stage.id}`}>Nota (0–10)</label>
              <input
                id={`nota-${stage.id}`}
                type="number"
                min="0"
                max="10"
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                onBlur={handleNotaBlur}
              />
            </div>
          </div>

          <div className="thread">
            {feedbacks.map((f) => (
              <div key={f.id} className={`thread-item ${f.papel === "professor" ? "from-professor" : ""}`}>
                <span className="who">{f.autorNome}</span>
                <p style={{ margin: 0 }}>{f.texto}</p>
              </div>
            ))}
          </div>
          <form onSubmit={handleComentario} style={{ display: "flex", gap: 8 }}>
            <input
              placeholder="Deixar feedback para a equipe…"
              value={comentario}
              onChange={(e) => setComentario(e.target.value)}
              style={{ flex: 1 }}
            />
            <button className="btn btn-primary" type="submit">Enviar</button>
          </form>
        </div>
      )}
    </div>
  );
}
