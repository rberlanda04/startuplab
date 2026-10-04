// Roteiros guiados das 12 etapas do Startup Thinking Lab: o que fazer, em que ordem e o
// formulário próprio de cada etapa. As respostas ficam em entregas/{equipeId}_{N}.respostas
// e também viram o texto que o professor revisa e o Documento do Projeto.
//
// Tipos de campo: texto, textoLongo, lista (itens soltos, com mínimo), integrantes (quem é
// quem na equipe), escolha (uma opção), link, ods (o ODS foco, gravado na equipe),
// checklist (todos os itens marcados) e confirmacao (uma caixa que precisa ser marcada).

export const PAPEIS = [
  { valor: "lider", nome: "Líder", descricao: "Puxa as decisões e mantém o foco" },
  { valor: "pesquisa", nome: "Pesquisa", descricao: "Busca dados, fontes e entrevistas" },
  { valor: "design", nome: "Design", descricao: "Cuida do visual, do protótipo e do banner" },
  { valor: "comunicacao", nome: "Comunicação", descricao: "Fala pela equipe e prepara o pitch" },
  { valor: "tempo", nome: "Guardião do tempo", descricao: "Lembra prazos e organiza as tarefas" },
  { valor: "registro", nome: "Registro", descricao: "Escreve o diário de bordo e guarda as evidências" },
];

export const ROTEIROS = {
  1: {
    intro: "Uma startup começa pelo time. Nesta etapa vocês se conhecem, dividem os papéis e combinam como vão trabalhar juntos.",
    passos: [
      "Escolham um nome provisório (dá para trocar na etapa de identidade visual).",
      "Cada um conta o que gosta e o que sabe fazer bem.",
      "Distribuam os papéis: cada pessoa fica com um, e ninguém fica sem.",
      "Combinem as regras de convivência da equipe.",
      "Definam quando e onde vão trabalhar e como decidem quando discordarem.",
    ],
    dica: "Papel não é cargo: é uma responsabilidade a mais. Todo mundo continua ajudando em tudo.",
    campos: [
      { id: "nomeProvisorio", tipo: "texto", rotulo: "Nome provisório da equipe", exemplo: "Ex.: Guardiões do Rio", obrigatorio: true },
      {
        id: "integrantes",
        tipo: "integrantes",
        rotulo: "Quem é quem",
        ajuda: "Um papel por pessoa. No “superpoder”, escreva o que essa pessoa faz bem.",
        min: 2,
        obrigatorio: true,
      },
      {
        id: "acordo",
        tipo: "lista",
        rotulo: "Acordo de convivência",
        ajuda: "Pelo menos 3 regras que todos vão seguir.",
        exemplo: "Ex.: ninguém fala por cima do outro",
        min: 3,
        obrigatorio: true,
      },
      { id: "encontros", tipo: "texto", rotulo: "Quando e onde vão trabalhar", exemplo: "Ex.: quintas, 14h, na sala de robótica, e no grupo da equipe", obrigatorio: true },
      { id: "decisoes", tipo: "textoLongo", rotulo: "Se a equipe discordar, como vai decidir?", exemplo: "Ex.: cada um explica sua ideia em 1 minuto, votamos e a líder desempata", obrigatorio: true },
      { id: "aceite", tipo: "confirmacao", rotulo: "Todos os integrantes leram e concordam com o acordo", obrigatorio: true },
    ],
  },
  2: {
    intro: "Antes de pensar em solução, escutem. Empatia é entender a vida das pessoas pelo olhar delas, sem julgar.",
    passos: [
      "Escolham a comunidade que vão ouvir (a escola, o bairro, um grupo de pessoas).",
      "Conversem com pelo menos 3 pessoas e anotem o que elas dizem, do jeito que dizem.",
      "Preencham o mapa de empatia: o que a pessoa diz, pensa, faz e sente.",
      "Separem as falas que mais chamaram a atenção.",
    ],
    dica: "Perguntem “como é o seu dia?” e “o que mais te incomoda?”. Evitem perguntas de sim ou não.",
    campos: [
      { id: "comunidade", tipo: "texto", rotulo: "Quem vocês ouviram", exemplo: "Ex.: moradores da rua da escola e a merendeira", obrigatorio: true },
      { id: "quantas", tipo: "texto", rotulo: "Quantas pessoas e como", exemplo: "Ex.: 5 pessoas, conversa presencial de 10 minutos", obrigatorio: true },
      { id: "diz", tipo: "textoLongo", rotulo: "O que dizem", obrigatorio: true },
      { id: "pensa", tipo: "textoLongo", rotulo: "O que pensam", obrigatorio: true },
      { id: "faz", tipo: "textoLongo", rotulo: "O que fazem", obrigatorio: true },
      { id: "sente", tipo: "textoLongo", rotulo: "O que sentem", obrigatorio: true },
      { id: "falas", tipo: "lista", rotulo: "Falas marcantes (entre aspas)", min: 2, exemplo: "Ex.: “Quando chove, a rua vira um rio”", obrigatorio: true },
      { id: "registro", tipo: "link", rotulo: "Fotos, áudios ou anotações (opcional)" },
    ],
  },
  3: {
    intro: "Os Objetivos de Desenvolvimento Sustentável (ODS) são as metas do mundo até 2030. Agora vocês escolhem qual delas a startup vai ajudar a cumprir.",
    passos: [
      "Leiam os ODS e marquem os que têm a ver com o que ouviram na etapa de empatia.",
      "Escolham um ODS foco.",
      "Expliquem por que ele importa para a comunidade de vocês.",
      "Tragam pelo menos um dado ou notícia, com a fonte.",
    ],
    dica: "O melhor ODS não é o mais famoso: é o que aparece nas falas que vocês ouviram.",
    campos: [
      { id: "ods", tipo: "ods", rotulo: "ODS foco da startup", obrigatorio: true },
      { id: "porque", tipo: "textoLongo", rotulo: "Por que este ODS", exemplo: "Ex.: 3 das 5 pessoas falaram de alagamentos perto de casa", obrigatorio: true },
      { id: "local", tipo: "textoLongo", rotulo: "Como esse problema aparece aqui", obrigatorio: true },
      { id: "fontes", tipo: "lista", rotulo: "Dados com fonte", min: 1, exemplo: "Ex.: 30% das ruas do bairro alagaram em 2025 (Defesa Civil)", obrigatorio: true },
    ],
  },
  4: {
    intro: "Um bom problema é específico: diz quem sofre, com o quê e onde. É ele que guia todo o resto do projeto.",
    passos: [
      "Digam quem sofre com o problema.",
      "Descrevam o problema com as palavras de vocês.",
      "Juntem as evidências (falas, dados) que mostram que ele é real.",
      "Escrevam a pergunta “Como podemos…?”.",
    ],
    dica: "Se a pergunta já traz a solução (“como podemos fazer um app…”), ela está grande demais. Fale do problema, não da solução.",
    campos: [
      { id: "quem", tipo: "texto", rotulo: "Quem sofre com o problema", obrigatorio: true },
      { id: "problema", tipo: "textoLongo", rotulo: "Qual é o problema", obrigatorio: true },
      { id: "evidencias", tipo: "lista", rotulo: "Evidências", min: 2, exemplo: "Ex.: fala de uma moradora, dado da prefeitura", obrigatorio: true },
      {
        id: "comoPodemos",
        tipo: "texto",
        rotulo: "Como podemos…?",
        exemplo: "Ex.: Como podemos avisar os moradores antes de a rua alagar?",
        ajuda: "Comece com “Como podemos” e termine com ponto de interrogação.",
        obrigatorio: true,
      },
      { id: "escala", tipo: "escolha", rotulo: "Até onde vai o problema", opcoes: ["A escola", "O bairro", "A cidade", "Mais longe que a cidade"], obrigatorio: true },
    ],
  },
  5: {
    intro: "Hora de criar: primeiro muitas ideias, sem julgar; depois escolher a melhor e explicar como ela funciona.",
    passos: [
      "Façam uma chuva de ideias: pelo menos 5, até as malucas.",
      "Combinem critérios para escolher (custo, tempo, impacto).",
      "Escolham uma solução e expliquem por quê.",
      "Descrevam como ela funciona em passos.",
    ],
    dica: "Quantidade antes de qualidade. A ideia boa costuma ser a mistura de duas ideias medianas.",
    campos: [
      { id: "ideias", tipo: "lista", rotulo: "Chuva de ideias", min: 5, obrigatorio: true },
      { id: "solucao", tipo: "textoLongo", rotulo: "Solução escolhida", obrigatorio: true },
      { id: "porque", tipo: "textoLongo", rotulo: "Por que essa e não as outras", obrigatorio: true },
      { id: "comoFunciona", tipo: "lista", rotulo: "Como funciona, passo a passo", min: 3, obrigatorio: true },
      { id: "canvas", tipo: "link", rotulo: "Canvas ou rascunho (opcional)" },
    ],
  },
  6: {
    intro: "A marca conta em segundos o que a startup faz. Nome, logo e cores precisam combinar com a proposta.",
    passos: [
      "Escolham o nome definitivo e expliquem o significado.",
      "Criem um slogan curto.",
      "Desenhem o logo e escolham de 2 a 4 cores.",
      "Enviem o link do logo.",
    ],
    dica: "Testem o logo pequeno, do tamanho de um ícone de celular. Se não der para entender, simplifiquem.",
    campos: [
      { id: "nome", tipo: "texto", rotulo: "Nome da startup", obrigatorio: true },
      { id: "significado", tipo: "textoLongo", rotulo: "O que o nome significa", obrigatorio: true },
      { id: "slogan", tipo: "texto", rotulo: "Slogan", exemplo: "Ex.: Chuva avisada, rua segura", obrigatorio: true },
      { id: "cores", tipo: "texto", rotulo: "Cores", exemplo: "Ex.: azul #1d4ed8 e amarelo #facc15", obrigatorio: true },
      { id: "logo", tipo: "link", rotulo: "Link do logo", obrigatorio: true },
    ],
  },
  7: {
    intro: "Quem já tenta resolver esse problema? Para quem é a solução? Pesquisar o mercado evita reinventar a roda.",
    passos: [
      "Descrevam o público: quem vai usar a solução (a persona).",
      "Encontrem pelo menos 2 soluções parecidas ou referências.",
      "Digam o que a de vocês tem de diferente.",
      "Anotem as fontes.",
    ],
    dica: "Não ter concorrente quase nunca é verdade. Procurem também soluções “de gambiarra” que as pessoas já usam.",
    campos: [
      { id: "persona", tipo: "textoLongo", rotulo: "Persona: quem vai usar", exemplo: "Ex.: Dona Ana, 62 anos, mora perto do córrego, usa o celular só para mensagens", obrigatorio: true },
      { id: "concorrentes", tipo: "lista", rotulo: "Soluções parecidas", min: 2, exemplo: "Ex.: alerta da Defesa Civil por SMS: avisa a cidade toda, não a rua", obrigatorio: true },
      { id: "diferencial", tipo: "textoLongo", rotulo: "O diferencial de vocês", obrigatorio: true },
      { id: "fontes", tipo: "lista", rotulo: "Fontes", min: 2, obrigatorio: true },
    ],
  },
  8: {
    intro: "Agora é sair da sala e testar: vocês têm uma hipótese, e a pesquisa de campo mostra se ela está certa.",
    passos: [
      "Escrevam a hipótese (o que vocês acham que vai acontecer).",
      "Escolham o instrumento: entrevista, questionário, observação ou teste do protótipo.",
      "Apliquem com o maior número de pessoas que conseguirem.",
      "Registrem os achados e digam se a hipótese se confirmou.",
    ],
    dica: "Uma hipótese que não se confirma também é um ótimo resultado: mostra que vocês aprenderam algo.",
    campos: [
      { id: "hipotese", tipo: "textoLongo", rotulo: "Hipótese", exemplo: "Ex.: a maioria dos moradores usaria um aviso por mensagem", obrigatorio: true },
      { id: "instrumento", tipo: "escolha", rotulo: "Instrumento", opcoes: ["Entrevista", "Questionário", "Observação", "Teste do protótipo"], obrigatorio: true },
      { id: "amostra", tipo: "texto", rotulo: "Quantas pessoas participaram", obrigatorio: true },
      { id: "achados", tipo: "lista", rotulo: "Principais achados", min: 3, exemplo: "Ex.: 18 de 25 disseram que leriam o aviso", obrigatorio: true },
      { id: "confirmou", tipo: "escolha", rotulo: "A hipótese se confirmou?", opcoes: ["Sim", "Em parte", "Não"], obrigatorio: true },
      { id: "dados", tipo: "link", rotulo: "Planilha ou formulário com os dados", obrigatorio: true },
    ],
  },
  9: {
    intro: "Transformem os números da pesquisa em um banner que qualquer pessoa entenda em 30 segundos.",
    passos: [
      "Escolham um título que conte o principal resultado.",
      "Separem 3 achados com números.",
      "Montem o banner com gráficos simples.",
      "Enviem o link.",
    ],
    dica: "Um gráfico por achado. Se precisar de legenda longa, o gráfico está complicado.",
    campos: [
      { id: "titulo", tipo: "texto", rotulo: "Título do banner", exemplo: "Ex.: 7 em cada 10 moradores querem ser avisados", obrigatorio: true },
      { id: "achados", tipo: "lista", rotulo: "Achados com números", min: 3, obrigatorio: true },
      { id: "banner", tipo: "link", rotulo: "Link do banner", obrigatorio: true },
    ],
  },
  10: {
    intro: "O banner de feira resume o projeto inteiro. É ele que fica na mesa no dia da apresentação.",
    passos: [
      "Organizem o banner nas seções da lista abaixo.",
      "Revisem o texto: frases curtas, letra grande.",
      "Peçam a alguém de fora da equipe para ler e contar o que entendeu.",
      "Enviem o link.",
    ],
    dica: "Leitura de longe: o título precisa ser lido a 2 metros de distância.",
    campos: [
      {
        id: "secoes",
        tipo: "checklist",
        rotulo: "O banner tem estas seções",
        opcoes: ["Problema", "ODS", "Solução", "Pesquisa de campo", "Resultados", "Equipe"],
        obrigatorio: true,
      },
      { id: "leitura", tipo: "textoLongo", rotulo: "O que a pessoa de fora entendeu", obrigatorio: true },
      { id: "banner", tipo: "link", rotulo: "Link do banner final", obrigatorio: true },
    ],
  },
  11: {
    intro: "O pitch é a história da startup contada em poucos minutos: começa com um gancho e termina com um pedido.",
    passos: [
      "Escrevam a abertura: uma pergunta, um dado ou uma história.",
      "Contem o problema, a solução e a prova (a pesquisa).",
      "Terminem com o pedido: o que vocês precisam para seguir.",
      "Ensaiem cronometrando e enviem os slides.",
    ],
    dica: "Uma ideia por slide e pouco texto. Quem fala é a equipe, não o slide.",
    campos: [
      { id: "gancho", tipo: "textoLongo", rotulo: "Abertura (gancho)", obrigatorio: true },
      { id: "problemaSolucao", tipo: "textoLongo", rotulo: "Problema e solução", obrigatorio: true },
      { id: "prova", tipo: "textoLongo", rotulo: "Prova: o que a pesquisa mostrou", obrigatorio: true },
      { id: "pedido", tipo: "textoLongo", rotulo: "Pedido", exemplo: "Ex.: parceria com a associação de moradores para testar na rua", obrigatorio: true },
      { id: "duracao", tipo: "escolha", rotulo: "Duração do pitch", opcoes: ["3 minutos", "5 minutos", "7 minutos"], obrigatorio: true },
      { id: "slides", tipo: "link", rotulo: "Link dos slides", obrigatorio: true },
    ],
  },
  12: {
    intro: "O vídeo leva o projeto para quem não estava na apresentação. É o fechamento da jornada.",
    passos: [
      "Escrevam um roteiro curto com base no pitch.",
      "Gravem com boa luz e som (perto de uma janela, sem barulho).",
      "Coloquem legenda, se puderem.",
      "Enviem o link.",
    ],
    dica: "Grave em partes curtas e junte depois. É mais fácil refazer 20 segundos do que 3 minutos.",
    campos: [
      { id: "video", tipo: "link", rotulo: "Link do vídeo", obrigatorio: true },
      { id: "duracao", tipo: "texto", rotulo: "Duração", exemplo: "Ex.: 2min30", obrigatorio: true },
      { id: "aprendizados", tipo: "textoLongo", rotulo: "O que a equipe aprendeu na jornada", obrigatorio: true },
      { id: "legenda", tipo: "confirmacao", rotulo: "O vídeo tem legenda" },
    ],
  },
};
