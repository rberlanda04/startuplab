// Modelo fixo das 12 etapas da metodologia Startup Thinking Lab.
// Compartilhado por todas as turmas — não vive no Firestore, só o progresso vive.
export const STAGES = [
  {
    id: 1,
    nome: "Formação da equipe",
    semana: "Semana 1",
    objetivo: "Montar o time e firmar um acordo de convivência e papéis.",
    entregavel: "Ficha da equipe + acordo de trabalho",
    avaliacao: "Composição e equilíbrio dos times",
  },
  {
    id: 2,
    nome: "Empatia",
    semana: "Semana 2",
    objetivo: "Ouvir e mapear as vivências da comunidade que será estudada.",
    entregavel: "Mapa de empatia + registro de escuta",
    avaliacao: "Profundidade e honestidade da escuta",
  },
  {
    id: 3,
    nome: "Pesquisa e estudo das ODS",
    semana: "Semana 3",
    objetivo: "Estudar os 18 Objetivos de Desenvolvimento Sustentável e eleger o foco da startup.",
    entregavel: "Ficha do ODS escolhido + justificativa",
    avaliacao: "Pertinência da escolha ao contexto local",
  },
  {
    id: 4,
    nome: "Identificação da problemática",
    semana: "Semana 4",
    objetivo: "Transformar a escuta e o ODS escolhido em um problema específico e acionável.",
    entregavel: 'Declaração de problema (formato "Como podemos...")',
    avaliacao: "Clareza, escala e relevância do recorte",
  },
  {
    id: 5,
    nome: "Ideação & solução",
    semana: "Semanas 5–6",
    objetivo: "Gerar alternativas de solução em conjunto e convergir para uma proposta.",
    entregavel: "Canvas de ideação + solução selecionada",
    avaliacao: "Originalidade e viabilidade da escolha",
  },
  {
    id: 6,
    nome: "Identidade visual",
    semana: "Semana 7",
    objetivo: "Batizar a startup e criar nome, logo e paleta próprios do projeto.",
    entregavel: "Logo, nome e guia de cores da startup",
    avaliacao: "Coerência entre marca e proposta",
  },
  {
    id: 7,
    nome: "Pesquisa de mercado",
    semana: "Semana 8",
    objetivo: "Mapear concorrentes, referências e o público que a solução atenderia.",
    entregavel: "Relatório de mercado + personas",
    avaliacao: "Embasamento e uso de fontes reais",
  },
  {
    id: 8,
    nome: "Pesquisa de campo",
    semana: "Semana 9",
    objetivo: "Validar hipóteses fora da sala, com entrevistas e questionários reais.",
    entregavel: "Dados coletados + instrumento aplicado",
    avaliacao: "Rigor metodológico e tamanho da amostra",
  },
  {
    id: 9,
    nome: "Banner de aplicação da pesquisa",
    semana: "Semana 10",
    objetivo: "Traduzir os dados de campo em uma peça visual de resultados.",
    entregavel: "Banner com achados da pesquisa de campo",
    avaliacao: "Clareza na leitura dos dados",
  },
  {
    id: 10,
    nome: "Banner estilo feira de ciências",
    semana: "Semana 11",
    objetivo: "Preparar o pôster de exposição que resume todo o projeto.",
    entregavel: "Banner final em formato de feira de ciências",
    avaliacao: "Síntese visual e organização das seções",
  },
  {
    id: 11,
    nome: "Pitch / apresentação final",
    semana: "Semana 12",
    objetivo: "Estruturar a narrativa de apresentação da startup.",
    entregavel: "Slides + roteiro de pitch",
    avaliacao: "Storytelling e domínio do conteúdo",
  },
  {
    id: 12,
    nome: "Vídeo de apresentação",
    semana: "Semana 13",
    objetivo: "Gravar e enviar o vídeo final do projeto.",
    entregavel: "Vídeo final (upload ou link)",
    avaliacao: "Comunicação e síntese do projeto completo",
  },
];

export const STATUS = {
  A_FAZER: "a_fazer",
  EM_ANDAMENTO: "em_andamento",
  EM_REVISAO: "em_revisao",
  CONCLUIDO: "concluido",
};

export const STATUS_LABEL = {
  [STATUS.A_FAZER]: "A fazer",
  [STATUS.EM_ANDAMENTO]: "Em andamento",
  [STATUS.EM_REVISAO]: "Em revisão",
  [STATUS.CONCLUIDO]: "Concluído",
};
