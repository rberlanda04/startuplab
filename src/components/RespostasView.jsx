import { ODS } from "../data/odsData";
import { nomePapel } from "../lib/roteiro";

// Mostra as respostas de uma etapa já organizadas, para o professor e para o Documento
// do Projeto. Entregas antigas, de antes dos roteiros, só têm `texto` e `link`.
export default function RespostasView({ roteiro, entrega, equipe }) {
  const respostas = entrega?.respostas;
  if (!respostas) {
    if (!entrega?.texto && !entrega?.link) return <p className="muted">Ainda sem conteúdo.</p>;
    return (
      <div className="respostas">
        {entrega.texto && <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{entrega.texto}</p>}
        {entrega.link && <p style={{ margin: "8px 0 0" }}><a href={entrega.link} target="_blank" rel="noreferrer">{entrega.link}</a></p>}
      </div>
    );
  }

  return (
    <dl className="respostas">
      {roteiro.campos.map((campo) => {
        const conteudo = valorFormatado(campo, respostas[campo.id], equipe);
        if (!conteudo) return null;
        return (
          <div key={campo.id} className="resposta">
            <dt>{campo.rotulo}</dt>
            <dd>{conteudo}</dd>
          </div>
        );
      })}
    </dl>
  );
}

function valorFormatado(campo, valor, equipe) {
  const texto = (v) => (typeof v === "string" ? v.trim() : "");
  switch (campo.tipo) {
    case "ods": {
      const ods = ODS.find((o) => o.numero === equipe?.ods);
      return ods ? `ODS ${ods.numero} · ${ods.nome}` : null;
    }
    case "lista": {
      const itens = (valor || []).filter((i) => texto(i));
      return itens.length ? <ul>{itens.map((i, k) => <li key={k}>{i}</li>)}</ul> : null;
    }
    case "integrantes": {
      const pessoas = (valor || []).filter((p) => texto(p?.nome));
      return pessoas.length ? (
        <ul className="respostas-pessoas">
          {pessoas.map((p, k) => (
            <li key={k}>
              <strong>{p.nome}</strong> · {nomePapel(p.papel) || "sem papel"}
              {texto(p.forca) && <span className="muted"> — {p.forca}</span>}
            </li>
          ))}
        </ul>
      ) : null;
    }
    case "checklist":
      return Array.isArray(valor) && valor.length ? valor.join(" · ") : null;
    case "confirmacao":
      return valor === true ? "✓ Sim" : null;
    case "link":
      return texto(valor) ? <a href={texto(valor)} target="_blank" rel="noreferrer">{texto(valor)}</a> : null;
    default:
      return texto(valor) ? <span style={{ whiteSpace: "pre-wrap" }}>{texto(valor)}</span> : null;
  }
}
