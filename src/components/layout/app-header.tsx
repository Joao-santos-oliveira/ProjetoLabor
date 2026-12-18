"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { motion, AnimatePresence } from "motion/react";
import {
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NAV_ITEMS } from "@/lib/navigation";
import { PAPEL_LABELS } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/client";
import type { Perfil } from "@/types/database";

interface AppHeaderProps {
  perfil: Perfil;
  isDevPreview: boolean;
  onOpenMobileMenu: () => void;
  onOpenCommandPalette: () => void;
}

function getInitials(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0] ?? ""}${partes[partes.length - 1][0] ?? ""}`.toUpperCase();
}

export function AppHeader({
  perfil,
  isDevPreview,
  onOpenMobileMenu,
  onOpenCommandPalette,
}: AppHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const currentNav =
    NAV_ITEMS.find((item) =>
      item.href === "/"
        ? pathname === "/"
        : pathname === item.href || pathname.startsWith(`${item.href}/`)
    ) ?? NAV_ITEMS[0];

  async function handleLogout() {
    if (isDevPreview) {
      toast.info("Modo de prévia local (sem login real ativo).");
      router.push("/login");
      return;
    }

    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      toast.success("Sessão encerrada com segurança.");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Não foi possível encerrar a sessão.");
    }
  }

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 px-5 pt-3 pb-2 sm:px-9 sm:pt-4">
      {/* Ilha esquerda */}
      <div className="flex min-w-0 items-center gap-2.5">
        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9 rounded-full bg-card/90 shadow-island backdrop-blur-md lg:hidden"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menu"
        >
          <Menu className="h-4 w-4" />
        </Button>

        <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/85 px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-island backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          <span className="truncate font-semibold text-foreground">
            {currentNav.label}
          </span>
        </div>
      </div>

      {/* Ilha direita flutuante (estilo Toggl / SquadEasy) */}
      <div className="flex items-center gap-1.5 rounded-full border border-border/70 bg-card/90 p-1.5 shadow-island backdrop-blur-md">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="flex h-8 cursor-pointer items-center gap-2 rounded-full px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary/80 hover:text-foreground sm:w-44 sm:justify-between"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Buscar...</span>
          </span>
          <kbd className="hidden rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground sm:inline-block">
            Ctrl K
          </kbd>
        </button>

        <button
          type="button"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          aria-label="Alternar tema claro e escuro"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={isDark ? "sun" : "moon"}
              initial={{ rotate: -45, opacity: 0, scale: 0.75 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ rotate: 45, opacity: 0, scale: 0.75 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center justify-center"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-gold" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </motion.span>
          </AnimatePresence>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex h-8 cursor-pointer items-center gap-2 rounded-full bg-secondary/75 pr-3 pl-1 transition-colors hover:bg-secondary"
            >
              <Avatar className="h-6 w-6">
                <AvatarFallback className="text-[10px] font-bold">
                  {getInitials(perfil.nome)}
                </AvatarFallback>
              </Avatar>
              <span className="hidden max-w-[120px] truncate text-xs font-semibold text-foreground md:inline">
                {perfil.nome.split(/\s+/)[0]}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60 rounded-2xl p-1.5">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col gap-0.5">
                <p className="truncate text-sm font-semibold text-foreground">
                  {perfil.nome}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {perfil.email}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-primary">
                  {PAPEL_LABELS[perfil.papel]}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                onSelect={() => router.push("/configuracoes?aba=perfil")}
              >
                <User className="h-4 w-4 text-muted-foreground" />
                Meu perfil
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => router.push("/configuracoes?aba=perfil#2fa")}
              >
                <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                Segurança e 2FA
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => router.push("/configuracoes")}>
                <Settings className="h-4 w-4 text-muted-foreground" />
                Configurações
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={handleLogout}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              Sair do sistema
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
