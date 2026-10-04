import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebase";

// Sem 0/O e sem 1/I para não gerar ambiguidade visual quando o código
// é escrito na lousa ou lido em voz alta para a turma.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function randomCode(length = 6) {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return code;
}

// Os códigos vivem em /codigos/{codigo} → { turmaId }. As regras deixam conferir um
// código conhecido, mas não listar as turmas, então ninguém descobre códigos alheios.
export async function generateUniqueClassCode() {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = randomCode();
    const snap = await getDoc(doc(db, "codigos", code));
    if (!snap.exists()) return code;
  }
  throw new Error("Não foi possível gerar um código único. Tente novamente.");
}

export function normalizarCodigo(code) {
  return code.trim().toUpperCase();
}

export async function findTurmaByCode(code) {
  const codigo = normalizarCodigo(code);
  if (!codigo) return null;
  const snap = await getDoc(doc(db, "codigos", codigo));
  return snap.exists() ? { id: snap.data().turmaId, codigo } : null;
}

// Garante o índice do código de uma turma do professor. Turmas criadas antes do índice
// existir ganham o documento na primeira vez que o professor abre o painel.
export async function garantirIndiceDoCodigo(turma) {
  if (!turma?.codigo) return;
  const ref = doc(db, "codigos", turma.codigo);
  const snap = await getDoc(ref);
  if (!snap.exists()) await setDoc(ref, { turmaId: turma.id });
}
