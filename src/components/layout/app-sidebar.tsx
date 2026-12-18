"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { LaborLogo } from "@/components/brand/labor-logo";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { NAV_ITEMS, type NavGrupo, type NavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

interface AppSidebarProps {
  collapsed: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  mobile?: boolean;
}

const GRUPOS: { key: NavGrupo; titulo: string | null }[] = [
  { key: "visao", titulo: null },
  { key: "operacao", titulo: "Operação" },
  { key: "sistema", titulo: "Sistema" },
];

export function AppSidebar({
  collapsed,
  onToggleCollapse,
  onNavigate,
  mobile = false,
}: AppSidebarProps) {
  const pathname = usePathname();
  const isCompact = collapsed && !mobile;
  const pillScope = mobile ? "mobile" : "desktop";

  function renderItem(item: NavItem) {
    const isActive =
      item.href === "/"
        ? pathname === "/"
        : pathname === item.href || pathname.startsWith(`${item.href}/`);
    const Icon = item.icon;

    const linkEl = (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        className={cn(
          "group relative flex items-center gap-3 rounded-full px-3.5 py-2.5 text-[13.5px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isCompact && "justify-center px-2.5",
          isActive
            ? "font-semibold text-primary-foreground"
            : "font-medium text-sidebar-foreground/75 hover:text-foreground"
        )}
      >
        {isActive && (
          <motion.span
            layoutId={`sidebar-active-pill-${pillScope}`}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="absolute inset-0 rounded-full bg-primary shadow-sm"
          />
        )}
        <Icon
          className={cn(
            "relative z-10 h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-105",
            isActive
              ? "text-primary-foreground"
              : "text-muted-foreground group-hover:text-foreground"
          )}
        />
        {!isCompact && (
          <span className="relative z-10 flex-1 truncate">{item.label}</span>
        )}
      </Link>
    );

    if (isCompact) {
      return (
        <Tooltip key={item.href}>
          <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
          <TooltipContent side="right">{item.label}</TooltipContent>
        </Tooltip>
      );
    }

    return linkEl;
  }

  return (
    <aside
      className={cn(
        "flex flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        mobile
          ? "h-full w-full"
          : cn(
              "my-3 ml-3 h-[calc(100vh-1.5rem)] rounded-3xl border border-sidebar-border/80 shadow-island",
              isCompact ? "w-[72px]" : "w-[244px]"
            )
      )}
    >
      <div
        className={cn(
          "flex h-16 shrink-0 items-center px-5",
          isCompact ? "justify-center px-2" : "justify-between"
        )}
      >
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <LaborLogo variant={isCompact ? "mark" : "horizontal"} />
        </Link>

        {!mobile && onToggleCollapse && !collapsed && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            aria-label="Recolher barra lateral"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
          >
            <PanelLeftClose className="h-4 w-4" />
          </Button>
        )}
      </div>

      <nav
        aria-label="Navegação principal"
        className="flex-1 space-y-6 overflow-y-auto px-3 py-3"
      >
        {GRUPOS.map((grupo) => {
          const itens = NAV_ITEMS.filter((item) => item.grupo === grupo.key);
          return (
            <div key={grupo.key} className="space-y-1">
              {grupo.titulo && !isCompact && (
                <p className="px-3.5 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground/65">
                  {grupo.titulo}
                </p>
              )}
              {grupo.titulo && isCompact && (
                <div className="mx-3 my-2 h-px bg-border/70" />
              )}
              <div className="space-y-0.5">{itens.map(renderItem)}</div>
            </div>
          );
        })}
      </nav>

      <div className="px-3.5 py-3.5">
        {isCompact && onToggleCollapse ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onToggleCollapse}
                aria-label="Expandir barra lateral"
                className="w-full text-muted-foreground"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">Expandir menu</TooltipContent>
          </Tooltip>
        ) : (
          <div className="flex items-center justify-between px-2 text-[11px] font-medium text-muted-foreground/75">
            <span>Labor Consultoria</span>
            <span className="tabular-nums">2027</span>
          </div>
        )}
      </div>
    </aside>
  );
}
