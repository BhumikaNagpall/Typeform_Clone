import { EndingScreen, QuestionType } from "./form";

export interface UploadedFileRef {
  file_id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  download_url: string;
}

export type AnswerValue =
  | string
  | number
  | boolean
  | string[]
  | UploadedFileRef
  | null;

export interface ResponseAnswerItem {
  id: string;
  question: string | null;
  question_title_snapshot: string;
  question_type_snapshot: QuestionType | string;
  value_text: string;
  value_json: AnswerValue;
}

export interface ResponseListItem {
  id: string;
  form: string;
  is_test: boolean;
  duration_seconds: number;
  device_type: "desktop" | "mobile" | "tablet";
  submitted_at: string;
  answers_preview: Record<string, string>;
  answers: ResponseAnswerItem[];
}

export interface ResponseDetail extends ResponseListItem {
  ending: EndingScreen | null;
  metadata: {
    user_agent?: string;
    visited_question_ids?: string[];
  };
}

export interface PerformanceMetrics {
  views: number;
  starts: number;
  submissions: number;
  test_submissions: number;
  completion_rate: number;
  avg_duration_seconds: number;
}

export interface QuestionFunnelItem {
  question_id: string;
  order: number;
  title: string;
  type: QuestionType;
  reached_count: number;
  answered_count: number;
  dropoff_count: number;
  dropoff_rate: number;
}

export interface DistributionBucket {
  label: string;
  count: number;
  percentage: number;
}

export interface QuestionSummaryItem {
  question_id: string;
  order: number;
  title: string;
  type: QuestionType;
  total_answers: number;
  average: number | null;
  distribution: DistributionBucket[];
  recent_values: string[];
}

export interface FormAnalytics {
  performance: PerformanceMetrics;
  funnel: QuestionFunnelItem[];
  question_summaries: QuestionSummaryItem[];
}

export interface SubmitResponsePayload {
  session_token?: string;
  duration_seconds: number;
  device_type: "desktop" | "mobile" | "tablet";
  ending_id?: string | null;
  visited_question_ids: string[];
  answers: Array<{
    question_id: string;
    value: AnswerValue;
  }>;
}

export interface SubmitResponseResult {
  response_id: string;
  submitted_at: string;
  ending: EndingScreen;
}
