import { useRef, useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";

// Pixel art em PNG é leve (poucas cores, resolução baixa), então o retrato
// vive direto no documento da equipe como uma data URL em base64 — sem
// precisar do Firebase Storage (que exigiria uma ativação manual à parte no
// console). 400KB de arquivo original ainda cabe com folga no limite de 1MB
// por documento do Firestore, mesmo depois do base64 inflar o tamanho ~33%.
const TAMANHO_MAX = 400 * 1024;

function lerComoDataUrl(arquivo) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(leitor.result);
    leitor.onerror = () => reject(leitor.error);
    leitor.readAsDataURL(arquivo);
  });
}

export default function AvatarUpload({ equipeId, avatarUrl, editavel }) {
  const inputRef = useRef(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function handleFile(e) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setErro("");

    if (arquivo.type !== "image/png") {
      setErro("Só aceitamos arquivos PNG.");
      return;
    }
    if (arquivo.size > TAMANHO_MAX) {
      setErro("O arquivo precisa ter no máximo 400KB — pixel art costuma ser bem menor que isso.");
      return;
    }

    setEnviando(true);
    try {
      const dataUrl = await lerComoDataUrl(arquivo);
      await updateDoc(doc(db, "equipes", equipeId), { avatarUrl: dataUrl });
    } catch (err) {
      setErro("Não foi possível salvar a imagem. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="avatar-frame-wrap">
      <div className="avatar-frame">
        {avatarUrl ? (
          <img src={avatarUrl} alt="Retrato da guilda" />
        ) : (
          <span className="avatar-placeholder">🌱</span>
        )}
      </div>
      {editavel && (
        <>
          <button
            type="button"
            className="btn-copy"
            style={{ marginTop: 6 }}
            onClick={() => inputRef.current?.click()}
            disabled={enviando}
          >
            {enviando ? "Salvando…" : "Trocar retrato"}
          </button>
          <input ref={inputRef} type="file" accept="image/png" hidden onChange={handleFile} />
          {erro && <p className="error-text" style={{ margin: "4px 0 0", fontSize: ".72rem" }}>{erro}</p>}
        </>
      )}
    </div>
  );
}
