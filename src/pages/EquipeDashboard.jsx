import { useMemo } from "react";
import { Link } from "react-router-dom";
import { collection, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useCollectionQuery, useDocument } from "../hooks/useFirestore";
import { STATUS } from "../data/stagesData";
import { etapasDaTrilha, trilhaDaTurma } from "../lib/trilha";
import { progresso, roteiroDaEtapa } from "../lib/roteiro";
import { marcosFuturos } from "../lib/gestao";
import { calcularConquistas, calcularXp } from "../lib/gamification";
import Topbar from "../components/Topbar";
import Loading from "../components/Loading";
import AvatarUpload from "../components/AvatarUpload";
import PixelSprite from "../components/PixelSprite";
import { FalaCoruja } from "../components/Jogo";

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

  const moedas = STAGES.filter((s) => statusByEtapa[s.id] === STATUS.CONCLUIDO).length;

  return (
    <div className="jogo">
      <Topbar subtitle={turma?.nome} />
      <div className="page" style={{ maxWidth: 900 }}>
        <div className="px-placa" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 10 }}>
          <div>
            <span className="eyebrow">Guilda · {equipe.ods ? `ODS ${equipe.ods}` : "elemento a definir"}</span>
            <h2 style={{ margin: "2px 0 0" }}>{equipe.nome}</h2>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <Link to="/equipe/projeto" className="btn btn-secondary">📜 Documento do projeto</Link>
            <Link to="/equipe/diario" className="btn btn-secondary">📖 Grimório</Link>
          </div>
        </div>

        <div className="rpg-status card">
          <AvatarUpload equipeId={profile.equipeId} avatarUrl={equipe.avatarUrl} editavel />
          <div className="rpg-level-badge">
            <span className="n">{xp.nivel}</span>
            <span className="lbl">Nível</span>
          </div>
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span className="eyebrow">Experiência</span>
              <span className="eyebrow">{xp.xpNoNivel}/{xp.xpParaProximoNivel} XP</span>
            </div>
            <div className="xp-bar">
              <div className="xp-bar-fill" style={{ width: `${xpPct}%` }} />
            </div>
            <div className="missao-recompensa" style={{ marginTop: 8 }}>
              <PixelSprite nome="moeda" tamanho={18} /> {moedas} de {STAGES.length} missões cumpridas
            </div>
          </div>
          <div className="rpg-badges">
            {conquistas.map((c) => (
              <span
                key={c.id}
                className={`rpg-badge ${c.conquistada ? "is-earned" : ""}`}
                title={`${c.nome}: ${c.descricao}${c.conquistada ? "" : " (ainda não conquistada)"}`}
              >
                {c.icone}
              </span>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          <ProximaMissao etapas={STAGES} entregas={entregas} limite={limite} trilha={trilha} equipe={equipe} />
        </div>

        {marcosFuturos(turma?.marcos).length > 0 && (
          <div className="px-placa marcos-guilda">
            {marcosFuturos(turma?.marcos).slice(0, 3).map((m) => (
              <span key={m.id}>📅 <strong>{m.titulo}</strong>{m.faltam === 0 ? ": é hoje!" : ` em ${m.faltam} ${m.faltam === 1 ? "dia" : "dias"}`}</span>
            ))}
          </div>
        )}

        <h3 className="titulo-claro" style={{ margin: "22px 4px 10px" }}>Mapa da jornada</h3>
        <div className="mundo">
          {STAGES.map((stage, i) => {
            const status = statusByEtapa[stage.id] || STATUS.A_FAZER;
            const locked = stage.id > limite;
            const isDone = status === STATUS.CONCLUIDO;
            const isCurrent = stage.id === limite && !isDone;
            const classe = ["mundo-no", isDone && "is-done", isCurrent && "is-current", locked && "is-locked", !locked && status === STATUS.EM_REVISAO && "is-review"].filter(Boolean).join(" ");
            const inner = (
              <>
                {isCurrent && <span className="mundo-aqui"><PixelSprite nome="bandeira" tamanho={26} titulo="Vocês estão aqui" /></span>}
                <span className="num">{isDone ? <PixelSprite nome="estrela" tamanho={24} /> : locked ? <PixelSprite nome="cadeado" tamanho={22} /> : String(i + 1).padStart(2, "0")}</span>
                <span style={{ minWidth: 0 }}>
                  <strong>{stage.nome}</strong>
                  <span className="sub">{stage.semana}{status === STATUS.EM_REVISAO ? " · com o professor" : isDone ? " · cumprida" : ""}</span>
                </span>
              </>
            );
            return (
              <div key={stage.id} className="mundo-linha">
                {locked ? (
                  <div className={classe} aria-label={`${stage.nome}: trancada`}>{inner}</div>
                ) : (
                  <Link to={`/equipe/etapas/${stage.id}`} className={classe}>{inner}</Link>
                )}
              </div>
            );
          })}
        </div>

        {teto < STAGES.length && (
          <p className="px-placa" style={{ marginTop: 14, fontSize: ".9rem" }}>
            O mestre (professor) liberou o reino até a etapa {teto} por enquanto.
          </p>
        )}
      </div>
    </div>
  );
}

// O que a equipe deve fazer agora, dito pela Coruja-guia com um botão. É a porta de
// entrada da jornada: ninguém precisa adivinhar qual etapa abrir nem o que falta nela.
function ProximaMissao({ etapas, entregas, limite, trilha, equipe }) {
  const porEtapa = Object.fromEntries(entregas.map((e) => [e.etapaId, e]));
  const todasConcluidas = etapas.every((e) => porEtapa[e.id]?.status === STATUS.CONCLUIDO);
  if (todasConcluidas) {
    return (
      <FalaCoruja acao={<Link to="/equipe/projeto" className="btn btn-primary">Ver o Documento do Projeto</Link>}>
        <p><strong>Lendário!</strong> Vocês cumpriram todas as missões da jornada. 👑</p>
      </FalaCoruja>
    );
  }

  const atual = etapas.find((e) => e.id === limite) || etapas[0];
  const entrega = porEtapa[atual.id];
  const status = entrega?.status || STATUS.A_FAZER;
  const roteiro = roteiroDaEtapa(trilha, atual.id);
  const prog = progresso(roteiro, entrega?.respostas || {}, { ods: equipe?.ods });
  const n = etapas.indexOf(atual) + 1;

  let fala, botao;
  if (status === STATUS.CONCLUIDO) {
    fala = <>A missão <strong>{atual.nome}</strong> foi cumprida! A próxima abre quando o professor liberar. Enquanto isso, que tal escrever no grimório o que a guilda fez esta semana?</>;
    botao = { to: "/equipe/diario", rotulo: "Escrever no grimório" };
  } else if (status === STATUS.EM_REVISAO) {
    fala = <>Levei o pergaminho da missão <strong>{atual.nome}</strong> ao professor. Agora é esperar a resposta. Se ele comentar algo, eu aviso aqui.</>;
    botao = { to: `/equipe/etapas/${atual.id}`, rotulo: "Ver o envio" };
  } else if (status === STATUS.EM_ANDAMENTO) {
    fala = <>Vocês estão no meio da missão <strong>{atual.nome}</strong>: {prog.prontos} de {prog.total} objetivos cumpridos. {prog.completo ? "Já dá para enviar!" : "Falta pouco, guilda!"}</>;
    botao = { to: `/equipe/etapas/${atual.id}`, rotulo: prog.completo ? "Revisar e enviar" : "Continuar a missão" };
  } else {
    fala = <>Nova missão: <strong>{atual.nome}</strong>. {atual.objetivo}</>;
    botao = { to: `/equipe/etapas/${atual.id}`, rotulo: "Aceitar a missão" };
  }

  return (
    <FalaCoruja
      titulo={`Coruja-guia · missão ${n} de ${etapas.length}`}
      acao={
        <>
          <Link to={botao.to} className="btn btn-primary">{botao.rotulo} →</Link>
          {status === STATUS.EM_ANDAMENTO && (
            <span className="moedas" aria-hidden="true">
              {Array.from({ length: prog.total }, (_, i) => (
                <PixelSprite key={i} nome={i < prog.prontos ? "moeda" : "moedaVazia"} tamanho={18} />
              ))}
            </span>
          )}
        </>
      }
    >
      <p>{fala}</p>
    </FalaCoruja>
  );
}
