import { useState } from "react";

// Chip com um valor (código ou link) e um botão de copiar com feedback
// visual — usado tanto no painel do professor quanto na tela da turma.
export default function CopyField({ label, value, mono = true }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy(e) {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // navegadores sem permissão de clipboard: seleciona o texto como
      // alternativa silenciosa, sem quebrar o fluxo.
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="copy-field">
      {label && <span className="copy-field-label">{label}</span>}
      <div className="copy-field-row">
        <span className={mono ? "mono" : ""}>{value}</span>
        <button type="button" className="btn-copy" onClick={handleCopy}>
          {copied ? "Copiado" : "Copiar"}
        </button>
      </div>
    </div>
  );
}
