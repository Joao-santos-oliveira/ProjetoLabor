type ItemGrafico = { nome: string; valor: number };

export async function baixarGraficoPng(params: {
  svg: SVGSVGElement | null;
  titulo: string;
  periodo: string;
  empresa: string;
  tipo: "barras" | "linha" | "pizza" | "ranking";
  itens: ItemGrafico[];
  cores: string[];
  formatarValor: (valor: number) => string;
}) {
  const canvas = document.createElement("canvas");
  const largura = 1600;
  const graficoAltura = params.tipo === "ranking" ? Math.max(130, params.itens.length * 85)
    : params.tipo === "pizza" ? 640 : 500;
  const legenda = params.tipo === "pizza" ? params.itens : [];
  canvas.width = largura;
  canvas.height = 180 + graficoAltura + legenda.length * 45 + 70;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível.");
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, largura, canvas.height);
  ctx.fillStyle = "#174c3c"; ctx.fillRect(0, 0, largura, 12);
  ctx.font = "bold 26px Arial"; ctx.fillText("LABOR CONSULTORIA", 64, 57);
  ctx.font = "bold 40px Arial"; ctx.fillText(params.titulo, 64, 111, 1450);
  ctx.fillStyle = "#4b635a"; ctx.font = "26px Arial";
  ctx.fillText(`${params.empresa} · ${params.periodo}`, 64, 151, 1450);
  if (params.tipo === "ranking") {
    const max = Math.max(1, ...params.itens.map(i => i.valor));
    params.itens.forEach((item, i) => {
      const y = 185 + i * 85;
      ctx.fillStyle = "#203b32"; ctx.font = "24px Arial";
      ctx.fillText(item.nome, 64, y + 25, 1030);
      ctx.textAlign = "right"; ctx.fillText(params.formatarValor(item.valor), 1536, y + 25); ctx.textAlign = "left";
      ctx.fillStyle = "#e7efea"; ctx.fillRect(64, y + 38, 1472, 16);
      ctx.fillStyle = params.cores[i % params.cores.length]; ctx.fillRect(64, y + 38, 1472 * item.valor / max, 16);
    });
  } else {
    if (!params.svg) throw new Error("Gráfico indisponível.");
    const clone = params.svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const view = params.svg.viewBox.baseVal;
    clone.setAttribute("width", String(view.width)); clone.setAttribute("height", String(view.height));
    clone.setAttribute("font-family", "Arial, sans-serif");
    for (const el of [clone, ...Array.from(clone.querySelectorAll("*"))]) {
      for (const attr of Array.from(el.attributes)) {
        if (attr.value.includes("currentColor")) el.setAttribute(attr.name, attr.value.replaceAll("currentColor", "#203b32"));
      }
    }
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml;charset=utf-8" }));
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = reject; img.src = url; });
      const areaW = params.tipo === "pizza" ? 640 : 1472;
      const escala = Math.min(areaW / view.width, graficoAltura / view.height);
      const w = view.width * escala, h = view.height * escala;
      ctx.drawImage(img, (largura - w) / 2, 180 + (graficoAltura - h) / 2, w, h);
    } finally { URL.revokeObjectURL(url); }
  }
  legenda.forEach((item, i) => {
    const y = 180 + graficoAltura + i * 45;
    ctx.fillStyle = params.cores[i % params.cores.length]; ctx.fillRect(64, y + 7, 20, 20);
    ctx.fillStyle = "#203b32"; ctx.font = "24px Arial"; ctx.fillText(item.nome, 98, y + 26, 1040);
    ctx.textAlign = "right"; ctx.fillText(params.formatarValor(item.valor), 1536, y + 26); ctx.textAlign = "left";
  });
  if (params.tipo === "barras" || params.tipo === "linha") {
    const nomes = params.tipo === "linha" ? ["Receitas", "Despesas", "Resultado DRE"] : ["Receitas", "Despesas"];
    nomes.forEach((nome, i) => {
      const x = 64 + i * 340, y = 180 + graficoAltura + 12;
      ctx.fillStyle = params.cores[i]; ctx.fillRect(x, y, 20, 20);
      ctx.fillStyle = "#203b32"; ctx.font = "24px Arial"; ctx.fillText(nome, x + 32, y + 20);
    });
  }
  const arquivo = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error("Falha ao gerar PNG.")), "image/png"));
  const url = URL.createObjectURL(arquivo);
  const link = document.createElement("a");
  link.href = url;
  link.download = `grafico-${params.tipo}-${params.periodo.replace(/[^\p{L}\p{N}]+/gu, "-")}.png`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
