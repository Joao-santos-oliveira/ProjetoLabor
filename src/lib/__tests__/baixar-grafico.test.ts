import { afterEach, describe, expect, it, vi } from "vitest";
import { baixarGraficoPng } from "@/lib/baixar-grafico";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("download de gráficos", () => {
  it("gera um PNG do ranking com nome do período", async () => {
    const ctx = {
      fillStyle: "", font: "", textAlign: "left",
      fillRect: vi.fn(), fillText: vi.fn(), drawImage: vi.fn(),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(cb => cb(new Blob(["png"], { type: "image/png" })));
    const clicar = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const criarUrl = vi.fn(() => "blob:teste");
    vi.stubGlobal("URL", class extends URL {
      static createObjectURL = criarUrl;
      static revokeObjectURL = vi.fn();
    });
    await baixarGraficoPng({
      svg: null, tipo: "ranking", titulo: "Despesas por categoria", empresa: "Empresa",
      periodo: "2026-12", itens: [{ nome: "Aluguel", valor: 12345 }],
      cores: ["#27845e"], formatarValor: v => String(v),
    });
    expect(criarUrl).toHaveBeenCalledWith(expect.objectContaining({ type: "image/png" }));
    expect(clicar).toHaveBeenCalledOnce();
    expect(ctx.fillText).toHaveBeenCalledWith("Aluguel", 64, 210, 1030);
    expect(ctx.fillRect).toHaveBeenCalled();
  });
  it("converte o gráfico SVG e inclui a legenda na imagem", async () => {
    const ctx = { fillStyle: "", font: "", textAlign: "left", fillRect: vi.fn(), fillText: vi.fn(), drawImage: vi.fn() };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(cb => cb(new Blob(["png"], { type: "image/png" })));
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    vi.stubGlobal("URL", class extends URL {
      static createObjectURL = vi.fn(() => "blob:teste");
      static revokeObjectURL = vi.fn();
    });
    vi.stubGlobal("Image", class {
      onload: (() => void) | null = null;
      set src(_valor: string) { this.onload?.(); }
    });
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    Object.defineProperty(svg, "viewBox", { value: { baseVal: { width: 220, height: 220 } } });
    await baixarGraficoPng({
      svg, tipo: "pizza", titulo: "Despesas", empresa: "Empresa", periodo: "2026-12",
      itens: [{ nome: "Aluguel", valor: 12345 }], cores: ["#27845e"], formatarValor: v => String(v),
    });
    expect(ctx.drawImage).toHaveBeenCalledOnce();
    expect(ctx.fillText).toHaveBeenCalledWith("Aluguel", 98, 846, 1040);
  });
});
