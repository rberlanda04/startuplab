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
