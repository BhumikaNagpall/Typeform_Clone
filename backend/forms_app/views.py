"""DRF views for Creator, Public Respondent, Analytics, File Upload, and Export APIs."""

import os
import uuid
from django.db import connection, transaction
from django.db.models import Count, Q
from django.http import FileResponse, HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response as DRFResponse
from rest_framework.views import APIView

from .logic_engine import resolve_ending, validate_submission
from .models import (
    EndingScreen,
    Form,
    FormSession,
    LogicRule,
    Question,
    Response,
    ResponseAnswer,
    ThemePreset,
    UploadedFile,
    default_form_settings,
    default_question_settings_for,
    default_theme_config,
    default_welcome_screen,
    generate_unique_slug,
    sanitize_filename,
)
from .serializers import (
    EndingScreenSerializer,
    FormCreateSerializer,
    FormDetailSerializer,
    FormSummarySerializer,
    FormUpdateSerializer,
    LogicRuleSerializer,
    QuestionCreateSerializer,
    QuestionSerializer,
    ResponseDetailSerializer,
    ResponseListItemSerializer,
    ThemePresetSerializer,
    UploadedFileRefSerializer,
)
from .services import (
    build_form_analytics,
    duplicate_form,
    export_responses_csv,
    generate_test_response,
)

BLOCKED_EXTENSIONS = {
    "exe",
    "bat",
    "cmd",
    "sh",
    "ps1",
    "msi",
    "dll",
    "com",
    "scr",
    "vbs",
    "js",
    "php",
    "py",
    "rb",
    "pl",
    "jar",
    "app",
}

SAFE_INLINE_CONTENT_TYPES = {
    "application/pdf",
    "text/plain",
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/gif",
    "image/webp",
}


def _touch_form(form: Form) -> None:
    Form.objects.filter(id=form.id).update(updated_at=timezone.now())


def _normalize_question_orders(form: Form) -> list[Question]:
    questions = list(form.questions.order_by("order", "created_at"))
    to_update = []
    for idx, q in enumerate(questions):
        if q.order != idx:
            q.order = idx
            to_update.append(q)
    if to_update:
        Question.objects.bulk_update(to_update, ["order"])
    return questions


def _detect_device_type(request, explicit: str | None = None) -> str:
    if explicit in ("desktop", "mobile", "tablet"):
        return explicit
    ua = (request.META.get("HTTP_USER_AGENT") or "").lower()
    if "ipad" in ua or "tablet" in ua:
        return "tablet"
    if "mobile" in ua or "iphone" in ua or "android" in ua:
        return "mobile"
    return "desktop"


class HealthCheckView(APIView):
    """GET /api/health/ - Service & SQLite healthcheck."""

    def get(self, request):
        connection.ensure_connection()
        return DRFResponse(
            {
                "status": "ok",
                "database": "sqlite",
                "timestamp": timezone.now().isoformat(),
            }
        )


class ThemePresetListView(APIView):
    """GET /api/themes/ - List all ThemePreset rows."""

    def get(self, request):
        presets = ThemePreset.objects.all()
        return DRFResponse(ThemePresetSerializer(presets, many=True).data)


class FormListCreateView(APIView):
    """GET/POST /api/forms/"""

    def get(self, request):
        qs = Form.objects.select_related("theme_preset").annotate(
            question_count=Count("questions", distinct=True),
            response_count=Count(
                "responses", filter=Q(responses__is_test=False), distinct=True
            ),
            completed_count=Count(
                "responses", filter=Q(responses__is_test=False), distinct=True
            ),
            view_count=Count(
                "sessions", filter=Q(sessions__is_preview=False), distinct=True
            ),
            start_count=Count(
                "sessions",
                filter=Q(sessions__is_preview=False, sessions__has_started=True),
                distinct=True,
            ),
        )

        search = (request.query_params.get("search") or "").strip()
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(slug__icontains=search)
            )

        status_filter = (request.query_params.get("status") or "").strip()
        if status_filter in ("draft", "published"):
            qs = qs.filter(status=status_filter)

        sort_param = (request.query_params.get("sort") or "updated_at").strip()
        sort_map = {
            "updated_at": "-updated_at",
            "-updated_at": "-updated_at",
            "created_at": "-created_at",
            "-created_at": "-created_at",
            "title": "title",
            "-title": "-title",
            "responses": "-response_count",
            "-responses": "-response_count",
        }
        qs = qs.order_by(sort_map.get(sort_param, "-updated_at"))

        forms = list(qs)
        for f in forms:
            starts = getattr(f, "start_count", 0) or 0
            resps = getattr(f, "response_count", 0) or 0
            f.completion_rate = (
                round(min(100.0, (resps / starts) * 100.0), 1) if starts > 0 else 0.0
            )

        return DRFResponse(FormSummarySerializer(forms, many=True).data)

    @transaction.atomic
    def post(self, request):
        serializer = FormCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        title = (data.get("title") or "My new form").strip() or "My new form"
        welcome = dict(default_welcome_screen())
        if isinstance(data.get("welcome_screen"), dict):
            welcome.update(data["welcome_screen"])
        theme = dict(default_theme_config())
        if isinstance(data.get("theme"), dict):
            theme.update(data["theme"])
        form_settings = dict(default_form_settings())
        if isinstance(data.get("settings"), dict):
            form_settings.update(data["settings"])

        pearl_preset = ThemePreset.objects.filter(slug="pearl-white").first()

        form = Form.objects.create(
            title=title,
            slug=generate_unique_slug(title),
            description=data.get("description", ""),
            status="draft",
            workspace_name=data.get("workspace_name", "My workspace"),
            welcome_screen=welcome,
            theme=theme,
            theme_preset=pearl_preset,
            settings=form_settings,
        )

        Question.objects.create(
            form=form,
            type="short_text",
            title="What is your name?",
            description="",
            required=False,
            order=0,
            settings=default_question_settings_for("short_text"),
        )

        EndingScreen.objects.create(
            form=form,
            order=0,
            title="Thank you!",
            description="Your response has been recorded.",
            button_text="Submit another response",
            button_url="",
            show_confetti=False,
            is_default=True,
        )

        form = (
            Form.objects.prefetch_related("questions", "endings", "logic_rules")
            .get(id=form.id)
        )
        return DRFResponse(
            FormDetailSerializer(form).data, status=status.HTTP_201_CREATED
        )


class FormDetailView(APIView):
    """GET/PATCH/DELETE /api/forms/<uuid:form_id>/"""

    def _get_form(self, form_id):
        return get_object_or_404(
            Form.objects.prefetch_related("questions", "endings", "logic_rules"),
            id=form_id,
        )

    def get(self, request, form_id):
        form = self._get_form(form_id)
        return DRFResponse(FormDetailSerializer(form).data)

    def patch(self, request, form_id):
        form = self._get_form(form_id)
        serializer = FormUpdateSerializer(form, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        form = self._get_form(form_id)
        return DRFResponse(FormDetailSerializer(form).data)

    def delete(self, request, form_id):
        form = get_object_or_404(Form, id=form_id)
        form.delete()
        return DRFResponse(status=status.HTTP_204_NO_CONTENT)


class FormDuplicateView(APIView):
    """POST /api/forms/<uuid:form_id>/duplicate/"""

    def post(self, request, form_id):
        source = get_object_or_404(Form, id=form_id)
        cloned = duplicate_form(source)
        cloned = Form.objects.prefetch_related("questions", "endings", "logic_rules").get(
            id=cloned.id
        )
        return DRFResponse(
            FormDetailSerializer(cloned).data, status=status.HTTP_201_CREATED
        )


class FormPublishView(APIView):
    """POST /api/forms/<uuid:form_id>/publish/"""

    def post(self, request, form_id):
        form = get_object_or_404(Form, id=form_id)
        requested_status = request.data.get("status", "published")
        if requested_status not in ("published", "draft"):
            return DRFResponse(
                {
                    "detail": "Invalid status.",
                    "errors": {"status": ["Must be 'published' or 'draft'."]},
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        form.status = requested_status
        if requested_status == "published" and form.published_at is None:
            form.published_at = timezone.now()
        form.save()

        form = Form.objects.prefetch_related("questions", "endings", "logic_rules").get(
            id=form.id
        )
        return DRFResponse(FormDetailSerializer(form).data)


class QuestionCreateView(APIView):
    """POST /api/forms/<uuid:form_id>/questions/"""

    @transaction.atomic
    def post(self, request, form_id):
        form = get_object_or_404(Form, id=form_id)
        serializer = QuestionCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        qtype = data["type"]
        merged_settings = default_question_settings_for(qtype)
        if isinstance(data.get("settings"), dict):
            merged_settings.update(data["settings"])

        existing = list(form.questions.order_by("order", "created_at"))
        target_order = data.get("order")
        if target_order is None or target_order > len(existing):
            target_order = len(existing)
        else:
            for q in existing:
                if q.order >= target_order:
                    q.order += 1
            Question.objects.bulk_update(
                [q for q in existing if q.order > target_order], ["order"]
            )

        question = Question.objects.create(
            form=form,
            type=qtype,
            title=data.get("title") or "Your question here",
            description=data.get("description", ""),
            required=data.get("required", False),
            order=target_order,
            settings=merged_settings,
        )
        _normalize_question_orders(form)
        question.refresh_from_db()
        _touch_form(form)
        return DRFResponse(
            QuestionSerializer(question).data, status=status.HTTP_201_CREATED
        )


class QuestionDetailView(APIView):
    """PATCH/DELETE /api/forms/<uuid:form_id>/questions/<uuid:question_id>/"""

    def patch(self, request, form_id, question_id):
        form = get_object_or_404(Form, id=form_id)
        question = get_object_or_404(Question, id=question_id, form=form)

        payload = dict(request.data)
        if "settings" in payload and isinstance(payload["settings"], dict):
            merged = dict(question.settings or {})
            merged.update(payload["settings"])
            payload["settings"] = merged
        elif "type" in payload and payload["type"] != question.type:
            payload["settings"] = default_question_settings_for(payload["type"])

        serializer = QuestionSerializer(question, data=payload, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        _touch_form(form)
        return DRFResponse(serializer.data)

    @transaction.atomic
    def delete(self, request, form_id, question_id):
        form = get_object_or_404(Form, id=form_id)
        question = get_object_or_404(Question, id=question_id, form=form)
        question.delete()
        _normalize_question_orders(form)
        _touch_form(form)
        return DRFResponse(status=status.HTTP_204_NO_CONTENT)


class QuestionDuplicateView(APIView):
    """POST /api/forms/<uuid:form_id>/questions/<uuid:question_id>/duplicate/"""

    @transaction.atomic
    def post(self, request, form_id, question_id):
        form = get_object_or_404(Form, id=form_id)
        orig = get_object_or_404(Question, id=question_id, form=form)

        target_order = orig.order + 1
        later = list(form.questions.filter(order__gte=target_order))
        for q in later:
            q.order += 1
        if later:
            Question.objects.bulk_update(later, ["order"])

        cloned = Question.objects.create(
            form=form,
            type=orig.type,
            title=f"{orig.title} (Copy)"[:500],
            description=orig.description,
            required=orig.required,
            order=target_order,
            settings=dict(orig.settings or {}),
        )
        _normalize_question_orders(form)
        cloned.refresh_from_db()
        _touch_form(form)
        return DRFResponse(
            QuestionSerializer(cloned).data, status=status.HTTP_201_CREATED
        )


class QuestionReorderView(APIView):
    """POST /api/forms/<uuid:form_id>/questions/reorder/"""

    @transaction.atomic
    def post(self, request, form_id):
        form = get_object_or_404(Form, id=form_id)
        question_ids = request.data.get("question_ids")
        if not isinstance(question_ids, list) or not question_ids:
            return DRFResponse(
                {
                    "detail": "question_ids must be a non-empty list of UUIDs.",
                    "errors": {"question_ids": ["Provide ordered question UUIDs."]},
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        questions = {str(q.id): q for q in form.questions.all()}
        ordered_objs: list[Question] = []
        seen: set[str] = set()

        for raw_id in question_ids:
            sid = str(raw_id)
            if sid not in questions:
                return DRFResponse(
                    {
                        "detail": f"Question {sid} does not belong to this form.",
                        "errors": {"question_ids": [f"Unknown question {sid}."]},
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if sid not in seen:
                seen.add(sid)
                ordered_objs.append(questions[sid])

        # Append any questions not explicitly listed at the end preserving existing order
        for q in form.questions.order_by("order", "created_at"):
            if str(q.id) not in seen:
                ordered_objs.append(q)

        for idx, q in enumerate(ordered_objs):
            q.order = idx
        Question.objects.bulk_update(ordered_objs, ["order"])
        _touch_form(form)

        return DRFResponse(QuestionSerializer(ordered_objs, many=True).data)


class EndingCreateView(APIView):
    """POST /api/forms/<uuid:form_id>/endings/"""

    @transaction.atomic
    def post(self, request, form_id):
        form = get_object_or_404(Form, id=form_id)
        serializer = EndingScreenSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        order = form.endings.count()
        is_default = bool(data.get("is_default", False))
        if is_default:
            form.endings.update(is_default=False)

        ending = EndingScreen.objects.create(
            form=form,
            order=order,
            title=data.get("title", "Thank you!"),
            description=data.get("description", "Your response has been recorded."),
            button_text=data.get("button_text", "Submit another response"),
            button_url=data.get("button_url", ""),
            show_confetti=data.get("show_confetti", False),
            is_default=is_default,
        )
        _touch_form(form)
        return DRFResponse(
            EndingScreenSerializer(ending).data, status=status.HTTP_201_CREATED
        )


class EndingDetailView(APIView):
    """PATCH/DELETE /api/forms/<uuid:form_id>/endings/<uuid:ending_id>/"""

    @transaction.atomic
    def patch(self, request, form_id, ending_id):
        form = get_object_or_404(Form, id=form_id)
        ending = get_object_or_404(EndingScreen, id=ending_id, form=form)
        serializer = EndingScreenSerializer(ending, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)

        if serializer.validated_data.get("is_default") is True:
            form.endings.exclude(id=ending.id).update(is_default=False)

        serializer.save()
        _touch_form(form)
        return DRFResponse(serializer.data)

    @transaction.atomic
    def delete(self, request, form_id, ending_id):
        form = get_object_or_404(Form, id=form_id)
        ending = get_object_or_404(EndingScreen, id=ending_id, form=form)
        if form.endings.count() <= 1:
            return DRFResponse(
                {
                    "detail": "Cannot delete the last remaining ending screen.",
                    "errors": {"ending": ["At least one ending screen is required."]},
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        was_default = ending.is_default
        ending.delete()
        remaining = list(form.endings.order_by("order", "created_at"))
        for idx, e in enumerate(remaining):
            e.order = idx
        if was_default and remaining:
            remaining[0].is_default = True
        EndingScreen.objects.bulk_update(remaining, ["order", "is_default"])
        _touch_form(form)
        return DRFResponse(status=status.HTTP_204_NO_CONTENT)


class LogicRuleCreateView(APIView):
    """POST /api/forms/<uuid:form_id>/logic-rules/"""

    def post(self, request, form_id):
        form = get_object_or_404(Form, id=form_id)
        serializer = LogicRuleSerializer(data=request.data, context={"form": form})
        serializer.is_valid(raise_exception=True)
        rule = serializer.save(form=form)
        _touch_form(form)
        return DRFResponse(
            LogicRuleSerializer(rule).data, status=status.HTTP_201_CREATED
        )


class LogicRuleDetailView(APIView):
    """PATCH/DELETE /api/forms/<uuid:form_id>/logic-rules/<uuid:rule_id>/"""

    def patch(self, request, form_id, rule_id):
        form = get_object_or_404(Form, id=form_id)
        rule = get_object_or_404(LogicRule, id=rule_id, form=form)
        serializer = LogicRuleSerializer(
            rule, data=request.data, partial=True, context={"form": form}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        _touch_form(form)
        return DRFResponse(serializer.data)

    def delete(self, request, form_id, rule_id):
        form = get_object_or_404(Form, id=form_id)
        rule = get_object_or_404(LogicRule, id=rule_id, form=form)
        rule.delete()
        _touch_form(form)
        return DRFResponse(status=status.HTTP_204_NO_CONTENT)


class PublicFormDetailView(APIView):
    """GET /api/public/forms/<slug:slug>/"""

    def get(self, request, slug):
        form = get_object_or_404(
            Form.objects.prefetch_related("questions", "endings", "logic_rules"),
            slug=slug,
        )
        if form.status != "published":
            return DRFResponse(
                {"detail": "This form is not currently published."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return DRFResponse(FormDetailSerializer(form).data)


class PublicSessionCreateView(APIView):
    """POST /api/public/forms/<slug:slug>/sessions/"""

    def post(self, request, slug):
        form = get_object_or_404(Form, slug=slug)
        is_preview = bool(request.data.get("is_preview", False))
        if form.status != "published" and not is_preview:
            return DRFResponse(
                {"detail": "Form is not published."},
                status=status.HTTP_404_NOT_FOUND,
            )

        token = (request.data.get("session_token") or "").strip() or str(uuid.uuid4())
        device_type = _detect_device_type(request, request.data.get("device_type"))

        session, created = FormSession.objects.get_or_create(
            session_token=token,
            defaults={
                "form": form,
                "is_preview": is_preview,
                "device_type": device_type,
            },
        )
        if not created and session.form_id != form.id:
            token = str(uuid.uuid4())
            session = FormSession.objects.create(
                form=form,
                session_token=token,
                is_preview=is_preview,
                device_type=device_type,
            )

        return DRFResponse(
            {
                "session_token": session.session_token,
                "viewed_at": session.viewed_at.isoformat(),
            },
            status=status.HTTP_201_CREATED,
        )


class PublicSessionUpdateView(APIView):
    """PATCH /api/public/forms/<slug:slug>/sessions/<str:token>/"""

    def patch(self, request, slug, token):
        form = get_object_or_404(Form, slug=slug)
        session = get_object_or_404(FormSession, form=form, session_token=token)

        data = request.data
        if "has_started" in data:
            has_started = bool(data["has_started"])
            if has_started and not session.has_started:
                session.has_started = True
                if session.started_at is None:
                    session.started_at = timezone.now()

        if "partial_answers" in data and isinstance(data["partial_answers"], dict):
            merged = dict(session.partial_answers or {})
            merged.update(data["partial_answers"])
            session.partial_answers = merged
            if not session.has_started and merged:
                session.has_started = True
                if session.started_at is None:
                    session.started_at = timezone.now()

        if "visited_question_ids" in data and isinstance(
            data["visited_question_ids"], list
        ):
            session.visited_question_ids = [
                str(q) for q in data["visited_question_ids"]
            ]

        if "last_question_id" in data:
            lq_id = data["last_question_id"]
            if lq_id:
                q = form.questions.filter(id=lq_id).first()
                if q:
                    session.last_question = q
            else:
                session.last_question = None

        if "duration_seconds" in data:
            try:
                session.duration_seconds = max(0, int(data["duration_seconds"]))
            except (TypeError, ValueError):
                pass

        if "device_type" in data and data["device_type"] in (
            "desktop",
            "mobile",
            "tablet",
        ):
            session.device_type = data["device_type"]

        session.save()
        return DRFResponse(
            {
                "session_token": session.session_token,
                "has_started": session.has_started,
                "updated_at": session.updated_at.isoformat(),
            }
        )


class PublicFileUploadView(APIView):
    """POST /api/public/forms/<slug:slug>/upload/"""

    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, slug):
        form = get_object_or_404(Form, slug=slug)
        is_preview = request.query_params.get("preview") == "1"
        if form.status != "published" and not is_preview:
            return DRFResponse(
                {"detail": "Form is not published."},
                status=status.HTTP_404_NOT_FOUND,
            )

        uploaded = request.FILES.get("file")
        if not uploaded:
            return DRFResponse(
                {
                    "detail": "No file was provided.",
                    "errors": {"file": ["Please select a file to upload."]},
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        question = None
        question_id = request.data.get("question_id")
        if question_id:
            question = form.questions.filter(id=question_id).first()

        safe_name = sanitize_filename(uploaded.name)
        ext = os.path.splitext(safe_name)[1].lstrip(".").lower()

        if not ext or ext in BLOCKED_EXTENSIONS:
            return DRFResponse(
                {
                    "detail": f"File type '.{ext or 'unknown'}' is not allowed for security reasons.",
                    "errors": {"file": ["Executable or unknown file types are blocked."]},
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        q_settings = (question.settings if question else {}) or {}
        allowed_exts = q_settings.get("allowed_extensions")
        if allowed_exts:
            normalized_allowed = {
                str(e).lstrip(".").lower() for e in allowed_exts if e
            }
            if ext not in normalized_allowed:
                return DRFResponse(
                    {
                        "detail": f"File extension '.{ext}' is not allowed. Allowed: {', '.join(sorted(normalized_allowed))}.",
                        "errors": {
                            "file": [
                                f"Allowed extensions: {', '.join(sorted(normalized_allowed))}."
                            ]
                        },
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        max_size_mb = float(q_settings.get("max_size_mb") or 10)
        max_bytes = int(max_size_mb * 1024 * 1024)
        if uploaded.size > max_bytes:
            return DRFResponse(
                {
                    "detail": f"File exceeds maximum size of {int(max_size_mb)} MB.",
                    "errors": {"file": [f"Maximum file size is {int(max_size_mb)} MB."]},
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        uf = UploadedFile.objects.create(
            form=form,
            question=question,
            file=uploaded,
            original_filename=safe_name,
            content_type=getattr(uploaded, "content_type", None)
            or "application/octet-stream",
            size_bytes=uploaded.size,
        )

        return DRFResponse(
            UploadedFileRefSerializer(uf).data, status=status.HTTP_201_CREATED
        )


class FileDownloadView(APIView):
    """GET /api/files/<uuid:file_id>/download/"""

    def get(self, request, file_id):
        uf = get_object_or_404(UploadedFile, id=file_id)
        if not uf.file or not uf.file.storage.exists(uf.file.name):
            return DRFResponse(
                {"detail": "Stored file not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        inline_requested = request.query_params.get("inline") == "1"
        content_type = uf.content_type or "application/octet-stream"
        can_inline = inline_requested and content_type in SAFE_INLINE_CONTENT_TYPES
        disposition = "inline" if can_inline else "attachment"

        file_handle = uf.file.open("rb")
        resp = FileResponse(file_handle, content_type=content_type)
        resp["Content-Disposition"] = f'{disposition}; filename="{uf.original_filename}"'
        resp["X-Content-Type-Options"] = "nosniff"
        return resp


def _handle_form_submission(request, form: Form, is_preview_submit: bool = False):
    data = request.data
    answers_list = data.get("answers", [])
    if not isinstance(answers_list, list):
        return DRFResponse(
            {
                "detail": "answers must be a list.",
                "errors": {"answers": ["Expected a list of answer objects."]},
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    visited_ids = data.get("visited_question_ids")
    if visited_ids is not None and not isinstance(visited_ids, list):
        visited_ids = None

    is_valid, errors, normalized_answers, answers_map = validate_submission(
        form, answers_list, visited_question_ids=visited_ids
    )
    if not is_valid:
        return DRFResponse(
            {
                "detail": "Validation failed for one or more questions.",
                "errors": errors,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    ending = resolve_ending(
        form, answers_map, requested_ending_id=data.get("ending_id")
    )

    session = None
    session_token = (data.get("session_token") or "").strip()
    if session_token:
        session = FormSession.objects.filter(
            form=form, session_token=session_token
        ).first()

    try:
        duration_seconds = max(0, int(data.get("duration_seconds") or 0))
    except (TypeError, ValueError):
        duration_seconds = 0

    device_type = _detect_device_type(request, data.get("device_type"))

    with transaction.atomic():
        if session is not None:
            session.is_completed = True
            session.has_started = True
            if session.started_at is None:
                session.started_at = timezone.now()
            session.completed_at = timezone.now()
            if duration_seconds:
                session.duration_seconds = duration_seconds
            if visited_ids is not None:
                session.visited_question_ids = [str(v) for v in visited_ids]
            session.save()

        resp = Response.objects.create(
            form=form,
            session=session,
            ending=ending,
            is_test=is_preview_submit,
            duration_seconds=duration_seconds,
            device_type=device_type,
            metadata={
                "user_agent": request.META.get("HTTP_USER_AGENT", ""),
                "visited_question_ids": [str(v) for v in (visited_ids or [])],
            },
        )

        for item in normalized_answers:
            ResponseAnswer.objects.create(
                response=resp,
                question=item["question"],
                question_title_snapshot=item["question_title_snapshot"],
                question_type_snapshot=item["question_type_snapshot"],
                value_json=item["value_json"],
                value_text=item["value_text"],
            )

    return DRFResponse(
        {
            "response_id": str(resp.id),
            "submitted_at": resp.submitted_at.isoformat(),
            "ending": EndingScreenSerializer(ending).data if ending else None,
        },
        status=status.HTTP_201_CREATED,
    )


class PublicSubmitView(APIView):
    """POST /api/public/forms/<slug:slug>/submit/"""

    def post(self, request, slug):
        form = get_object_or_404(Form, slug=slug)
        is_preview = request.query_params.get("preview") == "1"
        if form.status != "published" and not is_preview:
            return DRFResponse(
                {"detail": "Form is not published."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return _handle_form_submission(request, form, is_preview_submit=is_preview)


class PreviewSubmitView(APIView):
    """POST /api/forms/<uuid:form_id>/preview-submit/"""

    def post(self, request, form_id):
        form = get_object_or_404(Form, id=form_id)
        return _handle_form_submission(request, form, is_preview_submit=True)


class FormResponsesListView(APIView):
    """GET /api/forms/<uuid:form_id>/responses/"""

    def get(self, request, form_id):
        form = get_object_or_404(Form, id=form_id)
        qs = (
            Response.objects.filter(form=form)
            .prefetch_related("answers")
            .order_by("-submitted_at")
        )

        include_test = (request.query_params.get("include_test") or "true").lower()
        if include_test == "false":
            qs = qs.filter(is_test=False)

        search = (request.query_params.get("search") or "").strip()
        if search:
            qs = qs.filter(
                Q(answers__value_text__icontains=search)
                | Q(device_type__icontains=search)
                | Q(id__icontains=search)
            ).distinct()

        try:
            limit = min(200, max(1, int(request.query_params.get("limit", 50))))
        except (TypeError, ValueError):
            limit = 50
        try:
            offset = max(0, int(request.query_params.get("offset", 0)))
        except (TypeError, ValueError):
            offset = 0

        total_count = qs.count()
        page = list(qs[offset : offset + limit])

        return DRFResponse(
            {
                "count": total_count,
                "results": ResponseListItemSerializer(page, many=True).data,
            }
        )


class FormResponseDetailView(APIView):
    """GET/DELETE /api/forms/<uuid:form_id>/responses/<uuid:response_id>/"""

    def get(self, request, form_id, response_id):
        form = get_object_or_404(Form, id=form_id)
        resp = get_object_or_404(
            Response.objects.select_related("ending").prefetch_related("answers"),
            id=response_id,
            form=form,
        )
        return DRFResponse(ResponseDetailSerializer(resp).data)

    def delete(self, request, form_id, response_id):
        form = get_object_or_404(Form, id=form_id)
        resp = get_object_or_404(Response, id=response_id, form=form)
        resp.delete()
        return DRFResponse(status=status.HTTP_204_NO_CONTENT)


class GenerateTestResponseView(APIView):
    """POST /api/forms/<uuid:form_id>/responses/generate-test/"""

    def post(self, request, form_id):
        form = get_object_or_404(Form, id=form_id)
        resp = generate_test_response(form)
        resp = (
            Response.objects.select_related("ending")
            .prefetch_related("answers")
            .get(id=resp.id)
        )
        return DRFResponse(
            ResponseDetailSerializer(resp).data, status=status.HTTP_201_CREATED
        )


class FormAnalyticsView(APIView):
    """GET /api/forms/<uuid:form_id>/analytics/"""

    def get(self, request, form_id):
        form = get_object_or_404(Form, id=form_id)
        include_test = (
            (request.query_params.get("include_test") or "false").lower() == "true"
        )
        return DRFResponse(build_form_analytics(form, include_test=include_test))


class ExportResponsesCSVView(APIView):
    """GET /api/forms/<uuid:form_id>/responses/export/"""

    def get(self, request, form_id):
        form = get_object_or_404(Form, id=form_id)
        include_test = (request.query_params.get("include_test") or "true").lower() != "false"
        csv_data = export_responses_csv(form, include_test=include_test)
        http_resp = HttpResponse(csv_data, content_type="text/csv; charset=utf-8")
        http_resp["Content-Disposition"] = (
            f'attachment; filename="{form.slug}-responses.csv"'
        )
        return http_resp
