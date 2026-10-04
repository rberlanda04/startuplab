import { describe, expect, it } from "vitest";
import { ROTEIROS } from "../data/roteiros";
import { STAGES } from "../data/stagesData";
import { TRILHA_PADRAO } from "../data/trilhas";
import { ROTEIRO_GENERICO, campoPronto, dicaDoQueFalta, faltando, progresso, resumoEmTexto, roteiroDaEtapa } from "./roteiro";

const formacao = ROTEIROS[1];
const respostasCompletas = {
  nomeProvisorio: "Guardiões do Rio",
  integrantes: [
    { nome: "Ana", papel: "lider", forca: "organiza" },
    { nome: "Beto", papel: "design" },
  ],
  acordo: ["Ninguém fala por cima", "Chegar no horário", "Dividir as tarefas"],
  encontros: "Quintas, 14h",
  decisoes: "Votação",
  aceite: true,
};

describe("roteiros", () => {
  it("todas as 12 etapas têm roteiro com passos e campos obrigatórios", () => {
    for (const s of STAGES) {
      const r = roteiroDaEtapa(TRILHA_PADRAO, s.id);
      expect(r).toBe(ROTEIROS[s.id]);
      expect(r.passos.length).toBeGreaterThan(0);
      expect(r.campos.some((c) => c.obrigatorio)).toBe(true);
      expect(new Set(r.campos.map((c) => c.id)).size).toBe(r.campos.length);
    }
  });

  it("outra trilha usa o formulário genérico", () => {
    expect(roteiroDaEtapa({ id: "hackathon" }, 1)).toBe(ROTEIRO_GENERICO);
  });
});

describe("formação da equipe", () => {
  it("vazio: nada pronto", () => {
    expect(progresso(formacao, {})).toEqual({ prontos: 0, total: 6, completo: false });
  });

  it("completo quando todos os obrigatórios estão preenchidos", () => {
    expect(progresso(formacao, respostasCompletas).completo).toBe(true);
  });

  it("acordo precisa de 3 regras e ignora linhas em branco", () => {
    const r = { ...respostasCompletas, acordo: ["Uma", "  ", "Duas"] };
    const f = faltando(formacao, r);
    expect(f.map((c) => c.id)).toEqual(["acordo"]);
    expect(dicaDoQueFalta(f[0], r.acordo)).toBe("Acordo de convivência: falta 1 item");
  });

  it("integrante sem papel não conta", () => {
    const r = { ...respostasCompletas, integrantes: [{ nome: "Ana", papel: "lider" }, { nome: "Beto", papel: "" }] };
    expect(faltando(formacao, r).map((c) => c.id)).toEqual(["integrantes"]);
  });

  it("o aceite precisa ser marcado", () => {
    expect(faltando(formacao, { ...respostasCompletas, aceite: false }).map((c) => c.id)).toEqual(["aceite"]);
  });

  it("vira texto para o professor com o nome do papel", () => {
    const t = resumoEmTexto(formacao, respostasCompletas);
    expect(t).toContain("Nome provisório da equipe: Guardiões do Rio");
    expect(t).toContain("- Ana (Líder): organiza");
    expect(t).toContain("- Beto (Design)");
    expect(t).toContain("✓ Todos os integrantes leram e concordam com o acordo");
  });
});

describe("tipos de campo", () => {
  it("link precisa começar com http", () => {
    const c = { tipo: "link" };
    expect(campoPronto(c, "drive.google.com/x")).toBe(false);
    expect(campoPronto(c, "https://drive.google.com/x")).toBe(true);
  });
  it("ODS vem da equipe", () => {
    const c = { tipo: "ods" };
    expect(campoPronto(c, undefined, {})).toBe(false);
    expect(campoPronto(c, undefined, { ods: 11 })).toBe(true);
  });
  it("checklist exige todos os itens", () => {
    const c = { tipo: "checklist", opcoes: ["A", "B"] };
    expect(campoPronto(c, ["A"])).toBe(false);
    expect(campoPronto(c, ["B", "A"])).toBe(true);
  });
});
