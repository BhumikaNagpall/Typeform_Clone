import {
  EndingScreen,
  FormDetail,
  FormSummary,
  LogicRule,
  PublicFormDetail,
  Question,
  QuestionType,
  ThemePreset,
} from "@/types/form";
import {
  FormAnalytics,
  ResponseDetail,
  ResponseListItem,
  SubmitResponsePayload,
  SubmitResponseResult,
  UploadedFileRef,
} from "@/types/response";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown> | null;

  constructor(
    message: string,
    status: number,
    data: Record<string, unknown> | null = null
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers: HeadersInit = isFormData
    ? { ...(options.headers || {}) }
    : {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      };

  const res = await fetch(url, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (res.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await res.json();
  } else {
    const text = await res.text();
    data = text ? { detail: text } : null;
  }

  if (!res.ok) {
    const errObj =
      data && typeof data === "object" ? (data as Record<string, unknown>) : null;
    const msg =
      (errObj?.detail as string) ||
      (errObj?.error as string) ||
      `Request failed with status ${res.status}`;
    throw new ApiError(msg, res.status, errObj);
  }

  return data as T;
}

export function resolveBackendUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return "";
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    return pathOrUrl;
  }
  if (pathOrUrl.startsWith("/api/")) {
    return `${BACKEND_ORIGIN}${pathOrUrl}`;
  }
  return `${BACKEND_ORIGIN}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

export const api = {
  // Themes
  listThemes: () => request<ThemePreset[]>("/themes/"),

  // Creator Forms
  listForms: (params?: { search?: string; status?: string; sort?: string }) => {
    const sp = new URLSearchParams();
    if (params?.search) sp.set("search", params.search);
    if (params?.status && params.status !== "all") sp.set("status", params.status);
    if (params?.sort) sp.set("sort", params.sort);
    const qs = sp.toString();
    return request<FormSummary[]>(`/forms/${qs ? `?${qs}` : ""}`);
  },

  createForm: (payload?: {
    title?: string;
    description?: string;
    template?: string;
  }) =>
    request<FormDetail>("/forms/", {
      method: "POST",
      body: JSON.stringify(payload || {}),
    }),

  getForm: (id: string) => request<FormDetail>(`/forms/${id}/`),

  updateForm: (
    id: string,
    payload: Partial<
      Pick<
        FormDetail,
        | "title"
        | "slug"
        | "description"
        | "welcome_screen"
        | "theme"
        | "theme_preset"
        | "settings"
      >
    >
  ) =>
    request<FormDetail>(`/forms/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteForm: (id: string) =>
    request<void>(`/forms/${id}/`, {
      method: "DELETE",
    }),

  duplicateForm: (id: string) =>
    request<FormDetail>(`/forms/${id}/duplicate/`, {
      method: "POST",
    }),

  publishForm: (id: string, status?: "published" | "draft") =>
    request<FormDetail>(`/forms/${id}/publish/`, {
      method: "POST",
      body: JSON.stringify(status ? { status } : {}),
    }),

  // Questions
  createQuestion: (
    formId: string,
    payload: {
      type: QuestionType;
      title?: string;
      description?: string;
      required?: boolean;
      order?: number;
      settings?: Record<string, unknown>;
    }
  ) =>
    request<Question>(`/forms/${formId}/questions/`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateQuestion: (
    formId: string,
    questionId: string,
    payload: Partial<Question>
  ) =>
    request<Question>(`/forms/${formId}/questions/${questionId}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteQuestion: (formId: string, questionId: string) =>
    request<void>(`/forms/${formId}/questions/${questionId}/`, {
      method: "DELETE",
    }),

  duplicateQuestion: (formId: string, questionId: string) =>
    request<Question>(`/forms/${formId}/questions/${questionId}/duplicate/`, {
      method: "POST",
    }),

  reorderQuestions: (formId: string, questionIds: string[]) =>
    request<Question[]>(`/forms/${formId}/questions/reorder/`, {
      method: "POST",
      body: JSON.stringify({ question_ids: questionIds }),
    }),

  // Endings
  createEnding: (
    formId: string,
    payload: Partial<Omit<EndingScreen, "id" | "form">>
  ) =>
    request<EndingScreen>(`/forms/${formId}/endings/`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateEnding: (
    formId: string,
    endingId: string,
    payload: Partial<EndingScreen>
  ) =>
    request<EndingScreen>(`/forms/${formId}/endings/${endingId}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteEnding: (formId: string, endingId: string) =>
    request<void>(`/forms/${formId}/endings/${endingId}/`, {
      method: "DELETE",
    }),

  // Logic Rules
  createLogicRule: (
    formId: string,
    payload: Omit<LogicRule, "id" | "form">
  ) =>
    request<LogicRule>(`/forms/${formId}/logic-rules/`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateLogicRule: (
    formId: string,
    ruleId: string,
    payload: Partial<LogicRule>
  ) =>
    request<LogicRule>(`/forms/${formId}/logic-rules/${ruleId}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteLogicRule: (formId: string, ruleId: string) =>
    request<void>(`/forms/${formId}/logic-rules/${ruleId}/`, {
      method: "DELETE",
    }),

  // Public Respondent Flow
  getPublicForm: (slug: string) =>
    request<PublicFormDetail>(`/public/forms/${slug}/`),

  createSession: (
    slug: string,
    payload: {
      session_token?: string;
      is_preview?: boolean;
      device_type?: "desktop" | "mobile" | "tablet";
    }
  ) =>
    request<{ session_token: string; viewed_at: string }>(
      `/public/forms/${slug}/sessions/`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  updateSession: (
    slug: string,
    token: string,
    payload: {
      has_started?: boolean;
      last_question_id?: string | null;
      visited_question_ids?: string[];
      partial_answers?: Record<string, unknown>;
      duration_seconds?: number;
      device_type?: "desktop" | "mobile" | "tablet";
    }
  ) =>
    request<{ session_token: string; has_started: boolean; updated_at: string }>(
      `/public/forms/${slug}/sessions/${token}/`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  uploadFile: (slug: string, questionId: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("question_id", questionId);
    return request<UploadedFileRef>(`/public/forms/${slug}/upload/`, {
      method: "POST",
      body: fd,
    });
  },

  uploadPreviewFile: (slug: string, questionId: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("question_id", questionId);
    return request<UploadedFileRef>(`/public/forms/${slug}/upload/?preview=1`, {
      method: "POST",
      body: fd,
    });
  },

  submitPublicForm: (slug: string, payload: SubmitResponsePayload) =>
    request<SubmitResponseResult>(`/public/forms/${slug}/submit/`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  submitPreviewForm: (formId: string, payload: SubmitResponsePayload) =>
    request<SubmitResponseResult>(`/forms/${formId}/preview-submit/`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Results & Analytics
  listResponses: (
    formId: string,
    params?: {
      search?: string;
      include_test?: boolean;
      limit?: number;
      offset?: number;
    }
  ) => {
    const sp = new URLSearchParams();
    if (params?.search) sp.set("search", params.search);
    if (params?.include_test !== undefined) {
      sp.set("include_test", String(params.include_test));
    }
    if (params?.limit !== undefined) sp.set("limit", String(params.limit));
    if (params?.offset !== undefined) sp.set("offset", String(params.offset));
    const qs = sp.toString();
    return request<{ count: number; results: ResponseListItem[] }>(
      `/forms/${formId}/responses/${qs ? `?${qs}` : ""}`
    );
  },

  getResponse: (formId: string, responseId: string) =>
    request<ResponseDetail>(`/forms/${formId}/responses/${responseId}/`),

  deleteResponse: (formId: string, responseId: string) =>
    request<void>(`/forms/${formId}/responses/${responseId}/`, {
      method: "DELETE",
    }),

  generateTestResponse: (formId: string) =>
    request<ResponseDetail>(`/forms/${formId}/responses/generate-test/`, {
      method: "POST",
    }),

  getAnalytics: (formId: string, includeTest = true) =>
    request<FormAnalytics>(
      `/forms/${formId}/analytics/?include_test=${includeTest}`
    ),

  getExportCsvUrl: (formId: string, includeTest = true) =>
    `${API_BASE_URL}/forms/${formId}/responses/export/?include_test=${includeTest}`,
};
