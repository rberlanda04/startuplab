import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../firebase";
import { updateDocAndVerify } from "../lib/writeAndVerify";
import { useAuth } from "../context/AuthContext";
import { useDocument } from "../hooks/useFirestore";
import Topbar from "../components/Topbar";

export default function EquipeOnboarding() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { data: turma } = useDocument(profile?.turmaId ? ["turmas", profile.turmaId] : [null]);
  const [nomeEquipe, setNomeEquipe] = useState("");
  const [busy, setBusy] = useState(false);
  const [equipes, setEquipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Busca única (não uma escuta em tempo real): essa lista só precisa estar
  // certa no momento em que a pessoa abre a tela, e uma busca única sempre
  // usa dados atuais do servidor. Uma escuta ao vivo aqui reabriria a mesma
  // falha intermitente que a regra de segurança desta consulta já teve —
  // o Firestore documenta que listeners podem reavaliar uma regra baseada em
  // get() com dados momentaneamente desatualizados logo após aquele
  // documento ser criado.
  useEffect(() => {
    if (!profile?.turmaId) return;
    setLoading(true);
    getDocs(query(collection(db, "equipes"), where("turmaId", "==", profile.turmaId)))
      .then((snap) => setEquipes(snap.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .finally(() => setLoading(false));
  }, [profile?.turmaId]);

  // Só navega quando o próprio AuthContext confirmar o equipeId (em vez de
  // logo após o updateDoc), pela mesma razão do login: a rota de /equipe
  // exige profile.equipeId, e navegar antes disso manda o aluno de volta.
  useEffect(() => {
    if (profile?.equipeId) navigate("/equipe", { replace: true });
  }, [profile?.equipeId, navigate]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!turma) {
      setError("Ainda carregando os dados da turma — tente de novo em um instante.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const ref = await addDoc(collection(db, "equipes"), {
        turmaId: profile.turmaId,
        professorId: turma.professorId,
        nome: nomeEquipe.trim(),
        ods: null,
        etapaAtual: 1,
        integrantes: [{ uid: user.uid, nome: profile.nome }],
        integranteUids: [user.uid],
        criadoEm: serverTimestamp(),
      });
      await updateDocAndVerify(doc(db, "alunos", user.uid), { equipeId: ref.id }, "equipeId");
    } catch (err) {
      setError("Não foi possível criar a equipe. Tente novamente.");
      setBusy(false);
    }
  }

  async function handleJoin(equipeId) {
    setBusy(true);
    setError("");
    try {
      await updateDoc(doc(db, "equipes", equipeId), {
        integrantes: arrayUnion({ uid: user.uid, nome: profile.nome }),
        integranteUids: arrayUnion(user.uid),
      });
      await updateDocAndVerify(doc(db, "alunos", user.uid), { equipeId }, "equipeId");
    } catch (err) {
      setError("Não foi possível entrar na equipe. Tente novamente.");
      setBusy(false);
    }
  }

  return (
    <>
      <Topbar subtitle={turma?.nome} />
      <div className="page" style={{ maxWidth: 640 }}>
        <span className="eyebrow">Sua equipe</span>
        <h2 style={{ marginTop: 4 }}>Crie ou entre em uma equipe</h2>
        <p className="muted">
          Você entrou na turma <strong>{turma?.nome}</strong>. Toda equipe vira uma startup própria
          durante o semestre.
        </p>

        {!loading && equipes.length > 0 && (
          <>
            <h4 style={{ marginTop: 24 }}>Equipes já formadas nesta turma</h4>
            <div className="grid" style={{ gap: 10, marginBottom: 24 }}>
              {equipes.map((eq) => (
                <div key={eq.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <strong>{eq.nome}</strong>
                    <p className="muted" style={{ margin: 0, fontSize: ".82rem" }}>
                      {eq.integrantes?.map((i) => i.nome).join(", ")}
                    </p>
                  </div>
                  <button className="btn btn-secondary" disabled={busy} onClick={() => handleJoin(eq.id)}>
                    Entrar
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        <h4>Ou crie uma equipe nova</h4>
        <form onSubmit={handleCreate}>
          <div className="field">
            <label htmlFor="nomeEquipe">Nome da startup</label>
            <input
              id="nomeEquipe"
              placeholder="ex.: EcoTech Soluções"
              value={nomeEquipe}
              onChange={(e) => setNomeEquipe(e.target.value)}
              required
            />
          </div>
          {error && <p className="error-text">{error}</p>}
          <button className="btn btn-primary" type="submit" disabled={busy || !turma}>
            {busy ? "Criando…" : !turma ? "Carregando turma…" : "Criar equipe"}
          </button>
        </form>
      </div>
    </>
  );
}
