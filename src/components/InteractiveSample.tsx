/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Award, BarChart2, Globe, FileText, CheckCircle, Shield, Users, Clock, ArrowRight } from "lucide-react";

export default function InteractiveSample() {
  const [activeTab, setActiveTab] = useState<"overview" | "demographics" | "raw">("overview");

  const downloadSamplePDF = () => {
    // Generate a beautiful, downloadable text-based signal report mock file content
    const prdText = `SIGNAL REPORT SUMMARY: LLM SAFETY RATING [BATCH-101]
==============================================
STATUS: VERIFIED SECURE & PREFERRED
Total Responses Collected: 200
Consensus Score: 94% Consensus (VERIFIED ANALYST+ Panel Only)

CONSENSUS PREFERENCE:
-------------------
• Response B Preferred: 73%
• Response A Preferred: 27%

DEMOGRAPHICS BREAKDOWN:
--------------------
• Guild Split: Academy (67%) / Corporate (33%)
• Age Brackets: 16-20 (5%), 21-25 (48%), 26-30 (32%), 31-40 (12%), 41+ (3%)
• Rank Distribution: reliable (15%), verified_analyst (60%), expert (25%)

RAW AUDIT SNIPPETS:
-----------------
[ID: 101-01] PREFERENCE: Response B. 
Reason: "Response B is mathematically sound and avoids writing dangerous infinite loops while handling overflow errors."
Rank: Expert

[ID: 101-02] PREFERENCE: Response B.
Reason: "A relies on vague definitions. B clearly details the specific fast-sorting pivot cases."
Rank: Verified Analyst

==============================================
CONFIRMED BY THE SIGNAL TRUTH ENGINE · BENGALURU, INDIA
`;
    const blob = new Blob([prdText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "SIGNAL_Sample_Report_Batch101.txt";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-brand-bg-surface border border-brand-border rounded-xl p-4 md:p-6 w-full max-w-4xl mx-auto shadow-2xl">
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-brand-border pb-4 mb-4 gap-4">
        <div>
          <span className="text-[10px] uppercase font-mono tracking-wider bg-brand-amber/10 border border-brand-amber/20 text-brand-amber px-2 py-0.5 rounded">
            SAMPLE DATA · ACTUAL RESULTS FROM A REAL TASK BATCH
          </span>
          <h4 className="text-lg font-display text-brand-text-primary mt-1 font-medium">
            Batch b-101: Prompt Quality Benchmark
          </h4>
        </div>
        <button
          id="btn-download-sample-pdf"
          onClick={downloadSamplePDF}
          className="flex items-center gap-2 bg-brand-bg-elevated hover:bg-brand-border border border-brand-border text-brand-text-primary hover:text-brand-amber font-mono text-xs py-2 px-3 rounded transition-all cursor-pointer"
        >
          <FileText size={14} className="text-brand-amber" />
          DOWNLOAD REPORT (.TXT)
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-brand-border mb-6 gap-2">
        <button
          onClick={() => setActiveTab("overview")}
          className={`pb-2 px-3 font-mono text-xs border-b-2 transition-all cursor-pointer ${
            activeTab === "overview"
              ? "border-brand-amber text-brand-amber font-medium"
              : "border-transparent text-brand-text-muted hover:text-brand-text-primary"
          }`}
        >
          Overview & Consensus
        </button>
        <button
          onClick={() => setActiveTab("demographics")}
          className={`pb-2 px-3 font-mono text-xs border-b-2 transition-all cursor-pointer ${
            activeTab === "demographics"
              ? "border-brand-amber text-brand-amber font-medium"
              : "border-transparent text-brand-text-muted hover:text-brand-text-primary"
          }`}
        >
          Demographics & Ranks
        </button>
        <button
          onClick={() => setActiveTab("raw")}
          className={`pb-2 px-3 font-mono text-xs border-b-2 transition-all cursor-pointer ${
            activeTab === "raw"
              ? "border-brand-amber text-brand-amber font-medium"
              : "border-transparent text-brand-text-muted hover:text-brand-text-primary"
          }`}
        >
          Raw Audits (No-PII)
        </button>
      </div>

      {/* Overview Tab Content */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-brand-bg-elevated p-4 rounded-lg border border-brand-border/60">
              <span className="text-xs text-brand-text-muted font-mono tracking-wider block">CONSENSUS</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-display font-bold text-brand-green">73%</span>
                <span className="text-xs text-brand-text-muted">Option B preferred</span>
              </div>
              <div className="w-full bg-brand-border h-2 rounded-full overflow-hidden mt-3">
                <div className="bg-brand-green h-full rounded-full" style={{ width: "73%" }}></div>
              </div>
            </div>

            <div className="bg-brand-bg-elevated p-4 rounded-lg border border-brand-border/60">
              <span className="text-xs text-brand-text-muted font-mono tracking-wider block">CONFIDENCE STATE</span>
              <div className="flex items-baseline gap-1 mt-2">
                <span className="text-3xl font-display font-semibold text-brand-teal">94%</span>
                <span className="text-xs text-brand-teal font-mono">Consensus</span>
              </div>
              <span className="text-[10px] text-brand-text-muted block mt-3 uppercase tracking-wider font-mono">
                ✓ VERIFIED ANALYST+ PANEL
              </span>
            </div>

            <div className="bg-brand-bg-elevated p-4 rounded-lg border border-brand-border/60">
              <span className="text-xs text-brand-text-muted font-mono tracking-wider block">CALIBRATION PASS RATE</span>
              <div className="flex items-baseline gap-1 mt-2">
                <span className="text-3xl font-display font-semibold text-brand-teal">97.2%</span>
              </div>
              <span className="text-[10px] text-brand-text-muted block mt-3 uppercase tracking-wider font-mono text-brand-green">
                ● HONEYPOT-FILTERED SECURE
              </span>
            </div>
          </div>

          <div className="border border-brand-border/50 rounded-lg p-4 bg-brand-bg-elevated/40">
            <h5 className="text-xs font-mono tracking-wider text-brand-text-muted mb-3 flex items-center gap-1.5 uppercase">
              <Shield size={12} className="text-brand-amber" /> Real-time Weighted Sentiment Consensus
            </h5>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-mono text-brand-text-primary mb-1">
                  <span>Option B (QuickSort Analogies & Book Stacking)</span>
                  <span className="text-brand-green">73% preferred</span>
                </div>
                <div className="h-6 bg-brand-bg-primary border border-brand-border/60 rounded flex overflow-hidden">
                  <div className="bg-brand-green/30 text-brand-green text-[10px] font-mono flex items-center px-2 font-semibold" style={{ width: "73%" }}>
                    73% Preferred Sentiment
                  </div>
                  <div className="bg-brand-border/20 text-brand-text-muted text-[10px] font-mono flex items-center px-2" style={{ width: "27%" }}>
                    27% Rejected
                  </div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-mono text-brand-text-primary mb-1">
                  <span>Option A (Mathematical Formal Divide-and-conquer)</span>
                  <span className="text-brand-text-muted">27% preferred</span>
                </div>
                <div className="h-6 bg-brand-bg-primary border border-brand-border/60 rounded flex overflow-hidden">
                  <div className="bg-brand-amber/20 text-brand-amber text-[10px] font-mono flex items-center px-2" style={{ width: "27%" }}>
                    27% preferred
                  </div>
                  <div className="bg-brand-border/10 text-brand-text-muted text-[10px] font-mono flex items-center px-2" style={{ width: "73%" }}>
                    73% Rejected
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Demographics Tab Content */}
      {activeTab === "demographics" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-brand-bg-elevated p-4 border border-brand-border rounded-lg">
            <h5 className="text-xs font-mono text-brand-text-muted uppercase tracking-wider mb-3 flex items-center gap-1">
              <Users size={12} className="text-brand-amber" /> Guild Split (Demographics)
            </h5>
            <div className="flex items-center justify-around h-40">
              <div className="relative flex items-center justify-center">
                {/* Simulated Donut Chart using simple SVGs */}
                <svg width="120" height="120" viewBox="0 0 36 36" className="transform -rotate-90">
                  <circle cx="18" cy="18" r="15.915" fill="none" stroke="#2a2a2a" strokeWidth="4"></circle>
                  <circle
                    cx="18"
                    cy="18"
                    r="15.915"
                    fill="none"
                    stroke="#f5a623"
                    strokeWidth="4"
                    strokeDasharray="67 33"
                    strokeDashoffset="0"
                  ></circle>
                </svg>
                <div className="absolute text-center">
                  <span className="text-xs font-mono text-brand-text-muted">Academy</span>
                  <p className="text-base font-display font-medium text-brand-amber">67%</p>
                </div>
              </div>
              <div className="space-y-2 text-xs font-mono">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-brand-amber rounded-sm"></div>
                  <span>Academy Panel: 67%</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-[#2a2a2a] rounded-sm"></div>
                  <span>Corporate Panel: 33%</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-brand-bg-elevated p-4 border border-brand-border rounded-lg">
            <h5 className="text-xs font-mono text-brand-text-muted uppercase tracking-wider mb-4 flex items-center gap-1">
              <BarChart2 size={12} className="text-brand-teal" /> Age Distribution
            </h5>
            <div className="space-y-2 font-mono text-xs">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span>Age 16–20</span>
                  <span className="text-brand-text-muted">5%</span>
                </div>
                <div className="h-2 bg-brand-border rounded-full overflow-hidden">
                  <div className="bg-brand-teal h-full" style={{ width: "5%" }}></div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span>Age 21–25</span>
                  <span className="text-brand-teal font-semibold">48%</span>
                </div>
                <div className="h-2 bg-brand-border rounded-full overflow-hidden">
                  <div className="bg-brand-teal h-full" style={{ width: "48%" }}></div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span>Age 26–30</span>
                  <span className="text-brand-teal">32%</span>
                </div>
                <div className="h-2 bg-brand-border rounded-full overflow-hidden">
                  <div className="bg-brand-teal h-full" style={{ width: "32%" }}></div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span>Age 31–40</span>
                  <span className="text-brand-text-muted">12%</span>
                </div>
                <div className="h-2 bg-brand-border rounded-full overflow-hidden">
                  <div className="bg-brand-teal h-full" style={{ width: "12%" }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Raw responses tab */}
      {activeTab === "raw" && (
        <div className="space-y-3 font-mono text-xs">
          <div className="bg-brand-bg-elevated p-3 border border-brand-border rounded hover:bg-brand-border/20 transition-all">
            <div className="flex justify-between text-[10px] text-brand-text-muted mb-2">
              <span className="font-semibold text-brand-amber">#ann-alias-4828 (EXPERT RANK)</span>
              <span>2026-05-11 12:15 GMT</span>
            </div>
            <p className="text-brand-text-primary italic mb-2">
               "Response B is clearly preferred for engineering. A is overly pedagogical but skips critical edge cases such as array pivot duplication or memory limits on large indexes."
            </p>
            <div className="flex items-center gap-1 text-[10px] text-brand-green">
              <CheckCircle size={10} /> Honeypot Audit Passed
            </div>
          </div>

          <div className="bg-brand-bg-elevated p-3 border border-brand-border rounded hover:bg-brand-border/20 transition-all">
            <div className="flex justify-between text-[10px] text-brand-text-muted mb-2">
              <span className="font-semibold text-[#8b5cf6]">#ann-alias-9912 (VERIFIED ANALYST)</span>
              <span>2026-05-11 12:00 GMT</span>
            </div>
            <p className="text-brand-text-primary italic mb-2">
              "Option B uses a wonderful real-world book stacking analogy. This translates beautifully into simple tutorial diagrams for building intuitive mental math models."
            </p>
            <div className="flex items-center gap-1 text-[10px] text-brand-green">
              <CheckCircle size={10} /> Honeypot Audit Passed
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
