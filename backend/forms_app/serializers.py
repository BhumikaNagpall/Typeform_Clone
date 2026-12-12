"""DRF serializers matching docs/ARCHITECTURE.md Sections 5 and 6."""

from rest_framework import serializers
from .models import (
    EndingScreen,
    Form,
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
)


class ThemePresetSerializer(serializers.ModelSerializer):
    class Meta:
        model = ThemePreset
        fields = ["id", "name", "slug", "is_system", "swatch_color", "config"]


class QuestionSerializer(serializers.ModelSerializer):
    form = serializers.UUIDField(source="form_id", read_only=True)

    class Meta:
        model = Question
        fields = [
            "id",
            "form",
            "type",
            "title",
            "description",
            "required",
            "order",
            "settings",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "form", "created_at", "updated_at"]

    def validate_settings(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("Settings must be a JSON object.")
        return value


class QuestionCreateSerializer(serializers.ModelSerializer):
    title = serializers.CharField(required=False, allow_blank=True, default="Your question here")
    description = serializers.CharField(required=False, allow_blank=True, default="")
    required = serializers.BooleanField(required=False, default=False)
    order = serializers.IntegerField(required=False, min_value=0)
    settings = serializers.JSONField(required=False)

    class Meta:
        model = Question
        fields = ["type", "title", "description", "required", "order", "settings"]

    def validate_settings(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("Settings must be a JSON object.")
        return value


class EndingScreenSerializer(serializers.ModelSerializer):
    form = serializers.UUIDField(source="form_id", read_only=True)
    button_url = serializers.CharField(required=False, allow_blank=True, default="")

    class Meta:
        model = EndingScreen
        fields = [
            "id",
            "form",
            "order",
            "title",
            "description",
            "button_text",
            "button_url",
            "show_confetti",
            "is_default",
        ]
        read_only_fields = ["id", "form"]

    def validate_button_url(self, value):
        val = (value or "").strip()
        if not val:
            return ""
        if not (val.startswith("http://") or val.startswith("https://")):
            raise serializers.ValidationError("Button URL must start with http:// or https://")
        return val


class LogicRuleSerializer(serializers.ModelSerializer):
    form = serializers.UUIDField(source="form_id", read_only=True)

    class Meta:
        model = LogicRule
        fields = [
            "id",
            "form",
            "source_question",
            "condition_operator",
            "condition_value",
            "target_type",
            "target_question",
            "target_ending",
            "priority",
        ]
        read_only_fields = ["id", "form"]

    def validate(self, attrs):
        form = self.context.get("form") or (self.instance.form if self.instance else None)
        source_question = attrs.get(
            "source_question", self.instance.source_question if self.instance else None
        )
        target_type = attrs.get(
            "target_type", self.instance.target_type if self.instance else "question"
        )
        target_question = attrs.get(
            "target_question", self.instance.target_question if self.instance else None
        )
        target_ending = attrs.get(
            "target_ending", self.instance.target_ending if self.instance else None
        )

        if form is None:
            return attrs

        if source_question is None or source_question.form_id != form.id:
            raise serializers.ValidationError(
                {"source_question": "Source question must belong to this form."}
            )

        if target_type == "question":
            if target_question is None:
                raise serializers.ValidationError(
                    {"target_question": "Target question is required when target_type is 'question'."}
                )
            if target_question.form_id != form.id:
                raise serializers.ValidationError(
                    {"target_question": "Target question must belong to this form."}
                )
            if target_question.id == source_question.id:
                raise serializers.ValidationError(
                    {"target_question": "Target question cannot be the same as source question."}
                )
            attrs["target_ending"] = None
        elif target_type == "ending":
            if target_ending is None:
                raise serializers.ValidationError(
                    {"target_ending": "Target ending is required when target_type is 'ending'."}
                )
            if target_ending.form_id != form.id:
                raise serializers.ValidationError(
                    {"target_ending": "Target ending must belong to this form."}
                )
            attrs["target_question"] = None

        return attrs


class FormSummarySerializer(serializers.ModelSerializer):
    question_count = serializers.IntegerField(read_only=True)
    response_count = serializers.IntegerField(read_only=True)
    completed_count = serializers.IntegerField(read_only=True)
    view_count = serializers.IntegerField(read_only=True)
    completion_rate = serializers.FloatField(read_only=True)
    theme_swatch = serializers.SerializerMethodField()

    class Meta:
        model = Form
        fields = [
            "id",
            "title",
            "slug",
            "status",
            "question_count",
            "response_count",
            "completed_count",
            "view_count",
            "completion_rate",
            "theme_swatch",
            "updated_at",
            "created_at",
        ]

    def get_theme_swatch(self, obj: Form) -> str:
        if obj.theme_preset and obj.theme_preset.swatch_color:
            return obj.theme_preset.swatch_color
        theme = obj.theme or {}
        return theme.get("button_color") or theme.get("background_color") or "#262627"


class FormDetailSerializer(serializers.ModelSerializer):
    questions = QuestionSerializer(many=True, read_only=True)
    endings = EndingScreenSerializer(many=True, read_only=True)
    logic_rules = LogicRuleSerializer(many=True, read_only=True)
    theme_preset = serializers.UUIDField(source="theme_preset_id", allow_null=True, read_only=True)

    class Meta:
        model = Form
        fields = [
            "id",
            "title",
            "slug",
            "description",
            "status",
            "workspace_name",
            "welcome_screen",
            "theme",
            "theme_preset",
            "settings",
            "questions",
            "endings",
            "logic_rules",
            "published_at",
            "created_at",
            "updated_at",
        ]


class FormCreateSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=255, required=False, default="My new form")
    description = serializers.CharField(required=False, allow_blank=True, default="")
    workspace_name = serializers.CharField(max_length=100, required=False, default="My workspace")
    welcome_screen = serializers.JSONField(required=False)
    theme = serializers.JSONField(required=False)
    settings = serializers.JSONField(required=False)


class FormUpdateSerializer(serializers.ModelSerializer):
    theme_preset_id = serializers.UUIDField(required=False, allow_null=True, write_only=True)
    theme_preset = serializers.UUIDField(required=False, allow_null=True)
    slug = serializers.SlugField(max_length=120, required=False)

    class Meta:
        model = Form
        fields = [
            "title",
            "slug",
            "description",
            "workspace_name",
            "welcome_screen",
            "theme",
            "theme_preset",
            "theme_preset_id",
            "settings",
        ]

    def validate_slug(self, value):
        form = self.instance
        if Form.objects.exclude(id=form.id).filter(slug=value).exists():
            raise serializers.ValidationError("This slug is already in use.")
        return value

    def update(self, instance: Form, validated_data: dict) -> Form:
        preset_uuid = validated_data.pop("theme_preset_id", serializers.empty)
        if preset_uuid is serializers.empty:
            preset_uuid = validated_data.pop("theme_preset", serializers.empty)
        else:
            validated_data.pop("theme_preset", None)

        if preset_uuid is not serializers.empty:
            if preset_uuid is None:
                instance.theme_preset = None
            else:
                preset = ThemePreset.objects.filter(id=preset_uuid).first()
                if preset is None:
                    raise serializers.ValidationError({"theme_preset": "Theme preset not found."})
                instance.theme_preset = preset
                if "theme" not in validated_data:
                    instance.theme = dict(preset.config)

        for json_field, default_fn in [
            ("welcome_screen", default_welcome_screen),
            ("theme", default_theme_config),
            ("settings", default_form_settings),
        ]:
            if json_field in validated_data:
                incoming = validated_data.pop(json_field)
                if not isinstance(incoming, dict):
                    raise serializers.ValidationError({json_field: "Must be a JSON object."})
                merged = dict(default_fn())
                merged.update(getattr(instance, json_field) or {})
                merged.update(incoming)
                setattr(instance, json_field, merged)

        for attr, val in validated_data.items():
            setattr(instance, attr, val)

        instance.save()
        return instance


class ResponseAnswerSerializer(serializers.ModelSerializer):
    question = serializers.UUIDField(source="question_id", allow_null=True, read_only=True)

    class Meta:
        model = ResponseAnswer
        fields = [
            "id",
            "question",
            "question_title_snapshot",
            "question_type_snapshot",
            "value_text",
            "value_json",
        ]


class ResponseListItemSerializer(serializers.ModelSerializer):
    form = serializers.UUIDField(source="form_id", read_only=True)
    answers = ResponseAnswerSerializer(many=True, read_only=True)
    answers_preview = serializers.SerializerMethodField()

    class Meta:
        model = Response
        fields = [
            "id",
            "form",
            "is_test",
            "duration_seconds",
            "device_type",
            "submitted_at",
            "answers_preview",
            "answers",
        ]

    def get_answers_preview(self, obj: Response) -> dict[str, str]:
        preview: dict[str, str] = {}
        for ans in obj.answers.all():
            key = str(ans.question_id) if ans.question_id else ans.question_title_snapshot
            preview[key] = ans.value_text
        return preview


class ResponseDetailSerializer(ResponseListItemSerializer):
    ending = EndingScreenSerializer(read_only=True)

    class Meta(ResponseListItemSerializer.Meta):
        fields = ResponseListItemSerializer.Meta.fields + ["ending", "metadata"]


class UploadedFileRefSerializer(serializers.ModelSerializer):
    file_id = serializers.UUIDField(source="id", read_only=True)
    filename = serializers.CharField(source="original_filename", read_only=True)
    download_url = serializers.SerializerMethodField()

    class Meta:
        model = UploadedFile
        fields = ["file_id", "filename", "content_type", "size_bytes", "download_url"]

    def get_download_url(self, obj: UploadedFile) -> str:
        return f"/api/files/{obj.id}/download/"
