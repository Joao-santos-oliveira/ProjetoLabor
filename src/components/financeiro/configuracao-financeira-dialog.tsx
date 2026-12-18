"use client";

import * as React from "react";
import { Settings2 } from "lucide-react";
import { toast } from "sonner";
import { salvarConfiguracaoFinanceiraAction } from "@/app/(app)/financeiro/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ConfiguracaoFinanceira } from "@/lib/configuracao-financeira";

export function ConfiguracaoFinanceiraDialog({ empresaId, configuracao, onSalvar }: {
  empresaId: string;
  configuracao: ConfiguracaoFinanceira;
  onSalvar: (config: ConfiguracaoFinanceira) => void;
}) {
  const [aberto, setAberto] = React.useState(false);
  const [rascunho, setRascunho] = React.useState(configuracao);
  const [salvando, setSalvando] = React.useState(false);

  async function salvar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (salvando) return;
    setSalvando(true);
    try {
      const resposta = await salvarConfiguracaoFinanceiraAction(empresaId, rascunho);
      if (!resposta.ok) { toast.error(resposta.message); return; }
      onSalvar(rascunho);
      setAberto(false);
      toast.success(resposta.message);
    } catch {
      toast.error("Não foi possível salvar a configuração.");
    } finally { setSalvando(false); }
  }

  return (
    <Dialog open={aberto} onOpenChange={(open) => { if (open) setRascunho(configuracao); setAberto(open); }}>
      <DialogTrigger asChild><Button variant="outline"><Settings2 className="h-4 w-4" /> Ajustes financeiros</Button></DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ajustes financeiros da empresa</DialogTitle>
          <DialogDescription>Escolha as opções usadas na DRE e na planilha desta empresa.</DialogDescription>
        </DialogHeader>
        <form onSubmit={salvar} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="depreciacao">Depreciação estimada (% do EBITDA positivo)</Label>
            <Input id="depreciacao" type="number" min="0" max="100" step="0.01" value={rascunho.depreciacaoPercentual}
              onChange={(e) => setRascunho({ ...rascunho, depreciacaoPercentual: Number(e.target.value) })} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cartao">Taxa estimada de cartão (%)</Label>
            <Input id="cartao" type="number" min="0" max="100" step="0.01" value={rascunho.cartaoPercentual}
              onChange={(e) => setRascunho({ ...rascunho, cartaoPercentual: Number(e.target.value) })} required />
            <p className="text-xs text-muted-foreground">As estimativas são usadas na DRE em meses sem lançamento real correspondente.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="regime">Regime padrão da DRE</Label>
            <select id="regime" className="h-10 w-full rounded-lg border border-input bg-card px-3" value={rascunho.regime}
              onChange={(e) => setRascunho({ ...rascunho, regime: e.target.value as ConfiguracaoFinanceira["regime"] })}>
              <option value="competencia">Competência</option><option value="caixa">Caixa</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={rascunho.mostrarNotinhas}
            onChange={(e) => setRascunho({ ...rascunho, mostrarNotinhas: e.target.checked })} /> Mostrar aba Notinhas</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={rascunho.mostrarHonorarios}
            onChange={(e) => setRascunho({ ...rascunho, mostrarHonorarios: e.target.checked })} /> Mostrar honorários da Labor</label>
          <Button type="submit" disabled={salvando}>{salvando ? "Salvando..." : "Salvar ajustes"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
