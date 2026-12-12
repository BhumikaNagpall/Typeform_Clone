"""URL routing for forms_app API endpoints."""

from django.urls import path
from . import views

urlpatterns = [
    path("health/", views.HealthCheckView.as_view(), name="health-check"),
    path("themes/", views.ThemePresetListView.as_view(), name="theme-list"),
    # Creator Form CRUD
    path("forms/", views.FormListCreateView.as_view(), name="form-list-create"),
    path("forms/<uuid:form_id>/", views.FormDetailView.as_view(), name="form-detail"),
    path(
        "forms/<uuid:form_id>/duplicate/",
        views.FormDuplicateView.as_view(),
        name="form-duplicate",
    ),
    path(
        "forms/<uuid:form_id>/publish/",
        views.FormPublishView.as_view(),
        name="form-publish",
    ),
    path(
        "forms/<uuid:form_id>/preview-submit/",
        views.PreviewSubmitView.as_view(),
        name="form-preview-submit",
    ),
    # Questions
    path(
        "forms/<uuid:form_id>/questions/",
        views.QuestionCreateView.as_view(),
        name="question-create",
    ),
    path(
        "forms/<uuid:form_id>/questions/reorder/",
        views.QuestionReorderView.as_view(),
        name="question-reorder",
    ),
    path(
        "forms/<uuid:form_id>/questions/<uuid:question_id>/",
        views.QuestionDetailView.as_view(),
        name="question-detail",
    ),
    path(
        "forms/<uuid:form_id>/questions/<uuid:question_id>/duplicate/",
        views.QuestionDuplicateView.as_view(),
        name="question-duplicate",
    ),
    # Endings
    path(
        "forms/<uuid:form_id>/endings/",
        views.EndingCreateView.as_view(),
        name="ending-create",
    ),
    path(
        "forms/<uuid:form_id>/endings/<uuid:ending_id>/",
        views.EndingDetailView.as_view(),
        name="ending-detail",
    ),
    # Logic rules
    path(
        "forms/<uuid:form_id>/logic-rules/",
        views.LogicRuleCreateView.as_view(),
        name="logic-rule-create",
    ),
    path(
        "forms/<uuid:form_id>/logic-rules/<uuid:rule_id>/",
        views.LogicRuleDetailView.as_view(),
        name="logic-rule-detail",
    ),
    # Responses, Analytics & Export
    path(
        "forms/<uuid:form_id>/responses/",
        views.FormResponsesListView.as_view(),
        name="form-responses-list",
    ),
    path(
        "forms/<uuid:form_id>/responses/generate-test/",
        views.GenerateTestResponseView.as_view(),
        name="form-generate-test-response",
    ),
    path(
        "forms/<uuid:form_id>/responses/export/",
        views.ExportResponsesCSVView.as_view(),
        name="form-responses-export",
    ),
    path(
        "forms/<uuid:form_id>/responses/<uuid:response_id>/",
        views.FormResponseDetailView.as_view(),
        name="form-response-detail",
    ),
    path(
        "forms/<uuid:form_id>/analytics/",
        views.FormAnalyticsView.as_view(),
        name="form-analytics",
    ),
    # Public Respondent & File Endpoints
    path(
        "public/forms/<slug:slug>/",
        views.PublicFormDetailView.as_view(),
        name="public-form-detail",
    ),
    path(
        "public/forms/<slug:slug>/sessions/",
        views.PublicSessionCreateView.as_view(),
        name="public-session-create",
    ),
    path(
        "public/forms/<slug:slug>/sessions/<str:token>/",
        views.PublicSessionUpdateView.as_view(),
        name="public-session-update",
    ),
    path(
        "public/forms/<slug:slug>/upload/",
        views.PublicFileUploadView.as_view(),
        name="public-file-upload",
    ),
    path(
        "public/forms/<slug:slug>/submit/",
        views.PublicSubmitView.as_view(),
        name="public-form-submit",
    ),
    path(
        "files/<uuid:file_id>/download/",
        views.FileDownloadView.as_view(),
        name="file-download",
    ),
]
