import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { isSupported, getAnalytics } from "firebase/analytics";

// Config pública do app web da Estufa (não é segredo: a segurança vem das
// regras do Firestore, não da ocultação destes valores). O projeto não usa
// Firebase Storage — arquivos pequenos (como o retrato da guilda) vivem
// direto no Firestore, sem precisar dessa ativação extra no console.
const firebaseConfig = {
  apiKey: "AIzaSyDiSzBxo4nXHDbN86gwaT-2UueK3J-Jr6M",
  authDomain: "estufa-184ab.firebaseapp.com",
  projectId: "estufa-184ab",
  storageBucket: "estufa-184ab.firebasestorage.app",
  messagingSenderId: "1039895082202",
  appId: "1:1039895082202:web:daee768c61ac318a09a1e3",
  measurementId: "G-BE8YM91LR0",
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Analytics só roda em navegador com suporte (fica off em SSR/ambientes de teste).
isSupported().then((ok) => {
  if (ok) getAnalytics(app);
});
