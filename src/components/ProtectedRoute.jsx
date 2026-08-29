import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Loading from "./Loading";

export function RequireProfessor({ children }) {
  const { user, role, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user || role !== "professor") return <Navigate to="/professor" replace />;
  return children;
}

// `needsEquipe=false` protege a tela de onboarding: só entra quem ainda não tem equipe.
export function RequireAluno({ children, needsEquipe = true }) {
  const { user, role, profile, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user || role !== "aluno") return <Navigate to="/aluno" replace />;
  if (needsEquipe && !profile?.equipeId) return <Navigate to="/equipe/onboarding" replace />;
  if (!needsEquipe && profile?.equipeId) return <Navigate to="/equipe" replace />;
  return children;
}
