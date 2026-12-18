"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { CommandPalette } from "@/components/layout/command-palette";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import type { Perfil } from "@/types/database";

interface AppShellProps {
  perfil: Perfil;
  isDevPreview: boolean;
  children: React.ReactNode;
}

const SIDEBAR_STORAGE_KEY = "labor.sidebar.collapsed";
const SIDEBAR_EVENT = "labor-sidebar-change";

function subscribeSidebar(callback: () => void) {
  window.addEventListener(SIDEBAR_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(SIDEBAR_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getSidebarSnapshot(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function AppShell({ perfil, isDevPreview, children }: AppShellProps) {
  const pathname = usePathname();
  const collapsed = React.useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    () => false
  );
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [commandOpen, setCommandOpen] = React.useState(false);

  function toggleCollapsed() {
    const next = !collapsed;
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      window.dispatchEvent(new Event(SIDEBAR_EVENT));
    } catch {
      // Ignora erro de acesso ao localStorage
    }
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Ilha lateral desktop */}
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:shrink-0">
        <AppSidebar
          collapsed={collapsed}
          onToggleCollapse={toggleCollapsed}
        />
      </div>

      {/* Menu gaveta mobile */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0">
          <SheetTitle className="sr-only">Menu de navegação</SheetTitle>
          <AppSidebar
            collapsed={false}
            mobile
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          perfil={perfil}
          isDevPreview={isDevPreview}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenCommandPalette={() => setCommandOpen(true)}
        />

        <main className="flex-1 px-5 pt-4 pb-16 sm:px-9 sm:pt-6">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className={
              pathname.startsWith("/financeiro")
                ? "mx-auto w-full max-w-[1760px]"
                : "mx-auto w-full max-w-[1220px]"
            }
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Pílula viva flutuante para modo prévia (inspirada no widget flutuante do Toggl) */}
      {isDevPreview && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="fixed right-5 bottom-5 z-40"
        >
          <Link
            href="/configuracoes"
            className="group flex items-center gap-2.5 rounded-full border border-border/80 bg-card/95 px-4 py-2 text-xs font-medium text-foreground shadow-island backdrop-blur-md transition-transform duration-200 hover:-translate-y-0.5"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
            </span>
            <span>Prévia local</span>
            <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[10px] font-semibold text-accent-foreground">
              Conectar Supabase
            </span>
          </Link>
        </motion.div>
      )}

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  );
}
