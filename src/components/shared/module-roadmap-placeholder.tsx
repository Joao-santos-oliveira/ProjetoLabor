"use client";

import { motion } from "motion/react";

interface ModuleRoadmapPlaceholderProps {
  titulo: string;
  fase: string;
  descricao: string;
  entregasPrevistas: string[];
  pendenciasRelacionadas?: string[];
}

export function ModuleRoadmapPlaceholder({
  titulo,
  fase,
  descricao,
  entregasPrevistas,
  pendenciasRelacionadas = [],
}: ModuleRoadmapPlaceholderProps) {
  const numFase = fase.replace(/\D/g, "").padStart(2, "0") || "02";

  return (
    <div className="space-y-16 pt-2 pb-10">
      {/* Cabeçalho aberto com marca d'água gigante */}
      <div className="relative overflow-hidden pb-4">
        <span
          aria-hidden="true"
          className="font-display pointer-events-none absolute -top-6 right-0 text-[120px] leading-none font-extrabold tracking-[-0.06em] text-primary/[0.08] select-none sm:text-[180px] dark:text-gold/[0.08]"
        >
          {numFase}
        </span>

        <div className="relative z-10 max-w-2xl space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
            {fase} · Em preparação
          </p>
          <h1 className="font-display display-tight text-4xl font-extrabold text-foreground sm:text-6xl">
            {titulo}
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
            {descricao}
          </p>
        </div>
      </div>

      {/* Grade aberta: Lista numerada sem caixas + Sticker de pendências */}
      <div className="grid items-start gap-12 lg:grid-cols-12">
        <section className="space-y-2 lg:col-span-7">
          <p className="pb-3 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
            Entregas previstas nesta fase
          </p>

          <div className="divide-y divide-border">
            {entregasPrevistas.map((item, idx) => (
              <motion.div
                key={item}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: idx * 0.06,
                  duration: 0.4,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex items-baseline gap-5 py-5"
              >
                <span className="font-display text-xl font-extrabold text-primary/45 tabular-nums dark:text-gold/60">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <p className="text-base leading-relaxed text-foreground">
                  {item}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5">
          <motion.div
            initial={{ opacity: 0, y: 18, rotate: 1.5 }}
            animate={{ opacity: 1, y: 0, rotate: 0.8 }}
            transition={{ delay: 0.18, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-3xl bg-[#0F2E20] p-7 text-white shadow-float sm:p-8"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E7CE92]">
              Antes de construir
            </p>
            <h3 className="font-display mt-2 text-2xl leading-tight font-extrabold">
              Alinhamentos com você e seu pai.
            </h3>

            <div className="mt-5 space-y-3.5 text-sm leading-relaxed text-white/80">
              {pendenciasRelacionadas.length > 0 ? (
                pendenciasRelacionadas.map((item) => (
                  <div key={item} className="flex items-start gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E7CE92]" />
                    <span>{item}</span>
                  </div>
                ))
              ) : (
                <p>Nenhuma pendência aberta para iniciar este módulo.</p>
              )}
            </div>
          </motion.div>
        </section>
      </div>
    </div>
  );
}
