import React, { useState } from "react";
import { supabase } from "../lib/supabase";
import { FileText, RefreshCw, Download } from "lucide-react";

export const ClinicianDashboard: React.FC = () => {
  const [county, setCounty] = useState<"Hertfordshire" | "Buckinghamshire">("Hertfordshire");
  const [report, setReport] = useState<any>(null);
  const [generating, setGenerating] = useState(false);

  const generateRegionalSynthesis = async () => {
    setGenerating(true);
    const { data, error } = await supabase.functions.invoke("gemini-policy-insights", {
      body: { county },
    });
    if (!error && data) {
      setReport(data);
    }
    setGenerating(false);
  };

  const exportMarkdownBrief = () => {
    if (!report) return;
    const summary = report.ai_policy_summary;
    const md = `# Public Health Substance Recovery Brief: ${report.county}
**Generated:** ${new Date(report.generated_at).toLocaleDateString("en-GB")}
**Consented Cohort Size:** ${report.total_active_users} | **Avg Craving Score:** ${report.avg_craving_score}/10

## Executive Summary
${summary.executive_summary}

## Emerging Risk Trends
${(summary.emerging_risk_trends || []).map((t: string) => `- ${t}`).join("\n")}

## Service Bottlenecks
${(summary.service_bottlenecks || []).map((b: string) => `- ${b}`).join("\n")}

## Recommended Commissioning Actions
${(summary.policy_recommendations || []).map((r: string) => `- ${r}`).join("\n")}
`;
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${county.toLowerCase()}-recovery-policy-brief.md`;
    a.click();
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Regional Commissioning & Clinical Intelligence</h1>
          <p className="text-sm text-slate-600">
            Anonymized population trends synthesized via Gemini 2.5 Pro (UK GDPR compliant).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={county}
            onChange={(e) => setCounty(e.target.value as any)}
            className="border border-slate-300 rounded-xl px-3.5 py-2 text-sm font-medium bg-white"
          >
            <option value="Hertfordshire">Hertfordshire</option>
            <option value="Buckinghamshire">Buckinghamshire</option>
          </select>

          <button
            onClick={generateRegionalSynthesis}
            disabled={generating}
            className="bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-4 py-2 rounded-xl flex items-center gap-2 transition disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${generating ? "animate-spin" : ""}`} />
            {generating ? "Synthesizing..." : "Generate Policy Synthesis"}
          </button>
        </div>
      </div>

      {report && report.ai_policy_summary && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-teal-600" />
              <h2 className="text-lg font-bold text-slate-900">
                {report.county} Intelligence Brief ({report.report_period})
              </h2>
            </div>
            <button
              onClick={exportMarkdownBrief}
              className="text-sm text-teal-700 hover:text-teal-900 font-medium flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              Export Policy Brief (.md)
            </button>
          </div>

          <p className="text-slate-700 text-sm leading-relaxed">
            {report.ai_policy_summary.executive_summary}
          </p>

          <div className="grid md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 bg-amber-50/70 rounded-xl border border-amber-200">
              <h3 className="font-semibold text-amber-950 text-sm mb-2">Emerging Risk Trends</h3>
              <ul className="list-disc list-inside text-xs text-amber-900 space-y-1.5">
                {report.ai_policy_summary.emerging_risk_trends?.map((item: string, idx: number) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 bg-rose-50/70 rounded-xl border border-rose-200">
              <h3 className="font-semibold text-rose-950 text-sm mb-2">Service Bottlenecks</h3>
              <ul className="list-disc list-inside text-xs text-rose-900 space-y-1.5">
                {report.ai_policy_summary.service_bottlenecks?.map((item: string, idx: number) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 bg-teal-50/70 rounded-xl border border-teal-200">
              <h3 className="font-semibold text-teal-950 text-sm mb-2">Commissioning Actions</h3>
              <ul className="list-disc list-inside text-xs text-teal-900 space-y-1.5">
                {report.ai_policy_summary.policy_recommendations?.map((item: string, idx: number) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
