import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  addDoc,
  collection,
  doc,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useCollectionQuery, useDocument } from "../hooks/useFirestore";
import { STATUS } from "../data/stagesData";
import { etapasDaTrilha, idEntrega, trilhaDaTurma } from "../lib/trilha";
import { TRILHA_STARTUP_THINKING_LAB } from "../data/trilhas";
import { ODS, PILARES } from "../data/odsData";
import Topbar from "../components/Topbar";
import Loading from "../components/Loading";
import StatusPill from "../components/StatusPill";

const CHECKLIST_PADRAO = ["Rascunho pronto", "Revisado pela equipe", "Anexos adicionados"];

export default function EtapaDetail() {
  const { etapaId } = useParams();
  const stageId = Number(etapaId);
  const { user, profile } = useAuth();
  const { data: equipe } = useDocument(profile?.equipeId ? ["equipes", profile.equipeId] : [null]);
  const { data: turma } = useDocument(equipe?.turmaId ? ["turmas", equipe.turmaId] : [null]);
  const trilha = trilhaDaTurma(turma);
  const stage = etapasDaTrilha(trilha).find((s) => s.id === stageId);
  const entregaId = profile?.equipeId ? idEntrega(profile.equipeId, stageId) : null;
  const { data: entrega, loading } = useDocument(entregaId ? ["entregas", entregaId] : [null]);
  const { data: feedbacks } = useCollectionQuery(
    () => (entregaId ? query(collection(db, "entregas", entregaId, "feedbacks"), orderBy("criadoEm")) : null),
    [entregaId]
  );

  const [texto, setTexto] = useState("");
  const [link, setLink] = useState("");
  const [checklist, setChecklist] = useState(CHECKLIST_PADRAO.map((item) => ({ item, done: false })));
  const [comentario, setComentario] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (entrega) {
      setTexto(entrega.texto || "");
      setLink(entrega.link || "");
      setChecklist(entrega.checklist || CHECKLIST_PADRAO.map((item) => ({ item, done: false })));
    }
  }, [entrega?.id]);

  if (!stage) return <p className="page muted">Etapa não encontrada.</p>;
  if (loading || !equipe) return <Loading />;

  const status = entrega?.status || STATUS.A_FAZER;
  const readOnly = status === STATUS.CONCLUIDO;

  async function salvar(novoStatus) {
    setSaving(true);
    try {
      await setDoc(
        doc(db, "entregas", entregaId),
        {
          equipeId: profile.equipeId,
          turmaId: equipe.turmaId,
          professorId: equipe.professorId,
          etapaId: stageId,
          texto,
          link,
          checklist,
          status: novoStatus,
          atualizadoEm: serverTimestamp(),
        },
        { merge: true }
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleComentario(e) {
    e.preventDefault();
    if (!comentario.trim()) return;
    await addDoc(collection(db, "entregas", entregaId, "feedbacks"), {
      autorUid: user.uid,
      autorNome: profile.nome,
      papel: "equipe",
      texto: comentario.trim(),
      criadoEm: serverTimestamp(),
    });
    setComentario("");
  }

  function toggleChecklist(idx) {
    setChecklist((c) => c.map((item, i) => (i === idx ? { ...item, done: !item.done } : item)));
  }

  return (
    <>
      <Topbar subtitle={stage.nome} />
      <div className="page" style={{ maxWidth: 720 }}>
        <span className="eyebrow mono">{stage.semana}</span>
        <div className="head-row">
          <h2 style={{ marginTop: 4 }}>
            {String(stage.id).padStart(2, "0")} · {stage.nome}
          </h2>
          <StatusPill status={status} />
        </div>
        <p className="muted">{stage.objetivo}</p>
        <div className="card" style={{ marginBottom: 20 }}>
          <p style={{ margin: 0 }}><strong>Entregável esperado:</strong> {stage.entregavel}</p>
          <p style={{ margin: "6px 0 0" }}><strong>O professor avalia:</strong> {stage.avaliacao}</p>
        </div>

        {trilha.id === TRILHA_STARTUP_THINKING_LAB.id && stage.id === 3 && equipe && (
          <SeletorOds equipeId={profile.equipeId} odsAtual={equipe.ods} disabled={readOnly} />
        )}

        <div className="field">
          <label htmlFor="texto">Descrição / conteúdo da entrega</label>
          <textarea id="texto" value={texto} onChange={(e) => setTexto(e.target.value)} disabled={readOnly} />
        </div>
        <div className="field">
          <label htmlFor="link">Link (drive, figma, vídeo…)</label>
          <input id="link" value={link} onChange={(e) => setLink(e.target.value)} disabled={readOnly} />
        </div>

        <div className="field">
          <label>Checklist</label>
          <div className="checklist">
            {checklist.map((item, idx) => (
              <label key={item.item}>
                <input
                  type="checkbox"
                  checked={item.done}
                  disabled={readOnly}
                  onChange={() => toggleChecklist(idx)}
                />
                {item.item}
              </label>
            ))}
          </div>
        </div>

        {!readOnly && (
          <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
            <button className="btn btn-secondary" disabled={saving} onClick={() => salvar(STATUS.EM_ANDAMENTO)}>
              Salvar rascunho
            </button>
            <button className="btn btn-primary" disabled={saving} onClick={() => salvar(STATUS.EM_REVISAO)}>
              Enviar para revisão
            </button>
          </div>
        )}

        <hr className="divider" />
        <h4>Conversa com o professor</h4>
        <div className="thread">
          {feedbacks.map((f) => (
            <div key={f.id} className={`thread-item ${f.papel === "professor" ? "from-professor" : ""}`}>
              <span className="who">{f.autorNome}</span>
              <p style={{ margin: 0 }}>{f.texto}</p>
            </div>
          ))}
          {feedbacks.length === 0 && <p className="muted">Nenhum feedback ainda.</p>}
        </div>
        <form onSubmit={handleComentario} style={{ display: "flex", gap: 8 }}>
          <input
            placeholder="Escrever para o professor…"
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
            style={{ flex: 1 }}
          />
          <button className="btn btn-primary" type="submit">Enviar</button>
        </form>
      </div>
    </>
  );
}

function SeletorOds({ equipeId, odsAtual, disabled }) {
  async function selecionar(numero) {
    if (disabled) return;
    await updateDoc(doc(db, "equipes", equipeId), { ods: numero });
  }

  return (
    <div className="field">
      <label>Escolha o ODS foco da startup</label>
      <div className="ods-grid">
        {ODS.map((o) => (
          <button
            key={o.numero}
            type="button"
            className={`ods-chip ${o.proposta ? "is-br" : ""} ${odsAtual === o.numero ? "is-selected" : ""}`}
            onClick={() => selecionar(o.numero)}
          >
            <span className="num" style={{ background: `var(--${PILARES[o.pilar].cor})` }}>
              {String(o.numero).padStart(2, "0")}
            </span>
            <span className="lbl">{o.nome}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
