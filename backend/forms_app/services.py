"""Business services: form duplication, analytics aggregation, test response generator, and CSV export."""

import csv
import io
import random
import uuid
from typing import Any
from django.core.files.base import ContentFile
from django.db import transaction
from django.db.models import Avg
from django.utils import timezone

from .logic_engine import evaluate_next_step, is_answered
from .models import (
    EndingScreen,
    Form,
    FormSession,
    LogicRule,
    Question,
    Response,
    ResponseAnswer,
    UploadedFile,
    generate_unique_slug,
)


@transaction.atomic
def duplicate_form(source_form: Form) -> Form:
    """Deep-clone a Form with its Questions, EndingScreens, and remapped LogicRules."""
    new_title = f"{source_form.title} (Copy)"[:255]
    new_form = Form.objects.create(
        title=new_title,
        slug=generate_unique_slug(new_title),
        description=source_form.description,
        status="draft",
        workspace_name=source_form.workspace_name,
        welcome_screen=dict(source_form.welcome_screen or {}),
        theme=dict(source_form.theme or {}),
        theme_preset=source_form.theme_preset,
        settings=dict(source_form.settings or {}),
        published_at=None,
    )

    question_map: dict[uuid.UUID, Question] = {}
    for q in source_form.questions.order_by("order", "created_at"):
        cloned_q = Question.objects.create(
            form=new_form,
            type=q.type,
            title=q.title,
            description=q.description,
            required=q.required,
            order=q.order,
            settings=dict(q.settings or {}),
        )
        question_map[q.id] = cloned_q

    ending_map: dict[uuid.UUID, EndingScreen] = {}
    for e in source_form.endings.order_by("order", "created_at"):
        cloned_e = EndingScreen.objects.create(
            form=new_form,
            order=e.order,
            title=e.title,
            description=e.description,
            button_text=e.button_text,
            button_url=e.button_url,
            show_confetti=e.show_confetti,
            is_default=e.is_default,
        )
        ending_map[e.id] = cloned_e

    for rule in source_form.logic_rules.order_by("priority", "created_at"):
        new_source = question_map.get(rule.source_question_id)
        if not new_source:
            continue
        new_target_q = (
            question_map.get(rule.target_question_id)
            if rule.target_question_id
            else None
        )
        new_target_e = (
            ending_map.get(rule.target_ending_id)
            if rule.target_ending_id
            else None
        )
        if rule.target_type == "question" and not new_target_q:
            continue
        if rule.target_type == "ending" and not new_target_e:
            continue
        LogicRule.objects.create(
            form=new_form,
            source_question=new_source,
            condition_operator=rule.condition_operator,
            condition_value=rule.condition_value,
            target_type=rule.target_type,
            target_question=new_target_q,
            target_ending=new_target_e,
            priority=rule.priority,
        )

    return new_form


def build_form_analytics(form: Form, include_test: bool = False) -> dict[str, Any]:
    """Compute performance KPIs, per-question drop-off funnel, and question summaries."""
    public_sessions = list(
        FormSession.objects.filter(form=form, is_preview=False)
    )
    views = len(public_sessions)
    started_sessions = [s for s in public_sessions if s.has_started]
    starts = len(started_sessions)

    real_responses_qs = Response.objects.filter(form=form, is_test=False)
    test_submissions = Response.objects.filter(form=form, is_test=True).count()
    active_responses_qs = (
        Response.objects.filter(form=form) if include_test else real_responses_qs
    )
    submissions = active_responses_qs.count()

    if starts > 0:
        completion_rate = round(
            min(100.0, (real_responses_qs.count() / starts) * 100.0), 1
        )
    else:
        completion_rate = 0.0

    avg_dur = active_responses_qs.aggregate(avg=Avg("duration_seconds")).get("avg")
    avg_duration_seconds = int(round(avg_dur)) if avg_dur is not None else 0

    questions = list(form.questions.order_by("order", "created_at"))

    # Preload completed response answers keyed by (session_id, question_id)
    # and active response answers keyed by question_id
    answers_filter: dict[str, Any] = {"response__form": form}
    if not include_test:
        answers_filter["response__is_test"] = False

    all_active_answers = list(
        ResponseAnswer.objects.filter(**answers_filter)
        .select_related("response")
        .order_by("-response__submitted_at")
    )

    answers_by_question: dict[str, list[ResponseAnswer]] = {}
    answered_session_qids: dict[str, set[str]] = {}
    orphan_answered_counts: dict[str, int] = {}

    for ans in all_active_answers:
        if ans.question_id is None:
            continue
        qid = str(ans.question_id)
        answers_by_question.setdefault(qid, []).append(ans)
        if ans.response.session_id:
            answered_session_qids.setdefault(qid, set()).add(str(ans.response.session_id))
        else:
            orphan_answered_counts[qid] = orphan_answered_counts.get(qid, 0) + 1

    funnel = []
    for q in questions:
        qid = str(q.id)
        reached_count = 0
        answered_count = orphan_answered_counts.get(qid, 0)
        dropoff_count = 0
        session_ans_set = answered_session_qids.get(qid, set())

        for sess in started_sessions:
            visited_ids = [str(v) for v in (sess.visited_question_ids or [])]
            partials = sess.partial_answers or {}
            sid = str(sess.id)

            is_answered_in_session = (
                (qid in partials and is_answered(partials.get(qid)))
                or (sid in session_ans_set)
            )
            is_reached = (
                qid in visited_ids
                or sess.last_question_id == q.id
                or is_answered_in_session
            )
            if is_reached:
                reached_count += 1
            if is_answered_in_session:
                answered_count += 1
            if not sess.is_completed and sess.last_question_id == q.id:
                dropoff_count += 1

        # If responses were submitted without sessions, ensure reached >= answered
        if reached_count < orphan_answered_counts.get(qid, 0):
            reached_count = orphan_answered_counts[qid]

        dropoff_rate = (
            round((dropoff_count / reached_count) * 100.0, 1)
            if reached_count > 0
            else 0.0
        )

        funnel.append(
            {
                "question_id": qid,
                "order": q.order,
                "title": q.title,
                "type": q.type,
                "reached_count": reached_count,
                "answered_count": answered_count,
                "dropoff_count": dropoff_count,
                "dropoff_rate": dropoff_rate,
            }
        )

    question_summaries = []
    for q in questions:
        qid = str(q.id)
        q_answers = answers_by_question.get(qid, [])
        total_answers = len(q_answers)
        q_settings = q.settings or {}

        average: float | None = None
        distribution: list[dict[str, Any]] = []
        recent_values: list[str] = []

        if q.type == "rating":
            max_rating = int(q_settings.get("max_rating") or 5)
            counts = {str(i): 0 for i in range(1, max_rating + 1)}
            nums: list[float] = []
            for ans in q_answers:
                val = ans.value_json
                if isinstance(val, (int, float)) and not isinstance(val, bool):
                    nums.append(float(val))
                    key = str(int(val))
                    if key in counts:
                        counts[key] += 1
            if nums:
                average = round(sum(nums) / len(nums), 1)
            for label, cnt in counts.items():
                pct = round((cnt / total_answers) * 100.0, 1) if total_answers > 0 else 0.0
                distribution.append({"label": label, "count": cnt, "percentage": pct})

        elif q.type == "number":
            nums = [
                float(ans.value_json)
                for ans in q_answers
                if isinstance(ans.value_json, (int, float)) and not isinstance(ans.value_json, bool)
            ]
            if nums:
                average = round(sum(nums) / len(nums), 1)
            recent_values = [ans.value_text for ans in q_answers[:10] if ans.value_text]

        elif q.type in ("multiple_choice", "dropdown"):
            choices = q_settings.get("choices") or []
            counts: dict[str, int] = {
                str(c["label"]): 0 for c in choices if c.get("label") is not None
            }
            for ans in q_answers:
                val = ans.value_json
                if isinstance(val, list):
                    for item in val:
                        lbl = str(item)
                        counts[lbl] = counts.get(lbl, 0) + 1
                elif val is not None:
                    lbl = str(val)
                    counts[lbl] = counts.get(lbl, 0) + 1
            for label, cnt in counts.items():
                pct = round((cnt / total_answers) * 100.0, 1) if total_answers > 0 else 0.0
                distribution.append({"label": label, "count": cnt, "percentage": pct})

        elif q.type == "yes_no":
            yes_label = str(q_settings.get("yes_label") or "Yes")
            no_label = str(q_settings.get("no_label") or "No")
            yes_cnt = 0
            no_cnt = 0
            for ans in q_answers:
                if ans.value_json is True:
                    yes_cnt += 1
                elif ans.value_json is False:
                    no_cnt += 1
            for label, cnt in [(yes_label, yes_cnt), (no_label, no_cnt)]:
                pct = round((cnt / total_answers) * 100.0, 1) if total_answers > 0 else 0.0
                distribution.append({"label": label, "count": cnt, "percentage": pct})

        else:
            # short_text, long_text, email, file_upload
            recent_values = [ans.value_text for ans in q_answers[:10] if ans.value_text]

        question_summaries.append(
            {
                "question_id": qid,
                "order": q.order,
                "title": q.title,
                "type": q.type,
                "total_answers": total_answers,
                "average": average,
                "distribution": distribution,
                "recent_values": recent_values,
            }
        )

    return {
        "performance": {
            "views": views,
            "starts": starts,
            "submissions": submissions,
            "test_submissions": test_submissions,
            "completion_rate": completion_rate,
            "avg_duration_seconds": avg_duration_seconds,
        },
        "funnel": funnel,
        "question_summaries": question_summaries,
    }


def _synthetic_answer_for_question(form: Form, q: Question) -> tuple[Any, str] | None:
    """Generate a realistic synthetic (value_json, value_text) pair for a Question."""
    settings = q.settings or {}
    title_low = q.title.lower()

    if q.type == "payment":
        return None

    if q.type == "short_text":
        if "name" in title_low:
            val = random.choice(["Jordan Lee", "Maya Patel", "Liam Chen", "Sofia Alvarez", "Noah Kim"])
        elif "company" in title_low or "team" in title_low or "org" in title_low:
            val = random.choice(["Acme Labs", "Northstar AI", "Horizon Cloud", "Veloce Studio"])
        elif "role" in title_low or "title" in title_low:
            val = random.choice(["Product Manager", "Staff Engineer", "Founder", "Design Lead"])
        else:
            val = random.choice([
                "Fast onboarding and clean keyboard flow",
                "Really helpful workflow builder",
                "Love the minimalist UI",
                "Smooth mobile experience",
            ])
        return (val, val)

    if q.type == "long_text":
        val = random.choice([
            "The conditional logic jumps made our survey much shorter and boosted completion.",
            "Super intuitive editor. Adding a few more chart filters in Results would be awesome.",
            "Our team switched this week and respondents love the keyboard shortcuts.",
            "Clean layout, crisp typography, and zero friction on mobile.",
        ])
        return (val, val)

    if q.type == "email":
        val = random.choice([
            "jordan.lee@example.com",
            "maya.patel@northstar.io",
            "liam.chen@acmelabs.dev",
            "sofia.alvarez@horizon.co",
        ])
        return (val, val)

    if q.type == "number":
        low = settings.get("min")
        high = settings.get("max")
        min_n = int(low) if low is not None else 1
        max_n = int(high) if high is not None else max(min_n + 20, 50)
        if max_n < min_n:
            max_n = min_n
        num = random.randint(min_n, max_n)
        return (num, str(num))

    if q.type == "multiple_choice":
        choices = [c.get("label") for c in (settings.get("choices") or []) if c.get("label")]
        if not choices:
            choices = ["Option A", "Option B"]
        if settings.get("allow_multiple"):
            k = min(len(choices), random.randint(1, min(2, len(choices))))
            picked = random.sample(choices, k)
            return (picked, ", ".join(picked))
        picked = random.choice(choices)
        return (picked, picked)

    if q.type == "dropdown":
        choices = [c.get("label") for c in (settings.get("choices") or []) if c.get("label")]
        if not choices:
            choices = ["Option A", "Option B"]
        picked = random.choice(choices)
        return (picked, picked)

    if q.type == "yes_no":
        val = random.choice([True, False])
        yes_label = str(settings.get("yes_label") or "Yes")
        no_label = str(settings.get("no_label") or "No")
        return (val, yes_label if val else no_label)

    if q.type == "rating":
        max_r = int(settings.get("max_rating") or 5)
        val = random.randint(1, max(1, max_r))
        return (val, f"{val} / {max_r}")

    if q.type == "file_upload":
        content = b"Sample synthetic attachment generated for test response.\n"
        uf = UploadedFile.objects.create(
            form=form,
            question=q,
            original_filename="test-attachment.txt",
            content_type="text/plain",
            size_bytes=len(content),
        )
        uf.file.save("test-attachment.txt", ContentFile(content), save=True)
        ref = {
            "file_id": str(uf.id),
            "filename": uf.original_filename,
            "content_type": uf.content_type,
            "size_bytes": uf.size_bytes,
            "download_url": f"/api/files/{uf.id}/download/",
        }
        return (ref, uf.original_filename)

    return None


@transaction.atomic
def generate_test_response(form: Form) -> Response:
    """Create 1 synthetic test Response following the form's questions and LogicRules."""
    questions = list(form.questions.order_by("order", "created_at"))
    endings = list(form.endings.order_by("order", "created_at"))
    default_ending = next((e for e in endings if e.is_default), endings[0] if endings else None)

    rules_by_source: dict[str, list[LogicRule]] = {}
    for rule in form.logic_rules.select_related("target_question", "target_ending").order_by(
        "priority", "created_at"
    ):
        rules_by_source.setdefault(str(rule.source_question_id), []).append(rule)

    visited_ids: list[str] = []
    seen_ids: set[str] = set()
    generated_answers: list[tuple[Question, Any, str]] = []
    reached_ending = default_ending

    current = questions[0] if questions else None
    max_steps = len(questions) * 2 + 2

    while current is not None and len(visited_ids) < max_steps:
        qid = str(current.id)
        if qid in seen_ids:
            break
        seen_ids.add(qid)
        visited_ids.append(qid)

        synthetic = _synthetic_answer_for_question(form, current)
        val_json = None
        if synthetic is not None:
            val_json, val_text = synthetic
            generated_answers.append((current, val_json, val_text))

        step_type, target = evaluate_next_step(
            current, val_json, questions, rules_by_source, default_ending
        )
        if step_type == "ending":
            reached_ending = target if isinstance(target, EndingScreen) else default_ending
            break
        current = target if isinstance(target, Question) else None

    response = Response.objects.create(
        form=form,
        ending=reached_ending,
        is_test=True,
        duration_seconds=random.randint(24, 95),
        device_type=random.choice(["desktop", "mobile", "tablet"]),
        metadata={
            "user_agent": "TypeformTestGenerator/1.0",
            "visited_question_ids": visited_ids,
        },
    )

    for q, val_json, val_text in generated_answers:
        ResponseAnswer.objects.create(
            response=response,
            question=q,
            question_title_snapshot=q.title,
            question_type_snapshot=q.type,
            value_json=val_json,
            value_text=val_text,
        )

    return response


def export_responses_csv(form: Form, include_test: bool = True) -> str:
    """Serialize all responses for a form into UTF-8 CSV string."""
    questions = list(form.questions.order_by("order", "created_at"))
    qs = Response.objects.filter(form=form).prefetch_related("answers").order_by("-submitted_at")
    if not include_test:
        qs = qs.filter(is_test=False)

    output = io.StringIO()
    writer = csv.writer(output)

    headers = [
        "Submitted At",
        "Response ID",
        "Device",
        "Duration (s)",
        "Is Test",
    ] + [q.title for q in questions]
    writer.writerow(headers)

    for resp in qs:
        ans_by_qid = {
            str(ans.question_id): ans.value_text
            for ans in resp.answers.all()
            if ans.question_id is not None
        }
        row = [
            timezone.localtime(resp.submitted_at).isoformat(),
            str(resp.id),
            resp.device_type,
            resp.duration_seconds,
            "Yes" if resp.is_test else "No",
        ] + [ans_by_qid.get(str(q.id), "") for q in questions]
        writer.writerow(row)

    return output.getvalue()
