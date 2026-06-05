/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import { 
  AlertTriangle, Check, ShieldAlert, XCircle, Users, Activity, 
  Layers, Plus, Trash2, Calendar, FileText, IndianRupee, RotateCcw, 
  Sparkles, CheckSquare, ShieldCheck, Eye, Compass, HelpCircle, ToggleLeft, ToggleRight
} from "lucide-react";
import { 
  getDatabase, saveDatabase, addLog, Batch, BatchStatus, 
  Client, Annotator, ClientPayment, PaymentStatus, AnnotatorPayout, 
  PayoutStatus, HoneypotQuestion, TaskType, BASE_RATES_INR 
} from "../types";

export default function AdminDashboard() {
  const [db, setDb] = useState(getDatabase() || {
    clients: [], batches: [], payments: [], annotators: [],
    responses: [], payouts: [], honeypots: [], logs: []
  });

  const [batches, setBatches] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);

  const [activeTab, setActiveTab] = useState<"batches" | "payments" | "payouts" | "clients" | "annotators" | "honeypot" | "leaderboard">("batches");
  
  // Drills
  const [selectedBatchForReviewId, setSelectedBatchForReviewId] = useState<string | null>(null);
  
  // Forms & Moderations
  const [rejectionReason, setRejectionReason] = useState("");
  const [paymentFailureReason, setPaymentFailureReason] = useState("");

  // Honeypot Form
  const [newHpType, setNewHpType] = useState<TaskType>(TaskType.AI_QUALITY);
  const [newHpQuestion, setNewHpQuestion] = useState("");
  const [newHpCorrect, setNewHpCorrect] = useState("");
  const [newHpDifficulty, setNewHpDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("EASY");

  // Leaderboard states
  const [leaderboardOnline, setLeaderboardOnline] = useState(true);


  const loadAdminData = async () => {
    const { data: b } = await supabase
      .from("batches")
      .select("*, clients(company_name, email)")
      .order("created_at", { ascending: false });
    if (b) setBatches(b);

    const { data: p } = await supabase
      .from("client_payments")
      .select("*")
      .order("submitted_at", { ascending: false });
    if (p) setPayments(p);
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  // --- Supabase: live withdrawal requests ---
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [withdrawalsLoading, setWithdrawalsLoading] = useState(false);

  useEffect(() => { fetchWithdrawals(); }, []);

  const fetchWithdrawals = async () => {
    setWithdrawalsLoading(true);
    const { data, error } = await supabase
      .from("withdrawal_requests")
      .select("*, profiles(operative_name, call_sign)")
      .order("created_at", { ascending: true });
    if (!error && data) setWithdrawals(data);
    setWithdrawalsLoading(false);
  };

  const handleMarkPaid = async (id: string) => {
    const { error } = await supabase
      .from("withdrawal_requests")
      .update({ status: "paid" })
      .eq("id", id);
    if (!error) fetchWithdrawals();
  };

  const handleMarkFailed = async (id: string) => {
    const { error } = await supabase
      .from("withdrawal_requests")
      .update({ status: "failed" })
      .eq("id", id);
    if (!error) fetchWithdrawals();
  };
  // --- end Supabase withdrawal logic ---

  const refreshDb = () => {
    setDb(getDatabase() || {
      clients: [], batches: [], payments: [], annotators: [],
      responses: [], payouts: [], honeypots: [], logs: []
    });
  };

  // Metrics calculation
  const totalClients = db.clients.length;
  const totalAnnotators = db.annotators.length;
  const tasksLiveToday = batches.filter((b: Batch) => b.status === BatchStatus.LIVE).length;
  const totalRevenue = payments.filter((p: ClientPayment) => p.status === PaymentStatus.VERIFIED)
                                    .reduce((acc: number, p: ClientPayment) => acc + p.amount_inr, 0);

  // Alerter limits
  const batchesAwaitingReview = batches.filter((b: Batch) => b.status === BatchStatus.PENDING_REVIEW);
  const paymentsToVerify = payments.filter((p: ClientPayment) => p.status === PaymentStatus.SUBMITTED);
  const payoutsPending = db.payouts.filter((p: AnnotatorPayout) => p.status === PayoutStatus.PENDING);

  // Action: Approve Batch
  const handleApproveBatch = async (batchId: string) => {
    const batch = batches.find((b) => b.id === batchId);
    if (!batch) return;

    await supabase.from("batches").update({
      status: "AWAITING PAYMENT",
      approved_at: new Date().toISOString()
    }).eq("id", batchId);

    await supabase.functions.invoke("send-email", {
      body: {
        to: batch.clients.email,
        subject: "Your SIGNAL batch is approved — complete payment",
        html: `<p>Hi, your batch <b>${batchId}</b> has been approved.
             Please log in and complete payment to go live.</p>
             <p>Pay ₹${batch.cost_inr} via UPI: signal@upi<br/>
             Reference: SIGNAL-${batchId}</p>`
      }
    });

    setSelectedBatchForReviewId(null);
    setRejectionReason("");
    loadAdminData();
  };

  // Action: Reject Batch
  const handleRejectBatch = (batchId: string) => {
    if (!rejectionReason.trim()) return alert("Please specify rejection reasoning");
    const database = getDatabase();
    if (!database) return;

    const bIdx = database.batches.findIndex((b: Batch) => b.id === batchId);
    if (bIdx !== -1) {
      database.batches[bIdx].status = BatchStatus.REJECTED;
      database.batches[bIdx].rejection_reason = rejectionReason;
      saveDatabase(database);
      addLog("BATCH_REJECTED", "BATCH", batchId, `Batch ${batchId} rejected: ${rejectionReason}`);
    }
    setSelectedBatchForReviewId(null);
    setRejectionReason("");
    refreshDb();
  };

  // Action: Verify receipt check and transition Batch to LIVE
  const handleVerifyPayment = async (paymentId: string) => {
    const payment = payments.find((p: ClientPayment) => p.id === paymentId);
    if (!payment) return;

    await supabase.from("client_payments").update({
      status: "VERIFIED",
      verified_at: new Date().toISOString()
    }).eq("id", paymentId);

    await supabase.from("batches").update({
      status: "LIVE",
      paid_at: new Date().toISOString()
    }).eq("id", payment.batch_id);

    loadAdminData();
  };

  // Action: Reject receipt
  const handleRejectPayment = (paymentId: string) => {
    const database = getDatabase();
    if (!database) return;

    const pIdx = database.payments.findIndex((p: ClientPayment) => p.id === paymentId);
    if (pIdx !== -1) {
      database.payments[pIdx].status = PaymentStatus.FAILED;
      
      const bId = database.payments[pIdx].batch_id;
      const bIdx = database.batches.findIndex((b: Batch) => b.id === bId);
      if (bIdx !== -1) {
        database.batches[bIdx].status = BatchStatus.AWAITING_PAYMENT;
      }

      saveDatabase(database);
      addLog("PAYMENT_FAILED", "PAYMENT", paymentId, `Manual check failed for Payment ID ${paymentId}. Request reverted back to Awaiting.`);
    }
    refreshDb();
  };

  // Action: Payout completed (Manually processed via UPI)
  const handleProcessPayout = (payoutId: string) => {
    const database = getDatabase();
    if (!database) return;

    const payIdx = database.payouts.findIndex((p: AnnotatorPayout) => p.id === payoutId);
    if (payIdx !== -1) {
      const annotatorId = database.payouts[payIdx].annotator_id;
      database.payouts[payIdx].status = PayoutStatus.SENT;
      database.payouts[payIdx].sent_at = new Date().toISOString();

      // Reset annotator token balance to 0 as request completes
      const annIdx = database.annotators.findIndex((a: Annotator) => a.id === annotatorId);
      if (annIdx !== -1) {
        database.annotators[annIdx].total_tokens = 0;
      }

      saveDatabase(database);
      addLog("PAYOUT_PROCESSED", "PAYOUT", payoutId, `UPI cashout ${payoutId} approved & processed manually.`);
    }
    refreshDb();
  };

  // Action: Payout failed
  const handleFailPayout = (payoutId: string, reason: string) => {
    const database = getDatabase();
    if (!database) return;

    const payIdx = database.payouts.findIndex((p: AnnotatorPayout) => p.id === payoutId);
    if (payIdx !== -1) {
      database.payouts[payIdx].status = PayoutStatus.FAILED;
      database.payouts[payIdx].failure_reason = reason || "UPI validation failure";
      saveDatabase(database);
      addLog("PAYOUT_FAILED", "PAYOUT", payoutId, `UPI cashout ${payoutId} failed: ${reason}`);
    }
    refreshDb();
  };

  // Action: Add Honeypot question
  const handleAddHoneypot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHpQuestion.trim() || !newHpCorrect.trim()) return;

    const database = getDatabase();
    if (!database) return;

    const newHp: HoneypotQuestion = {
      id: `hp-${Date.now().toString().slice(-4)}`,
      task_type: newHpType,
      question_json: { questionText: newHpQuestion },
      correct_answer: newHpCorrect,
      difficulty: newHpDifficulty,
      times_used: 0,
      pass_rate: 100,
      is_active: true
    };

    database.honeypots.push(newHp);
    saveDatabase(database);
    addLog("HONEYPOT_ADDED", "HONEYPOT", newHp.id, `Created new ${newHpType} honeypot verification item.`);
    
    setNewHpQuestion("");
    setNewHpCorrect("");
    refreshDb();
  };

  // Action: Toggle client trust status
  const handleToggleClientReview = (clientId: string) => {
    const database = getDatabase();
    if (!database) return;

    const cIdx = database.clients.findIndex((c: Client) => c.id === clientId);
    if (cIdx !== -1) {
      database.clients[cIdx].is_trusted = !database.clients[cIdx].is_trusted;
      saveDatabase(database);
      addLog("CLIENT_MODIFIED", "CLIENT", clientId, `Triggered client trust parameter level updates.`);
    }
    refreshDb();
  };

  // Reset Leaderboard
  const handleResetLeaderboard = () => {
    if (confirm("Reset current monthly scores? All active statistics will cycle back to default tiers.")) {
      const database = getDatabase();
      if (database) {
        database.annotators.forEach((ann: Annotator) => {
          ann.total_tokens = 100;
          ann.tasks_done = 5;
        });
        saveDatabase(database);
        addLog("LEADERBOARD_RESET", "SYSTEM", "leaderboard", "Leaderboard stats reset for the new active month cycle.");
      }
      refreshDb();
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER BANNER CARDS */}
      <div className="border-b border-brand-border pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs text-brand-amber font-mono tracking-widest block uppercase">FOUNDER SECURE ADMIN HUB</span>
          <h2 className="text-xl font-display font-bold text-brand-text-primary mt-1">
            Control Center Dashboard
          </h2>
          <span className="text-xs text-brand-text-muted font-mono block">Single point of moderation controls</span>
        </div>
      </div>

      {/* CONDITIONAL ALERT STRIPS */}
      {(batchesAwaitingReview.length > 0 || paymentsToVerify.length > 0 || payoutsPending.length > 0) && (
        <div className="border border-brand-amber/30 bg-brand-amber/5 rounded p-3 text-xs font-mono flex flex-wrap gap-4 items-center justify-between">
          <div className="flex items-center gap-2 text-brand-amber font-semibold">
            <AlertTriangle size={15} />
            <span>PENDING ATTENTION DETECTED:</span>
          </div>
          <div className="flex flex-wrap gap-3">
            {batchesAwaitingReview.length > 0 && (
              <span className="bg-brand-bg-elevated px-2 py-1 rounded border border-brand-border text-brand-text-primary">
                ➔ {batchesAwaitingReview.length} Batches needing Review
              </span>
            )}
            {paymentsToVerify.length > 0 && (
              <span className="bg-brand-bg-elevated px-2 py-1 rounded border border-brand-border text-orange-400">
                ➔ {paymentsToVerify.length} Payments to Verify
              </span>
            )}
            {payoutsPending.length > 0 && (
              <span className="bg-brand-bg-elevated px-2 py-1 rounded border border-brand-border text-brand-teal">
                ➔ {payoutsPending.length} Payouts Queued
              </span>
            )}
          </div>
        </div>
      )}

      {/* METRIC CARD GRID */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-brand-bg-surface border border-brand-border p-4 rounded-lg flex flex-col justify-between">
          <span className="text-[10px] uppercase text-brand-text-muted font-mono">Total client companies</span>
          <span className="text-2xl font-display font-bold text-brand-text-primary mt-2">{totalClients} Accs</span>
        </div>
        <div className="bg-brand-bg-surface border border-brand-border p-4 rounded-lg flex flex-col justify-between">
          <span className="text-[10px] uppercase text-brand-text-muted font-mono font-bold text-brand-amber">★ Network Annotators</span>
          <span className="text-2xl font-display font-semibold text-brand-amber mt-2">{totalAnnotators} Spoken</span>
        </div>
        <div className="bg-brand-bg-surface border border-brand-border p-4 rounded-lg flex flex-col justify-between">
          <span className="text-[10px] uppercase text-brand-text-muted font-mono">Live pipelines in use</span>
          <span className="text-2xl font-display font-medium text-brand-teal mt-2">{tasksLiveToday} active</span>
        </div>
        <div className="bg-brand-bg-surface border border-brand-border p-4 rounded-lg flex flex-col justify-between bg-gradient-to-br from-brand-bg-surface to-brand-green/5">
          <span className="text-[10px] uppercase text-brand-text-muted font-mono font-bold text-brand-green">Total Verified Revenue</span>
          <span className="text-2xl font-display font-bold text-brand-green mt-2">₹{totalRevenue.toLocaleString()}</span>
        </div>
      </div>

      {/* ACTIVITY FEED & MAIN CONTROL BOARD RENDER */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Main Content Sections Left 75% */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Section Navigation tabs */}
          <div className="flex border-b border-brand-border overflow-x-auto gap-2 font-mono text-xs">
            {[
              { id: "batches", label: `Review Batch (${batchesAwaitingReview.length})` },
              { id: "payments", label: `Verify Paid (${paymentsToVerify.length})` },
              { id: "payouts", label: `Process Cashout (${payoutsPending.length})` },
              { id: "clients", label: "Clients" },
              { id: "annotators", label: "Annotators list" },
              { id: "honeypot", label: "Question Bank" },
              { id: "leaderboard", label: "Leaderboard settings" }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setSelectedBatchForReviewId(null);
                }}
                className={`pb-2 px-3 whitespace-nowrap cursor-pointer uppercase transition-all font-medium ${
                  activeTab === tab.id
                    ? "border-b-2 border-brand-amber text-brand-amber font-semibold"
                    : "text-brand-text-muted hover:text-brand-text-primary"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: BATCHES REVIEW */}
          {activeTab === "batches" && (
            <div className="space-y-4">
              {/* Batch review summary list */}
              {!selectedBatchForReviewId ? (
                <div className="bg-brand-bg-surface border border-brand-border rounded-lg overflow-hidden">
                  <div className="p-3 bg-brand-bg-elevated/40 border-b border-brand-border">
                    <span className="text-[10px] font-mono font-bold text-brand-text-muted uppercase">CLIENT TASK BATCH INSTRUCTIONS BLOCK</span>
                  </div>
                  {batches.length === 0 ? (
                    <p className="p-8 text-center text-xs text-brand-text-muted font-mono">No entries logged.</p>
                  ) : (
                    <div className="divide-y divide-brand-border">
                      {batches.map((b: Batch) => (
                        <div key={b.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between text-xs font-mono gap-3 hover:bg-brand-bg-elevated/10">
                          <div>
                            <p className="font-bold text-brand-text-primary">{b.id} · {b.task_type}</p>
                            <span className="text-[11px] text-brand-text-muted">Size: {b.panel_size} / Cost: <strong className="text-brand-amber">₹{b.cost_inr.toLocaleString()}</strong></span>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${
                              b.status === BatchStatus.PENDING_REVIEW ? "bg-brand-amber/10 border-brand-amber/35 text-brand-amber" : "bg-brand-border text-brand-text-muted"
                            }`}>{b.status}</span>

                            {b.status === BatchStatus.PENDING_REVIEW && (
                              <button
                                onClick={() => {
                                  setSelectedBatchForReviewId(b.id);
                                  setRejectionReason("");
                                }}
                                className="bg-brand-amber text-brand-bg-primary font-bold px-3 py-1 rounded text-[10px] cursor-pointer"
                              >
                                REVIEW BATCH →
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                /* Core founder moderation screen */
                (() => {
                  const rBatch = batches.find((b: Batch) => b.id === selectedBatchForReviewId);
                  if (!rBatch) return null;
                  const owner = (rBatch as any).clients || db.clients.find((c: Client) => c.id === rBatch.client_id) || { company_name: "Unknown", email: "none" };
                  return (
                    <div className="border border-brand-amber/30 rounded-xl bg-brand-bg-surface overflow-hidden p-5 space-y-6">
                      <div className="flex justify-between items-center border-b border-brand-border pb-3">
                        <h3 className="font-display font-medium text-brand-text-primary text-sm uppercase">
                          🕵 MODULE AUDITING BATCH: {rBatch.id}
                        </h3>
                        <button onClick={() => setSelectedBatchForReviewId(null)} className="text-xs font-mono text-brand-text-muted hover:text-brand-text-primary px-2 py-1 rounded bg-brand-bg-elevated border border-brand-border cursor-pointer">
                          ✖ CLOSE REVIEW
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                        {/* Left client parameters info */}
                        <div className="md:col-span-5 space-y-4 font-mono text-xs">
                          <div className="bg-brand-bg-primary p-3 rounded border border-brand-border space-y-2">
                            <span className="text-brand-text-muted uppercase text-[10px]">CLIENT SPECS:</span>
                            <div>
                              <p className="font-bold text-brand-text-primary">{owner.company_name}</p>
                              <p className="text-brand-text-muted text-[11px]">{owner.email}</p>
                            </div>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-bg-elevated border border-brand-border text-brand-amber">
                              {owner.is_trusted ? "✓ Trusted account verified" : "⚠ Standard checking pending"}
                            </span>
                          </div>

                          <div className="bg-brand-bg-primary p-3 rounded border border-brand-border space-y-1.5">
                            <span className="text-brand-text-muted uppercase text-[10px]">PANEL DEMOGRAPHICS REQUESTED:</span>
                            <p>Guild Target: <strong className="text-brand-teal">{rBatch.filters_json.guild}</strong></p>
                            <p>Ages: <strong className="text-brand-teal">{rBatch.filters_json.age_bracket.join(", ") || "ANY"}</strong></p>
                            <p>Verification Cap: <strong className="text-brand-purple">{rBatch.filters_json.rank_tier}</strong></p>
                          </div>
                        </div>

                        {/* Center block inputs review */}
                        <div className="md:col-span-7 bg-brand-bg-primary border border-brand-border rounded p-4 space-y-3 font-mono text-xs">
                          <span className="text-brand-text-muted uppercase text-[10px] block border-b border-brand-border pb-1">LLM dataset parameters preview:</span>
                          <div className="space-y-2 pt-1 font-sans text-xs max-h-56 overflow-y-auto">
                            {rBatch.content_json.prompt && (
                              <p className="p-2.5 bg-brand-bg-elevated rounded border border-brand-border">
                                <strong className="font-mono text-[10px] text-brand-amber block">Task Prompt:</strong> {rBatch.content_json.prompt}
                              </p>
                            )}
                            {rBatch.content_json.optionA && (
                              <p className="p-2 bg-brand-bg-elevated/40 rounded border border-brand-border font-mono text-[11px] break-words">
                                <strong className="text-brand-green text-[10px] block">A Output Option:</strong> {rBatch.content_json.optionA}
                              </p>
                            )}
                            {rBatch.content_json.optionB && (
                              <p className="p-2 bg-brand-bg-elevated/40 rounded border border-brand-border font-mono text-[11px] break-words">
                                <strong className="text-brand-green text-[10px] block">B Output Option:</strong> {rBatch.content_json.optionB}
                              </p>
                            )}
                            {rBatch.content_json.sentences && (
                              <p className="p-2 bg-brand-bg-elevated/40 rounded border border-brand-border font-mono block whitespace-pre">
                                <strong className="text-brand-teal text-[10px] block">Regional Sentences spoken:</strong> {rBatch.content_json.sentences}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Manual moderation Checklist & decision */}
                      <div className="border-t border-brand-border pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3 bg-brand-bg-elevated/40 rounded border border-brand-border font-mono text-[11px] space-y-1.5 text-brand-text-muted">
                          <p className="font-bold text-brand-text-primary text-xs uppercase mb-1 flex items-center gap-1">
                            <CheckSquare size={13} className="text-brand-amber" /> manual verification Checklist
                          </p>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input type="checkbox" defaultChecked className="accent-brand-amber" />
                            <span>Contained content safe, compliance clear of political logs</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input type="checkbox" defaultChecked className="accent-brand-amber" />
                            <span>Form controls fit specified prompt rules schema</span>
                          </label>
                        </div>

                        {/* Decisions form layout */}
                        <div className="space-y-4 font-mono text-xs">
                          <label className="text-xs text-brand-text-muted uppercase block font-semibold">Moderation Action:</label>
                          <div className="flex gap-2">
                            <button
                              id="btn-admin-approve"
                              onClick={() => handleApproveBatch(rBatch.id)}
                              className="bg-brand-green hover:bg-brand-green/95 text-brand-bg-primary font-bold px-4 py-2 rounded cursor-pointer"
                            >
                              APPROVE AND SET TO BILLING
                            </button>
                            <span className="text-brand-text-muted self-center">OR</span>
                          </div>

                          <div className="space-y-1.5">
                            <input
                              type="text"
                              value={rejectionReason}
                              onChange={(e) => setRejectionReason(e.target.value)}
                              placeholder="Write rejection details commentary here..."
                              className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 text-xs text-brand-text-primary focus:border-brand-red focus:outline-none"
                            />
                            <button
                              id="btn-admin-reject"
                              onClick={() => handleRejectBatch(rBatch.id)}
                              className="bg-brand-red text-white font-bold px-4 py-1.5 rounded text-[11px] cursor-pointer"
                            >
                              REJECT ACTION & RETURN SCREEN
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          )}

          {/* TAB 2: CLIENT PAYMENTS APPROVAL (UPI Reference Upload Checks) */}
          {activeTab === "payments" && (
            <div className="space-y-4 font-mono text-xs">
              <div className="bg-brand-bg-surface border border-brand-border rounded-lg overflow-hidden">
                <div className="p-3 bg-brand-bg-elevated/40 border-b border-brand-border">
                  <span className="text-[10px] uppercase font-bold text-brand-text-muted">CLIENT MANUAL WIRE TRANSFER APPROVAL PANEL</span>
                </div>

                {paymentsToVerify.length === 0 ? (
                  <p className="p-8 text-center text-brand-text-muted italic">No clients submitted transfer captures awaiting moderation.</p>
                ) : (
                  <div className="divide-y divide-brand-border">
                    {paymentsToVerify.map((pay: ClientPayment) => {
                      const clientOwner = db.clients.find((c: Client) => c.id === pay.client_id) || { company_name: "Unknown" };
                      return (
                        <div key={pay.id} className="p-4 space-y-4">
                          <div className="flex flex-col sm:flex-row justify-between sm:items-center text-xs gap-2">
                            <div>
                              <p className="font-bold text-brand-text-primary">Payment ID: {pay.id} · Ref Code: SIGNAL-{pay.batch_id}</p>
                              <span className="text-[11px] text-brand-text-muted block">Billed value due: <b className="text-brand-amber">₹{pay.amount_inr?.toLocaleString()}</b> from {clientOwner.company_name}</span>
                            </div>

                            <div className="flex gap-2">
                              <button
                                onClick={() => handleVerifyPayment(pay.id)}
                                className="bg-brand-green hover:bg-brand-green/90 text-brand-bg-primary font-bold px-3 py-1.5 rounded cursor-pointer"
                              >
                                MARK PAID (LAUNCH BATCH)
                              </button>
                              <button
                                onClick={() => handleRejectPayment(pay.id)}
                                className="bg-brand-bg-elevated hover:bg-brand-red border border-brand-border hover:border-brand-red hover:text-white px-2 py-1.5 rounded cursor-pointer"
                              >
                                REJECT (PROOF MALFORMED)
                              </button>
                            </div>
                          </div>

                          <div className="bg-brand-bg-primary p-3 rounded border border-brand-border space-y-2">
                            <span className="text-[10px] text-brand-text-muted block font-semibold uppercase">Client-Uploaded Payment Screenshot / proof URL reference:</span>
                            <div className="flex items-center gap-3">
                              <span className="text-[11px] text-brand-amber font-mono break-all font-semibold italic">{pay.proof_url}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: ANNOTATOR PAYOUTS QUEUE — live from Supabase */}
          {activeTab === "payouts" && (
            <div className="space-y-4 font-mono text-xs">
              <div className="bg-brand-bg-surface border border-brand-border rounded-lg overflow-hidden">
                <div className="p-3 bg-brand-bg-elevated/40 border-b border-brand-border flex items-center justify-between">
                  <span className="text-[10px] font-bold text-brand-text-muted uppercase">ANNOTATOR WITHDRAWAL REQUESTS — LIVE (FIFO)</span>
                  <button onClick={fetchWithdrawals} className="text-[10px] text-brand-amber font-semibold hover:underline cursor-pointer">↻ Refresh</button>
                </div>

                {withdrawalsLoading ? (
                  <p className="p-8 text-center text-brand-text-muted italic">Loading...</p>
                ) : withdrawals.filter(w => w.status === "pending").length === 0 ? (
                  <p className="p-8 text-center text-brand-text-muted italic">No pending withdrawal requests.</p>
                ) : (
                  <div className="divide-y divide-brand-border">
                    {withdrawals.filter(w => w.status === "pending").map((req: any) => (
                      <div key={req.id} className="p-4 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <div>
                            <p className="font-bold text-brand-text-primary">
                              @{req.profiles?.call_sign || req.profiles?.operative_name || "unknown"}
                            </p>
                            <span className="text-brand-text-muted">
                              Cash required: <b className="text-brand-amber">₹{req.rupees}</b> ({req.tokens} SGN tokens)
                            </span>
                            <p className="text-brand-text-muted mt-0.5">
                              Requested: {req.created_at ? new Date(req.created_at).toLocaleString("en-IN") : "—"}
                            </p>
                          </div>

                          <div className="flex gap-2">
                            <button
                              onClick={() => handleMarkPaid(req.id)}
                              className="bg-brand-teal text-brand-bg-primary font-bold px-3 py-1.5 rounded text-[11px] hover:bg-brand-teal/90 cursor-pointer"
                            >
                              ✓ MARK PAID
                            </button>
                            <button
                              onClick={() => handleMarkFailed(req.id)}
                              className="bg-brand-bg-elevated hover:bg-brand-red hover:text-white border border-brand-border hover:border-brand-red px-2.5 py-1.5 rounded text-[11px] cursor-pointer"
                            >
                              ✗ FAIL
                            </button>
                          </div>
                        </div>

                        <div className="bg-brand-bg-primary border border-brand-border/40 p-3 rounded space-y-1">
                          <p className="text-[11px] text-brand-text-muted">UPI DETAILS:</p>
                          <p className="text-xs text-brand-text-primary">UPI ID: <strong className="select-all font-bold text-brand-teal">{req.upi_id}</strong></p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Past requests — paid/failed */}
              {withdrawals.filter(w => w.status !== "pending").length > 0 && (
                <div className="bg-brand-bg-surface border border-brand-border rounded-lg overflow-hidden">
                  <div className="p-3 bg-brand-bg-elevated/40 border-b border-brand-border">
                    <span className="text-[10px] font-bold text-brand-text-muted uppercase">COMPLETED REQUESTS</span>
                  </div>
                  <div className="divide-y divide-brand-border">
                    {withdrawals.filter(w => w.status !== "pending").map((req: any) => (
                      <div key={req.id} className="p-3 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-brand-text-primary">@{req.profiles?.call_sign || "unknown"}</span>
                          <span className="text-brand-text-muted ml-2">₹{req.rupees} · {req.upi_id}</span>
                        </div>
                        <span className={req.status === "paid" ? "text-brand-teal font-bold" : "text-brand-red font-bold"}>
                          {req.status === "paid" ? "✓ PAID" : "✗ FAILED"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: CLIENT ACCOUNT LIST MODERATION */}
          {activeTab === "clients" && (
            <div className="bg-brand-bg-surface border border-brand-border rounded-lg overflow-hidden font-mono text-xs">
              <table className="w-full text-left">
                <thead className="bg-brand-bg-elevated/40 border-b border-brand-border uppercase text-[10px] text-brand-text-muted">
                  <tr>
                    <th className="p-3">Company</th>
                    <th className="p-3">Contact</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Trust State</th>
                    <th className="p-3 text-right">Moderations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {db.clients.map((c: Client) => (
                    <tr key={c.id} className="hover:bg-brand-bg-elevated/10">
                      <td className="p-3 font-semibold text-brand-text-primary">{c.company_name}</td>
                      <td className="p-3 text-brand-text-muted">{c.contact_name}</td>
                      <td className="p-3 text-brand-text-muted">{c.email}</td>
                      <td className="p-3">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-green/10 text-brand-green border border-brand-green/30">ACTIVE</span>
                      </td>
                      <td className="p-3">
                        <span className={`text-[10px] border px-1.5 py-0.5 rounded ${
                          c.is_trusted ? "bg-brand-green/10 border-brand-green/30 text-brand-green" : "bg-brand-amber/10 border-brand-amber/30 text-brand-amber"
                        }`}>{c.is_trusted ? "Trusted Account" : "First-time Review"}</span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => handleToggleClientReview(c.id)}
                          className="bg-brand-bg-elevated hover:bg-brand-border text-brand-text-primary px-2 py-1 rounded text-[11px] cursor-pointer"
                        >
                          {c.is_trusted ? "REVOKE TRUST" : "PROMOTE TRUST"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 5: ANNOTATORS MODERATIONS */}
          {activeTab === "annotators" && (
            <div className="bg-brand-bg-surface border border-brand-border rounded-lg overflow-hidden font-mono text-[11px]">
              <table className="w-full text-left">
                <thead className="bg-brand-bg-elevated/40 border-b border-brand-border uppercase text-[10px] text-brand-text-muted">
                  <tr>
                    <th className="p-3">Alias</th>
                    <th className="p-3">Guild</th>
                    <th className="p-3">Rank Tier</th>
                    <th className="p-3">Accuracy</th>
                    <th className="p-3">Worked</th>
                    <th className="p-3 text-right">State / Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border text-brand-text-muted">
                  {db.annotators.map((a: Annotator) => (
                    <tr key={a.id} className="hover:bg-brand-bg-elevated/10">
                      <td className="p-3 font-semibold text-brand-text-primary">@{a.alias}</td>
                      <td className="p-3">{a.guild}</td>
                      <td className="p-3">{a.rank}</td>
                      <td className="p-3 font-semibold text-brand-green">{a.accuracy_score}%</td>
                      <td className="p-3 text-brand-text-primary">{a.tasks_done} checks</td>
                      <td className="p-3 text-right">
                        <span className={`text-[9px] px-1 py-0.5 rounded border ${
                          a.status === "ACTIVE" ? "bg-brand-green/10 border-brand-green/30 text-brand-green" : "bg-brand-red/10 border-brand-red/30 text-brand-red"
                        }`}>{a.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 6: HONEYPOT BANK REGISTER */}
          {activeTab === "honeypot" && (
            <div className="space-y-6">
              {/* Question creator Form */}
              <form onSubmit={handleAddHoneypot} className="bg-brand-bg-surface border border-brand-border p-5 rounded-lg space-y-4 font-mono text-xs">
                <h4 className="text-xs font-bold text-brand-amber uppercase tracking-wider flex items-center gap-1">
                  <Plus size={14} /> REGISTER NEW HONEYPOT CHALLENGE QUESTION
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-brand-text-muted block">Task Target Category Type:</label>
                    <select
                      value={newHpType}
                      onChange={(e) => setNewHpType(e.target.value as any)}
                      className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 focus:border-brand-amber focus:outline-none"
                    >
                      {Object.values(TaskType).map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] text-brand-text-muted block">Target Difficulty Scale:</label>
                    <div className="flex gap-1">
                      {["EASY", "MEDIUM", "HARD"].map((diff) => (
                        <button
                          type="button"
                          key={diff}
                          onClick={() => setNewHpDifficulty(diff as any)}
                          className={`flex-1 p-2 border rounded font-mono text-[9px] cursor-pointer transition-all ${
                            newHpDifficulty === diff ? "bg-brand-amber/15 border-brand-amber text-brand-amber font-semibold" : "bg-brand-bg-primary border-brand-border text-brand-text-muted"
                          }`}
                        >
                          {diff}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] text-brand-text-muted block">Calibration Correct Answer Key:</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Option B"
                      value={newHpCorrect}
                      onChange={(e) => setNewHpCorrect(e.target.value)}
                      className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 focus:border-brand-amber text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] text-brand-text-muted block">Challenge Text prompt and option list content:</label>
                  <textarea
                    required
                    placeholder="e.g. Prompt: which of these is the correct python variable assignment? Option A: x=Option(5), Option B: x=5"
                    value={newHpQuestion}
                    onChange={(e) => setNewHpQuestion(e.target.value)}
                    className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 focus:border-brand-amber text-xs text-brand-text-primary"
                    rows={2}
                  />
                </div>

                <button
                  type="submit"
                  className="bg-brand-amber hover:bg-brand-amber/90 text-brand-bg-primary font-bold py-2 px-4 rounded text-xs cursor-pointer inline-flex items-center gap-1"
                >
                  <ShieldCheck size={13} /> ADD NEW HONEYPOT CHALLENGE
                </button>
              </form>

              {/* Honeypots Table listing */}
              <div className="bg-brand-bg-surface border border-brand-border rounded-lg overflow-hidden font-mono text-xs">
                <table className="w-full text-left">
                  <thead className="bg-brand-bg-elevated/40 border-b border-brand-border uppercase text-[10px] text-brand-text-muted">
                    <tr>
                      <th className="p-3">Challenge ID</th>
                      <th className="p-3">Task category style</th>
                      <th className="p-3">Answers Details</th>
                      <th className="p-3">Difficulty</th>
                      <th className="p-3">Audits Pass Ratios</th>
                      <th className="p-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {db.honeypots.map((hp: HoneypotQuestion) => (
                      <tr key={hp.id} className="hover:bg-brand-bg-elevated/10">
                        <td className="p-3 font-semibold text-brand-text-primary">{hp.id}</td>
                        <td className="p-3 text-brand-text-muted">{hp.task_type}</td>
                        <td className="p-3 truncate max-w-xs block text-brand-text-primary" title={hp.question_json?.questionText}>
                          {hp.question_json?.questionText || "Honeypot question prompt lines"}
                        </td>
                        <td className="p-3">
                          <span className={`text-[10px] font-bold ${
                            hp.difficulty === "HARD" ? "text-brand-red" : hp.difficulty === "MEDIUM" ? "text-orange-400" : "text-brand-green"
                          }`}>{hp.difficulty}</span>
                        </td>
                        <td className="p-3 font-semibold text-brand-teal">{hp.pass_rate}% pass</td>
                        <td className="p-3 text-right">
                          <span className="text-brand-green text-[10px] uppercase">ACTIVE BANK</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 7: LEADERBOARD VISIBILITY TOGGLES */}
          {activeTab === "leaderboard" && (
            <div className="bg-brand-bg-surface border border-brand-border rounded-lg p-5 font-mono text-xs space-y-6">
              <div className="space-y-2 border-b border-brand-border pb-4">
                <h3 className="font-display font-bold text-sm text-brand-text-primary uppercase flex items-center gap-1">
                  <Compass size={14} className="text-brand-amber" /> PUBLIC LEADERBOARD ALGORITHM SWITCH
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="space-y-2">
                  <span className="text-[11px] text-brand-text-muted uppercase block font-bold">Visibility Toggle controls:</span>
                  <p className="text-xs text-brand-text-muted leading-relaxed">
                    By making the leaderboard public, annotators globally are highly motivated to view ranking scores and tokens payout rates on signal.com layout pages.
                  </p>
                  
                  <div className="flex items-center gap-3 pt-3">
                    <button
                      onClick={() => setLeaderboardOnline(!leaderboardOnline)}
                      className="cursor-pointer"
                    >
                      {leaderboardOnline ? (
                        <span className="flex items-center gap-1.5 text-xs text-brand-green font-bold">
                          <ToggleRight size={38} className="text-brand-green" /> LEADERBOARD STATE STATUS: ONLINE
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-xs text-brand-text-muted font-bold">
                          <ToggleLeft size={38} /> LEADERBOARD STATE STATUS: HIDDEN
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                <div className="bg-brand-bg-primary p-4 rounded border border-brand-border space-y-3">
                  <h4 className="text-[11px] font-bold text-brand-red uppercase">destructive actions area</h4>
                  <p className="text-[11px] text-brand-text-muted">Reset all active monthly balances to default tiers and rewards counters for a new recruitment month.</p>
                  <button
                    onClick={handleResetLeaderboard}
                    className="bg-brand-red/10 hover:bg-brand-red text-brand-red hover:text-white border border-brand-red/30 px-3 py-1.5 rounded text-[11px] font-bold transition-all cursor-pointer"
                  >
                    RESET MONTHLY LEADERBOARD SCORES
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Right Admin Activity Log Columns (Real Data reversed feed) 25% */}
        <div className="lg:col-span-4 bg-brand-bg-surface border border-brand-border rounded-lg p-4 space-y-4 max-h-[750px] overflow-y-auto">
          <h4 className="text-xs font-mono font-bold text-brand-text-primary uppercase tracking-widest border-b border-brand-border pb-2 flex items-center gap-1.5">
            <Activity className="text-brand-teal" size={13} /> TRUTH PIPELINE ACTIVITY FEEDLogs
          </h4>

          <div className="space-y-4 select-none">
            {db.logs.map((log: any) => (
              <div key={log.id} className="text-xs font-mono space-y-1 border-l border-brand-border/80 pl-2.5">
                <div className="flex justify-between text-[10px] text-brand-text-muted">
                  <span className="text-[9px] bg-brand-bg-elevated px-1 text-brand-teal uppercase rounded">
                    {log.action}
                  </span>
                  <span>{new Date(log.created_at).toLocaleTimeString()}</span>
                </div>
                <p className="text-brand-text-primary text-[11px] font-sans leading-relaxed">
                  {log.notes}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper sorted payout list FIFO
function payoutsToVerify(db: any) {
  return [...db.payouts]
    .filter((p: AnnotatorPayout) => p.status === PayoutStatus.PENDING)
    .sort((a, b) => new Date(a.requested_at).getTime() - new Date(b.requested_at).getTime());
}