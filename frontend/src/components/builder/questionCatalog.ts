import { QuestionType } from "@/types/form";

export interface QuestionTypeMeta {
  type: QuestionType;
  label: string;
  category:
    | "Contact info"
    | "Choice"
    | "Rating & ranking"
    | "Text"
    | "Other";
  description: string;
  badgeBg: string;
  badgeText: string;
  defaultTitle: string;
  isPro?: boolean;
}

export const QUESTION_CATALOG: QuestionTypeMeta[] = [
  {
    type: "short_text",
    label: "Short Text",
    category: "Text",
    description: "Names, short answers, or single-line responses",
    badgeBg: "#DBEAFE",
    badgeText: "#1E40AF",
    defaultTitle: "What is your answer?",
  },
  {
    type: "long_text",
    label: "Long Text",
    category: "Text",
    description: "Detailed feedback, stories, or open-ended notes",
    badgeBg: "#DBEAFE",
    badgeText: "#1E40AF",
    defaultTitle: "Tell us a bit more...",
  },
  {
    type: "multiple_choice",
    label: "Multiple Choice",
    category: "Choice",
    description: "Lettered A/B/C choice cards with single or multi-select",
    badgeBg: "#EDE9FE",
    badgeText: "#5B21B6",
    defaultTitle: "Which option suits you best?",
  },
  {
    type: "dropdown",
    label: "Dropdown",
    category: "Choice",
    description: "Compact searchable list for longer choice sets",
    badgeBg: "#EDE9FE",
    badgeText: "#5B21B6",
    defaultTitle: "Select an option from the list",
  },
  {
    type: "yes_no",
    label: "Yes/No",
    category: "Choice",
    description: "Quick Y / N binary decision cards",
    badgeBg: "#EDE9FE",
    badgeText: "#5B21B6",
    defaultTitle: "Would you recommend us?",
  },
  {
    type: "rating",
    label: "Rating",
    category: "Rating & ranking",
    description: "Interactive stars, hearts, or thumbs scale",
    badgeBg: "#D1FAE5",
    badgeText: "#065F46",
    defaultTitle: "How would you rate your experience?",
  },
  {
    type: "email",
    label: "Email",
    category: "Contact info",
    description: "Validated email address field",
    badgeBg: "#FCE7F3",
    badgeText: "#9D174D",
    defaultTitle: "What is your email address?",
  },
  {
    type: "number",
    label: "Number",
    category: "Other",
    description: "Numeric input with optional min & max bounds",
    badgeBg: "#FEF3C7",
    badgeText: "#92400E",
    defaultTitle: "Enter a number",
  },
  {
    type: "file_upload",
    label: "File Upload",
    category: "Other",
    description: "Allow respondents to attach PDFs, images, or docs",
    badgeBg: "#FEF3C7",
    badgeText: "#92400E",
    defaultTitle: "Please upload your file",
  },
  {
    type: "payment",
    label: "Payment",
    category: "Other",
    description: "Collect Stripe payments inline (Coming Soon)",
    badgeBg: "#FEF3C7",
    badgeText: "#92400E",
    defaultTitle: "Payment step (Coming Soon)",
    isPro: true,
  },
];

export function getQuestionMeta(type: QuestionType): QuestionTypeMeta {
  return (
    QUESTION_CATALOG.find((item) => item.type === type) || QUESTION_CATALOG[0]
  );
}
