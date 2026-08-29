import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDocFromServer, onSnapshot } from "firebase/firestore";
import { auth, db } from "../firebase";

const AuthContext = createContext(null);

// Bem depois de um carregamento novo de página, a primeira leitura ao
// servidor às vezes chega antes do token de autenticação recém-restaurado
// estar totalmente propagado para o cliente do Firestore — e volta como "não
// existe" para um documento que existe de verdade. Repetir algumas vezes com
// um intervalo curto absorve essa corrida sem atrasar de forma perceptível
// quem realmente não tem conta.
async function getDocFromServerRetry(ref, attempts = 5, delayMs = 350) {
  for (let i = 0; i < attempts; i++) {
    const snap = await getDocFromServer(ref).catch(() => null);
    if (snap?.exists()) return snap;
    if (i < attempts - 1) await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  return null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null); // "professor" | "aluno" | null
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubProfessor = null;
    let unsubAluno = null;
    let cancelled = false;

    // Um uid nunca deveria ter os dois documentos, mas se algum dia tiver
    // (foi exatamente o que corrompeu uma conta real: visitar a entrada de
    // aluno estando logado como professor na mesma aba), professor sempre
    // vence — essas referências guardam o que cada assinatura viu por
    // último, para a assinatura de aluno nunca derrubar um professor válido.
    const estado = { professorExiste: false, alunoSnap: null };

    function recalcular() {
      if (estado.professorExiste) return; // já setado como professor em outro lugar
      if (estado.alunoSnap?.exists()) {
        setRole("aluno");
        setProfile({ id: estado.alunoSnap.id, ...estado.alunoSnap.data() });
      }
    }

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubProfessor) unsubProfessor();
      if (unsubAluno) unsubAluno();
      setUser(firebaseUser);
      estado.professorExiste = false;
      estado.alunoSnap = null;

      if (!firebaseUser) {
        setRole(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      const professorRef = doc(db, "professores", firebaseUser.uid);
      const alunoRef = doc(db, "alunos", firebaseUser.uid);

      // A decisão inicial de papel busca direto do servidor (não do cache
      // local do navegador). Um cache desatualizado dizendo "esse documento
      // não existe" — de uma tentativa de login anterior à criação do
      // perfil — não pode ser o que decide se alguém consegue entrar.
      const [professorSnap, alunoSnap] = await Promise.all([
        getDocFromServerRetry(professorRef),
        getDocFromServerRetry(alunoRef),
      ]);
      if (cancelled) return;

      estado.professorExiste = !!professorSnap?.exists();
      estado.alunoSnap = alunoSnap;

      if (professorSnap?.exists()) {
        setRole("professor");
        setProfile({ id: professorSnap.id, ...professorSnap.data() });
      } else if (alunoSnap?.exists()) {
        setRole("aluno");
        setProfile({ id: alunoSnap.id, ...alunoSnap.data() });
      } else {
        setRole(null);
        setProfile(null);
      }
      setLoading(false);

      // Depois da checagem inicial (garantidamente atual), mantém tudo
      // reativo em tempo real para mudanças futuras no próprio perfil —
      // sempre respeitando a prioridade de professor sobre aluno.
      unsubProfessor = onSnapshot(professorRef, (snap) => {
        estado.professorExiste = snap.exists();
        if (snap.exists()) {
          setRole("professor");
          setProfile({ id: snap.id, ...snap.data() });
        } else {
          recalcular();
        }
      });
      unsubAluno = onSnapshot(alunoRef, (snap) => {
        estado.alunoSnap = snap;
        recalcular();
      });
    });

    return () => {
      cancelled = true;
      unsubAuth();
      if (unsubProfessor) unsubProfessor();
      if (unsubAluno) unsubAluno();
    };
  }, []);

  async function logout() {
    await signOut(auth);
  }

  const value = { user, role, profile, loading, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth precisa estar dentro de <AuthProvider>");
  return ctx;
}
