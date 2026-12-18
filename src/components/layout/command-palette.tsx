"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Command } from "cmdk";
import {
  Calculator,
  FileCheck2,
  FileSpreadsheet,
  Moon,
  Search,
  ShieldCheck,
  Sun,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { NAV_ITEMS } from "@/lib/navigation";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const { setTheme } = useTheme();

  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  function navigateTo(href: string) {
    onOpenChange(false);
    router.push(href);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0 sm:max-w-lg [&>button]:hidden">
        <DialogTitle className="sr-only">Paleta de comandos rápida</DialogTitle>
        <Command className="flex h-full w-full flex-col overflow-hidden rounded-xl bg-popover text-popover-foreground">
          <div className="flex items-center border-b border-border px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
            <Command.Input
              placeholder="Ir para tela ou executar ação..."
              className="flex h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-8 text-center text-sm text-muted-foreground">
              Nenhum resultado encontrado.
            </Command.Empty>

            <Command.Group
              heading="Navegação"
              className="px-2 py-1.5 text-xs font-semibold text-muted-foreground"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <Command.Item
                    key={item.href}
                    value={`${item.label} ${item.descricao}`}
                    onSelect={() => navigateTo(item.href)}
                    className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-secondary"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <span>{item.label}</span>
                    </span>
                    {item.fase && (
                      <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {item.fase}
                      </span>
                    )}
                  </Command.Item>
                );
              })}
            </Command.Group>

            <Command.Group
              heading="Ações rápidas"
              className="mt-1 px-2 py-1.5 text-xs font-semibold text-muted-foreground"
            >
              <Command.Item
                value="Abrir planilha DRE financeiro entradas saidas importar excel"
                onSelect={() => navigateTo("/financeiro")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-secondary"
              >
                <FileSpreadsheet className="h-4 w-4 text-primary" />
                <span>Abrir Planilha RXD e DRE Completa</span>
              </Command.Item>
              <Command.Item
                value="Emitir recibo PDF relatorio final executivo A4"
                onSelect={() => navigateTo("/documentos")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-secondary"
              >
                <FileCheck2 className="h-4 w-4 text-primary" />
                <span>Emitir Recibo ou Relatório Final em PDF</span>
              </Command.Item>
              <Command.Item
                value="Calcular 13 salario decimo terceiro ferias ponto RH"
                onSelect={() => navigateTo("/rh?aba=simulador")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-secondary"
              >
                <Calculator className="h-4 w-4 text-primary" />
                <span>Simular Cálculo de 13º Salário e Férias</span>
              </Command.Item>
              <Command.Item
                value="Segurança 2FA verificação duas etapas"
                onSelect={() => navigateTo("/configuracoes?aba=perfil#2fa")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-secondary"
              >
                <ShieldCheck className="h-4 w-4 text-primary" />
                <span>Configurar verificação em duas etapas (2FA)</span>
              </Command.Item>
              <Command.Item
                value="Tema claro light mode"
                onSelect={() => {
                  setTheme("light");
                  onOpenChange(false);
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-secondary"
              >
                <Sun className="h-4 w-4 text-gold" />
                <span>Mudar para tema claro</span>
              </Command.Item>
              <Command.Item
                value="Tema escuro dark mode"
                onSelect={() => {
                  setTheme("dark");
                  onOpenChange(false);
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-secondary"
              >
                <Moon className="h-4 w-4 text-muted-foreground" />
                <span>Mudar para tema escuro</span>
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
