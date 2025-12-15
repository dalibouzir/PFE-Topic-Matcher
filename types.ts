export interface AnalyzeForm {
  fullName: string;
  phone: string;
  email: string;
  portfolio: string;
  linkedin?: string;
}

export interface TopicResult {
  rank: number;
  title: string;
  track?: string | null;
  duration?: string | null;
  location?: string | null;
  score: number;
  whyFit: string[];
  risks: string[];
  pitchAngle: string;
}

export interface AnalyzeResponsePayload {
  recipientEmail: string | null;
  top3: TopicResult[];
  email: {
    subject: string;
    body: string;
  };
}

export interface ApiErrorPayload {
  message: string;
  details?: string;
}

export interface PrefillResponse {
  fullName?: string | null;
  phone?: string | null;
  email?: string | null;
  portfolio?: string | null;
  linkedin?: string | null;
}
