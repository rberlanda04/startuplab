import { doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { ODS, PILARES } from "../data/odsData";
import { PAPEIS } from "../data/roteiros";
import { campoPronto } from "../lib/roteiro";
import PixelSprite from "./PixelSprite";

// Formulário guiado de uma etapa: um bloco por campo do roteiro, com rótulo, ajuda,
// exemplo e um selo de "pronto" quando o campo atinge o mínimo pedido.
export default function FormularioEtapa({ roteiro, respostas, onChange, disabled, contexto, equipe, equipeId }) {
  const set = (id, valor) => onChange({ ...respostas, [id]: valor });

  return (
    <div className="guia-form">
      {roteiro.campos.map((campo, i) => {
        const pronto = campoPronto(campo, respostas[campo.id], contexto);
        return (
          <section key={campo.id} className={`guia-campo ${pronto ? "is-pronto" : ""}`}>
            <div className="guia-campo-head">
              <span className="guia-campo-n" aria-hidden="true">
                {pronto ? <PixelSprite nome="moeda" tamanho={24} /> : i + 1}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <label className="guia-campo-rotulo" htmlFor={`campo-${campo.id}`}>
                  {campo.rotulo}
                  {!campo.obrigatorio && <span className="guia-opcional">opcional</span>}
                </label>
                {campo.ajuda && <p className="guia-ajuda">{campo.ajuda}</p>}
              </div>
            </div>
            <Campo
              campo={campo}
              valor={respostas[campo.id]}
              onChange={(v) => set(campo.id, v)}
              disabled={disabled}
              equipe={equipe}
              equipeId={equipeId}
            />
          </section>
        );
      })}
    </div>
  );
}

function Campo({ campo, valor, onChange, disabled, equipe, equipeId }) {
  const id = `campo-${campo.id}`;
  const placeholder = campo.exemplo || "";
  switch (campo.tipo) {
    case "textoLongo":
      return <textarea id={id} value={valor || ""} placeholder={placeholder} disabled={disabled} onChange={(e) => onChange(e.target.value)} />;
    case "link":
      return <input id={id} type="url" inputMode="url" value={valor || ""} placeholder={placeholder || "https://…"} disabled={disabled} onChange={(e) => onChange(e.target.value)} />;
    case "lista":
      return <CampoLista id={id} campo={campo} valor={valor} onChange={onChange} disabled={disabled} />;
    case "integrantes":
      return <CampoIntegrantes campo={campo} valor={valor} onChange={onChange} disabled={disabled} equipe={equipe} />;
    case "escolha":
      return (
        <div className="guia-opcoes" role="radiogroup" aria-label={campo.rotulo}>
          {campo.opcoes.map((o) => (
            <button key={o} type="button" role="radio" aria-checked={valor === o} className={`guia-opcao ${valor === o ? "is-on" : ""}`} disabled={disabled} onClick={() => onChange(o)}>
              {o}
            </button>
          ))}
        </div>
      );
    case "checklist": {
      const marcados = Array.isArray(valor) ? valor : [];
      return (
        <div className="checklist">
          {campo.opcoes.map((o) => (
            <label key={o}>
              <input
                type="checkbox"
                checked={marcados.includes(o)}
                disabled={disabled}
                onChange={() => onChange(marcados.includes(o) ? marcados.filter((m) => m !== o) : [...marcados, o])}
              />
              {o}
            </label>
          ))}
        </div>
      );
    }
    case "confirmacao":
      return (
        <label className="guia-confirmacao">
          <input id={id} type="checkbox" checked={valor === true} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
          Sim, confirmado
        </label>
      );
    case "ods":
      return <SeletorOds equipeId={equipeId} odsAtual={equipe?.ods} disabled={disabled} />;
    default:
      return <input id={id} value={valor || ""} placeholder={placeholder} disabled={disabled} onChange={(e) => onChange(e.target.value)} />;
  }
}

function CampoLista({ id, campo, valor, onChange, disabled }) {
  const min = campo.min || 1;
  const itens = Array.isArray(valor) && valor.length ? valor : Array.from({ length: min }, () => "");
  const mudar = (i, v) => onChange(itens.map((x, j) => (j === i ? v : x)));
  const remover = (i) => onChange(itens.filter((_, j) => j !== i));
  return (
    <div className="guia-lista">
      {itens.map((item, i) => (
        <div key={i} className="guia-lista-item">
          <span className="guia-lista-n mono">{i + 1}</span>
          <input
            id={i === 0 ? id : undefined}
            aria-label={`${campo.rotulo}, item ${i + 1}`}
            value={item}
            placeholder={i === 0 ? campo.exemplo || "" : ""}
            disabled={disabled}
            onChange={(e) => mudar(i, e.target.value)}
          />
          {!disabled && itens.length > min && (
            <button type="button" className="guia-remover" aria-label={`Remover item ${i + 1}`} onClick={() => remover(i)}>×</button>
          )}
        </div>
      ))}
      {!disabled && (
        <button type="button" className="btn btn-secondary guia-add" onClick={() => onChange([...itens, ""])}>+ Adicionar</button>
      )}
    </div>
  );
}

function CampoIntegrantes({ campo, valor, onChange, disabled, equipe }) {
  // Começa com quem já entrou na equipe pelo app, para ninguém digitar o próprio nome.
  const base = Array.isArray(valor) && valor.length
    ? valor
    : (equipe?.integrantes?.length ? equipe.integrantes.map((i) => ({ nome: i.nome, papel: "", forca: "" })) : [{ nome: "", papel: "", forca: "" }, { nome: "", papel: "", forca: "" }]);
  const mudar = (i, chave, v) => onChange(base.map((p, j) => (j === i ? { ...p, [chave]: v } : p)));
  const usados = new Set(base.map((p) => p.papel).filter(Boolean));

  return (
    <div className="guia-integrantes">
      {base.map((p, i) => (
        <div key={i} className="guia-pessoa">
          <input aria-label={`Nome da pessoa ${i + 1}`} placeholder="Nome" value={p.nome} disabled={disabled} onChange={(e) => mudar(i, "nome", e.target.value)} />
          <select aria-label={`Papel de ${p.nome || `pessoa ${i + 1}`}`} value={p.papel} disabled={disabled} onChange={(e) => mudar(i, "papel", e.target.value)}>
            <option value="">Papel…</option>
            {PAPEIS.map((papel) => (
              <option key={papel.valor} value={papel.valor} disabled={usados.has(papel.valor) && p.papel !== papel.valor}>
                {papel.nome}
              </option>
            ))}
          </select>
          <input aria-label={`Superpoder de ${p.nome || `pessoa ${i + 1}`}`} placeholder="Superpoder (o que faz bem)" value={p.forca || ""} disabled={disabled} onChange={(e) => mudar(i, "forca", e.target.value)} />
          {!disabled && base.length > (campo.min || 1) && (
            <button type="button" className="guia-remover" aria-label={`Remover ${p.nome || `pessoa ${i + 1}`}`} onClick={() => onChange(base.filter((_, j) => j !== i))}>×</button>
          )}
        </div>
      ))}
      {!disabled && base.length < PAPEIS.length && (
        <button type="button" className="btn btn-secondary guia-add" onClick={() => onChange([...base, { nome: "", papel: "", forca: "" }])}>+ Pessoa</button>
      )}
      <details className="guia-papeis">
        <summary>O que faz cada papel?</summary>
        <ul>
          {PAPEIS.map((p) => (
            <li key={p.valor}><strong>{p.nome}:</strong> {p.descricao}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}

export function SeletorOds({ equipeId, odsAtual, disabled }) {
  async function selecionar(numero) {
    if (disabled) return;
    await updateDoc(doc(db, "equipes", equipeId), { ods: numero });
  }

  return (
    <div className="ods-grid">
      {ODS.map((o) => (
        <button
          key={o.numero}
          type="button"
          aria-pressed={odsAtual === o.numero}
          className={`ods-chip ${o.proposta ? "is-br" : ""} ${odsAtual === o.numero ? "is-selected" : ""}`}
          onClick={() => selecionar(o.numero)}
          disabled={disabled}
        >
          <span className="num" style={{ background: `var(--${PILARES[o.pilar].cor})` }}>
            {String(o.numero).padStart(2, "0")}
          </span>
          <span className="lbl">{o.nome}</span>
        </button>
      ))}
    </div>
  );
}
