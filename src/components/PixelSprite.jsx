// Sprites em pixel art desenhados como grade de caracteres: cada letra é uma cor da
// paleta e "." é transparente. Vira um SVG com um <rect> por pixel e bordas nítidas,
// então escala para qualquer tamanho sem borrar e não precisa de arquivo de imagem.
const PALETA = {
  k: "#2b1d0e", // contorno
  b: "#8b5a2b", // marrom
  l: "#d9a066", // bege
  w: "#ffffff",
  e: "#1a1a1a", // olho
  y: "#f6c344", // amarelo
  o: "#e08a1e", // laranja
  g: "#3f9b5a", // verde
  G: "#2a6b3d", // verde escuro
  r: "#d6453d", // vermelho
  s: "#9aa5ad", // cinza
  S: "#5d6870", // cinza escuro
  c: "#7ec8e3", // azul claro
};

const SPRITES = {
  coruja: [
    "..k......k..",
    ".kbk....kbk.",
    ".kbbkkkkbbk.",
    "kbbbbbbbbbbk",
    "kbwwwbbwwwbk",
    "kbwewbbwewbk",
    "kbwwwyywwwbk",
    "kbbbbyybbbbk",
    "kbllbbbbllbk",
    "kblllbblllbk",
    ".kbllllllbk.",
    "..kkykkykk..",
  ],
  bau: [
    "............",
    "..kkkkkkkk..",
    ".kbbbbbbbbk.",
    "kbbbbbbbbbbk",
    "kkkkkyykkkkk",
    "kllllyylllk.",
    "kbbbbkkbbbbk",
    "kbbbbbbbbbbk",
    "kbbbbbbbbbbk",
    "kkkkkkkkkkkk",
  ],
  trofeu: [
    "kkkkkkkkkkkk",
    "kyyyyyyyyyyk",
    "kykyyyyyykyk",
    "kykyyyyyykyk",
    ".kkyyyyyykk.",
    "...kyyyyk...",
    "....kyyk....",
    ".....kk.....",
    "....kyyk....",
    "...koooook..",
    "..kkkkkkkk..",
  ],
  moeda: [
    "..kkkk..",
    ".kyyyyk.",
    "kyywyyok",
    "kywyyyok",
    "kyyyyyok",
    "kyyyyook",
    ".kyoook.",
    "..kkkk..",
  ],
  moedaVazia: [
    "..ssss..",
    ".s....s.",
    "s......s",
    "s......s",
    "s......s",
    "s......s",
    ".s....s.",
    "..ssss..",
  ],
  estrela: [
    "....kk....",
    "...kyyk...",
    "kkkkyykkkk",
    "kyyyyyyyyk",
    ".kyyyyyyk.",
    "..kyyyyk..",
    ".kyykkyyk.",
    "kyk....kyk",
    "kk......kk",
  ],
  cadeado: [
    "...kkkk...",
    "..kSssSk..",
    "..kS..Sk..",
    "..kS..Sk..",
    ".kkkkkkkk.",
    ".kyyyyyyk.",
    ".kyyykyyk.",
    ".kyyykyyk.",
    ".kyyyyyyk.",
    ".kkkkkkkk.",
  ],
  bandeira: [
    "kk........",
    "krrrrr....",
    "krrrrrrr..",
    "krrrrrrrr.",
    "krrrrrr...",
    "kr........",
    "k.........",
    "k.........",
    "k.........",
    "kk........",
  ],
};

export default function PixelSprite({ nome, tamanho = 48, titulo, className = "" }) {
  const grade = SPRITES[nome];
  if (!grade) return null;
  const h = grade.length;
  const w = Math.max(...grade.map((l) => l.length));
  const rects = [];
  grade.forEach((linha, y) => {
    [...linha].forEach((ch, x) => {
      const cor = PALETA[ch];
      if (cor) rects.push(<rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={cor} />);
    });
  });
  return (
    <svg
      className={`pixel-sprite ${className}`}
      width={tamanho}
      height={(tamanho * h) / w}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      role={titulo ? "img" : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
    >
      {rects}
    </svg>
  );
}
