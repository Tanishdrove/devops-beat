"use client";

import React, { useMemo, useState } from "react";
import { Gauge } from "lucide-react";
import { calculateSloBudget } from "@/lib/tools/slo";
import { CodeEditor } from "@/components/CodeEditor";

const PRESETS = [99.0, 99.5, 99.9, 99.95, 99.99];

export function SloCalculator() {
  const [slo, setSlo] = useState(99.9);
  const [serviceName, setServiceName] = useState("api-gateway");
  const [monthlyRequests, setMonthlyRequests] = useState(10_000_000);

  const budget = useMemo(
    () =>
      calculateSloBudget(
        slo,
        serviceName || "api-gateway",
        monthlyRequests
      ),
    [slo, serviceName, monthlyRequests]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            SLO &amp; Error Budget Calculator
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Compute allowed downtime budgets and generate Prometheus multi-window burn-rate alert rules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setSlo(p)}
              className="px-2.5 py-1.5 text-xs font-mono rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
            >
              {p}%
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Gauge className="w-4 h-4 text-emerald-400" />
          <label className="text-xs text-zinc-300">SLO Target (%):</label>
          <input
            type="number"
            step="0.01"
            min="90"
            max="99.999"
            value={slo}
            onChange={(e) => setSlo(Number(e.target.value) || 99.9)}
            className="w-28 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 font-mono text-xs text-zinc-100"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-zinc-300">Service:</label>
          <input
            type="text"
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
            className="w-40 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 font-mono text-xs text-zinc-100"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-zinc-300">Monthly Requests:</label>
          <input
            type="number"
            min="0"
            step="100000"
            value={monthlyRequests}
            onChange={(e) =>
              setMonthlyRequests(Math.max(0, Number(e.target.value) || 0))
            }
            className="w-36 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 font-mono text-xs text-zinc-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: "Daily Budget", val: budget.dailyDowntime },
          { label: "Weekly Budget", val: budget.weeklyDowntime },
          { label: "30-Day Budget", val: budget.monthlyDowntime },
          { label: "Annual Budget", val: budget.yearlyDowntime },
          {
            label: "Allowed Errors / mo",
            val: budget.allowedMonthlyErrors.toLocaleString(),
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-1"
          >
            <div className="text-xs text-zinc-400">{card.label}</div>
            <div className="text-xl font-bold font-mono text-emerald-300">
              {card.val}
            </div>
          </div>
        ))}
      </div>

      <CodeEditor
        label="prometheus-slo-alerts.yaml"
        value={budget.prometheusAlertYaml}
        readOnly
        minHeight="h-[320px]"
        downloadFilename={`${serviceName || "service"}-slo-alerts.yaml`}
      />
    </div>
  );
}
