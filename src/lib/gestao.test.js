import { describe, expect, it } from "vitest";
import { STATUS } from "../data/stagesData";
import { etapasDaTrilha } from "./trilha";
import { TRILHA_PADRAO } from "../data/trilhas";
import { alertasDaTurma, diasDesde, emMs, faseAtrasada, marcosFuturos, ultimaAtividade } from "./gestao";

const etapas = etapasDaTrilha(TRILHA_PADRAO);
const ms = (iso) => new Date(iso).getTime();

describe("prazos", () => {
  it("fase atrasa no dia seguinte ao domingo da última semana dela", () => {
    const formacao = etapas[0]; // semana 1: 05/10 a 11/10/2026
    expect(faseAtrasada("2026-10-05", formacao, STATUS.EM_ANDAMENTO, new Date(2026, 9, 11, 20))).toBe(false);
    expect(faseAtrasada("2026-10-05", formacao, STATUS.EM_ANDAMENTO, new Date(2026, 9, 12, 8))).toBe(true);
    expect(faseAtrasada("2026-10-05", formacao, STATUS.CONCLUIDO, new Date(2026, 9, 20))).toBe(false);
    expect(faseAtrasada("2026-10-05", formacao, STATUS.EM_REVISAO, new Date(2026, 9, 20))).toBe(false);
    expect(faseAtrasada(null, formacao, undefined, new Date(2026, 9, 20))).toBe(false);
  });
});

describe("atividade", () => {
  it("lê timestamps do Firestore e números", () => {
    expect(emMs({ toMillis: () => 5 })).toBe(5);
    expect(emMs({ seconds: 2 })).toBe(2000);
    expect(emMs(undefined)).toBe(0);
  });
  it("última atividade considera entregas e diários da própria equipe", () => {
    const entregas = [{ equipeId: "E1", atualizadoEm: ms("2026-10-06T10:00") }, { equipeId: "E2", atualizadoEm: ms("2026-10-09T10:00") }];
    const diarios = [{ equipeId: "E1", criadoEm: ms("2026-10-07T10:00") }];
    expect(ultimaAtividade("E1", entregas, diarios)).toBe(ms("2026-10-07T10:00"));
    expect(diasDesde(ms("2026-10-07T10:00"), new Date("2026-10-15T11:00"))).toBe(8);
  });
});

describe("marcos", () => {
  it("só os que ainda vão acontecer, do mais próximo ao mais distante", () => {
    const m = marcosFuturos([
      { id: "a", titulo: "MIT Solve", data: "2026-11-02" },
      { id: "b", titulo: "FEBRACE", data: "2026-10-20" },
      { id: "c", titulo: "Passou", data: "2026-09-01" },
    ], new Date(2026, 9, 4, 15));
    expect(m.map((x) => [x.titulo, x.faltam])).toEqual([["FEBRACE", 16], ["MIT Solve", 29]]);
  });
});

describe("alertas da turma", () => {
  const turma = { dataInicio: "2026-09-07", tetoEtapa: 4, marcos: [{ id: "m1", titulo: "FEBRACE", data: "2026-10-20" }] };
  const equipes = [{ id: "E1", nome: "Rio" }, { id: "E2", nome: "Mar" }];
  const hoje = new Date(2026, 9, 5, 12); // segunda da semana 5: as fases 1 a 4 já venceram
  const entregas = [
    { equipeId: "E1", etapaId: 1, status: STATUS.CONCLUIDO, atualizadoEm: ms("2026-10-03T10:00") },
    { equipeId: "E1", etapaId: 2, status: STATUS.CONCLUIDO, atualizadoEm: ms("2026-10-03T10:00") },
    { equipeId: "E1", etapaId: 3, status: STATUS.CONCLUIDO, atualizadoEm: ms("2026-10-03T10:00") },
    { equipeId: "E1", etapaId: 4, status: STATUS.EM_REVISAO, atualizadoEm: ms("2026-10-03T10:00") },
  ];
  const a = alertasDaTurma({ turma, equipes, entregas, diarios: [], etapas, hoje });

  it("revisão primeiro, depois o marco, depois atrasos e equipes paradas", () => {
    expect(a.map((x) => x.tipo)).toEqual(["revisao", "marco", "atrasada", "parada"]);
    expect(a[0].texto).toBe("Rio enviou “Identificação da problemática” para revisar");
    expect(a[1].texto).toBe("FEBRACE em 15 dias");
  });
  it("aponta fase atrasada só até o teto liberado e equipe sem nenhum registro", () => {
    expect(a.find((x) => x.tipo === "atrasada" && x.equipeId === "E2").texto).toBe("Mar: 4 fases passaram do prazo");
    // Rio enviou a fase 4 para revisão: não é atraso dela
    expect(a.some((x) => x.tipo === "atrasada" && x.equipeId === "E1")).toBe(false);
    expect(a.find((x) => x.tipo === "parada").texto).toBe("Mar ainda não registrou nada");
  });
  it("turma que ainda não começou não acusa equipe parada", () => {
    const futura = alertasDaTurma({ turma: { ...turma, dataInicio: "2026-12-01" }, equipes, entregas: [], diarios: [], etapas, hoje });
    expect(futura.some((x) => x.tipo === "parada" || x.tipo === "atrasada")).toBe(false);
  });
});
