import { collection, getDocs, query, where } from "firebase/firestore";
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

export async function generateUniqueClassCode() {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = randomCode();
    const snap = await getDocs(query(collection(db, "turmas"), where("codigo", "==", code)));
    if (snap.empty) return code;
  }
  throw new Error("Não foi possível gerar um código único. Tente novamente.");
}

export async function findTurmaByCode(code) {
  const normalized = code.trim().toUpperCase();
  const snap = await getDocs(query(collection(db, "turmas"), where("codigo", "==", normalized)));
  if (snap.empty) return null;
  const docSnap = snap.docs[0];
  return { id: docSnap.id, ...docSnap.data() };
}
