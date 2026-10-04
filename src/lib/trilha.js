import { TRILHA_PADRAO, XP_DESAFIO_PADRAO } from "../data/trilhas";

// A trilha que a turma segue: a cópia guardada na própria turma (trilhaSnapshot, que
// chega na fase 2) ou o modelo padrão. Turmas antigas não têm nada disso e seguem o
// Startup Thinking Lab, como sempre.
export function trilhaDaTurma(turma) {
  const snap = turma?.trilhaSnapshot;
  return snap && Array.isArray(snap.fases) && snap.fases.length ? snap : TRILHA_PADRAO;
}

// Etapas no formato que as telas já usam (id, nome, semana, objetivo, entregavel,
// avaliacao...), uma por fase, a partir do desafio principal (o primeiro obrigatório).
export function etapasDaTrilha(trilha) {
  return [...trilha.fases]
    .sort((a, b) => a.ordem - b.ordem)
    .map((fase) => {
      const principal = fase.desafios.find((d) => d.obrigatorio) || fase.desafios[0] || {};
      return {
        id: fase.id,
        nome: fase.nome,
        semana: fase.semana || rotuloSemanas(fase.semanaInicio, fase.semanaFim),
        semanaInicio: fase.semanaInicio,
        semanaFim: fase.semanaFim,
        objetivo: fase.objetivo || principal.objetivo || "",
        entregavel: principal.entregavel || "",
        avaliacao: principal.criterio || "",
        xp: typeof principal.xp === "number" ? principal.xp : XP_DESAFIO_PADRAO,
      };
    });
}

export function etapasDaTurma(turma) {
  return etapasDaTrilha(trilhaDaTurma(turma));
}

export function totalSemanas(trilha) {
  return trilha.duracaoSemanas || Math.max(...trilha.fases.map((f) => f.semanaFim));
}

export function rotuloSemanas(inicio, fim) {
  return inicio === fim ? `Semana ${inicio}` : `Semanas ${inicio}–${fim}`;
}

// Id da entrega de uma equipe numa etapa. Mantém o formato antigo {equipeId}_{N}.
export function idEntrega(equipeId, etapaId) {
  return `${equipeId}_${etapaId}`;
}

// ---- edição de trilhas (fase 2) ----

// Problemas que impedem usar a trilha numa turma. Lista vazia = trilha pronta.
export function validarTrilha(trilha) {
  const problemas = [];
  if (!trilha?.nome?.trim()) problemas.push("Dê um nome para a trilha.");
  const dur = Number(trilha?.duracaoSemanas) || 0;
  if (dur < 1) problemas.push("A duração precisa ser de pelo menos 1 semana.");
  const fases = trilha?.fases || [];
  if (!fases.length) problemas.push("Adicione pelo menos uma fase.");
  fases.forEach((f, i) => {
    const nome = f.nome?.trim() || `Fase ${i + 1}`;
    if (!f.nome?.trim()) problemas.push(`A fase ${i + 1} está sem nome.`);
    if (!(f.semanaInicio >= 1) || !(f.semanaFim >= f.semanaInicio)) problemas.push(`${nome}: a semana final precisa vir depois da inicial.`);
    else if (f.semanaFim > dur) problemas.push(`${nome}: termina na semana ${f.semanaFim}, depois do fim da trilha (${dur}).`);
    const principal = f.desafios?.find((d) => d.obrigatorio);
    if (!principal?.entregavel?.trim()) problemas.push(`${nome}: diga o que a equipe entrega.`);
  });
  for (let i = 1; i < fases.length; i++) {
    if (fases[i].semanaInicio < fases[i - 1].semanaInicio) problemas.push(`${fases[i].nome || `Fase ${i + 1}`} começa antes da fase anterior.`);
  }
  return problemas;
}

export function novaFase(trilha) {
  const fases = trilha.fases || [];
  const id = fases.reduce((m, f) => Math.max(m, Number(f.id) || 0), 0) + 1;
  const ultima = fases[fases.length - 1];
  const semana = Math.min(ultima ? ultima.semanaFim + 1 : 1, Math.max(1, Number(trilha.duracaoSemanas) || 1));
  return {
    id,
    ordem: fases.length + 1,
    nome: "",
    semanaInicio: semana,
    semanaFim: semana,
    objetivo: "",
    desafios: [{ id: String(id), titulo: "", tipo: "entrega", objetivo: "", entregavel: "", criterio: "", xp: 100, obrigatorio: true }],
  };
}

// Reordena e renumera a ordem. Os ids ficam: as entregas das equipes apontam para eles.
export function moverFase(trilha, indice, delta) {
  const fases = [...trilha.fases];
  const alvo = indice + delta;
  if (alvo < 0 || alvo >= fases.length) return trilha;
  [fases[indice], fases[alvo]] = [fases[alvo], fases[indice]];
  return { ...trilha, fases: fases.map((f, i) => ({ ...f, ordem: i + 1 })) };
}

export function removerFase(trilha, indice) {
  return { ...trilha, fases: trilha.fases.filter((_, i) => i !== indice).map((f, i) => ({ ...f, ordem: i + 1 })) };
}

// Cópia da trilha guardada na turma: só os dados que a jornada usa, sem campos de autoria.
export function snapshotParaTurma(trilha) {
  const { id, nome, descricao = "", publico = "", duracaoSemanas, versao = 1, fases } = trilha;
  return {
    trilhaId: id,
    trilhaVersao: versao,
    trilhaSnapshot: JSON.parse(JSON.stringify({ id, nome, descricao, publico, duracaoSemanas: Number(duracaoSemanas), versao, fases })),
  };
}

// Duplicar um modelo (ou outra trilha) como ponto de partida de uma trilha própria.
export function duplicarTrilha(origem, autorId) {
  const copia = JSON.parse(JSON.stringify(origem));
  delete copia.id;
  return { ...copia, nome: `${origem.nome} (minha versão)`, autorId, visibilidade: "privada", versao: 1, origemId: origem.id || null };
}
