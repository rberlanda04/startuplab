import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { addDoc, collection, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useDocument } from "../hooks/useFirestore";
import { moverFase, novaFase, removerFase, validarTrilha } from "../lib/trilha";
import Topbar from "../components/Topbar";
import Loading from "../components/Loading";
import RoadmapTrilha from "../components/RoadmapTrilha";

const TRILHA_VAZIA = { nome: "", descricao: "", publico: "", duracaoSemanas: 8, fases: [] };

// Editor de trilha do professor: dados gerais, fases (com setas para reordenar) e, em
// cada fase, o desafio principal (o que a equipe entrega, o critério e o XP). A prévia
// do roadmap e a lista de problemas atualizam enquanto edita.
export default function TrilhaEditor() {
  const { trilhaId } = useParams();
  const nova = trilhaId === "nova";
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: salva, loading } = useDocument(nova ? [null] : ["trilhas", trilhaId]);
  const [trilha, setTrilha] = useState(nova ? { ...TRILHA_VAZIA, fases: [novaFase(TRILHA_VAZIA)] } : null);
  const [estado, setEstado] = useState("ocioso"); // ocioso | salvando | salvo | erro
  const [alterada, setAlterada] = useState(false);

  useEffect(() => {
    if (!nova && salva && !trilha) setTrilha(salva);
  }, [nova, salva, trilha]);

  if (!nova && loading) return <Loading />;
  if (!nova && !salva) return <p className="page muted">Trilha não encontrada.</p>;
  if (!trilha) return <Loading />;

  const problemas = validarTrilha(trilha);
  const mudar = (patch) => { setTrilha((t) => ({ ...t, ...patch })); setAlterada(true); setEstado("ocioso"); };
  const mudarFase = (i, patch) => mudar({ fases: trilha.fases.map((f, j) => (j === i ? { ...f, ...patch } : f)) });
  const mudarDesafio = (i, patch) =>
    mudarFase(i, { desafios: trilha.fases[i].desafios.map((d, k) => (k === 0 ? { ...d, ...patch, titulo: patch.titulo ?? d.titulo } : d)) });

  async function salvar() {
    setEstado("salvando");
    const dados = {
      nome: trilha.nome.trim(),
      descricao: trilha.descricao || "",
      publico: trilha.publico || "",
      duracaoSemanas: Number(trilha.duracaoSemanas) || 1,
      fases: trilha.fases.map((f, i) => ({
        ...f,
        ordem: i + 1,
        semanaInicio: Number(f.semanaInicio) || 1,
        semanaFim: Number(f.semanaFim) || Number(f.semanaInicio) || 1,
        desafios: f.desafios.map((d, k) => (k === 0 ? { ...d, titulo: f.nome, xp: Number(d.xp) || 100 } : d)),
      })),
      atualizadoEm: serverTimestamp(),
    };
    try {
      if (nova) {
        const ref = await addDoc(collection(db, "trilhas"), { ...dados, autorId: user.uid, visibilidade: "privada", versao: 1, criadoEm: serverTimestamp() });
        navigate(`/professor/trilhas/${ref.id}`, { replace: true });
      } else {
        const versao = (salva.versao || 1) + 1;
        await updateDoc(doc(db, "trilhas", trilhaId), { ...dados, versao });
        setTrilha((t) => ({ ...t, versao }));
      }
      setAlterada(false);
      setEstado("salvo");
    } catch {
      setEstado("erro");
    }
  }

  return (
    <>
      <Topbar subtitle="editor de trilha" />
      <div className="page" style={{ maxWidth: 900, paddingBottom: 120 }}>
        <Link to="/professor/trilhas" className="guia-voltar">← Biblioteca de trilhas</Link>
        <span className="eyebrow" style={{ display: "block" }}>{nova ? "Nova trilha" : `Versão ${trilha.versao || 1}`}</span>
        <h2 style={{ marginTop: 4 }}>{trilha.nome || "Trilha sem nome"}</h2>

        <div className="card" style={{ marginBottom: 20 }}>
          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="t-nome">Nome da trilha</label>
              <input id="t-nome" value={trilha.nome} onChange={(e) => mudar({ nome: e.target.value })} placeholder="Ex.: Robótica com competição" />
            </div>
            <div className="field">
              <label htmlFor="t-publico">Público</label>
              <input id="t-publico" value={trilha.publico || ""} onChange={(e) => mudar({ publico: e.target.value })} placeholder="Ex.: 8º e 9º ano" />
            </div>
          </div>
          <div className="field">
            <label htmlFor="t-desc">Descrição</label>
            <textarea id="t-desc" value={trilha.descricao || ""} onChange={(e) => mudar({ descricao: e.target.value })} style={{ minHeight: 60 }} />
          </div>
          <div className="field" style={{ maxWidth: 220, marginBottom: 0 }}>
            <label htmlFor="t-dur">Duração (semanas)</label>
            <input id="t-dur" type="number" min="1" max="52" value={trilha.duracaoSemanas} onChange={(e) => mudar({ duracaoSemanas: e.target.value })} />
          </div>
        </div>

        <h3 style={{ fontSize: "1.1rem", marginBottom: 12 }}>Fases</h3>
        <div style={{ display: "grid", gap: 12 }}>
          {trilha.fases.map((f, i) => {
            const d = f.desafios[0] || {};
            return (
              <section key={f.id} className="card editor-fase">
                <div className="editor-fase-cab">
                  <span className="editor-fase-n mono">{String(i + 1).padStart(2, "0")}</span>
                  <input aria-label={`Nome da fase ${i + 1}`} value={f.nome} onChange={(e) => mudarFase(i, { nome: e.target.value })} placeholder="Nome da fase" style={{ flex: 1, minWidth: 0 }} />
                  <div className="editor-fase-botoes">
                    <button type="button" className="btn btn-secondary" aria-label="Subir fase" disabled={i === 0} onClick={() => { setTrilha(moverFase(trilha, i, -1)); setAlterada(true); }}>↑</button>
                    <button type="button" className="btn btn-secondary" aria-label="Descer fase" disabled={i === trilha.fases.length - 1} onClick={() => { setTrilha(moverFase(trilha, i, 1)); setAlterada(true); }}>↓</button>
                    <button type="button" className="btn btn-secondary" aria-label="Remover fase" onClick={() => { setTrilha(removerFase(trilha, i)); setAlterada(true); }}>×</button>
                  </div>
                </div>
                <div className="grid grid-2" style={{ marginTop: 12 }}>
                  <div className="grid grid-2" style={{ gap: 10 }}>
                    <div className="field">
                      <label htmlFor={`f-ini-${f.id}`}>Semana inicial</label>
                      <input id={`f-ini-${f.id}`} type="number" min="1" value={f.semanaInicio} onChange={(e) => mudarFase(i, { semanaInicio: Number(e.target.value) })} />
                    </div>
                    <div className="field">
                      <label htmlFor={`f-fim-${f.id}`}>Semana final</label>
                      <input id={`f-fim-${f.id}`} type="number" min="1" value={f.semanaFim} onChange={(e) => mudarFase(i, { semanaFim: Number(e.target.value) })} />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor={`f-xp-${f.id}`}>XP ao aprovar</label>
                    <input id={`f-xp-${f.id}`} type="number" min="0" step="10" value={d.xp ?? 100} onChange={(e) => mudarDesafio(i, { xp: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor={`f-obj-${f.id}`}>Objetivo (o que a Coruja-guia explica)</label>
                  <textarea id={`f-obj-${f.id}`} value={f.objetivo} onChange={(e) => mudarFase(i, { objetivo: e.target.value })} style={{ minHeight: 60 }} />
                </div>
                <div className="grid grid-2">
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label htmlFor={`f-ent-${f.id}`}>O que a equipe entrega</label>
                    <input id={`f-ent-${f.id}`} value={d.entregavel || ""} onChange={(e) => mudarDesafio(i, { entregavel: e.target.value })} placeholder="Ex.: vídeo do robô completando a pista" />
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label htmlFor={`f-crit-${f.id}`}>Critério de avaliação</label>
                    <input id={`f-crit-${f.id}`} value={d.criterio || ""} onChange={(e) => mudarDesafio(i, { criterio: e.target.value })} placeholder="Ex.: completa sem ajuda em até 2 minutos" />
                  </div>
                </div>
              </section>
            );
          })}
        </div>
        <button type="button" className="btn btn-secondary" style={{ marginTop: 12 }} onClick={() => mudar({ fases: [...trilha.fases, novaFase(trilha)] })}>+ Adicionar fase</button>

        <h3 style={{ fontSize: "1.1rem", margin: "28px 0 12px" }}>Roadmap</h3>
        <div className="card"><RoadmapTrilha trilha={trilha} /></div>

        <div className="card" style={{ marginTop: 16, borderColor: problemas.length ? "var(--signal)" : "var(--forest)" }}>
          {problemas.length ? (
            <>
              <p style={{ marginTop: 0 }}><strong>Antes de usar numa turma, ajuste:</strong></p>
              <ul className="guia-falta">{problemas.map((p) => <li key={p}>{p}</li>)}</ul>
            </>
          ) : (
            <p style={{ margin: 0 }}>✓ Trilha pronta para usar numa turma. Turmas que já usam uma versão anterior continuam com a cópia delas até você atualizar na tela da turma.</p>
          )}
        </div>
      </div>

      <div className="guia-barra">
        <div className="guia-barra-in">
          <div className="guia-barra-txt" style={{ flex: 1, margin: 0 }} aria-live="polite">
            {estado === "salvando" ? "Salvando…" : estado === "salvo" ? "✓ Salvo" : estado === "erro" ? "Não salvou, tente de novo" : alterada ? "Alterações não salvas" : "Sem alterações"}
          </div>
          <button className="btn btn-primary" disabled={estado === "salvando" || (!alterada && !nova)} onClick={salvar}>Salvar trilha</button>
        </div>
      </div>
    </>
  );
}
