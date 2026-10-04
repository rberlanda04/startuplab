import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { signInAnonymously, signOut } from "firebase/auth";
import { doc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase";
import { findTurmaByCode } from "../lib/classCode";
import { setDocAndVerify } from "../lib/writeAndVerify";
import { useAuth } from "../context/AuthContext";

export default function AlunoEntrar() {
  const [searchParams] = useSearchParams();
  const [nome, setNome] = useState("");
  const [codigo, setCodigo] = useState(() => (searchParams.get("codigo") || "").toUpperCase());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { role, profile } = useAuth();
  const codigoViaLink = Boolean(searchParams.get("codigo"));

  // Mesma lógica do login do professor: só navega quando o AuthContext já
  // reconhece o aluno, para não ser mandado de volta por uma checagem de
  // rota que ainda não viu o perfil recém-criado.
  useEffect(() => {
    if (role === "aluno") navigate(profile?.equipeId ? "/equipe" : "/equipe/onboarding", { replace: true });
  }, [role, profile?.equipeId, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      // Reaproveita a sessão atual só se ela já for anônima (um aluno
      // recarregando a própria sessão). Se alguém está logado como
      // professor nesta mesma aba e abre esta tela, reaproveitar aquela
      // sessão gravaria um documento de aluno no UID do professor — foi
      // exatamente isso que corrompeu uma conta real durante os testes.
      let cred = auth.currentUser;
      if (!cred || !cred.isAnonymous) {
        if (cred) await signOut(auth);
        cred = (await signInAnonymously(auth)).user;
      }
      const turma = await findTurmaByCode(codigo);
      if (!turma) {
        setError("Não encontramos nenhuma turma com esse código. Confira com o professor.");
        setBusy(false);
        return;
      }
      await setDocAndVerify(doc(db, "alunos", cred.uid), {
        nome: nome.trim(),
        turmaId: turma.id,
        codigo: turma.codigo,
        equipeId: null,
        criadoEm: serverTimestamp(),
      });
    } catch (err) {
      setError("Não foi possível entrar agora. Tente de novo.");
      setBusy(false);
    }
  }

  return (
    <div className="page-narrow">
      <span className="eyebrow">Aluno</span>
      <h1 style={{ fontSize: "1.7rem", marginTop: 6 }}>Entrar na turma</h1>
      <p className="muted">Sem senha — só o seu nome e o código que o professor passou em sala.</p>

      <form onSubmit={handleSubmit} style={{ marginTop: 20 }}>
        <div className="field">
          <label htmlFor="nome">Seu nome</label>
          <input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="codigo">Código da turma</label>
          <input
            id="codigo"
            className="mono"
            style={{ letterSpacing: "0.1em", textTransform: "uppercase" }}
            placeholder="7F3K92"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            required
          />
          {codigoViaLink && (
            <p className="muted" style={{ margin: "2px 0 0", fontSize: ".78rem" }}>
              Preenchido pelo link que você recebeu.
            </p>
          )}
        </div>
        {error && <p className="error-text">{error}</p>}
        <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
          {busy ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </div>
  );
}
