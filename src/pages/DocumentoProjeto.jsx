import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { collection, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useCollectionQuery, useDocument } from "../hooks/useFirestore";
import { STATUS } from "../data/stagesData";
import { ODS } from "../data/odsData";
import { etapasDaTrilha, trilhaDaTurma } from "../lib/trilha";
import { nomePapel, roteiroDaEtapa } from "../lib/roteiro";
import Topbar from "../components/Topbar";
import Loading from "../components/Loading";
import StatusPill from "../components/StatusPill";
import RespostasView from "../components/RespostasView";

// Documento do Projeto: tudo o que a equipe construiu na jornada, montado sozinho a partir
// das etapas, em ordem. Serve de portfólio, de material para a banca e dá para imprimir
// ou salvar em PDF. A equipe abre o seu; o professor abre o de qualquer equipe da turma.
export default function DocumentoProjeto() {
  const params = useParams();
  const { role, profile } = useAuth();
  const equipeId = params.equipeId || profile?.equipeId;
  const { data: equipe, loading } = useDocument(equipeId ? ["equipes", equipeId] : [null]);
  const { data: turma } = useDocument(equipe?.turmaId ? ["turmas", equipe.turmaId] : [null]);
  const { data: entregas } = useCollectionQuery(
    () => (equipeId ? query(collection(db, "entregas"), where("equipeId", "==", equipeId)) : null),
    [equipeId]
  );
  const trilha = trilhaDaTurma(turma);
  const etapas = useMemo(() => etapasDaTrilha(trilha), [trilha]);

  if (loading || !equipe) return <Loading />;

  const porEtapa = Object.fromEntries(entregas.map((e) => [e.etapaId, e]));
  const r = (etapa, campo) => porEtapa[etapa]?.respostas?.[campo];
  const nome = (typeof r(6, "nome") === "string" && r(6, "nome").trim()) || equipe.nome;
  const slogan = r(6, "slogan");
  const comoPodemos = r(4, "comoPodemos");
  const ods = ODS.find((o) => o.numero === equipe.ods);
  const pessoas = (r(1, "integrantes") || []).filter((p) => p?.nome?.trim());
  const concluidas = etapas.filter((e) => porEtapa[e.id]?.status === STATUS.CONCLUIDO).length;
  const comConteudo = etapas.filter((e) => porEtapa[e.id]?.respostas || porEtapa[e.id]?.texto || porEtapa[e.id]?.link);
  const voltar = role === "professor" ? `/professor/turmas/${equipe.turmaId}/equipes/${equipeId}` : "/equipe";

  return (
    <div className={role === "professor" ? undefined : "jogo"}>
      <Topbar subtitle="Documento do projeto" />
      <div className="page" style={{ maxWidth: 820 }}>
        <div className="no-print" style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
          <Link to={voltar} className="guia-voltar">← Voltar</Link>
          <button className="btn btn-secondary" onClick={() => window.print()}>Imprimir ou salvar em PDF</button>
        </div>

        <div className="card dossie-capa">
          <span className="eyebrow">{trilha.nome}{turma?.nome ? ` · ${turma.nome}` : ""}</span>
          <h2 style={{ margin: "6px 0 4px" }}>{nome}</h2>
          {slogan && <p style={{ margin: 0, fontSize: "1.05rem" }}>{slogan}</p>}
          {comoPodemos && <p style={{ margin: "14px 0 0" }}><strong>Desafio:</strong> {comoPodemos}</p>}
          {ods && <p style={{ margin: "6px 0 0" }}><strong>ODS foco:</strong> {ods.numero} · {ods.nome}</p>}
          <p style={{ margin: "6px 0 0" }}>
            <strong>Equipe:</strong>{" "}
            {pessoas.length
              ? pessoas.map((p) => `${p.nome.trim()}${p.papel ? ` (${nomePapel(p.papel)})` : ""}`).join(", ")
              : equipe.integrantes?.map((i) => i.nome).join(", ") || "—"}
          </p>
          <p className="muted" style={{ margin: "10px 0 0", fontSize: ".85rem" }}>
            {concluidas} de {etapas.length} etapas aprovadas pelo professor
          </p>
        </div>

        {comConteudo.length === 0 && (
          <p className="muted" style={{ marginTop: 20 }}>
            O documento se monta sozinho conforme a equipe preenche as etapas. Comecem pela primeira!
          </p>
        )}

        {comConteudo.map((etapa) => (
          <section key={etapa.id} className="card dossie-etapa" style={{ marginTop: 16 }}>
            <h3 style={{ marginTop: 0 }}>
              <span>{String(etapas.indexOf(etapa) + 1).padStart(2, "0")} · {etapa.nome}</span>
              <StatusPill status={porEtapa[etapa.id]?.status} />
            </h3>
            <RespostasView roteiro={roteiroDaEtapa(trilha, etapa.id)} entrega={porEtapa[etapa.id]} equipe={equipe} />
          </section>
        ))}
      </div>
    </div>
  );
}
