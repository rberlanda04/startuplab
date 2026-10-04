import { PAPEIS, ROTEIROS } from "../data/roteiros";
import { TRILHA_STARTUP_THINKING_LAB } from "../data/trilhas";

// Etapas sem roteiro próprio (trilhas futuras) usam um formulário simples: texto e link,
// como era a Estufa antes dos roteiros.
export const ROTEIRO_GENERICO = {
  intro: "",
  passos: [],
  campos: [
    { id: "conteudo", tipo: "textoLongo", rotulo: "Descrição da entrega", obrigatorio: true },
    { id: "link", tipo: "link", rotulo: "Link (drive, figma, vídeo…)" },
  ],
};

export function roteiroDaEtapa(trilha, etapaId) {
  if (trilha?.id === TRILHA_STARTUP_THINKING_LAB.id && ROTEIROS[etapaId]) return ROTEIROS[etapaId];
  const fase = trilha?.fases?.find((f) => f.id === etapaId);
  if (!fase) return ROTEIRO_GENERICO;
  // Trilhas sem roteiro próprio: o formulário nasce do que a fase pede.
  const principal = fase.desafios?.find((d) => d.obrigatorio) || fase.desafios?.[0] || {};
  return {
    intro: fase.objetivo || principal.objetivo || "",
    passos: [],
    dica: principal.criterio ? `O professor vai olhar: ${principal.criterio}.` : "",
    campos: [
      { id: "conteudo", tipo: "textoLongo", rotulo: principal.entregavel || "Descrição da entrega", ajuda: "Contem o que a equipe fez e o que descobriu.", obrigatorio: true },
      { id: "link", tipo: "link", rotulo: "Link da evidência (foto, vídeo, documento)" },
    ],
  };
}

const limpo = (v) => (typeof v === "string" ? v.trim() : "");
const itensValidos = (lista) => (Array.isArray(lista) ? lista.filter((i) => limpo(i)) : []);
const integrantesValidos = (lista) => (Array.isArray(lista) ? lista.filter((i) => limpo(i?.nome) && i?.papel) : []);

// Um campo está pronto quando tem o mínimo que o roteiro pede. `contexto.ods` é o ODS
// gravado na equipe (o campo de tipo "ods" não fica nas respostas).
export function campoPronto(campo, valor, contexto = {}) {
  switch (campo.tipo) {
    case "lista":
      return itensValidos(valor).length >= (campo.min || 1);
    case "integrantes":
      return integrantesValidos(valor).length >= (campo.min || 1);
    case "checklist":
      return Array.isArray(valor) && campo.opcoes.every((o) => valor.includes(o));
    case "confirmacao":
      return valor === true;
    case "ods":
      return Boolean(contexto.ods);
    case "link":
      return /^https?:\/\/\S+\.\S+/.test(limpo(valor));
    default:
      return limpo(valor).length > 0;
  }
}

export function faltando(roteiro, respostas = {}, contexto = {}) {
  return roteiro.campos.filter((c) => c.obrigatorio && !campoPronto(c, respostas[c.id], contexto));
}

export function progresso(roteiro, respostas = {}, contexto = {}) {
  const obrigatorios = roteiro.campos.filter((c) => c.obrigatorio);
  const prontos = obrigatorios.length - faltando(roteiro, respostas, contexto).length;
  return { prontos, total: obrigatorios.length, completo: prontos === obrigatorios.length };
}

// O que falta, dito para o aluno: "faltam 2 regras no acordo de convivência".
export function dicaDoQueFalta(campo, valor) {
  if (campo.tipo === "lista") {
    const falta = (campo.min || 1) - itensValidos(valor).length;
    return `${campo.rotulo}: falta${falta > 1 ? "m" : ""} ${falta} ${falta > 1 ? "itens" : "item"}`;
  }
  if (campo.tipo === "integrantes") {
    const falta = (campo.min || 1) - integrantesValidos(valor).length;
    return `${campo.rotulo}: falta${falta > 1 ? "m" : ""} ${falta} ${falta > 1 ? "pessoas" : "pessoa"} com nome e papel`;
  }
  if (campo.tipo === "link") return `${campo.rotulo}: cole um link que comece com http`;
  if (campo.tipo === "checklist") return `${campo.rotulo}: marque todos os itens`;
  if (campo.tipo === "confirmacao") return `Marque “${campo.rotulo}”`;
  if (campo.tipo === "ods") return "Escolha o ODS foco";
  return `Preencher “${campo.rotulo}”`;
}

const nomePapel = (valor) => PAPEIS.find((p) => p.valor === valor)?.nome || valor || "";

// Texto corrido das respostas, para o professor revisar e para o Documento do Projeto.
// Também mantém preenchido o campo `texto` das entregas, que as telas antigas leem.
export function resumoEmTexto(roteiro, respostas = {}, contexto = {}) {
  const linhas = [];
  for (const campo of roteiro.campos) {
    const valor = respostas[campo.id];
    if (campo.tipo === "ods") {
      if (contexto.ods) linhas.push(`${campo.rotulo}: ODS ${contexto.ods}${contexto.odsNome ? ` — ${contexto.odsNome}` : ""}`);
    } else if (campo.tipo === "lista") {
      const itens = itensValidos(valor);
      if (itens.length) linhas.push(`${campo.rotulo}:`, ...itens.map((i) => `- ${limpo(i)}`));
    } else if (campo.tipo === "integrantes") {
      const pessoas = integrantesValidos(valor);
      if (pessoas.length)
        linhas.push(`${campo.rotulo}:`, ...pessoas.map((p) => `- ${limpo(p.nome)} (${nomePapel(p.papel)})${limpo(p.forca) ? `: ${limpo(p.forca)}` : ""}`));
    } else if (campo.tipo === "checklist") {
      if (Array.isArray(valor) && valor.length) linhas.push(`${campo.rotulo}: ${valor.join(", ")}`);
    } else if (campo.tipo === "confirmacao") {
      if (valor === true) linhas.push(`✓ ${campo.rotulo}`);
    } else if (limpo(valor)) {
      linhas.push(`${campo.rotulo}: ${limpo(valor)}`);
    }
  }
  return linhas.join("\n");
}

export { nomePapel };
