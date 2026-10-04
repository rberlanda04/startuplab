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

// Monta uma trilha a partir de linhas curtas: [nome, semanaInicio, semanaFim, objetivo,
// entregavel, criterio]. Cada fase tem um desafio principal com o mesmo nome.
function trilha(id, nome, descricao, publico, duracaoSemanas, linhas) {
  return {
    id,
    nome,
    descricao,
    publico,
    duracaoSemanas,
    versao: 1,
    fases: linhas.map(([nomeFase, ini, fim, objetivo, entregavel, criterio], i) => ({
      id: i + 1,
      ordem: i + 1,
      nome: nomeFase,
      semanaInicio: ini,
      semanaFim: fim,
      objetivo,
      desafios: [
        { id: String(i + 1), titulo: nomeFase, tipo: "entrega", objetivo, entregavel, criterio, xp: XP_DESAFIO_PADRAO, obrigatorio: true },
      ],
    })),
  };
}

export const TRILHA_HACKATHON = trilha(
  "hackathon-1-dia",
  "Hackathon de 1 dia",
  "Um dia inteiro de criação: pesquisa no território, ideia, protótipo, teste e apresentação.",
  "Ensino fundamental II e médio",
  1,
  [
    ["Credenciamento e equipes", 1, 1, "Formar as equipes e entender o desafio do dia.", "Nome da equipe e papéis", "Equipes equilibradas e desafio compreendido"],
    ["Pesquisa no território", 1, 1, "Observar e conversar com quem vive o problema.", "3 observações e 3 falas", "Evidências reais, não opiniões"],
    ["Ideação", 1, 1, "Gerar ideias e escolher uma para prototipar.", "Ideia escolhida em uma frase", "Ligação clara com o que foi observado"],
    ["Protótipo", 1, 1, "Construir uma versão simples que dê para mostrar.", "Foto ou vídeo do protótipo", "Funciona o bastante para ser testado"],
    ["Teste", 1, 1, "Mostrar o protótipo a pessoas e anotar o que dizem.", "O que funcionou e o que mudar", "Ouviu pessoas de fora da equipe"],
    ["Apresentação", 1, 1, "Apresentar em 3 minutos para a banca.", "Pitch de 3 minutos", "Clareza, problema real e protótipo"],
  ]
);

export const TRILHA_FEIRA = trilha(
  "feira-de-ciencias-8-semanas",
  "Feira de ciências, 8 semanas",
  "Método científico do começo ao fim: pergunta, hipótese, experimento, análise e banner.",
  "Ensino fundamental II e médio",
  8,
  [
    ["Pergunta de pesquisa", 1, 1, "Escolher uma pergunta que dê para responder com um experimento.", "Pergunta e por que ela importa", "Pergunta específica e testável"],
    ["Hipótese", 2, 2, "Dizer o que vocês esperam encontrar e por quê.", "Hipótese e variáveis", "Variáveis claras (o que muda e o que mede)"],
    ["Método", 3, 3, "Planejar o experimento passo a passo.", "Protocolo com materiais e etapas", "Dá para outra equipe repetir"],
    ["Coleta de dados", 4, 5, "Fazer o experimento e anotar tudo.", "Tabela de dados e fotos", "Repetições e registro organizado"],
    ["Análise", 6, 6, "Transformar os dados em gráficos e conclusões.", "Gráficos e conclusão", "Conclusão apoiada nos dados"],
    ["Relatório", 7, 7, "Escrever o relatório do projeto.", "Relatório com introdução, método, resultados e conclusão", "Texto claro e fontes citadas"],
    ["Banner e apresentação", 8, 8, "Montar o banner e ensaiar a apresentação.", "Banner e roteiro da apresentação", "Síntese visual e domínio do conteúdo"],
  ]
);

export const TRILHA_PRE_ACELERACAO = trilha(
  "pre-aceleracao-e-editais",
  "Pré-aceleração e editais",
  "Para equipes que já têm uma solução: validar, juntar evidências e se inscrever em editais.",
  "Ensino médio, técnico e equipes de startup",
  10,
  [
    ["Problema validado", 1, 2, "Mostrar com dados e falas que o problema existe e importa.", "Problema com evidências", "Evidências de usuários reais"],
    ["Protótipo funcional", 3, 4, "Ter uma versão que usuários conseguem usar.", "Link ou vídeo do protótipo", "Usuários conseguem usar sem ajuda"],
    ["Evidências de usuários", 5, 6, "Testar com usuários e medir o resultado.", "Relatório de testes com números", "Métrica clara e amostra honesta"],
    ["Pitch", 7, 8, "Contar a história da solução para investidores e bancas.", "Pitch deck e vídeo de 2 minutos", "Problema, solução, prova, equipe e pedido"],
    ["Inscrições em editais", 9, 10, "Inscrever a equipe nos editais escolhidos.", "Comprovantes de inscrição", "Inscrições enviadas no prazo"],
  ]
);

export const MODELOS_DE_TRILHA = [TRILHA_STARTUP_THINKING_LAB, TRILHA_HACKATHON, TRILHA_FEIRA, TRILHA_PRE_ACELERACAO];
