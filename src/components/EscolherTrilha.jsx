import { Link } from "react-router-dom";
import { collection, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { useCollectionQuery } from "../hooks/useFirestore";
import { MODELOS_DE_TRILHA } from "../data/trilhas";
import { validarTrilha } from "../lib/trilha";

// Lista de trilhas para escolher: os modelos prontos e as trilhas próprias do professor
// que já estão válidas. `onEscolher` recebe a trilha completa (com id).
export default function EscolherTrilha({ professorId, valorId, onEscolher }) {
  const { data: minhas } = useCollectionQuery(
    () => (professorId ? query(collection(db, "trilhas"), where("autorId", "==", professorId)) : null),
    [professorId]
  );
  const proprias = minhas.filter((t) => validarTrilha(t).length === 0);
  const opcoes = [...MODELOS_DE_TRILHA.map((t) => ({ ...t, modelo: true })), ...proprias];

  return (
    <div className="escolher-trilha" role="radiogroup" aria-label="Trilha da turma">
      {opcoes.map((t) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={valorId === t.id}
          className={`escolher-trilha-op ${valorId === t.id ? "is-on" : ""}`}
          onClick={() => onEscolher(t)}
        >
          <strong>{t.nome}</strong>
          <span className="muted">{t.duracaoSemanas} {Number(t.duracaoSemanas) === 1 ? "semana" : "semanas"} · {t.fases.length} fases{t.modelo ? " · modelo" : " · sua trilha"}</span>
        </button>
      ))}
      <Link to="/professor/trilhas" className="escolher-trilha-op escolher-trilha-nova">+ Criar ou adaptar uma trilha</Link>
    </div>
  );
}
