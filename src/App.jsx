import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { RequireAluno, RequireProfessor } from "./components/ProtectedRoute";

import LoginSelect from "./pages/LoginSelect";
import ProfessorLogin from "./pages/ProfessorLogin";
import ProfessorDashboard from "./pages/ProfessorDashboard";
import TurmaDetail from "./pages/TurmaDetail";
import EquipeReview from "./pages/EquipeReview";
import AlunoEntrar from "./pages/AlunoEntrar";
import EquipeOnboarding from "./pages/EquipeOnboarding";
import EquipeDashboard from "./pages/EquipeDashboard";
import EtapaDetail from "./pages/EtapaDetail";
import DocumentoProjeto from "./pages/DocumentoProjeto";
import TrilhasBiblioteca from "./pages/TrilhasBiblioteca";
import TrilhaEditor from "./pages/TrilhaEditor";
import DiarioBordo from "./pages/DiarioBordo";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LoginSelect />} />
          <Route path="/professor" element={<ProfessorLogin />} />
          <Route
            path="/professor/turmas"
            element={
              <RequireProfessor>
                <ProfessorDashboard />
              </RequireProfessor>
            }
          />
          <Route
            path="/professor/turmas/:turmaId"
            element={
              <RequireProfessor>
                <TurmaDetail />
              </RequireProfessor>
            }
          />
          <Route
            path="/professor/turmas/:turmaId/equipes/:equipeId"
            element={
              <RequireProfessor>
                <EquipeReview />
              </RequireProfessor>
            }
          />

          <Route
            path="/professor/trilhas"
            element={
              <RequireProfessor>
                <TrilhasBiblioteca />
              </RequireProfessor>
            }
          />
          <Route
            path="/professor/trilhas/:trilhaId"
            element={
              <RequireProfessor>
                <TrilhaEditor />
              </RequireProfessor>
            }
          />
          <Route
            path="/professor/turmas/:turmaId/equipes/:equipeId/projeto"
            element={
              <RequireProfessor>
                <DocumentoProjeto />
              </RequireProfessor>
            }
          />

          <Route path="/aluno" element={<AlunoEntrar />} />
          <Route
            path="/equipe/onboarding"
            element={
              <RequireAluno needsEquipe={false}>
                <EquipeOnboarding />
              </RequireAluno>
            }
          />
          <Route
            path="/equipe"
            element={
              <RequireAluno>
                <EquipeDashboard />
              </RequireAluno>
            }
          />
          <Route
            path="/equipe/etapas/:etapaId"
            element={
              <RequireAluno>
                <EtapaDetail />
              </RequireAluno>
            }
          />
          <Route
            path="/equipe/projeto"
            element={
              <RequireAluno>
                <DocumentoProjeto />
              </RequireAluno>
            }
          />
          <Route
            path="/equipe/diario"
            element={
              <RequireAluno>
                <DiarioBordo />
              </RequireAluno>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
