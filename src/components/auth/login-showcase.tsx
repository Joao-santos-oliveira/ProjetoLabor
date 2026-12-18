"use client";

import * as React from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { ShieldCheck, TrendingUp } from "lucide-react";
import { LaborLogo } from "@/components/brand/labor-logo";

const MINI_BARS = [42, 58, 52, 74, 84, 96];

export function LoginShowcase() {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 130, damping: 24 });
  const sy = useSpring(my, { stiffness: 130, damping: 24 });

  const plane1X = useTransform(sx, [-0.5, 0.5], [-10, 10]);
  const plane1Y = useTransform(sy, [-0.5, 0.5], [-8, 8]);
  const plane2X = useTransform(sx, [-0.5, 0.5], [16, -16]);
  const plane2Y = useTransform(sy, [-0.5, 0.5], [12, -12]);
  const plane3X = useTransform(sx, [-0.5, 0.5], [-14, 14]);

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width || !r.height) return;
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  }

  function onLeave() {
    mx.set(0);
    my.set(0);
  }

  return (
    <div
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="relative flex w-full flex-col justify-between overflow-hidden rounded-[2.25rem] bg-[#0E2D1F] p-10 text-white shadow-float xl:p-14"
    >
      {/* Topo: Marca */}
      <div className="relative z-10 flex items-center justify-between">
        <LaborLogo variant="horizontal" tone="on-dark" />
        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/60">
          Projeto 2027
        </span>
      </div>

      {/* Palco central: Composição coesa em 3 planos sobrepostos + dial radial centralizado */}
      <div className="relative z-10 my-10 flex min-h-[340px] items-center justify-center py-6">
        <div className="relative flex w-full max-w-[400px] items-center justify-center">
          {/* Dial radial centrado atrás da composição */}
          <motion.div
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ duration: 110, repeat: Infinity, ease: "linear" }}
            className="pointer-events-none absolute flex h-[430px] w-[430px] items-center justify-center rounded-full border border-dashed border-[#E7CE92]/25"
          >
            <div className="h-[310px] w-[310px] rounded-full border border-white/10" />
            <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-[#E7CE92]/80" />
          </motion.div>

          {/* Plano 1 — Folha DRE inclinada */}
          <motion.div
            style={{ x: plane1X, y: plane1Y }}
            initial={{ opacity: 0, y: 24, rotate: -4 }}
            animate={{ opacity: 1, y: 0, rotate: -2.2 }}
            whileHover={{ rotate: 0, scale: 1.01 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full rounded-3xl bg-white p-6 pb-7 text-[#13241B] shadow-float"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5C6860]">
                  Demonstrativo DRE
                </p>
                <p className="font-display mt-0.5 text-lg font-extrabold">
                  Resultado Consolidado
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF4EF] px-2.5 py-1 text-[11px] font-bold text-[#175438]">
                <TrendingUp className="h-3 w-3" />
                +31,2%
              </span>
            </div>

            <div className="mt-5 flex h-24 items-end justify-between gap-2.5 border-b border-[#EFEAE0] pb-3">
              {MINI_BARS.map((h, i) => (
                <motion.span
                  key={i}
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{
                    delay: 0.2 + i * 0.07,
                    duration: 0.55,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ height: `${h}%` }}
                  className={`flex-1 origin-bottom rounded-t-lg ${
                    i === MINI_BARS.length - 1
                      ? "bg-[#175438]"
                      : "bg-[#175438]/28"
                  }`}
                />
              ))}
            </div>

            <div className="mt-3.5 flex items-center justify-between text-xs">
              <span className="font-medium text-[#5C6860]">Margem líquida</span>
              <span className="font-display text-base font-extrabold text-[#175438] tabular-nums">
                R$ 42.150,00
              </span>
            </div>
          </motion.div>

          {/* Plano 2 — Sticker dourado inclinado ancorado na quina inferior-esquerda da folha */}
          <motion.div
            style={{ x: plane2X, y: plane2Y }}
            initial={{ opacity: 0, scale: 0.85, rotate: 8 }}
            animate={{ opacity: 1, scale: 1, rotate: 4 }}
            transition={{
              delay: 0.28,
              duration: 0.5,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute -bottom-7 -left-7 z-20"
          >
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{
                duration: 5.2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="rounded-2xl bg-[#E7CE92] px-4 py-3 text-[#13261B] shadow-float"
            >
              <p className="font-display text-2xl leading-none font-extrabold tabular-nums">
                Zero
              </p>
              <p className="mt-0.5 text-[11px] font-bold text-[#13261B]/85">
                planilhas perdidas
              </p>
            </motion.div>
          </motion.div>

          {/* Plano 3 — Chip de segurança flutuante ancorado na quina superior-direita da folha */}
          <motion.div
            style={{ x: plane3X }}
            initial={{ opacity: 0, y: -14, rotate: -3 }}
            animate={{ opacity: 1, y: 0, rotate: -2 }}
            transition={{ delay: 0.36, duration: 0.5 }}
            className="absolute -top-4 -right-6 z-20"
          >
            <motion.div
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="flex items-center gap-2 rounded-full border border-white/15 bg-[#153F2C] px-4 py-2 text-xs font-semibold text-white shadow-float"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#E7CE92]" />
              <span>Auditoria & 2FA</span>
              <span className="h-2 w-2 rounded-full bg-[#5CE09B]" />
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Base: Headline grande de alto impacto em dois tons com respiro confortável */}
      <div className="relative z-10 space-y-3 pb-1">
        <h2 className="font-display display-tight text-3xl font-extrabold text-white xl:text-[2.85rem]">
          Clareza para decidir.
          <span className="block text-[#E7CE92]">
            Elegância para apresentar.
          </span>
        </h2>
        <p className="max-w-md text-sm leading-relaxed text-white/70">
          Empresas, contratos, DRE, recibos e RH da Labor Consultoria com
          histórico permanente.
        </p>
      </div>
    </div>
  );
}
