// Converte a semana 1..13 do modelo das etapas em datas de calendário reais,
// a partir da data de início da turma (o dia em que a semana 1 começa).

const UM_DIA = 24 * 60 * 60 * 1000;

function parseDataLocal(dataISO) {
  // "YYYY-MM-DD" interpretado como data local, não UTC — evita a data
  // "voltar um dia" perto da meia-noite dependendo do fuso do navegador.
  const [ano, mes, dia] = dataISO.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

export function dataDaSemana(dataInicioISO, semana) {
  const inicio = parseDataLocal(dataInicioISO);
  return new Date(inicio.getTime() + (semana - 1) * 7 * UM_DIA);
}

export function intervaloDaEtapa(dataInicioISO, stage) {
  const inicio = dataDaSemana(dataInicioISO, stage.semanaInicio);
  const fim = new Date(dataDaSemana(dataInicioISO, stage.semanaFim).getTime() + 6 * UM_DIA);
  return { inicio, fim };
}

export function formatarIntervalo(inicio, fim) {
  const opts = { day: "2-digit", month: "short" };
  const i = inicio.toLocaleDateString("pt-BR", opts);
  const f = fim.toLocaleDateString("pt-BR", opts);
  return i === f ? i : `${i} – ${f}`;
}

// Semana atual (1..N) com base em hoje: 0 se a turma ainda não começou, N+1 se a
// trilha já terminou e null sem data de início. N é a duração da trilha (13 no padrão).
export function semanaAtual(dataInicioISO, totalSemanas = 13, hoje = new Date()) {
  if (!dataInicioISO) return null;
  const inicio = parseDataLocal(dataInicioISO);
  const dia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const dias = Math.round((dia - inicio) / UM_DIA);
  if (dias < 0) return 0; // ainda não começou
  const semana = Math.floor(dias / 7) + 1;
  return semana > totalSemanas ? totalSemanas + 1 : semana; // N+1 = trilha encerrada
}
