"use client";

import * as React from "react";
import { ChevronDown, ChevronUp, History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AuditAcao, AuditLog } from "@/types/database";

interface AuditSectionProps {
  logs: AuditLog[];
  usuariosPorId: Record<string, string>;
}

const ACAO_BADGE: Record<
  AuditAcao,
  { label: string; variant: "default" | "secondary" | "success" | "warning" | "destructive" | "gold" }
> = {
  INSERT: { label: "Criação", variant: "success" },
  UPDATE: { label: "Edição", variant: "gold" },
  ARCHIVE: { label: "Arquivamento", variant: "warning" },
  RESTORE: { label: "Restauração", variant: "default" },
  DELETE: { label: "Exclusão", variant: "destructive" },
  LOGIN: { label: "Acesso", variant: "secondary" },
  VIEW_SENSITIVE: { label: "Consulta", variant: "secondary" },
};

function formatarDataHora(iso: string): string {
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AuditSection({ logs, usuariosPorId }: AuditSectionProps) {
  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-primary" />
          <CardTitle>Histórico de auditoria</CardTitle>
        </div>
        <CardDescription>
          Registro automático e imutável de quem criou, editou, arquivou ou
          acessou o sistema (últimos 50 eventos).
        </CardDescription>
      </CardHeader>

      <CardContent>
        {logs.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Nenhum evento de auditoria registrado ainda.
          </p>
        ) : (
          <div className="divide-y divide-border rounded-lg border border-border bg-background/40">
            {logs.map((log) => {
              const acaoInfo = ACAO_BADGE[log.acao] ?? {
                label: log.acao,
                variant: "secondary" as const,
              };
              const isExpanded = expandedId === log.id;
              const autor = log.user_id
                ? usuariosPorId[log.user_id] ?? "Usuário autenticado"
                : "Sistema";

              return (
                <div
                  key={log.id}
                  className="px-4 py-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={acaoInfo.variant}>{acaoInfo.label}</Badge>
                      <span className="text-sm font-medium text-foreground">
                        {log.tabela}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        por <strong>{autor}</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {formatarDataHora(log.criado_em)}
                      </span>
                      {(log.antes || log.depois) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : log.id)
                          }
                          className="h-7 px-2 text-xs"
                        >
                          {isExpanded ? (
                            <>
                              Ocultar <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              Detalhes <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 grid gap-3 border-t border-border pt-3 sm:grid-cols-2">
                      <div>
                        <p className="mb-1 text-[11px] font-semibold uppercase text-muted-foreground">
                          Antes
                        </p>
                        <pre className="max-h-48 overflow-auto rounded-lg bg-muted p-2.5 text-[11px]">
                          {log.antes
                            ? JSON.stringify(log.antes, null, 2)
                            : "—"}
                        </pre>
                      </div>
                      <div>
                        <p className="mb-1 text-[11px] font-semibold uppercase text-muted-foreground">
                          Depois
                        </p>
                        <pre className="max-h-48 overflow-auto rounded-lg bg-muted p-2.5 text-[11px]">
                          {log.depois
                            ? JSON.stringify(log.depois, null, 2)
                            : "—"}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
