import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { collection, doc, query, updateDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import { useCollectionQuery, useDocument } from "../hooks/useFirestore";
import { STATUS } from "../data/stagesData";
import { etapasDaTrilha, snapshotParaTurma, totalSemanas, trilhaDaTurma } from "../lib/trilha";
import { MODELOS_DE_TRILHA } from "../data/trilhas";
import EscolherTrilha from "../components/EscolherTrilha";
import RoadmapTrilha from "../components/RoadmapTrilha";
import { MarcosExternos, PainelAtencao } from "../components/GestaoTurma";
import { alertasDaTurma, faseAtrasada } from "../lib/gestao";
import { formatarIntervalo, intervaloDaEtapa, semanaAtual } from "../lib/timeline";
import Topbar from "../components/Topbar";
import Loading from "../components/Loading";
import CopyField from "../components/CopyField";

const STATUS_COLOR_VAR = {
  [STATUS.A_FAZER]: "var(--border)",
  [STATUS.EM_ANDAMENTO]: "var(--gold)",
  [STATUS.EM_REVISAO]: "var(--review)",
  [STATUS.CONCLUIDO]: "var(--forest)",
};

export default function TurmaDetail() {
  const { turmaId } = useParams();
  const [editando, setEditando] = useState(false);
  const { data: turma, loading: turmaLoading } = useDocument(["turmas", turmaId]);
  const trilha = useMemo(() => trilhaDaTurma(turma), [turma]);
  const STAGES = useMemo(() => etapasDaTrilha(trilha), [trilha]);
  const semanasTrilha = totalSemanas(trilha);
  const { data: equipes, loading: equipesLoading } = useCollectionQuery(
    () => query(collection(db, "equipes"), where("turmaId", "==", turmaId)),
    [turmaId]
  );
  const { data: entregas } = useCollectionQuery(
    () => query(collection(db, "entregas"), where("turmaId", "==", turmaId)),
    [turmaId]
  );

  const { data: diarios } = useCollectionQuery(
    () => query(collection(db, "diarios"), where("turmaId", "==", turmaId)),
    [turmaId]
  );
  const alertas = useMemo(
    () => (turma ? alertasDaTurma({ turma, equipes, entregas, diarios, etapas: STAGES }) : []),
    [turma, equipes, entregas, diarios, STAGES]
  );

  const statusByEquipeEtapa = useMemo(() => {
    const map = {};
    for (const e of entregas) map[`${e.equipeId}_${e.etapaId}`] = e.status;
    return map;
  }, [entregas]);

  const equipesComAtencao = useMemo(() => {
    const comRevisaoPendente = new Set(
      entregas.filter((e) => e.status === STATUS.EM_REVISAO).map((e) => e.equipeId)
    );
    // Equipes com entrega esperando revisão aparecem primeiro — é o que o
    // professor precisa ver assim que abre a turma, não a lista crua.
    return [...equipes].sort((a, b) => {
      const aAtencao = comRevisaoPendente.has(a.id) ? 0 : 1;
      const bAtencao = comRevisaoPendente.has(b.id) ? 0 : 1;
      if (aAtencao !== bAtencao) return aAtencao - bAtencao;
      return a.nome.localeCompare(b.nome);
    }).map((eq) => ({ ...eq, precisaAtencao: comRevisaoPendente.has(eq.id) }));
  }, [equipes, entregas]);

  const kpis = useMemo(() => {
    const emRevisao = entregas.filter((e) => e.status === STATUS.EM_REVISAO).length;
    const concluidas = entregas.filter((e) => e.status === STATUS.CONCLUIDO).length;
    const totalPossivel = equipes.length * STAGES.length;
    return { emRevisao, concluidas, totalPossivel };
  }, [entregas, equipes, STAGES]);

  const semanaHoje = turma?.dataInicio ? semanaAtual(turma.dataInicio, semanasTrilha) : null;

  const linhaDoTempo = useMemo(() => {
    if (!turma?.dataInicio || equipes.length === 0) return [];
    const hoje = new Date();
    return STAGES.map((stage) => {
      const { inicio, fim } = intervaloDaEtapa(turma.dataInicio, stage);
      const concluidas = entregas.filter((e) => e.etapaId === stage.id && e.status === STATUS.CONCLUIDO).length;
      const prazoPassou = hoje > fim;
      const atrasada = prazoPassou && concluidas < equipes.length;
      const emAndamento = !prazoPassou && hoje >= inicio;
      return { stage, inicio, fim, concluidas, atrasada, emAndamento };
    });
  }, [turma?.dataInicio, entregas, equipes, STAGES]);

  async function handleTetoChange(novoTeto) {
    await updateDoc(doc(db, "turmas", turmaId), { tetoEtapa: Number(novoTeto) });
  }

  if (turmaLoading) return <Loading />;
  if (!turma) return <p className="page muted">Turma não encontrada.</p>;

  const linkConvite = `${window.location.origin}/aluno?codigo=${turma.codigo}`;

  return (
    <>
      <Topbar subtitle={turma.nome} />
      <div className="page">
        <div className="head-row">
          <div>
            <span className="eyebrow">{turma.disciplina}{turma.periodo ? ` · ${turma.periodo}` : ""}</span>
            <h2 style={{ marginTop: 4 }}>{turma.nome}</h2>
          </div>
          <button className="btn btn-secondary" onClick={() => setEditando((v) => !v)}>
            {editando ? "Cancelar" : "Editar turma"}
          </button>
        </div>

        {editando && <EditarTurmaForm turma={turma} onDone={() => setEditando(false)} />}

        <div className="grid grid-2" style={{ marginBottom: 20 }}>
          <div className="card">
            <CopyField label="Código da turma" value={turma.codigo} />
          </div>
          <div className="card">
            <CopyField label="Link de convite" value={linkConvite} mono={false} />
          </div>
        </div>

        <PainelAtencao alertas={alertas} turmaId={turmaId} />

        <div className="kpi-row" style={{ marginBottom: 20 }}>
          <div className="kpi-card">
            <span className="n">{equipes.length}</span>
            <span className="lbl">{equipes.length === 1 ? "Equipe" : "Equipes"}</span>
          </div>
          <div className={`kpi-card ${kpis.emRevisao > 0 ? "is-alert" : ""}`}>
            <span className="n">{kpis.emRevisao}</span>
            <span className="lbl">Para revisar</span>
          </div>
          <div className="kpi-card">
            <span className="n">
              {kpis.concluidas}
              <span className="muted" style={{ fontSize: "1rem" }}>/{kpis.totalPossivel}</span>
            </span>
            <span className="lbl">Entregas concluídas</span>
          </div>
        </div>

        {turma.dataInicio && equipes.length > 0 && (
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8 }}>
              <p className="eyebrow" style={{ marginBottom: 10 }}>Linha do tempo do semestre</p>
              <span className="muted" style={{ fontSize: ".82rem" }}>
                {semanaHoje === 0 && "A turma ainda não começou"}
                {semanaHoje >= 1 && semanaHoje <= semanasTrilha && `Estamos na semana ${semanaHoje} de ${semanasTrilha}`}
                {semanaHoje === semanasTrilha + 1 && `As ${semanasTrilha} semanas já passaram`}
              </span>
            </div>
            <div className="timeline-strip">
              {linhaDoTempo.map(({ stage, inicio, fim, concluidas, atrasada, emAndamento }) => (
                <div key={stage.id} className={`timeline-card ${atrasada ? "is-late" : ""} ${emAndamento ? "is-now" : ""}`}>
                  {emAndamento && <span className="timeline-now-badge">Semana atual</span>}
                  <span className="mono muted" style={{ fontSize: ".68rem" }}>{String(stage.id).padStart(2, "0")} · {stage.semana}</span>
                  <strong style={{ display: "block", fontSize: ".92rem", margin: "3px 0" }}>{stage.nome}</strong>
                  <span className="muted" style={{ fontSize: ".76rem" }}>{formatarIntervalo(inicio, fim)}</span>
                  <div className="timeline-progress">
                    <div
                      className="timeline-progress-fill"
                      style={{ width: `${(concluidas / equipes.length) * 100}%`, background: atrasada ? "var(--signal)" : "var(--forest)" }}
                    />
                  </div>
                  <span className="mono" style={{ fontSize: ".72rem", color: atrasada ? "var(--signal)" : "var(--muted)" }}>
                    {concluidas}/{equipes.length} equipes {atrasada ? "· atrasada" : "concluíram"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {!turma.dataInicio && equipes.length > 0 && (
          <div className="card" style={{ marginBottom: 24 }}>
            <p style={{ margin: 0, fontSize: ".9rem" }}>
              <strong>Defina a data de início</strong> em "Editar turma" para ver a linha do tempo do semestre,
              com o prazo de cada etapa e quais equipes estão atrasadas.
            </p>
          </div>
        )}

        <TrilhaDaTurma turma={turma} turmaId={turmaId} trilha={trilha} totalEntregas={entregas.length} />

        <MarcosExternos turma={turma} turmaId={turmaId} />

        <div className="card" style={{ marginBottom: 24, display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="teto">Teto de etapa da turma</label>
            <select id="teto" value={turma.tetoEtapa} onChange={(e) => handleTetoChange(e.target.value)}>
              {STAGES.map((s, i) => (
                <option key={s.id} value={s.id}>
                  Etapa {i + 1} · {s.nome}
                </option>
              ))}
            </select>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: ".85rem", maxWidth: "42ch" }}>
            Nenhuma equipe consegue abrir uma etapa além deste teto — é o ritmo geral do semestre.
          </p>
        </div>

        {equipesLoading ? (
          <p className="muted">carregando equipes…</p>
        ) : equipes.length === 0 ? (
          <div className="empty-state card">
            <p style={{ marginBottom: 4 }}>Nenhuma equipe entrou nesta turma ainda.</p>
            <p className="muted" style={{ margin: 0, fontSize: ".88rem" }}>
              Compartilhe o código ou o link de convite acima com a turma.
            </p>
          </div>
        ) : (
          <>
            <div className="table-scroll">
              <table className="matrix">
                <thead>
                  <tr>
                    <th>Equipe</th>
                    {STAGES.map((s) => (
                      <th key={s.id}>{String(s.id).padStart(2, "0")}</th>
                    ))}
                    <th>ODS</th>
                  </tr>
                </thead>
                <tbody>
                  {equipesComAtencao.map((eq) => (
                    <tr key={eq.id} className={eq.precisaAtencao ? "needs-attention" : ""}>
                      <td>
                        <Link
                          to={`/professor/turmas/${turmaId}/equipes/${eq.id}`}
                          title={eq.precisaAtencao ? "Tem entrega esperando revisão" : undefined}
                          style={{ display: "flex", alignItems: "center", gap: 8 }}
                        >
                          <span className="matrix-avatar">
                            {eq.avatarUrl ? <img src={eq.avatarUrl} alt="" /> : "🌱"}
                          </span>
                          {eq.nome}
                        </Link>
                      </td>
                      {STAGES.map((s) => {
                        const status = statusByEquipeEtapa[`${eq.id}_${s.id}`] || STATUS.A_FAZER;
                        const atrasada = s.id <= (turma.tetoEtapa || STAGES.length) && faseAtrasada(turma.dataInicio, s, status);
                        return (
                          <td key={s.id}>
                            <Link
                              className="stagecell-link"
                              to={`/professor/turmas/${turmaId}/equipes/${eq.id}?etapa=${s.id}`}
                              title={`${s.nome}: ${status}${atrasada ? " · atrasada" : ""}`}
                            >
                              <div className={`stagecell ${atrasada ? "is-late" : ""}`} style={{ background: STATUS_COLOR_VAR[status] }} />
                            </Link>
                          </td>
                        );
                      })}
                      <td>{eq.ods ? `ODS ${eq.ods}` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="legend">
              <span className="item"><span className="dot" style={{ background: "var(--border)" }} />A fazer</span>
              <span className="item"><span className="dot" style={{ background: "var(--gold)" }} />Em andamento</span>
              <span className="item"><span className="dot" style={{ background: "var(--review)" }} />Em revisão</span>
              <span className="item"><span className="dot" style={{ background: "var(--forest)" }} />Concluído</span>
              <span className="item"><span className="dot stagecell is-late" style={{ background: "var(--border)" }} />Atrasada</span>
              <span className="item">Clique numa célula pra abrir aquela etapa direto</span>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function EditarTurmaForm({ turma, onDone }) {
  const [nome, setNome] = useState(turma.nome);
  const [disciplina, setDisciplina] = useState(turma.disciplina || "");
  const [periodo, setPeriodo] = useState(turma.periodo || "");
  const [dataInicio, setDataInicio] = useState(turma.dataInicio || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await updateDoc(doc(db, "turmas", turma.id), {
        nome: nome.trim(),
        disciplina: disciplina.trim(),
        periodo: periodo.trim(),
        dataInicio: dataInicio || null,
      });
      onDone();
    } catch (err) {
      setError("Não foi possível salvar as alterações. Tente novamente.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card" style={{ marginBottom: 20 }}>
      <div className="grid grid-2">
        <div className="field">
          <label htmlFor="editNome">Nome da turma</label>
          <input id="editNome" value={nome} onChange={(e) => setNome(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="editDisciplina">Disciplina</label>
          <input id="editDisciplina" value={disciplina} onChange={(e) => setDisciplina(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="editPeriodo">Período letivo</label>
          <input id="editPeriodo" value={periodo} onChange={(e) => setPeriodo(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="editDataInicio">Início da semana 1</label>
          <input id="editDataInicio" type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
        </div>
      </div>
      {error && <p className="error-text">{error}</p>}
      <button className="btn btn-primary" type="submit" disabled={busy}>
        {busy ? "Salvando…" : "Salvar alterações"}
      </button>
    </form>
  );
}

// Qual trilha a turma segue, com a prévia do roadmap, a troca de trilha e a atualização
// para a versão nova de uma trilha própria. A turma guarda uma cópia: nada muda sozinho.
function TrilhaDaTurma({ turma, turmaId, trilha, totalEntregas }) {
  const [trocando, setTrocando] = useState(false);
  const [escolhida, setEscolhida] = useState(null);
  const [verRoadmap, setVerRoadmap] = useState(false);
  const ehModelo = MODELOS_DE_TRILHA.some((m) => m.id === (turma.trilhaId || trilha.id));
  const { data: original } = useDocument(!ehModelo && turma.trilhaId ? ["trilhas", turma.trilhaId] : [null]);
  const versaoNova = original && (original.versao || 1) > (turma.trilhaVersao || 1);

  async function aplicar(t) {
    const fases = t.fases.length;
    await updateDoc(doc(db, "turmas", turmaId), {
      ...snapshotParaTurma(t),
      tetoEtapa: Math.min(Number(turma.tetoEtapa) || 1, t.fases[fases - 1]?.id || 1),
    });
    setTrocando(false);
    setEscolhida(null);
  }

  return (
    <div className="card" style={{ marginBottom: 24 }}>
      <div className="head-row" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">Trilha da turma</span>
          <h4 style={{ margin: "4px 0 0" }}>{trilha.nome}</h4>
          <p className="muted" style={{ margin: "2px 0 0", fontSize: ".85rem" }}>
            {trilha.duracaoSemanas} semanas · {trilha.fases.length} fases{turma.trilhaVersao ? ` · versão ${turma.trilhaVersao}` : ""}
          </p>
        </div>
        <div className="trilha-acoes">
          <button className="btn btn-secondary" onClick={() => setVerRoadmap((v) => !v)}>{verRoadmap ? "Fechar roadmap" : "Ver roadmap"}</button>
          <button className="btn btn-secondary" onClick={() => setTrocando((v) => !v)}>{trocando ? "Cancelar" : "Trocar trilha"}</button>
        </div>
      </div>

      {versaoNova && (
        <div className="guia-aviso is-revisao" style={{ margin: "14px 0 0" }}>
          <span>Há uma versão nova desta trilha (versão {original.versao}). As equipes continuam onde estão.</span>
          <button className="btn btn-primary" onClick={() => aplicar({ ...original, id: turma.trilhaId })}>Atualizar a turma</button>
        </div>
      )}

      {verRoadmap && <div style={{ marginTop: 14 }}><RoadmapTrilha trilha={trilha} /></div>}

      {trocando && (
        <div style={{ marginTop: 14 }}>
          <EscolherTrilha professorId={turma.professorId} valorId={escolhida?.id || trilha.id} onEscolher={setEscolhida} />
          {escolhida && escolhida.id !== trilha.id && (
            <div className="guia-aviso is-ajuste" style={{ margin: "14px 0 0" }}>
              <span>
                Trocar para <strong>{escolhida.nome}</strong>?
                {totalEntregas > 0 && ` Já existem ${totalEntregas} entregas: elas continuam ligadas ao número da fase (a fase 1 continua sendo a fase 1).`}
              </span>
              <button className="btn btn-primary" onClick={() => aplicar(escolhida)}>Trocar trilha</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
