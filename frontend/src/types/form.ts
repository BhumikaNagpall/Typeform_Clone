export type FormStatus = "draft" | "published";

export type QuestionType =
  | "short_text"
  | "long_text"
  | "multiple_choice"
  | "dropdown"
  | "email"
  | "number"
  | "yes_no"
  | "rating"
  | "file_upload"
  | "payment";

export type LogicOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "gt"
  | "lt"
  | "is_answered";

export type LogicTargetType = "question" | "ending";

export interface ChoiceOption {
  id: string;
  label: string;
}

export interface QuestionSettings {
  placeholder?: string;
  max_length?: number;
  choices?: ChoiceOption[];
  allow_multiple?: boolean;
  randomize?: boolean;
  allow_other?: boolean;
  min?: number | null;
  max?: number | null;
  step?: number;
  max_rating?: number;
  shape?: "star" | "heart" | "thumb";
  yes_label?: string;
  no_label?: string;
  max_size_mb?: number;
  allowed_extensions?: string[];
  amount?: number;
  currency?: string;
  is_mocked?: boolean;
}

export interface Question {
  id: string;
  form: string;
  type: QuestionType;
  title: string;
  description: string;
  required: boolean;
  order: number;
  settings: QuestionSettings;
  created_at: string;
  updated_at: string;
}

export interface WelcomeScreenConfig {
  enabled: boolean;
  title: string;
  description: string;
  button_text: string;
  image_url: string;
  show_time_to_complete: boolean;
}

export type ThemeFontFamily =
  | "Inter"
  | "DM Sans"
  | "Georgia"
  | "Playfair Display"
  | "Roboto Mono";

export interface ThemeConfig {
  name: string;
  background_color: string;
  background_gradient: string;
  background_image_url: string;
  question_color: string;
  answer_color: string;
  button_color: string;
  button_text_color: string;
  font_family: ThemeFontFamily;
  button_radius: "0px" | "4px" | "8px" | "9999px";
  alignment: "left" | "center";
  size: "sm" | "md" | "lg";
}

export interface ThemePreset {
  id: string;
  name: string;
  slug: string;
  is_system: boolean;
  swatch_color: string;
  config: ThemeConfig;
}

export interface FormSettingsConfig {
  show_progress_bar: boolean;
  show_question_numbers: boolean;
  show_powered_by: boolean;
  allow_keyboard_nav: boolean;
}

export interface EndingScreen {
  id: string;
  form: string;
  order: number;
  title: string;
  description: string;
  button_text: string;
  button_url: string;
  show_confetti: boolean;
  is_default: boolean;
}

export interface LogicRule {
  id: string;
  form: string;
  source_question: string;
  condition_operator: LogicOperator;
  condition_value: string | number | boolean | null;
  target_type: LogicTargetType;
  target_question: string | null;
  target_ending: string | null;
  priority: number;
}

export interface FormSummary {
  id: string;
  title: string;
  slug: string;
  status: FormStatus;
  question_count: number;
  response_count: number;
  completed_count: number;
  view_count: number;
  completion_rate: number;
  theme_swatch: string;
  updated_at: string;
  created_at: string;
}

export interface FormDetail {
  id: string;
  title: string;
  slug: string;
  description: string;
  status: FormStatus;
  workspace_name: string;
  welcome_screen: WelcomeScreenConfig;
  theme: ThemeConfig;
  theme_preset: string | null;
  settings: FormSettingsConfig;
  questions: Question[];
  endings: EndingScreen[];
  logic_rules: LogicRule[];
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export type PublicFormDetail = Pick<
  FormDetail,
  | "id"
  | "title"
  | "slug"
  | "description"
  | "status"
  | "welcome_screen"
  | "theme"
  | "settings"
  | "questions"
  | "endings"
  | "logic_rules"
>;
