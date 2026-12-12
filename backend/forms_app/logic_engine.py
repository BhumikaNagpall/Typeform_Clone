"""Server-side logic jump evaluation and submission validation engine."""

import math
import uuid
from typing import Any
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email

from .models import EndingScreen, Form, LogicRule, Question, UploadedFile


def is_answered(value: Any) -> bool:
    """Return True if an answer value counts as non-empty / answered."""
    if value is None:
        return False
    if isinstance(value, bool):
        return True
    if isinstance(value, (int, float)):
        return not (isinstance(value, float) and math.isnan(value))
    if isinstance(value, str):
        return bool(value.strip())
    if isinstance(value, list):
        return len(value) > 0
    if isinstance(value, dict):
        return bool(value.get("file_id") or value)
    return bool(value)


def _normalize_bool(value: Any) -> bool | None:
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        low = value.strip().lower()
        if low in ("true", "yes", "1"):
            return True
        if low in ("false", "no", "0"):
            return False
    if isinstance(value, (int, float)) and value in (0, 1):
        return bool(value)
    return None


def _to_float(value: Any) -> float | None:
    if isinstance(value, bool) or value is None:
        return None
    try:
        num = float(value)
        if math.isnan(num):
            return None
        return num
    except (TypeError, ValueError):
        return None


def _values_equal(answer_value: Any, condition_value: Any) -> bool:
    if isinstance(answer_value, list):
        target = str(condition_value if condition_value is not None else "").strip().lower()
        return any(str(item).strip().lower() == target for item in answer_value)

    if isinstance(answer_value, bool):
        ans_bool = answer_value
        cond_bool = _normalize_bool(condition_value)
        if cond_bool is not None:
            return ans_bool is cond_bool
        return str(ans_bool).lower() == str(condition_value or "").strip().lower()

    ans_num = _to_float(answer_value)
    cond_num = _to_float(condition_value)
    if ans_num is not None and cond_num is not None:
        return ans_num == cond_num

    ans_str = str(answer_value if answer_value is not None else "").strip().lower()
    cond_str = str(condition_value if condition_value is not None else "").strip().lower()
    return ans_str == cond_str


def evaluate_condition(operator: str, condition_value: Any, answer_value: Any) -> bool:
    """Evaluate a single LogicRule condition against a respondent's answer."""
    if operator == "is_answered":
        return is_answered(answer_value)

    if not is_answered(answer_value):
        return False

    if operator == "equals":
        return _values_equal(answer_value, condition_value)
    if operator == "not_equals":
        return not _values_equal(answer_value, condition_value)
    if operator == "contains":
        needle = str(condition_value if condition_value is not None else "").strip().lower()
        if not needle:
            return False
        if isinstance(answer_value, list):
            return any(needle in str(item).strip().lower() for item in answer_value)
        return needle in str(answer_value).strip().lower()
    if operator in ("gt", "lt"):
        ans_num = _to_float(answer_value)
        cond_num = _to_float(condition_value)
        if ans_num is None or cond_num is None:
            return False
        return ans_num > cond_num if operator == "gt" else ans_num < cond_num

    return False


def evaluate_next_step(
    current_question: Question,
    answer_value: Any,
    ordered_questions: list[Question],
    rules_by_source: dict[str, list[LogicRule]],
    default_ending: EndingScreen | None,
) -> tuple[str, Question | EndingScreen | None]:
    """Return ('question', Question) or ('ending', EndingScreen) for next step."""
    question_lookup = {str(q.id): (idx, q) for idx, q in enumerate(ordered_questions)}
    rules = rules_by_source.get(str(current_question.id), [])

    for rule in rules:
        if evaluate_condition(rule.condition_operator, rule.condition_value, answer_value):
            if rule.target_type == "ending":
                return ("ending", rule.target_ending or default_ending)
            if rule.target_type == "question" and rule.target_question_id:
                target_entry = question_lookup.get(str(rule.target_question_id))
                if target_entry:
                    return ("question", target_entry[1])

    current_idx = question_lookup[str(current_question.id)][0]
    if current_idx + 1 < len(ordered_questions):
        return ("question", ordered_questions[current_idx + 1])
    return ("ending", default_ending)


def resolve_ending(
    form: Form,
    answers_map: dict[str, Any],
    requested_ending_id: str | None = None,
) -> EndingScreen | None:
    """Resolve the ending screen via explicit valid ending_id or logic traversal."""
    endings = list(form.endings.order_by("order", "created_at"))
    if not endings:
        return None

    default_ending = next((e for e in endings if e.is_default), endings[0])

    if requested_ending_id:
        try:
            uid = uuid.UUID(str(requested_ending_id))
            matched = next((e for e in endings if e.id == uid), None)
            if matched is not None:
                return matched
        except (ValueError, TypeError):
            pass

    questions = list(form.questions.order_by("order", "created_at"))
    if not questions:
        return default_ending

    rules_by_source: dict[str, list[LogicRule]] = {}
    for rule in (
        form.logic_rules.select_related("target_question", "target_ending")
        .order_by("priority", "created_at")
    ):
        rules_by_source.setdefault(str(rule.source_question_id), []).append(rule)

    current = questions[0]
    max_steps = len(questions) * 2 + 2
    steps = 0

    while current is not None and steps < max_steps:
        steps += 1
        answer_val = answers_map.get(str(current.id))
        step_type, target = evaluate_next_step(
            current, answer_val, questions, rules_by_source, default_ending
        )
        if step_type == "ending":
            return target if isinstance(target, EndingScreen) else default_ending
        current = target if isinstance(target, Question) else None

    return default_ending


def simulate_logic_path(
    form: Form,
    answers_map: dict[str, Any],
) -> tuple[list[Question], EndingScreen | None]:
    """Walk the form following logic rules for a given answers map and return visited questions & ending."""
    endings = list(form.endings.order_by("order", "created_at"))
    default_ending = next((e for e in endings if e.is_default), endings[0] if endings else None)
    questions = list(form.questions.order_by("order", "created_at"))
    if not questions:
        return ([], default_ending)

    rules_by_source: dict[str, list[LogicRule]] = {}
    for rule in (
        form.logic_rules.select_related("target_question", "target_ending")
        .order_by("priority", "created_at")
    ):
        rules_by_source.setdefault(str(rule.source_question_id), []).append(rule)

    visited: list[Question] = []
    seen_ids: set[str] = set()
    current: Question | None = questions[0]
    max_steps = len(questions) * 2 + 2

    while current is not None and len(visited) < max_steps:
        qid = str(current.id)
        if qid in seen_ids:
            break
        seen_ids.add(qid)
        visited.append(current)
        answer_val = answers_map.get(qid)
        step_type, target = evaluate_next_step(
            current, answer_val, questions, rules_by_source, default_ending
        )
        if step_type == "ending":
            return (visited, target if isinstance(target, EndingScreen) else default_ending)
        current = target if isinstance(target, Question) else None

    return (visited, default_ending)


def _canonicalize_and_validate_answer(
    form: Form, question: Question, raw_value: Any
) -> tuple[Any, str, str | None]:
    """Validate a single non-empty answer and return (value_json, value_text, error_msg)."""
    qtype = question.type
    settings = question.settings or {}

    if qtype == "payment":
        return (None, "", None)

    if qtype in ("short_text", "long_text"):
        text = str(raw_value).strip()
        max_len = settings.get("max_length")
        if max_len is not None:
            try:
                if len(text) > int(max_len):
                    return (
                        None,
                        "",
                        f"Answer must be at most {int(max_len)} characters.",
                    )
            except (TypeError, ValueError):
                pass
        return (text, text, None)

    if qtype == "email":
        email_str = str(raw_value).strip()
        try:
            validate_email(email_str)
        except DjangoValidationError:
            return (None, "", "Please enter a valid email address.")
        return (email_str, email_str, None)

    if qtype == "number":
        if isinstance(raw_value, bool):
            return (None, "", "Please enter a valid number.")
        try:
            num_float = float(raw_value)
            if math.isnan(num_float) or math.isinf(num_float):
                return (None, "", "Please enter a valid number.")
        except (TypeError, ValueError):
            return (None, "", "Please enter a valid number.")

        min_val = settings.get("min")
        max_val = settings.get("max")
        if min_val is not None:
            try:
                if num_float < float(min_val):
                    return (None, "", f"Value must be at least {min_val}.")
            except (TypeError, ValueError):
                pass
        if max_val is not None:
            try:
                if num_float > float(max_val):
                    return (None, "", f"Value must be at most {max_val}.")
            except (TypeError, ValueError):
                pass

        if isinstance(raw_value, int) or (
            num_float.is_integer() and "." not in str(raw_value)
        ):
            canonical_num: int | float = int(num_float)
        else:
            canonical_num = num_float
        return (canonical_num, str(canonical_num), None)

    if qtype == "multiple_choice":
        choices = settings.get("choices") or []
        valid_labels = {c.get("label") for c in choices if c.get("label") is not None}
        id_to_label = {
            c.get("id"): c.get("label")
            for c in choices
            if c.get("id") is not None and c.get("label") is not None
        }
        allow_multiple = bool(settings.get("allow_multiple", False))
        allow_other = bool(settings.get("allow_other", False))

        def resolve_choice(item: Any) -> str:
            s = str(item).strip()
            return id_to_label.get(s, s)

        if allow_multiple:
            items = raw_value if isinstance(raw_value, list) else [raw_value]
            resolved = [resolve_choice(i) for i in items if str(i).strip()]
            if not resolved:
                return (None, "", "Please select at least one option.")
            if valid_labels and not allow_other:
                invalid = [r for r in resolved if r not in valid_labels]
                if invalid:
                    return (None, "", f"Invalid choice: {', '.join(invalid)}.")
            return (resolved, ", ".join(resolved), None)
        else:
            if isinstance(raw_value, list):
                if len(raw_value) != 1:
                    return (None, "", "Please select exactly one option.")
                chosen = resolve_choice(raw_value[0])
            else:
                chosen = resolve_choice(raw_value)
            if valid_labels and not allow_other and chosen not in valid_labels:
                return (None, "", f"Invalid choice: {chosen}.")
            return (chosen, chosen, None)

    if qtype == "dropdown":
        choices = settings.get("choices") or []
        valid_labels = {c.get("label") for c in choices if c.get("label") is not None}
        id_to_label = {
            c.get("id"): c.get("label")
            for c in choices
            if c.get("id") is not None and c.get("label") is not None
        }
        chosen = id_to_label.get(str(raw_value).strip(), str(raw_value).strip())
        if valid_labels and chosen not in valid_labels:
            return (None, "", f"Invalid selection: {chosen}.")
        return (chosen, chosen, None)

    if qtype == "yes_no":
        bool_val = _normalize_bool(raw_value)
        if bool_val is None:
            # Also support matching custom yes_label / no_label
            yes_label = str(settings.get("yes_label") or "Yes").strip().lower()
            no_label = str(settings.get("no_label") or "No").strip().lower()
            low = str(raw_value).strip().lower()
            if low == yes_label:
                bool_val = True
            elif low == no_label:
                bool_val = False
            else:
                return (None, "", "Please choose Yes or No.")
        yes_text = str(settings.get("yes_label") or "Yes")
        no_text = str(settings.get("no_label") or "No")
        return (bool_val, yes_text if bool_val else no_text, None)

    if qtype == "rating":
        if isinstance(raw_value, bool):
            return (None, "", "Please select a valid rating.")
        try:
            rating_num = int(raw_value)
            if isinstance(raw_value, float) and not raw_value.is_integer():
                return (None, "", "Rating must be a whole number.")
            if isinstance(raw_value, str) and "." in raw_value:
                return (None, "", "Rating must be a whole number.")
        except (TypeError, ValueError):
            return (None, "", "Please select a valid rating.")

        max_rating = int(settings.get("max_rating") or 5)
        if rating_num < 1 or rating_num > max_rating:
            return (None, "", f"Rating must be between 1 and {max_rating}.")
        return (rating_num, f"{rating_num} / {max_rating}", None)

    if qtype == "file_upload":
        if isinstance(raw_value, dict):
            file_id = raw_value.get("file_id")
        else:
            file_id = raw_value
        if not file_id:
            return (None, "", "Please upload a valid file.")
        try:
            uid = uuid.UUID(str(file_id))
        except (ValueError, TypeError):
            return (None, "", "Invalid file reference.")
        uploaded = UploadedFile.objects.filter(id=uid, form=form).first()
        if uploaded is None:
            return (None, "", "Uploaded file does not exist for this form.")
        ref = {
            "file_id": str(uploaded.id),
            "filename": uploaded.original_filename,
            "content_type": uploaded.content_type,
            "size_bytes": uploaded.size_bytes,
            "download_url": f"/api/files/{uploaded.id}/download/",
        }
        return (ref, uploaded.original_filename, None)

    return (raw_value, str(raw_value), None)


def validate_submission(
    form: Form,
    answers_list: list[dict[str, Any]],
    visited_question_ids: list[str] | None = None,
) -> tuple[bool, dict[str, str], list[dict[str, Any]], dict[str, Any]]:
    """Validate submission payload against form questions and visited path.

    Returns (is_valid, errors_by_qid, normalized_answers, answers_map).
    """
    questions = list(form.questions.order_by("order", "created_at"))
    questions_by_id = {str(q.id): q for q in questions}

    raw_map: dict[str, Any] = {}
    for entry in answers_list or []:
        if not isinstance(entry, dict):
            continue
        qid = str(entry.get("question_id") or "")
        if qid in questions_by_id:
            raw_map[qid] = entry.get("value")

    if visited_question_ids is not None and len(visited_question_ids) > 0:
        required_scope_ids = [
            str(qid) for qid in visited_question_ids if str(qid) in questions_by_id
        ]
    else:
        required_scope_ids = [str(q.id) for q in questions]

    errors: dict[str, str] = {}
    normalized_answers: list[dict[str, Any]] = []
    answers_map: dict[str, Any] = {}

    # Check required on visited questions
    for qid in required_scope_ids:
        q = questions_by_id[qid]
        if q.type == "payment":
            continue
        val = raw_map.get(qid)
        if q.required and not is_answered(val):
            errors[qid] = "This field is required."

    # Validate & canonicalize all provided answers
    for q in questions:
        qid = str(q.id)
        if qid not in raw_map:
            continue
        raw_val = raw_map[qid]
        if not is_answered(raw_val):
            continue
        val_json, val_text, err = _canonicalize_and_validate_answer(form, q, raw_val)
        if err:
            errors[qid] = err
        elif q.type != "payment":
            answers_map[qid] = val_json
            normalized_answers.append(
                {
                    "question": q,
                    "question_title_snapshot": q.title,
                    "question_type_snapshot": q.type,
                    "value_json": val_json,
                    "value_text": val_text,
                }
            )

    return (len(errors) == 0, errors, normalized_answers, answers_map)
