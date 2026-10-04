import { STATUS } from "../data/stagesData";
import { intervaloDaEtapa } from "./timeline";

// Gestão da turma (fase 3 das trilhas): o que pede a atenção do professor hoje.
// Tudo é calculado a partir de entregas, diários e da trilha; nada é gravado.

const UM_DIA = 24 * 60 * 60 * 1000;

// Timestamp do Firestore, número (ms) ou nada → milissegundos (ou 0).
export function emMs(t) {
  if (!t) return 0;
  if (typeof t === "number") return t;
  if (typeof t.toMillis === "function") return t.toMillis();
  if (typeof t.seconds === "number") return t.seconds * 1000;
  return 0;
}

// A fase está atrasada quando o prazo (domingo da última semana dela) já passou e a
// equipe não entregou: aprovada ou enviada para revisão não conta (aí a vez é do professor).
export function faseAtrasada(dataInicioISO, etapa, status, hoje = new Date()) {
  if (!dataInicioISO || status === STATUS.CONCLUIDO || status === STATUS.EM_REVISAO) return false;
  const { fim } = intervaloDaEtapa(dataInicioISO, etapa);
  const fimDoDia = new Date(fim.getFullYear(), fim.getMonth(), fim.getDate(), 23, 59, 59);
  return hoje > fimDoDia;
}

// Último sinal de vida da equipe: entrega salva/enviada ou diário escrito.
export function ultimaAtividade(equipeId, entregas, diarios) {
  let ultima = 0;
  for (const e of entregas) if (e.equipeId === equipeId) ultima = Math.max(ultima, emMs(e.atualizadoEm), emMs(e.enviadoEm));
  for (const d of diarios) if (d.equipeId === equipeId) ultima = Math.max(ultima, emMs(d.criadoEm));
  return ultima;
}

export function diasDesde(ms, hoje = new Date()) {
  return ms ? Math.floor((hoje.getTime() - ms) / UM_DIA) : null;
}

// Marcos externos (FEBRACE, MIT Solve…) ainda por vir, do mais próximo ao mais distante.
export function marcosFuturos(marcos = [], hoje = new Date()) {
  const dia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  return marcos
    .map((m) => {
      const [a, mes, d] = String(m.data || "").split("-").map(Number);
      const data = new Date(a, (mes || 1) - 1, d || 1);
      return { ...m, faltam: Math.round((data - dia) / UM_DIA) };
    })
    .filter((m) => m.data && m.faltam >= 0)
    .sort((a, b) => a.faltam - b.faltam);
}

const DIAS_PARADA = 7;
const DIAS_MARCO = 21;

// Lista do que pede atenção, em ordem de urgência:
// revisão pendente → marco chegando → fase atrasada → equipe parada.
export function alertasDaTurma({ turma, equipes, entregas, diarios, etapas, hoje = new Date() }) {
  const alertas = [];
  const statusDe = {};
  for (const e of entregas) statusDe[`${e.equipeId}_${e.etapaId}`] = e.status;
  const comecou = turma?.dataInicio && new Date(`${turma.dataInicio}T00:00:00`) <= hoje;

  for (const eq of equipes) {
    const emRevisao = etapas.filter((s) => statusDe[`${eq.id}_${s.id}`] === STATUS.EM_REVISAO);
    if (emRevisao.length) {
      alertas.push({ tipo: "revisao", equipeId: eq.id, etapaId: emRevisao[0].id, peso: 0,
        texto: `${eq.nome} enviou ${emRevisao.length === 1 ? `“${emRevisao[0].nome}”` : `${emRevisao.length} etapas`} para revisar` });
    }
  }

  for (const m of marcosFuturos(turma?.marcos, hoje)) {
    if (m.faltam <= DIAS_MARCO) {
      alertas.push({ tipo: "marco", marcoId: m.id, peso: 1,
        texto: m.faltam === 0 ? `Hoje: ${m.titulo}` : `${m.titulo} em ${m.faltam} ${m.faltam === 1 ? "dia" : "dias"}` });
    }
  }

  if (turma?.dataInicio) {
    for (const eq of equipes) {
      const atrasadas = etapas.filter((s) => s.id <= (turma.tetoEtapa || etapas.length)
        && faseAtrasada(turma.dataInicio, s, statusDe[`${eq.id}_${s.id}`], hoje));
      if (atrasadas.length) {
        alertas.push({ tipo: "atrasada", equipeId: eq.id, etapaId: atrasadas[0].id, peso: 2,
          texto: `${eq.nome}: ${atrasadas.length === 1 ? `“${atrasadas[0].nome}” passou do prazo` : `${atrasadas.length} fases passaram do prazo`}` });
      }
    }
  }

  if (comecou) {
    for (const eq of equipes) {
      const dias = diasDesde(ultimaAtividade(eq.id, entregas, diarios), hoje);
      if (dias === null || dias >= DIAS_PARADA) {
        alertas.push({ tipo: "parada", equipeId: eq.id, peso: 3,
          texto: dias === null ? `${eq.nome} ainda não registrou nada` : `${eq.nome} está sem atividade há ${dias} dias` });
      }
    }
  }

  return alertas.sort((a, b) => a.peso - b.peso);
}
