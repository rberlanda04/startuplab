import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { doc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase";
import { setDocAndVerify } from "../lib/writeAndVerify";
import { useAuth } from "../context/AuthContext";

export default function ProfessorLogin() {
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { user, role, loading: authLoading, logout } = useAuth();

  // Navegar só quando o AuthContext confirmar o papel (em vez de logo após a
  // chamada ao Firebase Auth) evita a corrida em que a rota protegida ainda
  // não sabe que o login deu certo e manda o professor de volta pra tela de
  // login, mesmo com a senha correta.
  useEffect(() => {
    if (role === "professor") {
      navigate("/professor/turmas", { replace: true });
      return;
    }
    // Login no Firebase funcionou (existe um `user`), o AuthContext já
    // terminou de checar os dois perfis possíveis, mas esta conta não tem
    // documento de professor — sem isso, o botão ficava em "Aguarde..."
    // para sempre, sem explicar nada.
    if (busy && user && !authLoading && role !== "professor") {
      setError("Esta conta não está cadastrada como professor. Verifique o e-mail ou crie uma conta nova.");
      setBusy(false);
      logout();
    }
  }, [role, authLoading, user, busy, navigate, logout]);

  // Rede de segurança final: se nada se resolver em 12s (Firebase Auth nunca
  // respondeu, conexão caiu no meio do caminho), avisa em vez de deixar o
  // botão preso em "Aguarde..." indefinidamente.
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => {
      setBusy(false);
      setError("Está demorando mais que o esperado. Confira sua conexão e tente de novo.");
    }, 12000);
    return () => clearTimeout(t);
  }, [busy]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "signup") {
        const cred = await createUserWithEmailAndPassword(auth, email, senha);
        await setDocAndVerify(doc(db, "professores", cred.user.uid), {
          nome,
          email,
          criadoEm: serverTimestamp(),
        });
      } else {
        await signInWithEmailAndPassword(auth, email, senha);
      }
    } catch (err) {
      setError(traduzErro(err.code));
      setBusy(false);
    }
  }

  return (
    <div className="page-narrow">
      <span className="eyebrow">Professor</span>
      <h1 style={{ fontSize: "1.7rem", marginTop: 6 }}>
        {mode === "login" ? "Entrar na Estufa" : "Criar sua conta"}
      </h1>

      <form onSubmit={handleSubmit} style={{ marginTop: 24 }}>
        {mode === "signup" && (
          <div className="field">
            <label htmlFor="nome">Nome</label>
            <input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} required />
          </div>
        )}
        <div className="field">
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="senha">Senha</label>
          <input
            id="senha"
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            minLength={6}
            required
          />
        </div>
        {error && <p className="error-text">{error}</p>}
        <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
          {busy ? "Aguarde…" : mode === "login" ? "Entrar" : "Criar conta"}
        </button>
      </form>

      <p className="muted" style={{ marginTop: 18, fontSize: ".88rem", textAlign: "center" }}>
        {mode === "login" ? "Ainda não tem conta? " : "Já tem conta? "}
        <button
          type="button"
          onClick={() => setMode(mode === "login" ? "signup" : "login")}
          style={{ background: "none", border: "none", color: "var(--forest)", cursor: "pointer", font: "inherit" }}
        >
          {mode === "login" ? "Criar conta" : "Entrar"}
        </button>
      </p>
    </div>
  );
}

function traduzErro(code) {
  const map = {
    "auth/email-already-in-use": "Este e-mail já tem uma conta.",
    "auth/invalid-credential": "E-mail ou senha incorretos.",
    "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
    "auth/invalid-email": "E-mail inválido.",
    "auth/operation-not-allowed":
      "Login por e-mail/senha ainda não foi ativado no console do Firebase (Authentication → Sign-in method).",
  };
  return map[code] || "Não foi possível concluir. Tente novamente.";
}
