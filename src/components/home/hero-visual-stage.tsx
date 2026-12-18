"use client";

import * as React from "react";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { ShieldCheck, TrendingUp } from "lucide-react";

// Pousada — resumo mensal da aba DRE da planilha (Ago–Nov) + Dezembro parcial
const BARRAS_DRE = [
  { mes: "Ago", receita: 100, despesa: 70 },
  { mes: "Set", receita: 61, despesa: 55 },
  { mes: "Out", receita: 32, despesa: 51 },
  { mes: "Nov", receita: 58, despesa: 37 },
  { mes: "Dez*", receita: 6, despesa: 4 },
];

export function HeroVisualStage() {
  const containerRef = React.useRef<HTMLDivElement>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 140, damping: 24 });
  const springY = useSpring(mouseY, { stiffness: 140, damping: 24 });

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const scrollSheetY = useTransform(scrollYProgress, [0, 1], [0, -26]);
  const scrollStickerY = useTransform(scrollYProgress, [0, 1], [0, -52]);
  const scrollChipY = useTransform(scrollYProgress, [0, 1], [0, -14]);

  const sheetX = useTransform(springX, [-0.5, 0.5], [-8, 8]);
  const sheetY = useTransform(springY, [-0.5, 0.5], [-6, 6]);
  const stickerX = useTransform(springX, [-0.5, 0.5], [14, -14]);
  const chipX = useTransform(springX, [-0.5, 0.5], [-12, 12]);

  function handleMouseMove(event: React.MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    mouseX.set((event.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((event.clientY - rect.top) / rect.height - 0.5);
  }

  function handleMouseLeave() {
    mouseX.set(0);
    mouseY.set(0);
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative mx-auto flex min-h-[410px] w-full max-w-[520px] items-center justify-center py-6 select-none sm:min-h-[450px]"
    >
      {/* Dial radial ambiente em rotação contínua (inspirado no relógio do Toggl) */}
      <motion.div
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ duration: 95, repeat: Infinity, ease: "linear" }}
        className="pointer-events-none absolute inset-0 m-auto flex h-[370px] w-[370px] items-center justify-center rounded-full border border-dashed border-primary/20 sm:h-[430px] sm:w-[430px] dark:border-gold/20"
      >
        <div className="h-[275px] w-[275px] rounded-full border border-gold/25 sm:h-[320px] sm:w-[320px]" />
        <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-gold/70" />
        <span className="absolute top-1/2 -right-1 h-2 w-2 -translate-y-1/2 rounded-full bg-primary/60" />
      </motion.div>

      {/* Agrupamento coeso dos 3 planos */}
      <div className="relative z-10 w-full max-w-[410px]">
        {/* PLANO 1 — Folha executiva principal (Planilha DRE apresentável ao cliente) */}
        <motion.div
          style={{ x: sheetX, y: scrollSheetY }}
          initial={{ opacity: 0, y: 28, rotate: -3 }}
          animate={{ opacity: 1, y: 0, rotate: -1.6 }}
          whileHover={{ rotate: 0, scale: 1.01 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full rounded-[1.75rem] border border-border/90 bg-card p-6 pb-8 shadow-float sm:p-7 sm:pb-9"
        >
        <motion.div style={{ y: sheetY }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                Pousada · Fechamento de Novembro
              </p>
              <p className="font-display mt-1 text-lg font-extrabold tracking-tight text-foreground">
                Demonstrativo Executivo
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-sage px-2.5 py-1 text-[11px] font-bold text-primary">
              <TrendingUp className="h-3 w-3" />
              +82,6%
            </span>
          </div>

          {/* Gráfico vivo de barras crescendo com stagger */}
          <div className="mt-5 flex h-28 items-end justify-between gap-2.5 border-b border-border/80 pb-3">
            {BARRAS_DRE.map((item, idx) => (
              <div
                key={item.mes}
                className="flex flex-1 flex-col items-center gap-1.5"
              >
                <div className="flex h-20 w-full items-end justify-center gap-1">
                  <motion.span
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      delay: 0.18 + idx * 0.07,
                      duration: 0.55,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{ height: `${item.receita}%` }}
                    className="w-2.5 origin-bottom rounded-t-full bg-primary"
                  />
                  <motion.span
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      delay: 0.24 + idx * 0.07,
                      duration: 0.55,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{ height: `${item.despesa}%` }}
                    className="w-2 origin-bottom rounded-t-full bg-gold/65"
                  />
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground">
                  {item.mes}
                </span>
              </div>
            ))}
          </div>

          {/* Mini linhas de planilha limpa (substituindo o Excel bruto) */}
          <div className="mt-4 space-y-2 text-xs">
            <div className="flex items-center justify-between py-1">
              <span className="text-muted-foreground">Receita operacional</span>
              <span className="font-semibold text-foreground tabular-nums">
                R$ 45.209,26
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-muted-foreground">Saídas do período</span>
              <span className="font-medium text-muted-foreground tabular-nums">
                - R$ 29.067,12
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-border/80 pt-2.5">
              <span className="font-semibold text-foreground">
                Sobras do mês
              </span>
              <span className="font-display text-sm font-extrabold text-primary tabular-nums">
                R$ 16.142,14
              </span>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* PLANO 2 — Sticker tátil inclinado rompendo a borda inferior-esquerda (estilo SquadEasy) */}
      <motion.div
        style={{ x: stickerX, y: scrollStickerY }}
        initial={{ opacity: 0, scale: 0.88, rotate: 7 }}
        animate={{ opacity: 1, scale: 1, rotate: 3.5 }}
        transition={{ delay: 0.28, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="absolute -bottom-9 -left-3 z-20 sm:-left-7"
      >
        <motion.div
          animate={{ y: [0, -7, 0] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
          className="rounded-2xl bg-[#E7CE92] px-4 py-3.5 text-[#13261B] shadow-float"
        >
          <p className="font-display text-3xl leading-none font-extrabold tracking-[-0.04em] tabular-nums">
            100%
          </p>
          <p className="mt-1 max-w-[138px] text-[11px] leading-tight font-semibold text-[#13261B]/85">
            histórico preservado sem apagar registros.
          </p>
        </motion.div>
      </motion.div>

      {/* PLANO 3 — Chip flutuante rompendo o topo-direito (estilo Wozber / Toggl) */}
      <motion.div
        style={{ x: chipX, y: scrollChipY }}
        initial={{ opacity: 0, y: -16, rotate: -4 }}
        animate={{ opacity: 1, y: 0, rotate: -2.2 }}
        transition={{ delay: 0.36, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="absolute -top-4 -right-2 z-20 sm:-right-5"
      >
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 6.2, repeat: Infinity, ease: "easeInOut" }}
          className="flex items-center gap-2 rounded-full bg-[#0F3323] px-4 py-2 text-xs font-semibold text-white shadow-float ring-1 ring-white/15"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#E7CE92]" />
          <span>RLS & Auditoria 2FA</span>
          <span className="h-2 w-2 rounded-full bg-[#5CE09B]" />
        </motion.div>
      </motion.div>
      </div>
    </div>
  );
}
