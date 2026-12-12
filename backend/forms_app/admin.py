"""Django admin registration for forms_app models."""

from django.contrib import admin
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
)

admin.site.register(ThemePreset)
admin.site.register(Form)
admin.site.register(Question)
admin.site.register(EndingScreen)
admin.site.register(LogicRule)
admin.site.register(FormSession)
admin.site.register(Response)
admin.site.register(ResponseAnswer)
admin.site.register(UploadedFile)
