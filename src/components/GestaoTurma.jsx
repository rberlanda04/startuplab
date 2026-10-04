import { useState } from "react";
import { Link } from "react-router-dom";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { marcosFuturos } from "../lib/gestao";

const ICONE = { revisao: "📥", marco: "📅", atrasada: "⏰", parada: "💤" };

// O que pede atenção hoje na turma, já em ordem de urgência, cada item com o link certo.
export function PainelAtencao({ alertas, turmaId }) {
  const [todos, setTodos] = useState(false);
  if (!alertas.length) {
    return (
      <div className="card atencao is-ok" style={{ marginBottom: 20 }}>
        <span className="eyebrow">Atenção hoje</span>
        <p style={{ margin: "6px 0 0" }}>✓ Nada pendente: nenhuma revisão esperando, nenhuma equipe atrasada ou parada.</p>
      </div>
    );
  }
  const visiveis = todos ? alertas : alertas.slice(0, 6);
  return (
    <div className="card atencao" style={{ marginBottom: 20 }}>
      <div className="head-row" style={{ marginBottom: 6 }}>
        <span className="eyebrow">Atenção hoje · {alertas.length}</span>
      </div>
      <ul className="atencao-lista">
        {visiveis.map((a, i) => (
          <li key={`${a.tipo}-${a.equipeId || a.marcoId}-${i}`} className={`atencao-item is-${a.tipo}`}>
            <span aria-hidden="true">{ICONE[a.tipo]}</span>
            {a.equipeId ? (
              <Link to={`/professor/turmas/${turmaId}/equipes/${a.equipeId}${a.etapaId ? `?etapa=${a.etapaId}` : ""}`}>{a.texto}</Link>
            ) : (
              <span>{a.texto}</span>
            )}
          </li>
        ))}
      </ul>
      {alertas.length > 6 && (
        <button className="btn btn-secondary" style={{ marginTop: 8 }} onClick={() => setTodos((v) => !v)}>
          {todos ? "Mostrar menos" : `Ver todos (${alertas.length})`}
        </button>
      )}
    </div>
  );
}

// Sugestões com as datas levantadas no mapa de editais (agent/estudos/editais-wiw-ods.md).
const SUGESTOES = [
  { titulo: "Inscrição FEBRACE 2027", data: "2026-10-20", link: "https://minha.febrace.org.br" },
  { titulo: "Inscrição MIT Solve 2027", data: "2026-11-02", link: "https://solve.mit.edu" },
];

// Marcos externos da turma (feiras, editais, banca): aparecem para o professor e para
// as equipes, com a contagem de dias.
export function MarcosExternos({ turma, turmaId }) {
  const marcos = turma.marcos || [];
  const [titulo, setTitulo] = useState("");
  const [data, setData] = useState("");
  const [link, setLink] = useState("");
  const [salvando, setSalvando] = useState(false);
  const futuros = marcosFuturos(marcos);
  const passados = marcos.filter((m) => !futuros.some((f) => f.id === m.id));

  async function salvar(novos) {
    setSalvando(true);
    try {
      await updateDoc(doc(db, "turmas", turmaId), { marcos: novos });
    } finally {
      setSalvando(false);
    }
  }

  async function adicionar(m) {
    if (!m.titulo.trim() || !m.data) return;
    await salvar([...marcos, { id: `m${Date.now().toString(36)}`, titulo: m.titulo.trim(), data: m.data, link: m.link?.trim() || "" }]);
    setTitulo(""); setData(""); setLink("");
  }

  const sugestoes = SUGESTOES.filter((s) => !marcos.some((m) => m.titulo === s.titulo) && marcosFuturos([s]).length);

  return (
    <div className="card" style={{ marginBottom: 24 }}>
      <span className="eyebrow">Marcos externos</span>
      <p className="muted" style={{ margin: "4px 0 12px", fontSize: ".88rem" }}>
        Feiras, editais e bancas com data. As equipes veem a contagem no painel delas.
      </p>
      {futuros.length > 0 ? (
        <ul className="marcos-lista">
          {futuros.map((m) => (
            <li key={m.id}>
              <span className={`marco-dias ${m.faltam <= 7 ? "is-perto" : ""}`}>{m.faltam === 0 ? "hoje" : `${m.faltam} d`}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <strong>{m.titulo}</strong>{" "}
                <span className="muted">{new Date(`${m.data}T12:00:00`).toLocaleDateString("pt-BR")}</span>
                {m.link && <> · <a href={m.link} target="_blank" rel="noreferrer">link</a></>}
              </span>
              <button className="btn btn-secondary" aria-label={`Remover ${m.titulo}`} disabled={salvando} onClick={() => salvar(marcos.filter((x) => x.id !== m.id))}>×</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted" style={{ fontSize: ".88rem" }}>Nenhum marco futuro.</p>
      )}
      {passados.length > 0 && <p className="muted" style={{ fontSize: ".8rem" }}>Já passaram: {passados.map((m) => m.titulo).join(", ")}</p>}

      <div className="marcos-form">
        <input aria-label="Nome do marco" placeholder="Ex.: Feira de ciências da escola" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        <input aria-label="Data do marco" type="date" value={data} onChange={(e) => setData(e.target.value)} />
        <input aria-label="Link (opcional)" placeholder="Link (opcional)" value={link} onChange={(e) => setLink(e.target.value)} />
        <button className="btn btn-primary" disabled={salvando || !titulo.trim() || !data} onClick={() => adicionar({ titulo, data, link })}>Adicionar</button>
      </div>
      {sugestoes.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          <span className="muted" style={{ fontSize: ".82rem", alignSelf: "center" }}>Sugestões:</span>
          {sugestoes.map((s) => (
            <button key={s.titulo} className="btn btn-secondary" disabled={salvando} onClick={() => adicionar(s)}>
              + {s.titulo} ({new Date(`${s.data}T12:00:00`).toLocaleDateString("pt-BR")})
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
