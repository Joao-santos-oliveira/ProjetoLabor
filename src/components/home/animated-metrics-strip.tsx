"use client";

import { motion } from "motion/react";

export interface MetricItem {
  label: string;
  valor: string;
  nota: string;
  destaque?: boolean;
}

export function AnimatedMetricsStrip({ items }: { items: MetricItem[] }) {
  return (
    <section aria-label="Indicadores principais" className="py-4">
      <div className="grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-4 lg:gap-x-12">
        {items.map((item, idx) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{
              delay: idx * 0.08,
              duration: 0.5,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="group"
          >
            {/* Linha arquitetônica animada (sem caixa de card) */}
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{
                delay: 0.05 + idx * 0.08,
                duration: 0.6,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`h-[2px] w-full origin-left ${
                item.destaque ? "bg-gold" : "bg-border"
              }`}
            />

            <p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
              {item.label}
            </p>

            <p className="font-display mt-2.5 text-4xl font-extrabold tracking-[-0.04em] text-foreground tabular-nums sm:text-5xl">
              {item.valor}
            </p>

            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {item.nota}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
