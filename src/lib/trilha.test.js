import { describe, expect, it } from "vitest";
import { STAGES, STATUS } from "../data/stagesData";
import { TRILHA_PADRAO } from "../data/trilhas";
import { etapasDaTrilha, etapasDaTurma, idEntrega, totalSemanas, trilhaDaTurma } from "./trilha";
import { calcularConquistas, calcularXp } from "./gamification";
import { intervaloDaEtapa, semanaAtual } from "./timeline";

const trilhaCurta = {
  id: "hackathon",
  nome: "Hackathon de 1 dia",
  duracaoSemanas: 2,
  fases: [
    { id: 1, ordem: 1, nome: "Pesquisa", semanaInicio: 1, semanaFim: 1, desafios: [{ id: "1", titulo: "Pesquisa", entregavel: "Mapa", criterio: "Fontes", xp: 40, obrigatorio: true }] },
    { id: 2, ordem: 2, nome: "Protótipo", semanaInicio: 2, semanaFim: 2, desafios: [{ id: "2", titulo: "Protótipo", entregavel: "Vídeo", criterio: "Funciona", xp: 60, obrigatorio: true }] },
  ],
};
const entrega = (etapaId, status = STATUS.CONCLUIDO, nota) => ({ etapaId, status, nota });

describe("trilha padrão", () => {
  it("reproduz exatamente as 12 etapas de antes (nada muda para quem usa)", () => {
    const etapas = etapasDaTrilha(TRILHA_PADRAO);
    expect(etapas).toHaveLength(12);
    etapas.forEach((e, i) => {
      const s = STAGES[i];
      expect([e.id, e.nome, e.semana, e.semanaInicio, e.semanaFim, e.objetivo, e.entregavel, e.avaliacao])
        .toEqual([s.id, s.nome, s.semana, s.semanaInicio, s.semanaFim, s.objetivo, s.entregavel, s.avaliacao]);
    });
    expect(totalSemanas(TRILHA_PADRAO)).toBe(13);
  });

  it("turma sem trilha (todas as atuais) usa o Startup Thinking Lab", () => {
    expect(trilhaDaTurma(null)).toBe(TRILHA_PADRAO);
    expect(trilhaDaTurma({ nome: "8º B" })).toBe(TRILHA_PADRAO);
    expect(trilhaDaTurma({ trilhaSnapshot: { fases: [] } })).toBe(TRILHA_PADRAO);
  });

  it("turma com cópia da trilha usa a cópia", () => {
    expect(trilhaDaTurma({ trilhaSnapshot: trilhaCurta })).toBe(trilhaCurta);
    expect(etapasDaTurma({ trilhaSnapshot: trilhaCurta }).map((e) => e.semana)).toEqual(["Semana 1", "Semana 2"]);
  });

  it("mantém o id antigo das entregas", () => {
    expect(idEntrega("eq1", 5)).toBe("eq1_5");
  });
});

describe("XP e conquistas", () => {
  const equipe = { ods: 4 };
  const diarios = [{}, {}, {}];

  it("no padrão dá o mesmo XP de antes: 100 por etapa + nota×10 + diário + ODS", () => {
    const entregas = [entrega(1, STATUS.CONCLUIDO, 8), entrega(2, STATUS.CONCLUIDO, 10), entrega(3, STATUS.EM_REVISAO)];
    const xp = calcularXp({ equipe, entregas, diarios });
    expect(xp.total).toBe(200 + 180 + 45 + 50);
    expect(xp.nivel).toBe(3);
    expect(xp.concluidasCount).toBe(2);
  });

  it("usa o XP de cada desafio quando a trilha define", () => {
    const xp = calcularXp({ equipe: {}, entregas: [entrega(1), entrega(2)], diarios: [], trilha: trilhaCurta });
    expect(xp.total).toBe(100);
  });

  it("metade e jornada completa seguem o tamanho da trilha", () => {
    const padrao = calcularConquistas({ equipe, entregas: Array.from({ length: 6 }, (_, i) => entrega(i + 1)), diarios });
    expect(padrao.find((c) => c.id === "metade-da-jornada")).toMatchObject({ conquistada: true, descricao: "Concluiu 6 das 12 etapas." });
    expect(padrao.find((c) => c.id === "lenda-da-estufa").conquistada).toBe(false);
    const curta = calcularConquistas({ equipe: {}, entregas: [entrega(1), entrega(2)], diarios: [], trilha: trilhaCurta });
    expect(curta.find((c) => c.id === "lenda-da-estufa")).toMatchObject({ conquistada: true, descricao: "Concluiu a jornada completa das 2 etapas." });
  });
});

describe("datas", () => {
  it("semana atual respeita a duração da trilha", () => {
    expect(semanaAtual("2026-10-05", 13, new Date(2026, 9, 4))).toBe(0);
    expect(semanaAtual("2026-10-05", 13, new Date(2026, 9, 5))).toBe(1);
    expect(semanaAtual("2026-10-05", 13, new Date(2026, 9, 12, 23, 30))).toBe(2);
    expect(semanaAtual("2026-10-05", 2, new Date(2026, 9, 19))).toBe(3);
    expect(semanaAtual("2026-10-05", 13, new Date(2027, 0, 4))).toBe(14);
    expect(semanaAtual(null)).toBe(null);
  });

  it("intervalo de uma fase de duas semanas vai da segunda da 1ª ao domingo da 2ª", () => {
    const { inicio, fim } = intervaloDaEtapa("2026-10-05", { semanaInicio: 5, semanaFim: 6 });
    expect([inicio.getDate(), inicio.getMonth()]).toEqual([2, 10]);
    expect([fim.getDate(), fim.getMonth()]).toEqual([15, 10]);
  });
});

import { MODELOS_DE_TRILHA } from "../data/trilhas";
import { duplicarTrilha, moverFase, novaFase, removerFase, snapshotParaTurma, validarTrilha } from "./trilha";
import { roteiroDaEtapa } from "./roteiro";

describe("modelos e edição de trilhas", () => {
  it("os 4 modelos são válidos e têm ids de fase únicos", () => {
    expect(MODELOS_DE_TRILHA).toHaveLength(4);
    for (const t of MODELOS_DE_TRILHA) {
      expect(validarTrilha(t)).toEqual([]);
      expect(new Set(t.fases.map((f) => f.id)).size).toBe(t.fases.length);
    }
  });

  it("aponta fase sem entregável, semanas fora da trilha e fora de ordem", () => {
    const t = { nome: "X", duracaoSemanas: 2, fases: [
      { id: 1, nome: "A", semanaInicio: 2, semanaFim: 3, desafios: [{ obrigatorio: true, entregavel: "ok" }] },
      { id: 2, nome: "B", semanaInicio: 1, semanaFim: 1, desafios: [{ obrigatorio: true, entregavel: "" }] },
    ] };
    const p = validarTrilha(t);
    expect(p).toContain("A: termina na semana 3, depois do fim da trilha (2).");
    expect(p).toContain("B: diga o que a equipe entrega.");
    expect(p).toContain("B começa antes da fase anterior.");
  });

  it("nova fase ganha id novo e começa depois da última", () => {
    const base = { duracaoSemanas: 5, fases: [{ id: 3, semanaInicio: 1, semanaFim: 2 }] };
    expect(novaFase(base)).toMatchObject({ id: 4, ordem: 2, semanaInicio: 3, semanaFim: 3 });
  });

  it("mover e remover mantêm os ids e renumeram a ordem", () => {
    const t = { fases: [{ id: 1 }, { id: 2 }, { id: 3 }] };
    expect(moverFase(t, 0, 1).fases.map((f) => [f.id, f.ordem])).toEqual([[2, 1], [1, 2], [3, 3]]);
    expect(moverFase(t, 0, -1)).toBe(t);
    expect(removerFase(t, 1).fases.map((f) => [f.id, f.ordem])).toEqual([[1, 1], [3, 2]]);
  });

  it("a turma guarda uma cópia independente da trilha", () => {
    const snap = snapshotParaTurma(MODELOS_DE_TRILHA[1]);
    expect(snap.trilhaId).toBe("hackathon-1-dia");
    snap.trilhaSnapshot.fases[0].nome = "mudou";
    expect(MODELOS_DE_TRILHA[1].fases[0].nome).not.toBe("mudou");
    expect(trilhaDaTurma(snap).id).toBe("hackathon-1-dia");
  });

  it("duplicar cria uma trilha privada do professor", () => {
    const d = duplicarTrilha(MODELOS_DE_TRILHA[2], "prof1");
    expect(d).toMatchObject({ autorId: "prof1", visibilidade: "privada", origemId: "feira-de-ciencias-8-semanas" });
    expect(d.id).toBeUndefined();
  });

  it("fase de trilha nova ganha formulário a partir do entregável", () => {
    const r = roteiroDaEtapa(MODELOS_DE_TRILHA[1], 4);
    expect(r.campos[0].rotulo).toBe("Foto ou vídeo do protótipo");
    expect(r.intro).toBe("Construir uma versão simples que dê para mostrar.");
  });
});
