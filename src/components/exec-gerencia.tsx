"use client";

import { useMemo, useState } from "react";
import { CaretRight } from "@phosphor-icons/react";
import type { MatrixNode } from "@/lib/types";
import { num, signed } from "@/lib/format";
import type { CellFilter } from "@/components/matrix";

// Colores corporativos Vistony
const ROJO = "#D6001C";
const AZUL = "#0957C3";
const AZUL_OSCURO = "#253746";
const PLOMO = "#88888D";

function bonito(label: string, level: number): string {
  if (level !== 0) return label;
  const base = label
    .replace(/^GERENCIA DE /, "")
    .replace(/^GERENCIA /, "Gerencia ")
    .toLowerCase()
    .replace(/(^|\s)(\S)/g, (_, a, b) => a + b.toUpperCase())
    .replace(/\b(De|Y|Del|La|El)\b/g, (m) => m.toLowerCase())
    .replace("Gestion", "Gestión")
    .replace("Administracion", "Administración")
    .replace(/\bTi\b/, "TI")
    .replace(/\bB2b\b/, "B2B")
    .replace(/\bB2c\b/, "B2C")
    .replace("Adm y", "Administración y");
  return base.charAt(0).toUpperCase() + base.slice(1);
}

function Badge({ delta }: { delta: number }) {
  const estilo =
    delta < 0
      ? { background: "#FDECEB", color: "#C00E11" }
      : delta > 0
        ? { background: "#FDF3E2", color: "#B45309" }
        : { background: "#E7F7EF", color: "#047857" };
  return (
    <span
      className="tnum inline-flex h-[22px] min-w-[44px] items-center justify-center rounded-full px-2 text-[11.5px] font-bold"
      style={estilo}
    >
      {delta === 0 ? "=" : signed(delta)}
    </span>
  );
}

function Barra({ hc, budget }: { hc: number; budget: number }) {
  const pct =
    budget > 0 ? Math.min(100, (hc / budget) * 100) : hc > 0 ? 100 : 0;
  const sobre = hc > budget;
  return (
    <div
      className="h-[8px] w-full min-w-[80px] overflow-hidden rounded-full"
      style={{ background: "#E6EAF0" }}
      aria-hidden
    >
      <div
        className="h-full rounded-full"
        style={{ width: `${pct}%`, background: sobre ? PLOMO : AZUL }}
      />
    </div>
  );
}

type FlatRow = { node: MatrixNode; hasChildren: boolean; expanded: boolean };

export function ExecGerencia({
  nodes,
  totalNode,
  periods,
  labels,
  budgetAvailable,
  cierreLabel,
  proximoLabel,
  detalle = true,
  onCellClick,
  expandSignal,
}: {
  nodes: MatrixNode[];
  totalNode: MatrixNode;
  periods: string[];
  labels: Record<string, string>;
  budgetAvailable: boolean;
  /** Etiqueta de la columna de presupuesto (ej. "2025") */
  cierreLabel: string;
  /** Etiqueta del presupuesto del año siguiente (ej. "2027"), si hay */
  proximoLabel?: string;
  /** Si es false (vista pública) no se ofrece el detalle de personas */
  detalle?: boolean;
  onCellClick: (f: CellFilter) => void;
  expandSignal: number;
}) {
  const ultimo = periods[periods.length - 1];
  const anteriores = periods.slice(0, -1);
  const anio = periods[0]?.slice(0, 4);

  const [open, setOpen] = useState<Set<string>>(new Set());
  const [meses, setMeses] = useState(false);
  const [lastSignal, setLastSignal] = useState(0);

  if (expandSignal !== lastSignal) {
    setLastSignal(expandSignal);
    if (expandSignal > lastSignal) {
      const all = new Set<string>();
      const walk = (list: MatrixNode[]) => {
        for (const n of list) {
          if (n.children.length > 0) all.add(n.key);
          walk(n.children);
        }
      };
      walk(nodes);
      setOpen(all);
    } else {
      setOpen(new Set());
    }
  }

  const ordenados = useMemo(
    () =>
      [...nodes].sort(
        (a, b) =>
          (b.hc[ultimo] ?? 0) - (a.hc[ultimo] ?? 0) ||
          a.label.localeCompare(b.label),
      ),
    [nodes, ultimo],
  );

  const flat = useMemo(() => {
    const out: FlatRow[] = [];
    const walk = (list: MatrixNode[]) => {
      for (const n of list) {
        const expanded = open.has(n.key);
        out.push({ node: n, hasChildren: n.children.length > 0, expanded });
        if (expanded) walk(n.children);
      }
    };
    walk(ordenados);
    return out;
  }, [ordenados, open]);

  const toggle = (key: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const hcTotal = totalNode.hc[ultimo] ?? 0;
  const pptoTotal = totalNode.budget;
  const p2Total = totalNode.budget2 ?? 0;
  const cobertura = pptoTotal > 0 ? (hcTotal / pptoTotal) * 100 : 0;
  const mes = labels[ultimo] ?? "";

  const abrir = (n: MatrixNode, period: string) =>
    onCellClick({
      period,
      dotacion: n.area !== undefined ? undefined : n.dotacion,
      categoria: n.categoria,
      cargo: n.cargo,
      area: n.area,
      label: n.label,
    });

  return (
    <div>
      {/* Resumen */}
      <div className="grid gap-3 px-5 py-5 sm:grid-cols-3">
        <div
          className="rounded-[14px] border-2 bg-white px-5 py-4"
          style={{ borderColor: AZUL_OSCURO }}
        >
          <div
            className="text-[11px] font-bold uppercase tracking-[0.12em]"
            style={{ color: PLOMO }}
          >
            HC {cierreLabel}
          </div>
          <div
            className="tnum mt-1 text-[34px] font-extrabold leading-none"
            style={{ color: AZUL_OSCURO }}
          >
            {num(pptoTotal)}
          </div>
          <div className="mt-2 text-[12px]" style={{ color: PLOMO }}>
            Presupuesto vigente
          </div>
        </div>
        <div
          className="rounded-[14px] px-5 py-4 text-white"
          style={{ background: ROJO }}
        >
          <div className="text-[11px] font-bold uppercase tracking-[0.12em] opacity-90">
            {mes} {anio}
          </div>
          <div className="tnum mt-1 text-[34px] font-extrabold leading-none">
            {num(hcTotal)}
          </div>
          <div className="mt-2 text-[12px] opacity-95">
            {budgetAvailable
              ? `${signed(hcTotal - pptoTotal)} vs presupuesto · ${cobertura.toFixed(1).replace(".", ",")}% cubierto`
              : "Dotación activa"}
          </div>
        </div>
        {proximoLabel && (
          <div
            className="rounded-[14px] px-5 py-4 text-white"
            style={{ background: AZUL }}
          >
            <div className="text-[11px] font-bold uppercase tracking-[0.12em] opacity-90">
              HC {proximoLabel}
            </div>
            <div className="tnum mt-1 text-[34px] font-extrabold leading-none">
              {num(p2Total)}
            </div>
            <div className="mt-2 text-[12px] opacity-95">
              {signed(p2Total - hcTotal)} nuevas posiciones vs {mes}
            </div>
          </div>
        )}
      </div>

      {/* Tabla */}
      <div className="overflow-x-auto px-5 pb-2">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr
              className="text-left text-[11px] font-bold uppercase tracking-[0.1em]"
              style={{ background: "#F1F4F8", color: PLOMO }}
            >
              <th className="rounded-tl-[10px] px-4 py-3">Gerencia</th>
              <th className="px-3 py-3 text-right">HC {cierreLabel}</th>
              {meses &&
                anteriores.map((p) => (
                  <th
                    key={p}
                    className="px-2 py-3 text-right font-semibold opacity-80"
                  >
                    {labels[p]}
                  </th>
                ))}
              <th className="min-w-[260px] px-3 py-3">
                <button
                  type="button"
                  onClick={() => setMeses((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-md px-1 uppercase hover:underline"
                  title={meses ? "Ocultar meses" : "Ver todos los meses"}
                >
                  {mes} {anio}
                  <span aria-hidden>{meses ? "◂" : "▸"}</span>
                  <span className="ml-1 rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-brand-600">
                    {meses ? "ocultar meses" : "ver meses"}
                  </span>
                </button>
              </th>
              {proximoLabel && (
                <>
                  <th className="px-3 py-3 text-right">Nuevas posiciones</th>
                  <th className="rounded-tr-[10px] px-4 py-3 text-right">
                    HC {proximoLabel}
                  </th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {flat.map(({ node, hasChildren, expanded }) => {
              const hc = node.hc[ultimo] ?? 0;
              const delta = hc - node.budget;
              const nuevas = (node.budget2 ?? 0) - hc;
              const hijo = node.level > 0;
              return (
                <tr
                  key={node.key}
                  className="border-b"
                  style={{
                    borderColor: "#E9EDF2",
                    background: hijo ? "#FAFBFC" : "white",
                  }}
                >
                  <td className="px-4 py-0">
                    <div
                      className={`flex items-center gap-1.5 ${hijo ? "min-h-[36px]" : "min-h-[48px]"}`}
                      style={{
                        paddingLeft: node.level * 20 + (hasChildren ? 0 : 24),
                      }}
                    >
                      {hasChildren && (
                        <button
                          onClick={() => toggle(node.key)}
                          aria-label={expanded ? "Colapsar" : "Expandir"}
                          className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-md text-ink-400 hover:bg-line-soft"
                        >
                          <CaretRight
                            size={12}
                            weight="bold"
                            className={`transition-transform ${expanded ? "rotate-90" : ""}`}
                          />
                        </button>
                      )}
                      <span
                        className={
                          hijo
                            ? "text-[12.5px] text-ink-700"
                            : "text-[14px] font-bold"
                        }
                        style={hijo ? undefined : { color: AZUL_OSCURO }}
                      >
                        {bonito(node.label, node.level)}
                      </span>
                    </div>
                  </td>
                  <td
                    className="tnum px-3 text-right text-[14px] font-semibold"
                    style={{ color: PLOMO }}
                  >
                    {node.budget > 0 ? num(node.budget) : "–"}
                  </td>
                  {meses &&
                    anteriores.map((p) => (
                      <td
                        key={p}
                        className="tnum px-2 text-right text-[12.5px] text-ink-500"
                      >
                        <button
                          onClick={() => abrir(node, p)}
                          className="rounded px-1 hover:bg-brand-50"
                          title={
                            detalle ? "Ver detalle de personas" : undefined
                          }
                        >
                          {node.hc[p] !== undefined ? num(node.hc[p]) : "–"}
                        </button>
                      </td>
                    ))}
                  <td className="px-3">
                    <button
                      onClick={() => abrir(node, ultimo)}
                      className="flex w-full items-center gap-3 rounded-lg px-1 py-1 text-left hover:bg-brand-25"
                      title={detalle ? "Ver detalle de personas" : undefined}
                    >
                      <span
                        className="tnum w-[44px] text-right text-[16px] font-extrabold"
                        style={{ color: "#17171A" }}
                      >
                        {num(hc)}
                      </span>
                      {budgetAvailable ? (
                        <>
                          <Barra hc={hc} budget={node.budget} />
                          <Badge delta={delta} />
                        </>
                      ) : null}
                    </button>
                  </td>
                  {proximoLabel && (
                    <>
                      <td className="tnum px-3 text-right">
                        {nuevas > 0 ? (
                          <span
                            className="inline-flex h-[22px] min-w-[40px] items-center justify-center rounded-full px-2 text-[11.5px] font-bold text-white"
                            style={{ background: AZUL }}
                          >
                            +{nuevas}
                          </span>
                        ) : (
                          <span className="text-ink-300">–</span>
                        )}
                      </td>
                      <td
                        className="tnum px-4 text-right text-[14px] font-bold"
                        style={{ color: AZUL }}
                      >
                        {(node.budget2 ?? 0) > 0 ? num(node.budget2 ?? 0) : "–"}
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr
              className="font-extrabold"
              style={{ background: "#F1F4F8", color: AZUL_OSCURO }}
            >
              <td className="rounded-bl-[10px] px-4 py-3 text-[14px] uppercase tracking-wide">
                Total
              </td>
              <td className="tnum px-3 text-right text-[15px]">
                {num(pptoTotal)}
              </td>
              {meses &&
                anteriores.map((p) => (
                  <td
                    key={p}
                    className="tnum px-2 text-right text-[12.5px] font-semibold"
                  >
                    {num(totalNode.hc[p] ?? 0)}
                  </td>
                ))}
              <td className="px-3">
                <div className="flex items-center gap-3 px-1">
                  <span
                    className="tnum w-[44px] text-right text-[18px]"
                    style={{ color: ROJO }}
                  >
                    {num(hcTotal)}
                  </span>
                  {budgetAvailable && (
                    <>
                      <Barra hc={hcTotal} budget={pptoTotal} />
                      <Badge delta={hcTotal - pptoTotal} />
                    </>
                  )}
                </div>
              </td>
              {proximoLabel && (
                <>
                  <td className="tnum px-3 text-right text-[14px]">
                    {p2Total - hcTotal > 0 ? `+${p2Total - hcTotal}` : "–"}
                  </td>
                  <td
                    className="tnum rounded-br-[10px] px-4 text-right text-[16px]"
                    style={{ color: AZUL }}
                  >
                    {num(p2Total)}
                  </td>
                </>
              )}
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Leyenda */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-5 pb-5 pt-3 text-[11.5px] text-ink-500">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-[8px] w-[28px] rounded-full"
            style={{ background: AZUL }}
          />
          Avance frente al presupuesto
        </span>
        <span>
          <b style={{ color: "#C00E11" }}>−n</b> faltan por cubrir ·{" "}
          <b style={{ color: "#B45309" }}>+n</b> sobre el presupuesto ·{" "}
          <b style={{ color: "#047857" }}>=</b> completo
        </span>
        {detalle && <span>Clic en una cifra para ver a las personas.</span>}
      </div>
    </div>
  );
}
