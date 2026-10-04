// Prévia do roadmap de uma trilha: uma linha por fase, com uma barra nas semanas que ela
// ocupa. Serve para o professor bater o olho e ver se o ritmo faz sentido.
export default function RoadmapTrilha({ trilha }) {
  const total = Math.max(1, Number(trilha.duracaoSemanas) || 1);
  const semanas = Array.from({ length: total }, (_, i) => i + 1);
  return (
    <div className="roadmap" role="table" aria-label={`Roadmap da trilha ${trilha.nome || ""}`}>
      <div className="roadmap-linha roadmap-cab" role="row">
        <span role="columnheader">Fase</span>
        <div className="roadmap-semanas" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
          {semanas.map((s) => <span key={s} role="columnheader">{total > 16 && s % 2 === 0 ? "" : s}</span>)}
        </div>
      </div>
      {trilha.fases.map((f, i) => {
        const ini = Math.max(1, Number(f.semanaInicio) || 1);
        const fim = Math.min(total, Math.max(ini, Number(f.semanaFim) || ini));
        return (
          <div key={f.id} className="roadmap-linha" role="row">
            <span role="cell" className="roadmap-nome">{String(i + 1).padStart(2, "0")} · {f.nome || "sem nome"}</span>
            <div className="roadmap-semanas" role="cell" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
              <i className="roadmap-barra" style={{ gridColumn: `${ini} / ${fim + 1}` }} title={ini === fim ? `Semana ${ini}` : `Semanas ${ini} a ${fim}`} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
