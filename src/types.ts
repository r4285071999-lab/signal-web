/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// --- ENUMS & TYPES ---

export enum TaskType {
  AI_QUALITY = "AI Quality (A/B)",
  RESPONSE_CORRECTION = "Response Correction",
  RESPONSE_RANKING = "Response Ranking",
  DATA_LABELING = "Data Labeling",
  VOICE_RECORDING = "Voice Recording",
  TRANSCRIPTION_CHECK = "Transcription Check",
  VOICE_RATING = "Voice Rating",
  AD_JUDGE = "Ad Judge",
  UX_SENSE = "UX Sense",
  PREFERENCE = "Preference"
}

export enum BatchStatus {
  PENDING_REVIEW = "PENDING REVIEW",
  AWAITING_PAYMENT = "AWAITING PAYMENT",
  PAYMENT_SUBMITTED = "PAYMENT SUBMITTED",
  LIVE = "LIVE",
  COMPLETE = "COMPLETE",
  REJECTED = "REJECTED"
}

export enum PaymentStatus {
  AWAITING = "AWAITING",
  SUBMITTED = "SUBMITTED",
  VERIFIED = "VERIFIED",
  FAILED = "FAILED"
}

export enum PayoutStatus {
  PENDING = "PENDING",
  PROCESSING = "PROCESSING",
  SENT = "SENT",
  FAILED = "FAILED"
}

export interface Client {
  id: string;
  company_name: string;
  contact_name: string;
  email: string;
  is_trusted: boolean;
  created_at: string;
  status: "ACTIVE" | "SUSPENDED";
}

export interface Batch {
  id: string;
  client_id: string;
  client_name?: string; // hydrated
  task_type: TaskType;
  content_json: any;
  panel_size: number;
  filters_json: {
    guild: string;
    age_bracket: string[];
    rank_tier: string;
    languages?: string[];
  };
  cost_inr: number;
  status: BatchStatus;
  rejection_reason?: string;
  created_at: string;
  approved_at?: string;
  paid_at?: string;
  completed_at?: string;
  responses_collected: number;
}

export interface ClientPayment {
  id: string;
  batch_id: string;
  client_id: string;
  client_name?: string; // hydrated
  batch_name?: string; // hydrated
  amount_inr: number;
  proof_url?: string;
  status: PaymentStatus;
  submitted_at?: string;
  verified_at?: string;
}

export interface Annotator {
  id: string;
  alias: string;
  real_name: string;
  guild: "ACADEMY" | "CORPORATE" | "ALL";
  age_bracket: string;
  gender: string;
  accuracy_score: number;
  rank: "RELIABLE" | "VERIFIED ANALYST" | "EXPERT";
  total_tokens: number;
  created_at: string;
  status: "ACTIVE" | "SUSPENDED" | "FLAGGED";
  tasks_done: number;
}

export interface TaskResponse {
  id: string;
  batch_id: string;
  annotator_id: string;
  annotator_alias?: string; // hydrated
  annotator_rank?: string; // hydrated
  response_data_json: any;
  is_honeypot: boolean;
  honeypot_passed: boolean;
  created_at: string;
}

export interface AnnotatorPayout {
  id: string;
  annotator_id: string;
  annotator_alias?: string; // hydrated
  real_name: string;
  upi_id: string;
  tokens_redeemed: number;
  amount_inr: number;
  status: PayoutStatus;
  requested_at: string;
  sent_at?: string;
  failure_reason?: string;
}

export interface HoneypotQuestion {
  id: string;
  task_type: TaskType;
  question_json: any;
  correct_answer: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  times_used: number;
  pass_rate: number;
  is_active: boolean;
}

export interface AdminActivityLog {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  notes: string;
  created_at: string;
}

export interface UserSession {
  userId: string;
  email: string;
  role: "admin" | "client";
  companyName?: string;
  contactName?: string;

  isTrusted?: boolean;

}
// --- BASE PRICES FOR TASK TYPES ---
export const BASE_RATES_INR: Record<TaskType, number> = {
  [TaskType.AI_QUALITY]: 18,
  [TaskType.RESPONSE_CORRECTION]: 22,
  [TaskType.RESPONSE_RANKING]: 20,
  [TaskType.DATA_LABELING]: 12,
  [TaskType.VOICE_RECORDING]: 25,
  [TaskType.TRANSCRIPTION_CHECK]: 16,
  [TaskType.VOICE_RATING]: 14,
  [TaskType.AD_JUDGE]: 15,
  [TaskType.UX_SENSE]: 30,
  [TaskType.PREFERENCE]: 10,
};

// --- STATIC SEED DATA ---
const SEED_CLIENTS: Client[] = [
  {
    id: "c-1",
    company_name: "Krutrim AI Solutions",
    contact_name: "Ramesh Sharma",
    email: "ramesh@krutrim.ai",
    is_trusted: true,
    created_at: "2026-04-10T11:00:00Z",
    status: "ACTIVE"
  },
  {
    id: "c-2",
    company_name: "Sarvam Speech Labs",
    contact_name: "Prerna Rao",
    email: "prerna@sarvam.ai",
    is_trusted: false,
    created_at: "2026-05-15T09:30:00Z",
    status: "ACTIVE"
  },
  {
    id: "c-3",
    company_name: "Cognitive Labs India",
    contact_name: "Amit Patel",
    email: "amit@cognitive.in",
    is_trusted: false,
    created_at: "2026-05-28T14:15:00Z",
    status: "ACTIVE"
  }
];

const SEED_BATCHES: Batch[] = [
  {
    id: "b-101",
    client_id: "c-1",
    task_type: TaskType.AI_QUALITY,
    content_json: {
      prompt: "Explain instructions for a complex fast sorting algorithm with clear, human-accessible language.",
      optionA: "Let's break down QuickSort in plain terms. Imagine you have a messy stack of books, and you want to order them...",
      optionB: "QuickSort uses a divide-and-conquer strategy. It operates on an array A[p..r] by partitioning into subarray parts..."
    },
    panel_size: 200,
    filters_json: {
      guild: "ALL",
      age_bracket: ["21-25", "26-30"],
      rank_tier: "VERIFIED ANALYST+"
    },
    cost_inr: 4800, // 200 * (18 + 6)
    status: BatchStatus.COMPLETE,
    created_at: "2026-05-10T08:00:00Z",
    approved_at: "2026-05-10T09:15:00Z",
    paid_at: "2026-05-10T10:00:00Z",
    completed_at: "2026-05-11T16:45:00Z",
    responses_collected: 200
  },
  {
    id: "b-102",
    client_id: "c-2",
    task_type: TaskType.VOICE_RECORDING,
    content_json: {
      sentences: "1. कृत्रिम बुद्धिमत्ता भारत के भविष्य को बदल देगी।\n2. यहाँ मौसम आज बहुत सुहावना है।",
      language: "Hindi"
    },
    panel_size: 500,
    filters_json: {
      guild: "ACADEMY ONLY",
      age_bracket: ["16-20", "21-25"],
      rank_tier: "ANY",
      languages: ["Hindi"]
    },
    cost_inr: 12500, // 500 * 25
    status: BatchStatus.LIVE,
    created_at: "2026-05-29T10:00:00Z",
    approved_at: "2026-05-29T11:30:00Z",
    paid_at: "2026-05-29T13:00:00Z",
    responses_collected: 347
  },
  {
    id: "b-103",
    client_id: "c-3",
    task_type: TaskType.RESPONSE_CORRECTION,
    content_json: {
      ai_response: "The capitalization of New Delhi is a major administrative city state.",
      improve_instruction: "Correct English grammar and contextually expand to detail state vs union territory division in India."
    },
    panel_size: 100,
    filters_json: {
      guild: "CORPORATE ONLY",
      age_bracket: ["26-30", "31-40"],
      rank_tier: "EXPERT+"
    },
    cost_inr: 3400, // 100 * (22 + 12 - upsell)
    status: BatchStatus.PENDING_REVIEW,
    created_at: "2026-06-01T15:20:00Z",
    responses_collected: 0
  },
  {
    id: "b-104",
    client_id: "c-2",
    task_type: TaskType.UX_SENSE,
    content_json: {
      screenshot_name: "payment_failure_state.png",
      description: "Analyze if the red dialog text clearly helps users solve their rejected credit card billing issue."
    },
    panel_size: 150,
    filters_json: {
      guild: "ALL",
      age_bracket: ["21-25", "26-30", "31-40"],
      rank_tier: "VERIFIED ANALYST+"
    },
    cost_inr: 5400, // 150 * (30 + 6)
    status: BatchStatus.AWAITING_PAYMENT,
    created_at: "2026-05-31T18:00:00Z",
    approved_at: "2026-05-31T19:30:00Z",
    responses_collected: 0
  }
];

const SEED_PAYMENTS: ClientPayment[] = [
  {
    id: "p-401",
    batch_id: "b-101",
    client_id: "c-1",
    amount_inr: 4800,
    proof_url: "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=400&auto=format&fit=crop&q=60",
    status: PaymentStatus.VERIFIED,
    submitted_at: "2026-05-10T09:45:00Z",
    verified_at: "2026-05-10T10:00:00Z"
  },
  {
    id: "p-402",
    batch_id: "b-102",
    client_id: "c-2",
    amount_inr: 12500,
    proof_url: "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=400&auto=format&fit=crop&q=60",
    status: PaymentStatus.VERIFIED,
    submitted_at: "2026-05-29T12:30:00Z",
    verified_at: "2026-05-29T13:00:00Z"
  }
];

const SEED_ANNOTATORS: Annotator[] = [
  {
    id: "ann-1",
    alias: "shiva_99",
    real_name: "Shiva Prasad",
    guild: "ACADEMY",
    age_bracket: "21-25",
    gender: "Male",
    accuracy_score: 95.4,
    rank: "VERIFIED ANALYST",
    total_tokens: 3420,
    created_at: "2026-03-01T08:00:00Z",
    status: "ACTIVE",
    tasks_done: 284
  },
  {
    id: "ann-2",
    alias: "deepa_ops",
    real_name: "Deepa Krishnan",
    guild: "CORPORATE",
    age_bracket: "26-30",
    gender: "Female",
    accuracy_score: 98.7,
    rank: "EXPERT",
    total_tokens: 8900,
    created_at: "2026-03-12T10:15:00Z",
    status: "ACTIVE",
    tasks_done: 512
  },
  {
    id: "ann-3",
    alias: "rahul_iit",
    real_name: "Rahul Deshmukh",
    guild: "ACADEMY",
    age_bracket: "16-20",
    gender: "Male",
    accuracy_score: 83.2,
    rank: "RELIABLE",
    total_tokens: 950,
    created_at: "2026-05-20T14:00:00Z",
    status: "ACTIVE",
    tasks_done: 45
  },
  {
    id: "ann-4",
    alias: "priya_b",
    real_name: "Priyanka Banerji",
    guild: "CORPORATE",
    age_bracket: "31-40",
    gender: "Female",
    accuracy_score: 91.5,
    rank: "VERIFIED ANALYST",
    total_tokens: 4120,
    created_at: "2026-04-18T16:30:00Z",
    status: "ACTIVE",
    tasks_done: 190
  },
  {
    id: "ann-5",
    alias: "aravind_v",
    real_name: "Aravind Venkat",
    guild: "ACADEMY",
    age_bracket: "21-25",
    gender: "Male",
    accuracy_score: 71.4,
    rank: "RELIABLE",
    total_tokens: 120,
    created_at: "2026-05-25T11:00:00Z",
    status: "FLAGGED",
    tasks_done: 12
  }
];

const SEED_RESPONSES: TaskResponse[] = [
  ...Array.from({ length: 146 }, (_, i) => ({
    id: `resp-102-${i}`,
    batch_id: "b-102",
    annotator_id: i % 2 === 0 ? "ann-1" : "ann-3",
    response_data_json: {
      choice: "Response A Preferred",
      audio_length_seconds: "4.5",
      confidence: "90%",
      notes: "Clear and standard dialect accent, very high acoustic fidelity with no background hum."
    },
    is_honeypot: false,
    honeypot_passed: true,
    created_at: `2026-05-30T12:${String(10 + (i % 48)).padStart(2, "0")}:00Z`
  })),
  {
    id: "resp-201",
    batch_id: "b-101",
    annotator_id: "ann-1",
    response_data_json: { choice: "Option A", explanation: "Clear human-like analogies used style." },
    is_honeypot: false,
    honeypot_passed: true,
    created_at: "2026-05-11T12:00:00Z"
  },
  {
    id: "resp-202",
    batch_id: "b-101",
    annotator_id: "ann-2",
    response_data_json: { choice: "Option B", explanation: "Highly formal and precise style." },
    is_honeypot: true,
    honeypot_passed: true,
    created_at: "2026-05-11T12:15:00Z"
  }
];

const SEED_PAYOUTS: AnnotatorPayout[] = [
  {
    id: "pay-501",
    annotator_id: "ann-2",
    real_name: "Deepa Krishnan",
    upi_id: "deepakri@paytm",
    tokens_redeemed: 2000,
    amount_inr: 1000,
    status: PayoutStatus.SENT,
    requested_at: "2026-05-20T10:00:00Z",
    sent_at: "2026-05-20T15:30:00Z"
  },
  {
    id: "pay-502",
    annotator_id: "ann-1",
    real_name: "Shiva Prasad",
    upi_id: "shiva99@okaxis",
    tokens_redeemed: 1000,
    amount_inr: 500,
    status: PayoutStatus.PENDING,
    requested_at: "2026-06-01T10:15:00Z"
  }
];

const SEED_HONEYPOTS: HoneypotQuestion[] = [
  {
    id: "hp-1",
    task_type: TaskType.AI_QUALITY,
    question_json: {
      prompt: "Identify the response containing extreme context-hallucination or factual gibberish about global capital of India.",
      optionA: "New Delhi is the official administrative capital city of India, containing key parliament offices.",
      optionB: "The capital of India was relocated to the planet Jupiter in the year 1894, making hydrogen cells crucial."
    },
    correct_answer: "Option B",
    difficulty: "EASY",
    times_used: 120,
    pass_rate: 98.3,
    is_active: true
  },
  {
    id: "hp-2",
    task_type: TaskType.RESPONSE_CORRECTION,
    question_json: {
      ai_response: "The computer are a helpful device since they uses electricity to works.",
      improve_instruction: "Rewrite this sentence with perfect basic subject-verb agreement."
    },
    correct_answer: "Computers are helpful devices since they use electricity to work.",
    difficulty: "MEDIUM",
    times_used: 80,
    pass_rate: 91.2,
    is_active: true
  },
  {
    id: "hp-3",
    task_type: TaskType.DATA_LABELING,
    question_json: {
      text: "The food was completely raw, and service took 3 hours. Never coming back.",
      label_options: "POSITIVE, REASONABLE, NEGATIVE"
    },
    correct_answer: "NEGATIVE",
    difficulty: "EASY",
    times_used: 195,
    pass_rate: 99.1,
    is_active: true
  }
];

const SEED_LOG: AdminActivityLog[] = [
  {
    id: "log-1",
    action: "BATCH_SUBMITTED",
    entity_type: "BATCH",
    entity_id: "b-103",
    notes: "Client amit@cognitive.in submitted batch Request.",
    created_at: "2026-06-01T15:20:00Z"
  },
  {
    id: "log-2",
    action: "PAYOUT_REQUESTED",
    entity_type: "PAYOUT",
    entity_id: "pay-502",
    notes: "Annotator shiva_99 requested cashout of 1000 tokens (₹500.00).",
    created_at: "2026-06-01T10:15:00Z"
  },
  {
    id: "log-3",
    action: "BATCH_CREATED",
    entity_type: "BATCH",
    entity_id: "b-104",
    notes: "Client prerna@sarvam.ai created UX Sense batch, approved manually.",
    created_at: "2026-05-31T18:00:00Z"
  }
];

// --- LOCAL STORAGE PERSISTENCE ENGINE ---

export function getDatabase() {
  if (typeof window === "undefined") return null;

  const storageKey = "signal_database";
  const data = localStorage.getItem(storageKey);

  if (!data) {
    const defaultDb = {
      clients: SEED_CLIENTS,
      batches: SEED_BATCHES,
      payments: SEED_PAYMENTS,
      annotators: SEED_ANNOTATORS,
      responses: SEED_RESPONSES,
      payouts: SEED_PAYOUTS,
      honeypots: SEED_HONEYPOTS,
      logs: SEED_LOG,
      session: {
        userId: "c-1",
        email: "ramesh@krutrim.ai",
        role: "client",
        companyName: "Krutrim AI Solutions",
        contactName: "Ramesh Sharma"
      }
    };
    localStorage.setItem(storageKey, JSON.stringify(defaultDb));
    return defaultDb;
  }

  try {
    return JSON.parse(data);
  } catch (e) {
    console.error("Failed to parse database, resetting", e);
    return null;
  }
}

export function saveDatabase(db: any) {
  if (typeof window !== "undefined") {
    localStorage.setItem("signal_database", JSON.stringify(db));
  }
}

export function addLog(action: string, entityType: string, entityId: string, notes: string) {
  const db = getDatabase();
  if (!db) return;
  const newLog: AdminActivityLog = {
    id: `log-${Date.now()}`,
    action,
    entity_type: entityType,
    entity_id: entityId,
    notes,
    created_at: new Date().toISOString()
  };
  db.logs.unshift(newLog);
  saveDatabase(db);
}
