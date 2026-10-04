import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { addDoc, collection, doc, orderBy, query, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useCollectionQuery, useDocument } from "../hooks/useFirestore";
import { STATUS } from "../data/stagesData";
import { ODS } from "../data/odsData";
import { etapasDaTrilha, idEntrega, trilhaDaTurma } from "../lib/trilha";
import { dicaDoQueFalta, faltando, progresso, resumoEmTexto, roteiroDaEtapa } from "../lib/roteiro";
import Topbar from "../components/Topbar";
import Loading from "../components/Loading";
import StatusPill from "../components/StatusPill";
import FormularioEtapa from "../components/FormularioEtapa";
import RespostasView from "../components/RespostasView";
import PixelSprite from "../components/PixelSprite";
import { Celebracao, FalaCoruja } from "../components/Jogo";

const ESPERA_AUTOSAVE_MS = 1200;

// Uma etapa da jornada, conduzida em três partes: Entender (o que fazer e por quê),
// Construir (o formulário próprio da etapa) e Enviar (o que falta e o envio ao professor).
// O rascunho salva sozinho enquanto a equipe escreve.
export default function EtapaDetail() {
  const { etapaId } = useParams();
  const stageId = Number(etapaId);
  const { user, profile } = useAuth();
  const { data: equipe } = useDocument(profile?.equipeId ? ["equipes", profile.equipeId] : [null]);
  const { data: turma } = useDocument(equipe?.turmaId ? ["turmas", equipe.turmaId] : [null]);
  const trilha = trilhaDaTurma(turma);
  const etapas = useMemo(() => etapasDaTrilha(trilha), [trilha]);
  const indice = etapas.findIndex((s) => s.id === stageId);
  const stage = etapas[indice];
  const proxima = etapas[indice + 1];
  const roteiro = roteiroDaEtapa(trilha, stageId);

  const entregaId = profile?.equipeId ? idEntrega(profile.equipeId, stageId) : null;
  const { data: entrega, loading } = useDocument(entregaId ? ["entregas", entregaId] : [null]);
  const { data: feedbacks } = useCollectionQuery(
    () => (entregaId ? query(collection(db, "entregas", entregaId, "feedbacks"), orderBy("criadoEm")) : null),
    [entregaId]
  );

  const [respostas, setRespostas] = useState({});
  const [sujo, setSujo] = useState(false);
  const [salvamento, setSalvamento] = useState("ocioso"); // ocioso | salvando | salvo | erro
  const [enviando, setEnviando] = useState(false);
  const [comentario, setComentario] = useState("");
  const [celebrar, setCelebrar] = useState(null);
  const carregadoDe = useRef(null);

  // Carrega as respostas uma vez por etapa. Depois disso o estado local manda: o eco do
  // próprio autosave voltando pelo onSnapshot não pode apagar o que a pessoa está digitando.
  useEffect(() => {
    if (loading || !entregaId || carregadoDe.current === entregaId) return;
    carregadoDe.current = entregaId;
    setRespostas(entrega?.respostas || {});
    setSujo(false);
  }, [loading, entregaId, entrega]);

  const status = entrega?.status || STATUS.A_FAZER;
  const somenteLeitura = status === STATUS.CONCLUIDO || status === STATUS.EM_REVISAO;
  const odsNome = ODS.find((o) => o.numero === equipe?.ods)?.nome;
  const contexto = { ods: equipe?.ods, odsNome };
  const prog = progresso(roteiro, respostas, contexto);
  const pendencias = faltando(roteiro, respostas, contexto);

  async function gravar(novoStatus) {
    const primeiroLink = roteiro.campos.find((c) => c.tipo === "link" && respostas[c.id]);
    await setDoc(
      doc(db, "entregas", entregaId),
      {
        equipeId: profile.equipeId,
        turmaId: equipe.turmaId,
        professorId: equipe.professorId,
        etapaId: stageId,
        respostas,
        texto: resumoEmTexto(roteiro, respostas, contexto),
        link: primeiroLink ? respostas[primeiroLink.id].trim() : "",
        status: novoStatus,
        atualizadoEm: serverTimestamp(),
        ...(novoStatus === STATUS.EM_REVISAO ? { enviadoEm: serverTimestamp() } : {}),
      },
      { merge: true }
    );
  }

  // Troféu na primeira vez que a equipe abre uma etapa já aprovada.
  useEffect(() => {
    if (!entregaId || entrega?.status !== STATUS.CONCLUIDO) return;
    const chave = `estufa:trofeu:${entregaId}`;
    try {
      if (localStorage.getItem(chave)) return;
      localStorage.setItem(chave, "1");
    } catch {
      return;
    }
    setCelebrar({
      sprite: "trofeu",
      titulo: "Missão cumprida!",
      texto: `O professor aprovou esta etapa. +${stage?.xp ?? 100} XP para a guilda!`,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entregaId, entrega?.status]);

  // Autosave do rascunho
  useEffect(() => {
    if (!sujo || somenteLeitura || !equipe) return;
    const t = setTimeout(async () => {
      setSalvamento("salvando");
      try {
        await gravar(STATUS.EM_ANDAMENTO);
        setSujo(false);
        setSalvamento("salvo");
      } catch {
        setSalvamento("erro");
      }
    }, ESPERA_AUTOSAVE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [respostas, sujo, somenteLeitura, equipe]);

  if (!stage) return <p className="page muted">Etapa não encontrada.</p>;
  if (loading || !equipe) return <Loading />;

  const limite = Math.min(equipe.etapaAtual || 1, turma?.tetoEtapa || etapas.length);
  if (stage.id > limite) {
    return (
      <div className="jogo">
        <Topbar subtitle={stage.nome} />
        <div className="page" style={{ maxWidth: 640 }}>
          <div className="card guia-trancada">
            <PixelSprite nome="cadeado" tamanho={48} />
            <h3>Esta etapa ainda está trancada</h3>
            <p className="muted">Ela abre quando o professor aprovar a etapa anterior. Continue de onde vocês pararam.</p>
            <Link to={`/equipe/etapas/${limite}`} className="btn btn-primary">Ir para a etapa atual</Link>
          </div>
        </div>
      </div>
    );
  }

  function mudar(novas) {
    setRespostas(novas);
    setSujo(true);
    setSalvamento("ocioso");
  }

  async function enviar() {
    if (!prog.completo) return;
    setEnviando(true);
    try {
      await gravar(STATUS.EM_REVISAO);
      setSujo(false);
      setCelebrar({
        sprite: "bau",
        titulo: "Missão enviada!",
        texto: "A Coruja levou o pergaminho até o professor. Quando ele aprovar, a guilda ganha o XP e a próxima etapa abre.",
      });
    } finally {
      setEnviando(false);
    }
  }

  async function reabrir() {
    setEnviando(true);
    try {
      await gravar(STATUS.EM_ANDAMENTO);
    } finally {
      setEnviando(false);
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

  const ultimoDoProfessor = [...feedbacks].reverse().find((f) => f.papel === "professor");
  const pediuAjuste = status === STATUS.EM_ANDAMENTO && ultimoDoProfessor;
  const proximaAberta = proxima && proxima.id <= limite;
  const legado = entrega && !entrega.respostas && (entrega.texto || entrega.link);

  return (
    <div className="jogo">
      <Topbar subtitle={stage.nome} />
      <div className="page guia" style={{ maxWidth: 760 }}>
        <Link to="/equipe" className="guia-voltar px-placa">← Mapa da jornada</Link>
        <div className="guia-trilho" aria-hidden="true">
          {etapas.map((e, i) => (
            <span key={e.id} className={`guia-trilho-ponto ${i < indice ? "is-antes" : ""} ${i === indice ? "is-aqui" : ""}`} />
          ))}
        </div>
        <div className="px-placa" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between" }}>
          <div>
            <span className="eyebrow">Missão {indice + 1} de {etapas.length} · {stage.semana}</span>
            <h2 style={{ margin: "2px 0 0" }}>{stage.nome}</h2>
          </div>
          <StatusPill status={status} />
        </div>

        {status === STATUS.CONCLUIDO && (
          <div className="guia-aviso is-ok" role="status">
            <div>
              <strong>Etapa aprovada! 🎉</strong>
              {typeof entrega?.nota === "number" && <span> Nota {entrega.nota}.</span>}
              {!proxima && <span> Vocês completaram a jornada!</span>}
              {proxima && !proximaAberta && <span className="muted"> A próxima etapa abre quando o professor liberar.</span>}
            </div>
            {proximaAberta && (
              <Link to={`/equipe/etapas/${proxima.id}`} className="btn btn-primary">Próxima: {proxima.nome} →</Link>
            )}
          </div>
        )}
        {status === STATUS.EM_REVISAO && (
          <div className="guia-aviso is-revisao" role="status">
            <div><strong>Enviado para o professor.</strong> Agora é com ele. Se lembrarem de algo, dá para reabrir e ajustar.</div>
            <button className="btn btn-secondary" disabled={enviando} onClick={reabrir}>Reabrir para ajustar</button>
          </div>
        )}
        {pediuAjuste && (
          <div className="guia-aviso is-ajuste" role="status">
            <div><strong>O professor comentou:</strong> “{ultimoDoProfessor.texto}”</div>
            <a href="#conversa" className="btn btn-secondary">Ver conversa</a>
          </div>
        )}

        <section className="guia-parte">
          <h3 className="guia-parte-titulo"><span className="guia-parte-n">1</span> Entender</h3>
          <FalaCoruja>
            <p style={{ marginTop: 0 }}>{roteiro.intro || stage.objetivo}</p>
            {roteiro.passos.length > 0 && (
              <>
                <p className="guia-sub">O que fazer</p>
                <ol className="guia-passos">
                  {roteiro.passos.map((p) => <li key={p}>{p}</li>)}
                </ol>
              </>
            )}
            <div className="guia-meta">
              <p><strong>Entregável:</strong> {stage.entregavel}</p>
              <p><strong>O professor avalia:</strong> {stage.avaliacao}</p>
            </div>
            {roteiro.dica && <p className="guia-dica"><span aria-hidden="true">💡</span> {roteiro.dica}</p>}
            <p className="missao-recompensa" style={{ margin: "12px 0 0" }}>
              <PixelSprite nome="estrela" tamanho={22} /> Recompensa: {stage.xp} XP quando o professor aprovar
            </p>
          </FalaCoruja>
        </section>

        <section className="guia-parte">
          <h3 className="guia-parte-titulo"><span className="guia-parte-n">2</span> Construir</h3>
          {legado && (
            <div className="card" style={{ marginBottom: 14 }}>
              <p className="guia-sub" style={{ marginTop: 0 }}>Enviado antes do novo formulário</p>
              <RespostasView roteiro={roteiro} entrega={entrega} equipe={equipe} />
            </div>
          )}
          <FormularioEtapa
            roteiro={roteiro}
            respostas={respostas}
            onChange={mudar}
            disabled={somenteLeitura}
            contexto={contexto}
            equipe={equipe}
            equipeId={profile.equipeId}
          />
        </section>

        <section className="guia-parte">
          <h3 className="guia-parte-titulo"><span className="guia-parte-n">3</span> Enviar</h3>
          <div className="card">
            {prog.completo ? (
              <p style={{ margin: 0 }}>Tudo pronto. Revisem juntos e enviem para o professor.</p>
            ) : (
              <>
                <p style={{ marginTop: 0 }}>Para enviar, falta:</p>
                <ul className="guia-falta">
                  {pendencias.map((c) => <li key={c.id}>{dicaDoQueFalta(c, respostas[c.id])}</li>)}
                </ul>
              </>
            )}
          </div>
        </section>

        <hr className="divider" />
        <h4 id="conversa" className="titulo-claro">Conversa com o professor</h4>
        <div className="thread">
          {feedbacks.map((f) => (
            <div key={f.id} className={`thread-item ${f.papel === "professor" ? "from-professor" : ""}`}>
              <span className="who">{f.autorNome}</span>
              <p style={{ margin: 0 }}>{f.texto}</p>
            </div>
          ))}
          {feedbacks.length === 0 && <p className="muted">Ainda sem mensagens. Podem perguntar à vontade.</p>}
        </div>
        <form onSubmit={handleComentario} style={{ display: "flex", gap: 8 }}>
          <input
            aria-label="Mensagem para o professor"
            placeholder="Escrever para o professor…"
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
            style={{ flex: 1 }}
          />
          <button className="btn btn-primary" type="submit">Enviar</button>
        </form>
      </div>

      {!somenteLeitura && (
        <div className="guia-barra">
          <div className="guia-barra-in">
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="guia-barra-txt">
                <span className="moedas" aria-hidden="true">
                  {Array.from({ length: prog.total }, (_, i) => (
                    <PixelSprite key={i} nome={i < prog.prontos ? "moeda" : "moedaVazia"} tamanho={16} />
                  ))}
                </span>
                <strong>{prog.prontos} de {prog.total}</strong> objetivos
                <span className="muted" aria-live="polite">
                  {salvamento === "salvando" && " · salvando…"}
                  {salvamento === "salvo" && " · rascunho salvo"}
                  {salvamento === "erro" && " · não salvou, confira a internet"}
                </span>
              </div>
              <div className="xp-bar" aria-hidden="true">
                <div className="xp-bar-fill" style={{ width: `${prog.total ? (prog.prontos / prog.total) * 100 : 0}%` }} />
              </div>
            </div>
            <button className="btn btn-primary" disabled={!prog.completo || enviando} onClick={enviar}>
              Enviar para o professor
            </button>
          </div>
        </div>
      )}
      <Celebracao aberta={Boolean(celebrar)} {...(celebrar || {})} onFechar={() => setCelebrar(null)} />
    </div>
  );
}
