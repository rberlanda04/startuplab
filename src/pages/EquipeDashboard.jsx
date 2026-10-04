import { useMemo } from "react";
import { Link } from "react-router-dom";
import { collection, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useCollectionQuery, useDocument } from "../hooks/useFirestore";
import { STATUS } from "../data/stagesData";
import { etapasDaTrilha, trilhaDaTurma } from "../lib/trilha";
import { progresso, roteiroDaEtapa } from "../lib/roteiro";
import { calcularConquistas, calcularXp } from "../lib/gamification";
import Topbar from "../components/Topbar";
import Loading from "../components/Loading";
import AvatarUpload from "../components/AvatarUpload";

export default function EquipeDashboard() {
  const { profile } = useAuth();
  const { data: equipe, loading: equipeLoading } = useDocument(
    profile?.equipeId ? ["equipes", profile.equipeId] : [null]
  );
  const { data: turma } = useDocument(equipe?.turmaId ? ["turmas", equipe.turmaId] : [null]);
  const { data: entregas } = useCollectionQuery(
    () => (profile?.equipeId ? query(collection(db, "entregas"), where("equipeId", "==", profile.equipeId)) : null),
    [profile?.equipeId]
  );
  const { data: diarios } = useCollectionQuery(
    () => (profile?.equipeId ? query(collection(db, "diarios"), where("equipeId", "==", profile.equipeId)) : null),
    [profile?.equipeId]
  );

  const statusByEtapa = useMemo(() => {
    const map = {};
    for (const e of entregas) map[e.etapaId] = e.status;
    return map;
  }, [entregas]);

  const trilha = useMemo(() => trilhaDaTurma(turma), [turma]);
  const STAGES = useMemo(() => etapasDaTrilha(trilha), [trilha]);
  const xp = useMemo(() => calcularXp({ equipe, entregas, diarios, trilha }), [equipe, entregas, diarios, trilha]);
  const conquistas = useMemo(() => calcularConquistas({ equipe, entregas, diarios, trilha }), [equipe, entregas, diarios, trilha]);

  if (equipeLoading || !equipe) return <Loading />;

  const etapaAtual = equipe.etapaAtual || 1;
  const teto = turma?.tetoEtapa || STAGES.length;
  const limite = Math.min(etapaAtual, teto);
  const xpPct = Math.round((xp.xpNoNivel / xp.xpParaProximoNivel) * 100);

  return (
    <>
      <Topbar subtitle={turma?.nome} />
      <div className="page">
        <div className="head-row">
          <div>
            <span className="eyebrow">Guilda · {equipe.ods ? `ODS ${equipe.ods}` : "elemento a definir"}</span>
            <h2 style={{ marginTop: 4 }}>{equipe.nome}</h2>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link to="/equipe/projeto" className="btn btn-secondary">Documento do projeto</Link>
            <Link to="/equipe/diario" className="btn btn-secondary">Grimório (diário de bordo)</Link>
          </div>
        </div>

        <div className="rpg-status card pixel-border">
          <AvatarUpload equipeId={profile.equipeId} avatarUrl={equipe.avatarUrl} editavel />
          <div className="rpg-level-badge">
            <span className="n">{xp.nivel}</span>
            <span className="lbl">Nível</span>
          </div>
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span className="mono muted" style={{ fontSize: ".72rem" }}>EXPERIÊNCIA</span>
              <span className="mono muted" style={{ fontSize: ".72rem" }}>{xp.xpNoNivel}/{xp.xpParaProximoNivel} XP</span>
            </div>
            <div className="xp-bar">
              <div className="xp-bar-fill" style={{ width: `${xpPct}%` }} />
            </div>
          </div>
          <div className="rpg-badges">
            {conquistas.map((c) => (
              <span
                key={c.id}
                className={`rpg-badge ${c.conquistada ? "is-earned" : ""}`}
                title={`${c.nome} — ${c.descricao}${c.conquistada ? "" : " (ainda não conquistada)"}`}
              >
                {c.icone}
              </span>
            ))}
          </div>
        </div>

        <ProximaMissao etapas={STAGES} entregas={entregas} limite={limite} trilha={trilha} equipe={equipe} />

        <p className="eyebrow pixel-font" style={{ margin: "24px 0 10px", fontSize: ".6rem", lineHeight: 1.8 }}>Mapa da jornada</p>
        <p className="muted" style={{ marginTop: 0, marginBottom: 16, fontSize: ".88rem" }}>
          Cada território é uma etapa da metodologia. Conclua a atual para avançar pela trilha.
        </p>

        <div className="rpg-map">
          {STAGES.map((stage) => {
            const status = statusByEtapa[stage.id] || STATUS.A_FAZER;
            const locked = stage.id > limite;
            const isCurrent = stage.id === limite && status !== STATUS.CONCLUIDO;
            const isDone = status === STATUS.CONCLUIDO;

            const nodeClass = [
              "rpg-node-badge",
              isDone ? "is-done" : "",
              isCurrent ? "is-current" : "",
              locked ? "is-locked" : "",
              !locked && status === STATUS.EM_REVISAO ? "is-review" : "",
            ].join(" ");

            const inner = (
              <>
                <div className={nodeClass}>
                  {isDone ? "✓" : locked ? "🔒" : String(stage.id).padStart(2, "0")}
                </div>
                <div className="rpg-node-body">
                  {isCurrent && <span className="rpg-here">Você está aqui</span>}
                  <span className="mono muted" style={{ fontSize: ".68rem" }}>{stage.semana}</span>
                  <strong style={{ display: "block", fontSize: "1rem" }}>{stage.nome}</strong>
                  <span className="muted" style={{ fontSize: ".82rem" }}>{stage.objetivo}</span>
                </div>
              </>
            );

            return locked ? (
              <div key={stage.id} className="rpg-node is-locked">{inner}</div>
            ) : (
              <Link key={stage.id} to={`/equipe/etapas/${stage.id}`} className="rpg-node">
                {inner}
              </Link>
            );
          })}
        </div>

        {teto < STAGES.length && (
          <p className="muted" style={{ marginTop: 12, fontSize: ".85rem" }}>
            O mestre (professor) liberou o reino até a etapa {teto} por enquanto.
          </p>
        )}
      </div>
    </>
  );
}

// O que a equipe deve fazer agora, em uma frase e um botão. É a porta de entrada da
// jornada: ninguém precisa adivinhar qual etapa abrir nem o que falta nela.
function ProximaMissao({ etapas, entregas, limite, trilha, equipe }) {
  const porEtapa = Object.fromEntries(entregas.map((e) => [e.etapaId, e]));
  const todasConcluidas = etapas.every((e) => porEtapa[e.id]?.status === STATUS.CONCLUIDO);
  if (todasConcluidas) {
    return (
      <div className="card missao">
        <span className="eyebrow">Jornada completa</span>
        <h3 style={{ margin: 0 }}>Vocês concluíram todas as etapas! 👑</h3>
        <div className="missao-acoes"><Link to="/equipe/projeto" className="btn btn-primary">Ver o Documento do Projeto</Link></div>
      </div>
    );
  }

  const atual = etapas.find((e) => e.id === limite) || etapas[0];
  const entrega = porEtapa[atual.id];
  const status = entrega?.status || STATUS.A_FAZER;
  const roteiro = roteiroDaEtapa(trilha, atual.id);
  const prog = progresso(roteiro, entrega?.respostas || {}, { ods: equipe?.ods });
  const n = etapas.indexOf(atual) + 1;

  let titulo, texto, botao;
  if (status === STATUS.CONCLUIDO) {
    titulo = `${atual.nome}: aprovada!`;
    texto = "A próxima etapa abre quando o professor liberar. Enquanto isso, escrevam o diário de bordo da semana.";
    botao = { to: "/equipe/diario", rotulo: "Escrever no diário" };
  } else if (status === STATUS.EM_REVISAO) {
    titulo = `${atual.nome}: com o professor`;
    texto = "Vocês enviaram esta etapa. Aguardem a revisão; se ele comentar, aparece aqui.";
    botao = { to: `/equipe/etapas/${atual.id}`, rotulo: "Ver o envio" };
  } else if (status === STATUS.EM_ANDAMENTO) {
    titulo = `Continuem: ${atual.nome}`;
    texto = `${prog.prontos} de ${prog.total} itens prontos. ${prog.completo ? "Já dá para enviar!" : "Falta pouco."}`;
    botao = { to: `/equipe/etapas/${atual.id}`, rotulo: prog.completo ? "Revisar e enviar" : "Continuar" };
  } else {
    titulo = `Comecem: ${atual.nome}`;
    texto = atual.objetivo;
    botao = { to: `/equipe/etapas/${atual.id}`, rotulo: "Começar a etapa" };
  }

  return (
    <div className="card missao" style={{ marginTop: 20 }}>
      <span className="eyebrow">Próxima missão · etapa {n} de {etapas.length}</span>
      <h3 style={{ margin: 0 }}>{titulo}</h3>
      <p style={{ margin: 0 }}>{texto}</p>
      {status === STATUS.EM_ANDAMENTO && (
        <div className="xp-bar" aria-hidden="true"><div className="xp-bar-fill" style={{ width: `${prog.total ? (prog.prontos / prog.total) * 100 : 0}%` }} /></div>
      )}
      <div className="missao-acoes"><Link to={botao.to} className="btn btn-primary">{botao.rotulo} →</Link></div>
    </div>
  );
}
