"""Normalized SQLite models for the Typeform Builder clone."""

import os
import re
import uuid
from copy import deepcopy
from django.db import models
from django.utils.text import slugify


def default_welcome_screen() -> dict:
    """Return default WelcomeScreenConfig JSON."""
    return {
        "enabled": True,
        "title": "Hey there! Got 2 minutes?",
        "description": "We'd love to hear your honest feedback.",
        "button_text": "Start",
        "image_url": "",
        "show_time_to_complete": True,
    }


def default_theme_config() -> dict:
    """Return default ThemeConfig JSON (Typeform neutral Pearl white)."""
    return {
        "name": "Pearl white",
        "background_color": "#FFFFFF",
        "background_gradient": "",
        "background_image_url": "",
        "question_color": "#262627",
        "answer_color": "#262627",
        "button_color": "#262627",
        "button_text_color": "#FFFFFF",
        "font_family": "Inter",
        "button_radius": "4px",
        "alignment": "left",
        "size": "md",
    }


def default_form_settings() -> dict:
    """Return default FormSettingsConfig JSON."""
    return {
        "show_progress_bar": True,
        "show_question_numbers": True,
        "show_powered_by": True,
        "allow_keyboard_nav": True,
    }


DEFAULT_QUESTION_SETTINGS = {
    "short_text": {"placeholder": "Type your answer here...", "max_length": 255},
    "long_text": {"placeholder": "Type your answer here...", "max_length": 2000},
    "email": {"placeholder": "name@example.com"},
    "number": {"placeholder": "Type a number...", "min": None, "max": None, "step": 1},
    "multiple_choice": {
        "choices": [
            {"id": "c1", "label": "Option A"},
            {"id": "c2", "label": "Option B"},
        ],
        "allow_multiple": False,
        "randomize": False,
        "allow_other": False,
    },
    "dropdown": {
        "placeholder": "Type or select an option",
        "choices": [
            {"id": "c1", "label": "Option A"},
            {"id": "c2", "label": "Option B"},
        ],
    },
    "yes_no": {"yes_label": "Yes", "no_label": "No"},
    "rating": {"max_rating": 5, "shape": "star"},
    "file_upload": {
        "max_size_mb": 10,
        "allowed_extensions": ["pdf", "png", "jpg", "jpeg", "docx", "txt"],
    },
    "payment": {"amount": 25, "currency": "USD", "is_mocked": True},
}


def default_question_settings_for(question_type: str) -> dict:
    """Return a deep copy of default settings for the given question type."""
    return deepcopy(DEFAULT_QUESTION_SETTINGS.get(question_type, {}))


def generate_unique_slug(base_text: str, exclude_form_id=None) -> str:
    """Generate a unique URL slug for a Form."""
    base_slug = slugify(base_text or "my-new-form")[:100] or "my-new-form"
    candidate = base_slug
    counter = 2
    qs = Form.objects.all()
    if exclude_form_id is not None:
        qs = qs.exclude(id=exclude_form_id)
    while qs.filter(slug=candidate).exists():
        suffix = f"-{counter}"
        candidate = f"{base_slug[: 120 - len(suffix)]}{suffix}"
        counter += 1
    return candidate


def sanitize_filename(filename: str) -> str:
    """Sanitize a user-provided filename to safe ASCII characters."""
    base = os.path.basename(filename or "upload.bin")
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base)
    return cleaned[:200] or "upload.bin"


def upload_path(instance, filename: str) -> str:
    """Return storage path under media/uploads/<form_id>/."""
    safe_name = sanitize_filename(filename)
    return f"uploads/{instance.form_id}/{uuid.uuid4()}_{safe_name}"


class ThemePreset(models.Model):
    """Reusable built-in and custom theme presets."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=80, unique=True)
    slug = models.SlugField(max_length=80, unique=True)
    is_system = models.BooleanField(default=True)
    swatch_color = models.CharField(max_length=20, default="#FFFFFF")
    config = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "name"]

    def __str__(self) -> str:
        return self.name


class Form(models.Model):
    """Root entity for a Typeform."""

    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("published", "Published"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=255, default="My new form")
    slug = models.SlugField(max_length=120, unique=True, db_index=True)
    description = models.TextField(blank=True, default="")
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default="draft", db_index=True
    )
    workspace_name = models.CharField(max_length=100, default="My workspace")
    welcome_screen = models.JSONField(default=default_welcome_screen)
    theme = models.JSONField(default=default_theme_config)
    theme_preset = models.ForeignKey(
        ThemePreset,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="forms",
    )
    settings = models.JSONField(default=default_form_settings)
    published_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True, db_index=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self) -> str:
        return f"{self.title} ({self.status})"


class Question(models.Model):
    """Ordered question block belonging to a Form."""

    QUESTION_TYPES = [
        ("short_text", "Short text"),
        ("long_text", "Long text"),
        ("multiple_choice", "Multiple choice"),
        ("dropdown", "Dropdown"),
        ("email", "Email"),
        ("number", "Number"),
        ("yes_no", "Yes / No"),
        ("rating", "Rating"),
        ("file_upload", "File upload"),
        ("payment", "Payment (Mocked)"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    form = models.ForeignKey(Form, on_delete=models.CASCADE, related_name="questions")
    type = models.CharField(max_length=32, choices=QUESTION_TYPES)
    title = models.CharField(max_length=500, default="Your question here")
    description = models.TextField(blank=True, default="")
    required = models.BooleanField(default=False)
    order = models.PositiveIntegerField(default=0, db_index=True)
    settings = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order", "created_at"]
        indexes = [models.Index(fields=["form", "order"])]

    def __str__(self) -> str:
        return f"[{self.order}] {self.title[:40]}"


class EndingScreen(models.Model):
    """Thank-you/ending screen for a Form."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    form = models.ForeignKey(Form, on_delete=models.CASCADE, related_name="endings")
    order = models.PositiveIntegerField(default=0)
    title = models.CharField(max_length=255, default="Thank you!")
    description = models.TextField(
        blank=True, default="Your response has been recorded."
    )
    button_text = models.CharField(
        max_length=80, blank=True, default="Submit another response"
    )
    button_url = models.URLField(max_length=500, blank=True, default="")
    show_confetti = models.BooleanField(default=False)
    is_default = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["order", "created_at"]

    def __str__(self) -> str:
        return f"Ending {self.order}: {self.title}"


class LogicRule(models.Model):
    """Conditional branching rule evaluated after a source_question is answered."""

    LOGIC_OPERATORS = [
        ("equals", "Equals"),
        ("not_equals", "Not equals"),
        ("contains", "Contains"),
        ("gt", "Greater than"),
        ("lt", "Less than"),
        ("is_answered", "Is answered"),
    ]

    TARGET_TYPES = [
        ("question", "Question"),
        ("ending", "Ending"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    form = models.ForeignKey(Form, on_delete=models.CASCADE, related_name="logic_rules")
    source_question = models.ForeignKey(
        Question, on_delete=models.CASCADE, related_name="outgoing_rules"
    )
    condition_operator = models.CharField(max_length=24, choices=LOGIC_OPERATORS)
    condition_value = models.JSONField(null=True, blank=True)
    target_type = models.CharField(
        max_length=16, choices=TARGET_TYPES, default="question"
    )
    target_question = models.ForeignKey(
        Question,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="incoming_rules",
    )
    target_ending = models.ForeignKey(
        EndingScreen,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="incoming_rules",
    )
    priority = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["source_question__order", "priority", "created_at"]
        indexes = [models.Index(fields=["form", "source_question", "priority"])]

    def __str__(self) -> str:
        return f"Rule({self.source_question_id} {self.condition_operator} -> {self.target_type})"


class FormSession(models.Model):
    """Tracks respondent views, starts, incremental partial answers, and drop-off points."""

    DEVICE_CHOICES = [
        ("desktop", "Desktop"),
        ("mobile", "Mobile"),
        ("tablet", "Tablet"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    form = models.ForeignKey(Form, on_delete=models.CASCADE, related_name="sessions")
    session_token = models.CharField(max_length=64, unique=True, db_index=True)
    is_preview = models.BooleanField(default=False, db_index=True)
    has_started = models.BooleanField(default=False, db_index=True)
    is_completed = models.BooleanField(default=False, db_index=True)
    partial_answers = models.JSONField(default=dict)
    visited_question_ids = models.JSONField(default=list)
    last_question = models.ForeignKey(
        Question, null=True, blank=True, on_delete=models.SET_NULL
    )
    device_type = models.CharField(
        max_length=16, choices=DEVICE_CHOICES, default="desktop"
    )
    duration_seconds = models.PositiveIntegerField(default=0)
    viewed_at = models.DateTimeField(auto_now_add=True, db_index=True)
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-viewed_at"]


class Response(models.Model):
    """Completed submission record."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    form = models.ForeignKey(Form, on_delete=models.CASCADE, related_name="responses")
    session = models.OneToOneField(
        FormSession,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="response",
    )
    ending = models.ForeignKey(
        EndingScreen, null=True, blank=True, on_delete=models.SET_NULL
    )
    is_test = models.BooleanField(default=False, db_index=True)
    duration_seconds = models.PositiveIntegerField(default=0)
    device_type = models.CharField(max_length=16, default="desktop")
    metadata = models.JSONField(default=dict)
    submitted_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-submitted_at"]


class ResponseAnswer(models.Model):
    """Normalized per-question answer belonging to a Response."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    response = models.ForeignKey(
        Response, on_delete=models.CASCADE, related_name="answers"
    )
    question = models.ForeignKey(
        Question, null=True, on_delete=models.SET_NULL, related_name="answers"
    )
    question_title_snapshot = models.CharField(max_length=500, default="")
    question_type_snapshot = models.CharField(max_length=32, default="")
    value_text = models.TextField(blank=True, default="")
    value_json = models.JSONField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=["response", "question"])]


class UploadedFile(models.Model):
    """Metadata for respondent file_upload submissions stored under backend/media/uploads/."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    form = models.ForeignKey(
        Form, on_delete=models.CASCADE, related_name="uploaded_files"
    )
    question = models.ForeignKey(Question, null=True, on_delete=models.SET_NULL)
    file = models.FileField(upload_to=upload_path, max_length=500)
    original_filename = models.CharField(max_length=255)
    content_type = models.CharField(
        max_length=120, default="application/octet-stream"
    )
    size_bytes = models.PositiveBigIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
