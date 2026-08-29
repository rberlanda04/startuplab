import { getDocFromServer, setDoc, updateDoc } from "firebase/firestore";

// Grava um documento e confirma direto no servidor antes de considerar
// concluído. Existe porque, logo depois de um login (sobretudo o anônimo do
// aluno), a gravação às vezes "parece" ter dado certo no navegador mas não
// chega a ser persistida no servidor — uma corrida interna do SDK entre o
// login recém-criado e a escrita seguinte. Sem essa confirmação, a pessoa
// seguia em frente com uma sessão que colapsa no próximo carregamento de
// página, sem nenhum erro visível.
export async function setDocAndVerify(ref, data, { attempts = 3, delayMs = 400 } = {}) {
  for (let i = 0; i < attempts; i++) {
    await setDoc(ref, data);
    const snap = await getDocFromServer(ref);
    if (snap.exists()) return snap;
    if (i < attempts - 1) await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  throw new Error("Não foi possível confirmar a gravação no servidor.");
}

// Mesma ideia, para um updateDoc onde só um campo simples precisa ser
// conferido (ex.: equipeId) — campos como arrayUnion/serverTimestamp não dão
// pra comparar direto, então o chamador informa qual campo checar.
export async function updateDocAndVerify(ref, data, checkField, { attempts = 3, delayMs = 400 } = {}) {
  for (let i = 0; i < attempts; i++) {
    await updateDoc(ref, data);
    const snap = await getDocFromServer(ref);
    if (snap.exists() && snap.data()[checkField] === data[checkField]) return snap;
    if (i < attempts - 1) await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  throw new Error("Não foi possível confirmar a gravação no servidor.");
}
