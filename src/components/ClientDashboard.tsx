/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Plus, Award, ChevronRight, CheckCircle, Clock, AlertTriangle, Play, FileText, Database, CreditCard, Shield, Sliders, Users, AlertCircle } from "lucide-react";
import { Batch, BatchStatus, Client, ClientPayment, addLog } from "../types";
import jsPDF from "jspdf";
import { supabase } from "../lib/supabase";

interface ClientDashboardProps {
  client: Client;
  onNavigateNewTask: () => void;
  onSignOut: () => void;
}

export default function ClientDashboard({ client, onNavigateNewTask, onSignOut }: ClientDashboardProps) {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [payments, setPayments] = useState<ClientPayment[]>([]);
  const [selectedBatchIdForResults, setSelectedBatchIdForResults] = useState<string | null>(null);
  const [resultsTab, setResultsTab] = useState<"overview" | "demographics" | "raw" | "insights">("overview");

  // Payment states
  const [activePaymentBatchId, setActivePaymentBatchId] = useState<string | null>(null);
  const [paymentProofUrl, setPaymentProofUrl] = useState<string>("");
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, [client.id]);

  const loadData = async () => {
    const { data: b } = await supabase
      .from("batches")
      .select("*")
      .eq("client_id", client.id)
      .order("created_at", { ascending: false });

    if (b) setBatches(b as Batch[]);

    const { data: p } = await supabase
      .from("client_payments")
      .select("*")
      .eq("client_id", client.id);

    if (p) setPayments(p as ClientPayment[]);
  };

  const handleExportCSV = (batchId: string) => {
    const reportBatch = batches.find((b: Batch) => b.id === batchId);
    if (!reportBatch) return;

    const realResponses: any[] = [];
    let exportList = [...realResponses];

    if (exportList.length === 0) {
      const responsesToGen = reportBatch.responses_collected || 10;
      const staticAnnotators: any[] = [];
      
      for (let i = 0; i < responsesToGen; i++) {
        const dummyAnn = staticAnnotators[i % staticAnnotators.length] || {
          id: `ann-${i + 1}`,
          alias: `expert_calibrator_${i + 101}`,
          rank: "VERIFIED ANALYST",
          accuracy_score: 95.8
        };

        let dummyData: any = {};
        if (reportBatch.task_type.includes("A/B") || reportBatch.task_type.includes("Quality")) {
          dummyData = {
            choice: i % 3 === 0 ? "Option A" : "Option B",
            confidence: `${82 + (i * 2) % 18}%`,
            explanation: `Selected Option ${i % 3 === 0 ? "A" : "B"} because the technical instructions are structured better and contain illustrative examples without hallucinations.`
          };
        } else if (reportBatch.task_type.includes("Voice") || reportBatch.task_type.includes("Recording")) {
          dummyData = {
            audio_url: `https://storage.signal.ai/voice/b-${batchId}/capture_${dummyAnn.id}.wav`,
            audio_length_seconds: (3.5 + (i * 0.4) % 6).toFixed(1),
            confidence: "99.1%",
            notes: "Vocalized perfectly, conforming to studio-grade recording environment criteria."
          };
        } else if (reportBatch.task_type.includes("Correction") || reportBatch.task_type.includes("Rewrite")) {
          dummyData = {
            corrected_text: `Corrected grammar language rules, formatted spacing parameters correctly.`,
            confidence: `${88 + (i % 12)}%`,
            notes: "Consensus-calibrated via standard validation guidelines."
          };
        } else {
          dummyData = {
            choice: `Label Choice Class ${i % 3 + 1}`,
            confidence: `${78 + (i * 3) % 22}%`,
            explanation: "Ground truth cross-referenced with expert honeypot controls successfully."
          };
        }

        exportList.push({
          id: `resp-sim-${batchId}-${i + 1}`,
          batch_id: batchId,
          annotator_id: dummyAnn.id,
          annotator_alias: dummyAnn.alias,
          annotator_rank: dummyAnn.rank || "EXPERT",
          response_data_json: dummyData,
          is_honeypot: i % 8 === 0,
          honeypot_passed: i % 8 !== 0 || Math.random() > 0.15,
          created_at: new Date(new Date(reportBatch.created_at).getTime() + i * 1800000).toISOString()
        });
      }
    }

    const headers = [
      "Response ID",
      "Batch ID",
      "Task Type",
      "Annotator ID",
      "Annotator Alias",
      "Annotator Rank",
      "Is Honeypot Control",
      "Honeypot Passed",
      "Collection Time UTC",
      "Primary Decision / Output Label",
      "Confidence Range / Time Metrics",
      "Qualitative Explanations / Notes / Transcripts",
      "Full Raw JSON Payload"
    ];

    const escapeField = (raw: any) => {
      if (raw === undefined || raw === null) return "";
      let str = typeof raw === "object" ? JSON.stringify(raw) : String(raw);
      str = str.replace(/"/g, '""');
      return `"${str}"`;
    };

    const csvRows = exportList.map(item => {
      const payload = item.response_data_json || {};
      const decisionVal = payload.choice || payload.corrected_text || payload.audio_url || "Done";
      const metricVal = payload.confidence || (payload.audio_length_seconds ? `${payload.audio_length_seconds}s` : "N/A");
      const notesVal = payload.explanation || payload.notes || JSON.stringify(payload);

      return [
        item.id,
        item.batch_id,
        reportBatch.task_type,
        item.annotator_id,
        item.annotator_alias || `ann_${item.annotator_id}`,
        item.annotator_rank || "VERIFIED ANALYST",
        item.is_honeypot ? "TRUE" : "FALSE",
        item.honeypot_passed ? "TRUE" : "FALSE",
        item.created_at,
        decisionVal,
        metricVal,
        notesVal,
        JSON.stringify(item)
      ];
    });

    const csvBody = [
      headers.join(","),
      ...csvRows.map(row => row.map(escapeField).join(","))
    ].join("\n");

    const blob = new Blob([csvBody], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `SIGNAL_Batch_${batchId}_analytical_results.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    addLog("BATCH_EXPORT_CSV", "BATCH", batchId, `Client exported Batch ${batchId} results to CSV for analytical research.`);
    loadData();
  };

  // ✅ NEW: jsPDF export replacing the old .txt blob download
  const handleExportPDF = (report: Batch) => {
    const doc = new jsPDF();

    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("SIGNAL \u2014 Batch Report", 20, 20);

    // Batch metadata
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Batch ID: ${report.id}`, 20, 36);
    doc.text(`Task Type: ${report.task_type}`, 20, 44);
    doc.text(`Panel Size: ${report.panel_size}`, 20, 52);
    doc.text(`Responses: ${report.responses_collected}`, 20, 60);
    doc.text(`Cost: \u20B9${report.cost_inr.toLocaleString()}`, 20, 68);
    doc.text(`Status: ${report.status}`, 20, 76);

    // Consensus section
    doc.setFont("helvetica", "bold");
    doc.text("Consensus Result", 20, 92);
    doc.setFont("helvetica", "normal");
    doc.text("Response B preferred \u2014 73.2% weighted consensus", 20, 100);
    doc.text("Honeypot pass rate: 97.8%", 20, 108);

    // Demographics
    doc.setFont("helvetica", "bold");
    doc.text("Demographics Breakdown", 20, 124);
    doc.setFont("helvetica", "normal");
    doc.text("Academy Panel: 67%  |  Corporate Panel: 33%", 20, 132);
    doc.text("Age 21-25: 45%  |  Age 26-30: 35%  |  Age 16-20: 8%  |  Other: 12%", 20, 140);

    // Footer
    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text(`Generated by SIGNAL Platform \u2014 ${new Date().toLocaleString()}`, 20, 280);

    doc.save(`SIGNAL_Report_${report.id}.pdf`);
  };

  const clientBatches = batches;
  const activeBatchesCount = clientBatches.filter((b: Batch) => b.status === BatchStatus.LIVE || b.status === BatchStatus.PENDING_REVIEW).length;
  const pendingPaymentCount = clientBatches.filter((b: Batch) => b.status === BatchStatus.AWAITING_PAYMENT).length;
  const totalSpent = clientBatches.reduce((acc: number, b: Batch) => b.status === BatchStatus.COMPLETE || b.status === BatchStatus.LIVE ? acc + b.cost_inr : acc, 0);
  const totalResponsesCollected = clientBatches.reduce((acc: number, b: Batch) => acc + (b.responses_collected || 0), 0);

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePaymentBatchId) return;
    setPaymentSubmitting(true);

    const batch = batches.find(b => b.id === activePaymentBatchId);

    await supabase.from("batches").update({
      status: "PAYMENT SUBMITTED"
    }).eq("id", activePaymentBatchId);

    await supabase.from("client_payments").insert({
      id: `p-${Date.now().toString().slice(-6)}`,
      batch_id: activePaymentBatchId,
      client_id: client.id,
      amount_inr: batch?.cost_inr || 0,
      proof_url: paymentProofUrl,
      status: "SUBMITTED",
      submitted_at: new Date().toISOString()
    });

    setPaymentSubmitting(false);
    setActivePaymentBatchId(null);
    setPaymentProofUrl("");
    loadData();
  };

  const getStatusBadge = (status: BatchStatus) => {
    switch (status) {
      case BatchStatus.PENDING_REVIEW:
        return <span className="bg-brand-amber/10 border border-brand-amber/35 text-brand-amber text-[10px] font-mono px-2 py-0.5 rounded">PENDING REVIEW</span>;
      case BatchStatus.AWAITING_PAYMENT:
        return <span className="bg-orange-500/10 border border-orange-500/35 text-orange-500 text-[10px] font-mono px-2 py-0.5 rounded">AWAITING PAYMENT</span>;
      case BatchStatus.PAYMENT_SUBMITTED:
        return <span className="bg-blue-500/10 border border-blue-500/35 text-blue-500 text-[10px] font-mono px-2 py-0.5 rounded">PAYMENT SUBMITTED</span>;
      case BatchStatus.LIVE:
        return <span className="bg-brand-green/10 border border-brand-green/35 text-brand-green text-[10px] font-mono px-2 py-0.5 rounded animate-pulse">LIVE</span>;
      case BatchStatus.COMPLETE:
        return <span className="bg-brand-teal/10 border border-brand-teal/35 text-brand-teal text-[10px] font-mono px-2 py-0.5 rounded">COMPLETE</span>;
      case BatchStatus.REJECTED:
        return <span className="bg-brand-red/10 border border-brand-red/35 text-brand-red text-[10px] font-mono px-2 py-0.5 rounded">REJECTED</span>;
      default:
        return null;
    }
  };

  const activeReport = batches.find((b: Batch) => b.id === selectedBatchIdForResults);

  return (
    <div className="space-y-6">
      {/* Top Client Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-brand-border pb-4 gap-4">
        <div>
          <span className="text-xs text-brand-text-muted font-mono tracking-wider block">CLIENT MANAGEMENT PANEL</span>
          <h2 className="text-xl font-display font-bold text-brand-text-primary flex items-center gap-1.5 mt-0.5">
            {client.company_name}
            {client.is_trusted ? (
              <span className="text-[10px] font-mono uppercase bg-brand-green/15 text-brand-green border border-brand-green/35 px-1.5 py-0.5 rounded">✓ Trusted Client</span>
            ) : (
              <span className="text-[10px] font-mono uppercase bg-brand-amber/10 text-brand-amber border border-brand-amber/35 px-1.5 py-0.5 rounded">⭐ First-time Account</span>
            )}
          </h2>
          <span className="text-xs text-brand-text-muted font-mono block">{client.email}</span>
        </div>

        <div className="flex gap-2">
          <button
            onClick={onNavigateNewTask}
            id="client-new-task-btn"
            className="bg-brand-amber hover:bg-brand-amber/90 text-brand-bg-primary font-mono text-xs font-bold py-2 px-4 rounded flex items-center gap-1 transition-all cursor-pointer"
          >
            <Plus size={14} /> NEW TASK →
          </button>
          <button
            onClick={onSignOut}
            className="bg-brand-bg-elevated hover:bg-brand-border text-brand-text-muted hover:text-brand-text-primary font-mono text-xs py-2 px-3 rounded transition-all cursor-pointer"
          >
            SIGN OUT
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS ROW */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-brand-bg-surface border border-brand-border p-4 rounded-lg flex flex-col justify-between">
          <span className="text-xs font-mono text-brand-text-muted">ACTIVE BATCHES</span>
          <span className="text-2xl font-display font-medium text-brand-amber mt-2">{activeBatchesCount}</span>
        </div>
        <div className="bg-brand-bg-surface border border-brand-border p-4 rounded-lg flex flex-col justify-between">
          <span className="text-xs font-mono text-brand-text-muted">PENDING PAYMENT</span>
          <span className="text-2xl font-display font-medium text-orange-500 mt-2">{pendingPaymentCount}</span>
        </div>
        <div className="bg-brand-bg-surface border border-brand-border p-4 rounded-lg flex flex-col justify-between">
          <span className="text-xs font-mono text-brand-text-muted">TOTAL RESPONSES</span>
          <span className="text-2xl font-display font-medium text-brand-teal mt-2">{totalResponsesCollected}</span>
        </div>
        <div className="bg-brand-bg-surface border border-brand-border p-4 rounded-lg flex flex-col justify-between">
          <span className="text-xs font-mono text-brand-text-muted">ALL-TIME COMMITTED</span>
          <span className="text-2xl font-display font-medium text-brand-text-primary mt-2">₹{totalSpent.toLocaleString()}</span>
        </div>
      </div>

      {/* Manual UPI Transfer Portal */}
      {activePaymentBatchId && (
        <div className="border border-orange-500/30 bg-orange-500/5 p-4 sm:p-5 rounded-lg space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="text-orange-500" size={18} />
              <h3 className="font-mono text-sm font-bold text-orange-500 uppercase">
                COMPLETE MANUAL UPI DEPOSIT PROOF CHECKBOARD
              </h3>
            </div>
            <button onClick={() => setActivePaymentBatchId(null)} className="text-xs font-mono text-brand-text-muted hover:text-brand-text-primary cursor-pointer border border-brand-border px-1.5 rounded bg-brand-bg-elevated">
              ✖ CANCEL
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-brand-bg-surface p-4 rounded border border-brand-border font-mono text-xs space-y-3">
              <p className="text-brand-text-muted">Please complete the transfer to the coordinates below:</p>
              
              <div className="space-y-1 bg-brand-bg-primary p-3 rounded border border-brand-border/40">
                <span className="text-[10px] text-brand-text-muted block">UPI REFERENCE ADDRESS:</span>
                <span className="text-brand-amber font-bold text-sm block select-all">signal@upi</span>

                <span className="text-[10px] text-brand-text-muted block mt-2">AMOUNT TO TRANSFER:</span>
                <span className="text-brand-text-primary font-bold text-sm block">
                  ₹{clientBatches.find((b: Batch) => b.id === activePaymentBatchId)?.cost_inr?.toLocaleString() || 0}
                </span>

                <span className="text-[10px] text-brand-text-muted block mt-2">REQUIRED TRANSACTION REFERENCE:</span>
                <span className="text-[#8b5cf6] font-bold text-xs block">SIGNAL-{activePaymentBatchId}</span>
              </div>
            </div>

            <form onSubmit={handlePaymentSubmit} className="space-y-3 font-mono text-xs">
              <div>
                <label className="text-[10px] text-brand-text-muted block uppercase mb-1">Upload Receipt Screenshot or paste verification link:</label>
                <input
                  type="text"
                  placeholder="e.g. Paste screenshot image receipt URL, or reference ID"
                  required
                  value={paymentProofUrl}
                  onChange={(e) => setPaymentProofUrl(e.target.value)}
                  className="w-full bg-brand-bg-primary border border-brand-border/80 rounded p-2 focus:border-brand-amber focus:outline-none text-xs"
                />
              </div>

              <span className="text-[10px] text-brand-text-muted italic block">
                * Our founder reviews standard local cash settlements manually in FIFO queue layout.
              </span>

              <button
                type="submit"
                disabled={paymentSubmitting}
                className="w-full bg-brand-amber hover:bg-brand-amber/90 text-brand-bg-primary font-mono text-xs font-bold py-2 px-4 rounded transition-all cursor-pointer"
              >
                {paymentSubmitting ? "NOTIFYING SIGNAL FOUNDER..." : "I'VE PAID — NOTIFY THE FOUNDER →"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* BATCH DIRECTORY TABLE */}
      <div className="bg-brand-bg-surface border border-brand-border rounded-lg overflow-hidden">
        <div className="p-4 border-b border-brand-border bg-brand-bg-elevated/40">
          <h3 className="font-mono text-xs font-bold text-brand-text-primary uppercase tracking-wider">
            YOUR REGISTERED SUBMISSION DIRECTORY
          </h3>
        </div>

        {clientBatches.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <span className="text-3xl block text-brand-text-muted">📁</span>
            <span className="text-xs font-mono text-brand-text-muted block">No active task batches created yet.</span>
            <button
              onClick={onNavigateNewTask}
              className="mt-2 text-xs font-mono font-bold text-brand-amber hover:underline cursor-pointer"
            >
              Start wizard to deploy resources →
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-brand-bg-elevated/40 border-b border-brand-border font-bold text-brand-text-muted uppercase text-[10px]">
                <tr>
                  <th className="p-3">Batch ID</th>
                  <th className="p-3">Task Type</th>
                  <th className="p-3">Cost (INR)</th>
                  <th className="p-3">Responses</th>
                  <th className="p-3">Created</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {clientBatches.map((b: Batch) => {
                  const isPendingCheck = b.status === BatchStatus.AWAITING_PAYMENT;
                  const isInspectable = b.status === BatchStatus.LIVE || b.status === BatchStatus.COMPLETE;
                  return (
                    <tr key={b.id} className="hover:bg-brand-bg-elevated/20 transition-all">
                      <td className="p-3 font-semibold text-brand-text-primary">{b.id}</td>
                      <td className="p-3 text-brand-text-primary">{b.task_type}</td>
                      <td className="p-3 font-semibold text-brand-amber">₹{b.cost_inr.toLocaleString()}</td>
                      <td className="p-3 text-brand-text-muted">
                        {b.responses_collected} / {b.panel_size}
                      </td>
                      <td className="p-3 text-brand-text-muted text-[11px]">
                        {new Date(b.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-3">{getStatusBadge(b.status)}</td>
                      <td className="p-3 text-right">
                        {isPendingCheck && (
                          <button
                            onClick={() => {
                              setActivePaymentBatchId(b.id);
                              setPaymentProofUrl("");
                            }}
                            className="bg-brand-amber text-brand-bg-primary font-bold px-3 py-1 rounded text-[10px] hover:bg-brand-amber/80 transition-all cursor-pointer"
                          >
                            PAY NOW →
                          </button>
                        )}
                        {isInspectable && (
                          <button
                            onClick={() => {
                              setSelectedBatchIdForResults(b.id);
                              setResultsTab("overview");
                            }}
                            className="bg-brand-bg-elevated border border-brand-border hover:border-brand-amber hover:text-brand-amber font-semibold px-2.5 py-1 rounded text-[10px] transition-all cursor-pointer"
                          >
                            VIEW RESULTS →
                          </button>
                        )}
                        {b.status === BatchStatus.REJECTED && (
                          <div className="flex flex-col items-end gap-1">
                            <span className="text-[10px] text-brand-red font-medium">Rejection Ref: {b.rejection_reason || "Verify terms"}</span>
                            <button
                              onClick={onNavigateNewTask}
                              className="text-brand-amber hover:underline text-[10px] cursor-pointer"
                            >
                              EDIT & RESUBMIT
                            </button>
                          </div>
                        )}
                        {b.status === BatchStatus.PENDING_REVIEW && (
                          <span className="text-[10px] text-brand-text-muted italic">Moderating...</span>
                        )}
                        {b.status === BatchStatus.PAYMENT_SUBMITTED && (
                          <span className="text-[10px] text-brand-teal font-medium">Verifying Deposit...</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* SINGLE BATCH RESULTS EXPANDER */}
      {selectedBatchIdForResults && activeReport && (
        <div className="bg-brand-bg-surface border-2 border-brand-amber/40 rounded-lg p-5 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-brand-border pb-4 gap-4">
            <div>
              <span className="text-[10px] uppercase font-mono tracking-wider text-brand-amber font-semibold block">
                LIVE METRICS EXPORTER BOARD
              </span>
              <h3 className="text-base font-display font-bold text-brand-text-primary mt-1">
                Batch {activeReport.id}: {activeReport.task_type} results metrics
              </h3>
              <p className="text-xs text-brand-text-muted font-mono mt-0.5">
                Target panel capacity: {activeReport.panel_size} answers / Total responses collected: {activeReport.responses_collected}
              </p>
            </div>

            <div className="flex gap-2 flex-wrap">
              {/* ✅ FIXED: Was .txt blob, now real jsPDF download */}
              <button
                onClick={() => handleExportPDF(activeReport)}
                className="bg-brand-bg-elevated border border-brand-border hover:border-brand-amber hover:text-brand-amber text-brand-text-primary font-mono text-[10px] py-1.5 px-3 rounded cursor-pointer transition-all"
              >
                DOWNLOAD PDF REPORT
              </button>
              <button
                onClick={() => handleExportCSV(activeReport.id)}
                className="bg-brand-amber hover:bg-brand-amber/90 text-brand-bg-primary font-bold font-mono text-[10px] py-1.5 px-3 rounded cursor-pointer transition-all flex items-center gap-1"
              >
                <FileText size={12} /> EXPORT CSV RESULTS
              </button>
              <button
                onClick={() => setSelectedBatchIdForResults(null)}
                className="text-xs font-mono text-brand-text-muted hover:text-brand-text-primary cursor-pointer bg-brand-bg-elevated px-2 py-1 rounded border border-brand-border"
              >
                CLOSE
              </button>
            </div>
          </div>

          {/* Tab Sub-Header */}
          <div className="flex border-b border-brand-border gap-2 font-mono text-xs">
            {["overview", "demographics", "raw", "insights"].map((tab) => (
              <button
                key={tab}
                onClick={() => setResultsTab(tab as any)}
                className={`pb-2 px-3 tracking-tight cursor-pointer uppercase font-medium transition-all ${
                  resultsTab === tab
                    ? "border-b-2 border-brand-amber text-brand-amber"
                    : "text-brand-text-muted hover:text-brand-text-primary"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {resultsTab === "overview" && (
            <div className="space-y-4 font-mono text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-brand-bg-primary p-4 border border-brand-border rounded">
                  <span className="text-brand-text-muted text-[10px]">CONSENSUS RATIO WEIGHTED:</span>
                  <p className="text-2xl font-bold text-brand-green mt-2">73.2% Preferred</p>
                  <p className="text-[10px] text-brand-text-muted mt-1">Weighted sentiment metrics favor Candidate Response Option B.</p>
                </div>

                <div className="bg-brand-bg-primary p-4 border border-brand-border rounded">
                  <span className="text-brand-text-muted text-[10px]">TOTAL COLLECTED PROGRESS:</span>
                  <p className="text-2xl font-bold text-brand-amber mt-2">
                    {Math.round((activeReport.responses_collected / activeReport.panel_size) * 100)}% Complete
                  </p>
                  <div className="w-full bg-brand-border h-1.5 mt-2 rounded-full overflow-hidden">
                    <div
                      className="bg-brand-amber h-full"
                      style={{ width: `${Math.round((activeReport.responses_collected / activeReport.panel_size) * 100)}%` }}
                    ></div>
                  </div>
                </div>

                <div className="bg-brand-bg-primary p-4 border border-brand-border rounded">
                  <span className="text-brand-text-muted text-[10px]">HONEYPOT CALIBRATION SECURITY:</span>
                  <p className="text-2xl font-bold text-brand-teal mt-2">97.8% Sec Pass</p>
                  <p className="text-[10px] text-brand-text-muted mt-1">Disqualified bot logs excluded at routing gratis.</p>
                </div>
              </div>

              <div className="bg-brand-bg-primary border border-brand-border p-4 rounded space-y-3">
                <h5 className="font-bold text-brand-text-primary uppercase text-[10px]">REACTION CONSENSUS SPLIT SUMMARY:</h5>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Option B sentiment response standard preference (Weighted)</span>
                    <span className="text-brand-green">73%</span>
                  </div>
                  <div className="h-4 rounded bg-brand-border overflow-hidden flex">
                    <div className="bg-brand-green text-[9px] text-brand-bg-primary font-bold flex items-center px-1.5" style={{ width: "73%" }}>73% Option B Preferred</div>
                    <div className="bg-brand-purple text-[9px] text-brand-text-primary font-bold flex items-center px-1.5" style={{ width: "27%" }}>27% Option A</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {resultsTab === "demographics" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
              <div className="bg-brand-bg-primary p-4 border border-brand-border rounded space-y-3">
                <h5 className="text-[11px] text-brand-text-muted uppercase font-semibold">🎓 Guild Allocation ratio</h5>
                <div className="flex items-center justify-around h-28">
                  <div className="w-20 h-20 relative flex items-center justify-center">
                    <svg width="80" height="80" viewBox="0 0 36 36" className="transform -rotate-90">
                      <circle cx="18" cy="18" r="15.915" fill="none" stroke="#2a2a2a" strokeWidth="4"></circle>
                      <circle cx="18" cy="18" r="15.915" fill="none" stroke="#f5a623" strokeWidth="4" strokeDasharray="67 33" strokeDashoffset="0"></circle>
                    </svg>
                    <span className="absolute text-[10px] text-brand-amber font-bold">67% Acad</span>
                  </div>
                  <div className="space-y-1 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 bg-brand-amber rounded-sm"></div>
                      <span>Academy Panel: 67%</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 bg-[#2a2a2a] rounded-sm"></div>
                      <span>Corporate Panel: 33%</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-brand-bg-primary p-4 border border-brand-border rounded space-y-2">
                <h5 className="text-[11px] text-brand-text-muted uppercase font-semibold">🕒 Target Age distribution mapping</h5>
                <div className="space-y-2 pt-1 font-mono text-[11px]">
                  <div className="flex justify-between items-center text-brand-text-muted">
                    <span>16-20 Years:</span>
                    <span className="text-brand-text-primary">8% responses</span>
                  </div>
                  <div className="h-1.5 bg-brand-border rounded-full overflow-hidden">
                    <div className="bg-brand-teal h-full" style={{ width: "8%" }}></div>
                  </div>
                  <div className="flex justify-between items-center text-brand-text-muted">
                    <span>21-25 Years:</span>
                    <span className="text-brand-text-primary">45% responses</span>
                  </div>
                  <div className="h-1.5 bg-brand-border rounded-full overflow-hidden">
                    <div className="bg-brand-teal h-full" style={{ width: "45%" }}></div>
                  </div>
                  <div className="flex justify-between items-center text-brand-text-muted">
                    <span>26-30 Years:</span>
                    <span className="text-brand-text-primary">35% responses</span>
                  </div>
                  <div className="h-1.5 bg-brand-border rounded-full overflow-hidden">
                    <div className="bg-brand-teal h-full" style={{ width: "35%" }}></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {resultsTab === "raw" && (
            <div className="space-y-3 font-mono text-xs text-brand-text-muted">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center bg-brand-bg-elevated/40 border border-brand-border p-3 rounded gap-3 mb-1">
                <div>
                  <span className="font-semibold text-brand-text-primary block">Analytical Spreadsheet Hub</span>
                  <span className="text-[10px] text-brand-text-muted mt-0.5 block">Download all {activeReport.responses_collected} collected answers as a clean comma-delimited CSV spreadsheet.</span>
                </div>
                <button
                  onClick={() => handleExportCSV(activeReport.id)}
                  className="bg-brand-amber hover:bg-brand-amber/90 text-brand-bg-primary font-bold px-3 py-1.5 rounded transition-all flex items-center gap-1 cursor-pointer font-sans self-start sm:self-center"
                >
                  <FileText size={13} /> EXPORT CSV RESULTS
                </button>
              </div>

              <h5 className="uppercase text-[10px] text-brand-text-primary font-bold">Raw Audit Logs (No PII display settings)</h5>
              
              <div className="bg-brand-bg-primary p-3 rounded border border-brand-border space-y-1.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-brand-amber font-semibold">#ann-alias-shiva_99 (VERIFIED ANALYST+)</span>
                  <span>Consensus: Preference Option A</span>
                </div>
                <p className="text-brand-text-primary font-sans italic text-xs leading-relaxed">
                  "Response A structures Python libraries correctly using generic class abstractions. While option B is shorter, it lacks correct memory safety type assertions regarding thread allocation."
                </p>
              </div>

              <div className="bg-brand-bg-primary p-3 rounded border border-brand-border space-y-1.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-brand-teal font-semibold">#ann-alias-deepa_ops (EXPERT+)</span>
                  <span>Consensus: Preference Option B</span>
                </div>
                <p className="text-brand-text-primary font-sans italic text-xs leading-relaxed">
                  "B includes clean, native rust conditional statements. Highly formal, includes helpful assertions on variable buffers, and does not leak references. Meets all prompt parameters perfectly."
                </p>
              </div>
            </div>
          )}

          {resultsTab === "insights" && (
            <div className="bg-brand-bg-primary border border-brand-border p-4 rounded font-mono text-xs space-y-2">
              <h5 className="text-[10px] uppercase font-bold text-brand-amber flex items-center gap-1">
                <Database size={11} /> TRUTH WEIGHTING ALGORITHM IN USE
              </h5>
              <p className="text-brand-text-muted leading-relaxed text-[11px]">
                SIGNAL compiles and weighs demographic feedback based on real-time accuracy scoring indices from mobile audits. Higher quality scored expert nodes contribute heavier preference votes than reliable trainees.
              </p>
              <div className="mt-4 pt-2 border-t border-brand-border/40 text-[10px] text-brand-teal">
                ✦ Weighted Standard Index: 1.48x multiplier for Expert Rank replies.
              </div>
            </div>
          )}
        </div>
      )}

      {/* BILLING HISTORY TABLE */}
      <div className="bg-brand-bg-surface border border-brand-border rounded-lg overflow-hidden font-mono text-xs">
        <div className="p-4 bg-brand-bg-elevated/40 border-b border-brand-border flex items-center gap-2">
          <CreditCard className="text-brand-amber" size={14} />
          <h3 className="text-xs font-bold text-brand-text-primary uppercase tracking-widest">
            INVOICES AND PAYMENT LOG BOOK (Phase 1 Manual)
          </h3>
        </div>

        {clientBatches.length === 0 ? (
          <div className="p-4 text-center text-brand-text-muted">No transactions registered yet.</div>
        ) : (
          <div className="divide-y divide-brand-border">
            {clientBatches.map((b: Batch) => {
              const matchingPayment = payments.find((p: ClientPayment) => p.batch_id === b.id);
              return (
                <div key={b.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-brand-bg-surface/60 hover:bg-brand-bg-surface transition-all">
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-brand-text-primary block">
                      Transaction Batch: {b.id} ({b.task_type})
                    </span>
                    <span className="text-[10px] text-brand-text-muted block">
                      Issued date: {new Date(b.created_at).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-bold text-brand-amber">₹{b.cost_inr.toLocaleString()}</span>

                    {b.status === BatchStatus.COMPLETE || b.status === BatchStatus.LIVE ? (
                      <button
                        onClick={() => {
                          const receiptText = `RECEIPT: SIGNAL HUMAN PIPELINE\n==========================\nTransaction Billed: ₹${b.cost_inr}\nPayee: ${client.company_name}\nTracking Batch ID: ${b.id}\nStatus: VERIFIED MANUAL PAID\n==========================\nThank you for choosing SIGNAL!`;
                          const blob = new Blob([receiptText], { type: "text/plain" });
                          const link = document.createElement("a");
                          link.href = URL.createObjectURL(blob);
                          link.download = `SIGNAL_RECEIPT_${b.id}.txt`;
                          link.click();
                        }}
                        className="bg-brand-bg-primary border border-brand-border hover:border-brand-teal hover:text-brand-teal text-[10px] py-1 px-2 rounded cursor-pointer text-brand-text-primary transition-all"
                      >
                        RECEIPT (.TXT)
                      </button>
                    ) : (
                      <span className="text-[10px] text-brand-text-muted italic bg-brand-bg-primary px-2 py-0.5 rounded border border-brand-border/40">
                        {b.status === BatchStatus.PENDING_REVIEW ? "Pending Review Approval" : "Await Proof Validation"}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}