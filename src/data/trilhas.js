import { STAGES, TOTAL_SEMANAS } from "./stagesData";

// Trilhas como dado (fase 1 do sistema de trilhas — agent/estudos/sistema-trilhas.md).
// Uma trilha tem fases e cada fase tem desafios. Por enquanto só existe o modelo
// Startup Thinking Lab, montado a partir das 12 etapas de sempre; as turmas que não
// guardam uma trilha própria (todas, hoje) usam este modelo, então nada muda para
// quem já usa a Estufa.
//
// Compatibilidade: a fase N tem id numérico N e o desafio principal dela continua
// gravando a entrega em entregas/{equipeId}_{N}, como antes.
export const XP_DESAFIO_PADRAO = 100;

export const TRILHA_STARTUP_THINKING_LAB = {
  id: "startup-thinking-lab",
  nome: "Startup Thinking Lab",
  descricao: "Da formação da equipe ao pitch: empatia, ODS, problema, solução, mercado e campo.",
  publico: "Ensino fundamental II e médio",
  duracaoSemanas: TOTAL_SEMANAS,
  versao: 1,
  fases: STAGES.map((s, i) => ({
    id: s.id,
    ordem: i + 1,
    nome: s.nome,
    semana: s.semana,
    semanaInicio: s.semanaInicio,
    semanaFim: s.semanaFim,
    objetivo: s.objetivo,
    desafios: [
      {
        id: String(s.id),
        titulo: s.nome,
        tipo: "entrega",
        objetivo: s.objetivo,
        entregavel: s.entregavel,
        criterio: s.avaliacao,
        xp: XP_DESAFIO_PADRAO,
        obrigatorio: true,
      },
    ],
  })),
};

export const TRILHA_PADRAO = TRILHA_STARTUP_THINKING_LAB;
