// Roda no emulador: C:dev	oolsules-testsodar.sh (cópia de estufa.test.js). Fora do npm test de propósito.
// Testes das regras do Firestore da Estufa (C:\dev\startuplab\firestore.rules), no
// emulador local com um projeto de demonstração. Cada caso descreve quem pode ver ou
// alterar o quê; os de "não pode" são as tentativas de vazamento ou fraude.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, addDoc, where, arrayUnion, limit } from "firebase/firestore";

let env;
const RULES = process.env.RULES || "C:/dev/startuplab/firestore.rules";

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-estufa",
    firestore: { rules: readFileSync(RULES, "utf8"), host: "127.0.0.1", port: 8085 },
  });
});
afterAll(async () => env?.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const s = (p, d) => setDoc(doc(db, p), d);
    await s("professores/P1", { nome: "Prof Um" });
    await s("professores/P2", { nome: "Prof Dois" });
    await s("turmas/T1", { nome: "8º B", codigo: "ABC234", professorId: "P1", tetoEtapa: 3 });
    await s("turmas/T2", { nome: "9º A", codigo: "XYZ567", professorId: "P2", tetoEtapa: 1 });
    await s("codigos/ABC234", { turmaId: "T1" });
    await s("codigos/XYZ567", { turmaId: "T2" });
    await s("alunos/A1", { nome: "Ana", turmaId: "T1", equipeId: "E1" });
    await s("alunos/A2", { nome: "Beto", turmaId: "T1", equipeId: "E2" });
    await s("alunos/A3", { nome: "Caio", turmaId: "T2", equipeId: "E3" });
    await s("equipes/E1", { nome: "Rio", turmaId: "T1", professorId: "P1", integranteUids: ["A1"], integrantes: [{ uid: "A1", nome: "Ana" }], etapaAtual: 2, ods: null });
    await s("equipes/E2", { nome: "Mar", turmaId: "T1", professorId: "P1", integranteUids: ["A2"], integrantes: [{ uid: "A2", nome: "Beto" }], etapaAtual: 1, ods: null });
    await s("equipes/E3", { nome: "Sol", turmaId: "T2", professorId: "P2", integranteUids: ["A3"], integrantes: [{ uid: "A3", nome: "Caio" }], etapaAtual: 1, ods: null });
    await s("entregas/E1_1", { equipeId: "E1", turmaId: "T1", professorId: "P1", etapaId: 1, status: "em_revisao", texto: "acordo" });
    await s("entregas/E1_1/feedbacks/F1", { autorUid: "P1", papel: "professor", texto: "ok" });
    await s("entregas/E3_1", { equipeId: "E3", turmaId: "T2", professorId: "P2", etapaId: 1, status: "em_andamento" });
    await s("diarios/D1", { equipeId: "E1", turmaId: "T1", semana: 1, fizemos: "x" });
    await s("trilhas/TR1", { nome: "Minha", autorId: "P1", visibilidade: "privada", fases: [] });
  });
});

const como = (uid) => (uid ? env.authenticatedContext(uid).firestore() : env.unauthenticatedContext().firestore());

describe("sem login", () => {
  it("não lê turmas, alunos, equipes, entregas nem diários", async () => {
    const db = como(null);
    await assertFails(getDoc(doc(db, "turmas/T1")));
    await assertFails(getDocs(collection(db, "turmas")));
    await assertFails(getDoc(doc(db, "alunos/A1")));
    await assertFails(getDoc(doc(db, "equipes/E1")));
    await assertFails(getDoc(doc(db, "entregas/E1_1")));
    await assertFails(getDoc(doc(db, "diarios/D1")));
    await assertFails(getDoc(doc(db, "codigos/ABC234")));
  });
});

describe("visitante anônimo (login anônimo, sem turma)", () => {
  const X = () => como("X");
  it("não lista todas as turmas nem lê uma turma pelo id", async () => {
    await assertFails(getDocs(collection(X(), "turmas")));
    await assertFails(getDoc(doc(X(), "turmas/T1")));
  });
  it("não enumera os códigos, mas confere um código que conhece", async () => {
    await assertFails(getDocs(collection(X(), "codigos")));
    await assertSucceeds(getDoc(doc(X(), "codigos/ABC234")));
  });
  it("só entra numa turma com o código certo", async () => {
    await assertFails(setDoc(doc(X(), "alunos/X"), { nome: "Intruso", turmaId: "T1", equipeId: null }));
    await assertFails(setDoc(doc(X(), "alunos/X"), { nome: "Intruso", turmaId: "T1", codigo: "XYZ567", equipeId: null }));
    await assertSucceeds(setDoc(doc(X(), "alunos/X"), { nome: "Novo", turmaId: "T1", codigo: "ABC234", equipeId: null }));
  });
  it("não lê equipes, entregas nem diários", async () => {
    await assertFails(getDoc(doc(X(), "equipes/E1")));
    await assertFails(getDoc(doc(X(), "entregas/E1_1")));
    await assertFails(getDoc(doc(X(), "diarios/D1")));
  });
  it("não cria aluno no nome de outra pessoa", async () => {
    await assertFails(setDoc(doc(X(), "alunos/A9"), { nome: "x", turmaId: "T1", codigo: "ABC234", equipeId: null }));
  });
});

describe("aluno de outra turma (A3, turma T2)", () => {
  const A3 = () => como("A3");
  it("não vê a turma, as equipes, entregas e diários da T1", async () => {
    await assertFails(getDoc(doc(A3(), "turmas/T1")));
    await assertFails(getDoc(doc(A3(), "equipes/E1")));
    await assertFails(getDocs(query(collection(A3(), "equipes"), where("turmaId", "==", "T1"))));
    await assertFails(getDoc(doc(A3(), "entregas/E1_1")));
    await assertFails(getDocs(query(collection(A3(), "entregas"), where("equipeId", "==", "E1"))));
    await assertFails(getDoc(doc(A3(), "diarios/D1")));
    await assertFails(getDocs(collection(A3(), "entregas/E1_1/feedbacks")));
  });
  it("não se coloca numa equipe da T1", async () => {
    await assertFails(updateDoc(doc(A3(), "equipes/E1"), { integranteUids: arrayUnion("A3"), integrantes: arrayUnion({ uid: "A3", nome: "Caio" }) }));
  });
  it("não troca de turma sem o código", async () => {
    await assertFails(updateDoc(doc(A3(), "alunos/A3"), { turmaId: "T1" }));
  });
  it("não lê o cadastro de outro aluno", async () => {
    await assertFails(getDoc(doc(A3(), "alunos/A1")));
  });
});

describe("aluno da equipe (A1)", () => {
  const A1 = () => como("A1");
  it("vê a própria turma, equipe, entregas, diário e as equipes da turma", async () => {
    await assertSucceeds(getDoc(doc(A1(), "turmas/T1")));
    await assertSucceeds(getDoc(doc(A1(), "equipes/E1")));
    await assertSucceeds(getDocs(query(collection(A1(), "equipes"), where("turmaId", "==", "T1"))));
    await assertSucceeds(getDoc(doc(A1(), "entregas/E1_1")));
    await assertSucceeds(getDocs(query(collection(A1(), "entregas"), where("equipeId", "==", "E1"))));
    await assertSucceeds(getDocs(query(collection(A1(), "diarios"), where("equipeId", "==", "E1"))));
    await assertSucceeds(getDocs(collection(A1(), "entregas/E1_1/feedbacks")));
    await assertSucceeds(getDoc(doc(A1(), "alunos/A1")));
  });
  it("salva rascunho e envia, mas não se aprova nem se dá nota", async () => {
    const base = { equipeId: "E1", turmaId: "T1", professorId: "P1", etapaId: 2 };
    await assertSucceeds(setDoc(doc(A1(), "entregas/E1_2"), { ...base, status: "em_andamento", respostas: {} }));
    await assertSucceeds(setDoc(doc(A1(), "entregas/E1_2"), { ...base, status: "em_revisao", respostas: {} }, { merge: true }));
    await assertFails(setDoc(doc(A1(), "entregas/E1_3"), { ...base, etapaId: 3, status: "concluido" }));
    await assertFails(updateDoc(doc(A1(), "entregas/E1_1"), { status: "concluido" }));
    await assertFails(updateDoc(doc(A1(), "entregas/E1_1"), { nota: 10 }));
  });
  it("não grava entrega com id ou turma de outra equipe", async () => {
    await assertFails(setDoc(doc(A1(), "entregas/E3_2"), { equipeId: "E1", turmaId: "T1", professorId: "P1", etapaId: 2, status: "em_andamento" }));
    await assertFails(setDoc(doc(A1(), "entregas/E1_4"), { equipeId: "E1", turmaId: "T2", professorId: "P2", etapaId: 4, status: "em_andamento" }));
  });
  it("muda nome e ODS da equipe, mas não destrava etapas", async () => {
    await assertSucceeds(updateDoc(doc(A1(), "equipes/E1"), { ods: 11, nome: "Guardiões" }));
    await assertFails(updateDoc(doc(A1(), "equipes/E1"), { etapaAtual: 12 }));
    await assertFails(updateDoc(doc(A1(), "equipes/E1"), { turmaId: "T2" }));
  });
  it("comenta como equipe, não como professor", async () => {
    await assertSucceeds(addDoc(collection(A1(), "entregas/E1_1/feedbacks"), { autorUid: "A1", papel: "equipe", texto: "pergunta" }));
    await assertFails(addDoc(collection(A1(), "entregas/E1_1/feedbacks"), { autorUid: "A1", papel: "professor", texto: "aprovado!" }));
    await assertFails(addDoc(collection(A1(), "entregas/E1_1/feedbacks"), { autorUid: "P1", papel: "equipe", texto: "finge ser outro" }));
  });
  it("não mexe na turma", async () => {
    await assertFails(updateDoc(doc(A1(), "turmas/T1"), { tetoEtapa: 12 }));
  });
});

describe("colega de turma (A2, outra equipe da T1)", () => {
  const A2 = () => como("A2");
  it("vê as equipes da turma para entrar, mas não as entregas de outra equipe", async () => {
    await assertSucceeds(getDoc(doc(A2(), "equipes/E1")));
    await assertFails(getDoc(doc(A2(), "entregas/E1_1")));
    await assertFails(getDocs(query(collection(A2(), "diarios"), where("equipeId", "==", "E1"))));
  });
  it("ao entrar numa equipe da turma, só se adiciona", async () => {
    await assertFails(updateDoc(doc(A2(), "equipes/E1"), { integranteUids: ["A2"], integrantes: [{ uid: "A2", nome: "Beto" }] }));
    await assertFails(updateDoc(doc(A2(), "equipes/E1"), { integranteUids: arrayUnion("A2"), etapaAtual: 9 }));
    await assertSucceeds(updateDoc(doc(A2(), "equipes/E1"), { integranteUids: arrayUnion("A2"), integrantes: arrayUnion({ uid: "A2", nome: "Beto" }) }));
  });
  it("cria equipe só na própria turma e só consigo dentro", async () => {
    await assertSucceeds(setDoc(doc(A2(), "equipes/E9"), { nome: "Nova", turmaId: "T1", professorId: "P1", integranteUids: ["A2"], integrantes: [{ uid: "A2", nome: "Beto" }], etapaAtual: 1, ods: null }));
    await assertFails(setDoc(doc(A2(), "equipes/E8"), { nome: "Invasão", turmaId: "T2", professorId: "P2", integranteUids: ["A2"], integrantes: [], etapaAtual: 1, ods: null }));
    await assertFails(setDoc(doc(A2(), "equipes/E7"), { nome: "Pulo", turmaId: "T1", professorId: "P1", integranteUids: ["A2"], integrantes: [], etapaAtual: 8, ods: null }));
    await assertFails(setDoc(doc(A2(), "equipes/E6"), { nome: "Sequestro", turmaId: "T1", professorId: "P1", integranteUids: ["A2", "A1"], integrantes: [], etapaAtual: 1, ods: null }));
  });
});

describe("professor de outra escola (P2, conta criada por qualquer um)", () => {
  const P2 = () => como("P2");
  it("não lê alunos, turma, equipes, entregas nem diários de outro professor", async () => {
    await assertFails(getDoc(doc(P2(), "alunos/A1")));
    await assertFails(getDoc(doc(P2(), "turmas/T1")));
    await assertFails(getDocs(collection(P2(), "turmas")));
    await assertFails(getDoc(doc(P2(), "equipes/E1")));
    await assertFails(getDoc(doc(P2(), "entregas/E1_1")));
    await assertFails(getDoc(doc(P2(), "diarios/D1")));
    await assertFails(getDocs(query(collection(P2(), "diarios"), where("turmaId", "==", "T1"))));
    await assertFails(getDoc(doc(P2(), "trilhas/TR1")));
  });
  it("não aprova nem comenta em turma alheia", async () => {
    await assertFails(updateDoc(doc(P2(), "entregas/E1_1"), { status: "concluido" }));
    await assertFails(addDoc(collection(P2(), "entregas/E1_1/feedbacks"), { autorUid: "P2", papel: "professor", texto: "x" }));
    await assertFails(updateDoc(doc(P2(), "equipes/E1"), { etapaAtual: 12 }));
  });
  it("não sequestra o código de outra turma", async () => {
    await assertFails(setDoc(doc(P2(), "codigos/ABC234"), { turmaId: "T2" }));
    await assertFails(setDoc(doc(P2(), "codigos/NEW999"), { turmaId: "T1" }));
  });
});

describe("professor da turma (P1)", () => {
  const P1 = () => como("P1");
  it("vê as próprias turmas, alunos, equipes, entregas e diários", async () => {
    await assertSucceeds(getDocs(query(collection(P1(), "turmas"), where("professorId", "==", "P1"))));
    await assertSucceeds(getDoc(doc(P1(), "turmas/T1")));
    await assertSucceeds(getDoc(doc(P1(), "alunos/A1")));
    await assertSucceeds(getDocs(query(collection(P1(), "equipes"), where("turmaId", "==", "T1"))));
    await assertSucceeds(getDocs(query(collection(P1(), "entregas"), where("turmaId", "==", "T1"))));
    await assertSucceeds(getDocs(query(collection(P1(), "diarios"), where("equipeId", "==", "E1"))));
    await assertSucceeds(getDocs(query(collection(P1(), "diarios"), where("turmaId", "==", "T1"))));
    await assertSucceeds(getDoc(doc(P1(), "trilhas/TR1")));
  });
  it("aprova, dá nota, comenta e destrava etapas", async () => {
    await assertSucceeds(setDoc(doc(P1(), "entregas/E1_1"), { status: "concluido", nota: 9, equipeId: "E1", turmaId: "T1", professorId: "P1", etapaId: 1 }, { merge: true }));
    await assertSucceeds(addDoc(collection(P1(), "entregas/E1_1/feedbacks"), { autorUid: "P1", papel: "professor", texto: "Muito bom" }));
    await assertSucceeds(updateDoc(doc(P1(), "equipes/E1"), { etapaAtual: 3 }));
    await assertSucceeds(updateDoc(doc(P1(), "turmas/T1"), { tetoEtapa: 4 }));
  });
  it("cria turma com código novo, sem roubar códigos existentes", async () => {
    await assertSucceeds(setDoc(doc(P1(), "turmas/T9"), { nome: "Nova", codigo: "NEW234", professorId: "P1", tetoEtapa: 1 }));
    await assertSucceeds(setDoc(doc(P1(), "codigos/NEW234"), { turmaId: "T9" }));
    await assertFails(setDoc(doc(P1(), "codigos/XYZ567"), { turmaId: "T9" }));
    await assertFails(setDoc(doc(P1(), "turmas/T8"), { nome: "Falsa", codigo: "QQQ222", professorId: "P2", tetoEtapa: 1 }));
  });
});

describe("fluxo completo do app", () => {
  it("aluno novo entra com código, cria equipe, envia a etapa e o professor aprova", async () => {
    const N = como("N");
    const codigo = await getDoc(doc(N, "codigos/ABC234"));
    const turmaId = codigo.data().turmaId;
    await assertSucceeds(setDoc(doc(N, "alunos/N"), { nome: "Nina", turmaId, codigo: "ABC234", equipeId: null }));
    await assertSucceeds(getDoc(doc(N, "alunos/N")));
    await assertSucceeds(getDoc(doc(N, `turmas/${turmaId}`)));
    await assertSucceeds(getDocs(query(collection(N, "equipes"), where("turmaId", "==", turmaId))));
    await assertSucceeds(setDoc(doc(N, "equipes/EN"), { nome: "Nina e cia", turmaId, professorId: "P1", ods: null, etapaAtual: 1, integrantes: [{ uid: "N", nome: "Nina" }], integranteUids: ["N"] }));
    await assertSucceeds(updateDoc(doc(N, "alunos/N"), { equipeId: "EN" }));
    await assertSucceeds(getDoc(doc(N, "entregas/EN_1")));
    await assertSucceeds(getDocs(collection(N, "entregas/EN_1/feedbacks")));
    const base = { equipeId: "EN", turmaId, professorId: "P1", etapaId: 1 };
    await assertSucceeds(setDoc(doc(N, "entregas/EN_1"), { ...base, status: "em_andamento", respostas: { nomeProvisorio: "X" } }, { merge: true }));
    await assertSucceeds(setDoc(doc(N, "entregas/EN_1"), { ...base, status: "em_revisao" }, { merge: true }));
    await assertSucceeds(addDoc(collection(N, "diarios"), { equipeId: "EN", turmaId, semana: 1, fizemos: "começamos" }));
    await assertFails(addDoc(collection(N, "diarios"), { equipeId: "EN", turmaId: "T2", semana: 2, fizemos: "turma errada" }));
    const P1 = como("P1");
    await assertSucceeds(getDoc(doc(P1, "alunos/N")));
    await assertSucceeds(setDoc(doc(P1, "entregas/EN_1"), { ...base, status: "concluido" }, { merge: true }));
    await assertSucceeds(setDoc(doc(P1, "entregas/EN_1"), { nota: 9, ...base }, { merge: true }));
    await assertSucceeds(updateDoc(doc(P1, "equipes/EN"), { etapaAtual: 2 }));
    await assertFails(setDoc(doc(N, "entregas/EN_1"), { ...base, status: "em_andamento" }, { merge: true }));
  });

  it("turma antiga, sem índice de código, ganha o índice quando o professor abre o painel", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), "turmas/T0"), { nome: "Antiga", codigo: "OLD234", professorId: "P1" }));
    await assertSucceeds(setDoc(doc(como("P1"), "codigos/OLD234"), { turmaId: "T0" }));
    await assertSucceeds(getDoc(doc(como("Z"), "codigos/OLD234")));
  });
});
