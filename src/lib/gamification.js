import { STATUS } from "../data/stagesData";
import { etapasDaTrilha } from "./trilha";
import { TRILHA_PADRAO, XP_DESAFIO_PADRAO } from "../data/trilhas";

// Sistema de XP e nível da jornada: continua sendo o mesmo progresso real
// (entregas aprovadas, diário escrito, ODS escolhido) — só ganha uma camada
// de jogo por cima. Nada disso é gravado no Firestore: é calculado toda vez
// a partir dos dados que já existem, então nunca fica dessincronizado.
const XP_POR_DIARIO = 15;
const XP_POR_ODS = 50;
const XP_POR_NIVEL = 200;

// O XP de cada etapa concluída vem do desafio na trilha da turma (100 no modelo padrão).
export function calcularXp({ equipe, entregas, diarios, trilha = TRILHA_PADRAO }) {
  const xpPorEtapa = new Map(etapasDaTrilha(trilha).map((e) => [String(e.id), e.xp]));
  const concluidas = entregas.filter((e) => e.status === STATUS.CONCLUIDO);
  const xpEtapas = concluidas.reduce((soma, e) => soma + (xpPorEtapa.get(String(e.etapaId)) ?? XP_DESAFIO_PADRAO), 0);
  const xpNotas = concluidas.reduce((soma, e) => soma + (typeof e.nota === "number" ? Math.round(e.nota * 10) : 0), 0);
  const xpDiario = diarios.length * XP_POR_DIARIO;
  const xpOds = equipe?.ods ? XP_POR_ODS : 0;
  const total = xpEtapas + xpNotas + xpDiario + xpOds;

  return {
    total,
    nivel: Math.floor(total / XP_POR_NIVEL) + 1,
    xpNoNivel: total % XP_POR_NIVEL,
    xpParaProximoNivel: XP_POR_NIVEL,
    concluidasCount: concluidas.length,
  };
}

export function calcularConquistas({ equipe, entregas, diarios, trilha = TRILHA_PADRAO }) {
  const concluidasCount = entregas.filter((e) => e.status === STATUS.CONCLUIDO).length;
  const total = etapasDaTrilha(trilha).length;
  const metade = Math.ceil(total / 2);
  return [
    {
      id: "primeira-missao",
      nome: "Primeira Missão",
      descricao: "Concluiu a primeira etapa da jornada.",
      icone: "🗺️",
      conquistada: concluidasCount >= 1,
    },
    {
      id: "elemento-escolhido",
      nome: "Elemento Escolhido",
      descricao: "Definiu o ODS foco da guilda.",
      icone: "✨",
      conquistada: Boolean(equipe?.ods),
    },
    {
      id: "cronista",
      nome: "Cronista",
      descricao: "Escreveu 3 ou mais entradas no diário de bordo.",
      icone: "📖",
      conquistada: diarios.length >= 3,
    },
    {
      id: "metade-da-jornada",
      nome: "Metade da Jornada",
      descricao: `Concluiu ${metade} das ${total} etapas.`,
      icone: "⚔️",
      conquistada: concluidasCount >= metade,
    },
    {
      id: "lenda-da-estufa",
      nome: "Lenda da Estufa",
      descricao: `Concluiu a jornada completa das ${total} etapas.`,
      icone: "👑",
      conquistada: concluidasCount >= total,
    },
  ];
}
