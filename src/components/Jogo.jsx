import { useEffect, useRef } from "react";
import PixelSprite from "./PixelSprite";

// Peças de jogo da área dos alunos: a fala da Coruja-guia (caixa de diálogo de RPG)
// e a comemoração quando uma missão é enviada ou aprovada.

export function FalaCoruja({ titulo = "Coruja-guia", children, acao }) {
  return (
    <div className="npc">
      <div className="npc-retrato">
        <PixelSprite nome="coruja" tamanho={56} />
      </div>
      <div className="npc-fala">
        <span className="npc-nome">{titulo}</span>
        <div className="npc-texto">{children}</div>
        {acao && <div className="npc-acao">{acao}</div>}
      </div>
    </div>
  );
}

const CORES_CONFETE = ["#f6c344", "#3f9b5a", "#d6453d", "#7ec8e3", "#e08a1e", "#ffffff"];

export function Celebracao({ aberta, sprite = "bau", titulo, texto, botao = "Continuar", onFechar }) {
  const botaoRef = useRef(null);
  useEffect(() => {
    if (!aberta) return;
    botaoRef.current?.focus();
    const esc = (e) => e.key === "Escape" && onFechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [aberta, onFechar]);

  if (!aberta) return null;
  return (
    <div className="celebra" role="dialog" aria-modal="true" aria-labelledby="celebra-titulo" onClick={onFechar}>
      <div className="confete" aria-hidden="true">
        {Array.from({ length: 28 }, (_, i) => (
          <i
            key={i}
            style={{
              left: `${(i * 37) % 100}%`,
              background: CORES_CONFETE[i % CORES_CONFETE.length],
              animationDelay: `${(i % 7) * 0.12}s`,
              animationDuration: `${1.6 + (i % 5) * 0.25}s`,
            }}
          />
        ))}
      </div>
      <div className="celebra-caixa px-box" onClick={(e) => e.stopPropagation()}>
        <div className="celebra-sprite"><PixelSprite nome={sprite} tamanho={96} /></div>
        <h2 id="celebra-titulo" className="px-titulo">{titulo}</h2>
        {texto && <p>{texto}</p>}
        <button ref={botaoRef} className="btn btn-primary" onClick={onFechar}>{botao}</button>
      </div>
    </div>
  );
}
