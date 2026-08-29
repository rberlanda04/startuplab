import { useMemo } from "react";
import { Link } from "react-router-dom";
import { collection, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useCollectionQuery, useDocument } from "../hooks/useFirestore";
import { STAGES, STATUS } from "../data/stagesData";
import Topbar from "../components/Topbar";
import Loading from "../components/Loading";
import StatusPill from "../components/StatusPill";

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

  const statusByEtapa = useMemo(() => {
    const map = {};
    for (const e of entregas) map[e.etapaId] = e.status;
    return map;
  }, [entregas]);

  if (equipeLoading || !equipe) return <Loading />;

  const etapaAtual = equipe.etapaAtual || 1;
  const teto = turma?.tetoEtapa || 12;
  const limite = Math.min(etapaAtual, teto);

  return (
    <>
      <Topbar subtitle={turma?.nome} />
      <div className="page">
        <div className="head-row">
          <div>
            <span className="eyebrow">{equipe.ods ? `ODS ${equipe.ods}` : "ODS a definir"}</span>
            <h2 style={{ marginTop: 4 }}>{equipe.nome}</h2>
          </div>
          <Link to="/equipe/diario" className="btn btn-secondary">Diário de bordo</Link>
        </div>

        <div className="timeline card" style={{ padding: 8 }}>
          {STAGES.map((stage) => {
            const status = statusByEtapa[stage.id] || STATUS.A_FAZER;
            const locked = stage.id > limite;
            const content = (
              <div className={`stage-row ${locked ? "is-locked" : ""}`}>
                <span className="num">{String(stage.id).padStart(2, "0")}</span>
                <div>
                  <h4>{stage.nome}</h4>
                  <span className="wk">{stage.semana}</span>
                </div>
                <StatusPill status={locked ? STATUS.A_FAZER : status} />
              </div>
            );
            return locked ? (
              <div key={stage.id}>{content}</div>
            ) : (
              <Link key={stage.id} to={`/equipe/etapas/${stage.id}`}>{content}</Link>
            );
          })}
        </div>

        {teto < 12 && (
          <p className="muted" style={{ marginTop: 12, fontSize: ".85rem" }}>
            O professor liberou a turma até a etapa {teto} por enquanto.
          </p>
        )}
      </div>
    </>
  );
}
