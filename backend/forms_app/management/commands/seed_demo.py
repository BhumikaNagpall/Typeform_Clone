"""Idempotent management command to seed ThemePresets and realistic demo Typeforms."""

from datetime import timedelta
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from forms_app.models import (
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
)

THEME_PRESETS = [
    {
        "name": "Pearl white",
        "slug": "pearl-white",
        "swatch_color": "#379CFB",
        "config": {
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
        },
    },
    {
        "name": "Classic blue",
        "slug": "classic-blue",
        "swatch_color": "#0487AF",
        "config": {
            "name": "Classic blue",
            "background_color": "#0445AF",
            "background_gradient": "",
            "background_image_url": "",
            "question_color": "#FFFFFF",
            "answer_color": "#FFFFFF",
            "button_color": "#FFFFFF",
            "button_text_color": "#0445AF",
            "font_family": "DM Sans",
            "button_radius": "4px",
            "alignment": "left",
            "size": "md",
        },
    },
    {
        "name": "Inky black",
        "slug": "inky-black",
        "swatch_color": "#5CD6C8",
        "config": {
            "name": "Inky black",
            "background_color": "#191919",
            "background_gradient": "",
            "background_image_url": "",
            "question_color": "#F5F5F5",
            "answer_color": "#5CD6C8",
            "button_color": "#5CD6C8",
            "button_text_color": "#191919",
            "font_family": "Inter",
            "button_radius": "4px",
            "alignment": "left",
            "size": "md",
        },
    },
    {
        "name": "Forest green",
        "slug": "forest-green",
        "swatch_color": "#026451",
        "config": {
            "name": "Forest green",
            "background_color": "#026451",
            "background_gradient": "",
            "background_image_url": "",
            "question_color": "#FFFFFF",
            "answer_color": "#FBCE37",
            "button_color": "#FBCE37",
            "button_text_color": "#191919",
            "font_family": "DM Sans",
            "button_radius": "8px",
            "alignment": "left",
            "size": "md",
        },
    },
    {
        "name": "Barceloneta",
        "slug": "barceloneta",
        "swatch_color": "#FA6B05",
        "config": {
            "name": "Barceloneta",
            "background_color": "#FFF8EB",
            "background_gradient": "",
            "background_image_url": "",
            "question_color": "#262627",
            "answer_color": "#FA6B05",
            "button_color": "#FA6B05",
            "button_text_color": "#FFFFFF",
            "font_family": "Georgia",
            "button_radius": "8px",
            "alignment": "left",
            "size": "md",
        },
    },
    {
        "name": "Sunset Coral",
        "slug": "sunset-coral",
        "swatch_color": "#D65C99",
        "config": {
            "name": "Sunset Coral",
            "background_color": "#FF7E5F",
            "background_gradient": "linear-gradient(135deg, #FF7E5F, #FEB47B)",
            "background_image_url": "",
            "question_color": "#FFFFFF",
            "answer_color": "#FFFFFF",
            "button_color": "#FFFFFF",
            "button_text_color": "#262627",
            "font_family": "Playfair Display",
            "button_radius": "9999px",
            "alignment": "center",
            "size": "md",
        },
    },
    {
        "name": "Olive Meadow",
        "slug": "olive-meadow",
        "swatch_color": "#86A329",
        "config": {
            "name": "Olive Meadow",
            "background_color": "#F5F7ED",
            "background_gradient": "",
            "background_image_url": "",
            "question_color": "#262627",
            "answer_color": "#86A329",
            "button_color": "#86A329",
            "button_text_color": "#FFFFFF",
            "font_family": "Inter",
            "button_radius": "4px",
            "alignment": "left",
            "size": "md",
        },
    },
    {
        "name": "Royal Plum",
        "slug": "royal-plum",
        "swatch_color": "#521442",
        "config": {
            "name": "Royal Plum",
            "background_color": "#521442",
            "background_gradient": "",
            "background_image_url": "",
            "question_color": "#FFFFFF",
            "answer_color": "#FBCE37",
            "button_color": "#FBCE37",
            "button_text_color": "#262627",
            "font_family": "Playfair Display",
            "button_radius": "8px",
            "alignment": "left",
            "size": "md",
        },
    },
    {
        "name": "Golden Sand",
        "slug": "golden-sand",
        "swatch_color": "#FBCE37",
        "config": {
            "name": "Golden Sand",
            "background_color": "#FFFBEB",
            "background_gradient": "",
            "background_image_url": "",
            "question_color": "#262627",
            "answer_color": "#262627",
            "button_color": "#FBCE37",
            "button_text_color": "#262627",
            "font_family": "Roboto Mono",
            "button_radius": "0px",
            "alignment": "left",
            "size": "md",
        },
    },
]


class Command(BaseCommand):
    help = "Seed the 9 official Typeform theme presets and 3 realistic demo forms."

    @transaction.atomic
    def handle(self, *args, **options):
        presets_by_slug: dict[str, ThemePreset] = {}
        for item in THEME_PRESETS:
            preset, _ = ThemePreset.objects.update_or_create(
                slug=item["slug"],
                defaults={
                    "name": item["name"],
                    "is_system": True,
                    "swatch_color": item["swatch_color"],
                    "config": item["config"],
                },
            )
            presets_by_slug[item["slug"]] = preset

        self.stdout.write(
            self.style.SUCCESS(f"Seeded {len(presets_by_slug)} ThemePresets.")
        )

        self._seed_product_feedback_form(presets_by_slug["pearl-white"])
        self._seed_saas_onboarding_form(presets_by_slug["inky-black"])
        self._seed_event_draft_form(presets_by_slug["barceloneta"])

        self.stdout.write(self.style.SUCCESS("Demo forms & responses seeded cleanly."))

    def _seed_product_feedback_form(self, preset: ThemePreset) -> None:
        slug = "product-feedback-nps-survey"
        if Form.objects.filter(slug=slug).exists():
            return

        now = timezone.now()
        form = Form.objects.create(
            title="Product Feedback & NPS Survey",
            slug=slug,
            description="Quarterly product satisfaction, feature priorities, and NPS pulse.",
            status="published",
            workspace_name="My workspace",
            welcome_screen={
                "enabled": True,
                "title": "Help us shape the future of our product",
                "description": "9 quick questions — takes about 2 minutes.",
                "button_text": "Let's start",
                "image_url": "",
                "show_time_to_complete": True,
            },
            theme=dict(preset.config),
            theme_preset=preset,
            settings=default_form_settings(),
            published_at=now - timedelta(days=5),
        )

        q0 = Question.objects.create(
            form=form,
            type="rating",
            title="How would you rate your overall experience so far?",
            description="1 = Needs work, 5 = Love it!",
            required=True,
            order=0,
            settings={"max_rating": 5, "shape": "star"},
        )
        q1 = Question.objects.create(
            form=form,
            type="multiple_choice",
            title="Which area brings you the most value?",
            description="Pick all that apply to your daily workflow.",
            required=True,
            order=1,
            settings={
                "choices": [
                    {"id": "c1", "label": "Visual Form Builder"},
                    {"id": "c2", "label": "Conditional Logic Jumps"},
                    {"id": "c3", "label": "Results & Analytics"},
                    {"id": "c4", "label": "Keyboard-First Experience"},
                ],
                "allow_multiple": True,
                "randomize": False,
                "allow_other": False,
            },
        )
        q2 = Question.objects.create(
            form=form,
            type="dropdown",
            title="How often does your team send forms?",
            description="",
            required=True,
            order=2,
            settings={
                "placeholder": "Select frequency...",
                "choices": [
                    {"id": "d1", "label": "Daily"},
                    {"id": "d2", "label": "Weekly"},
                    {"id": "d3", "label": "Monthly"},
                    {"id": "d4", "label": "Just getting started"},
                ],
            },
        )
        q3 = Question.objects.create(
            form=form,
            type="long_text",
            title="What is one thing we could improve for you?",
            description="Honest, candid feedback goes straight to our product team.",
            required=False,
            order=3,
            settings={"placeholder": "Share your thoughts...", "max_length": 2000},
        )
        q4 = Question.objects.create(
            form=form,
            type="number",
            title="How many teammates collaborate on forms?",
            description="Approximate team size is totally fine.",
            required=False,
            order=4,
            settings={"placeholder": "e.g. 5", "min": 1, "max": 5000, "step": 1},
        )
        q5 = Question.objects.create(
            form=form,
            type="short_text",
            title="What is your name?",
            description="",
            required=True,
            order=5,
            settings={"placeholder": "First & last name", "max_length": 255},
        )
        q6 = Question.objects.create(
            form=form,
            type="yes_no",
            title="Would you like a product specialist to follow up?",
            description="We'll jump straight to thank-you if not needed.",
            required=True,
            order=6,
            settings={"yes_label": "Yes", "no_label": "No"},
        )
        q7 = Question.objects.create(
            form=form,
            type="email",
            title="Where should we send your follow-up?",
            description="",
            required=True,
            order=7,
            settings={"placeholder": "name@company.com"},
        )
        q8 = Question.objects.create(
            form=form,
            type="file_upload",
            title="Optional: attach a screenshot or brief",
            description="Supports PDF, PNG, JPG, TXT up to 10MB.",
            required=False,
            order=8,
            settings={
                "max_size_mb": 10,
                "allowed_extensions": ["pdf", "png", "jpg", "jpeg", "docx", "txt"],
            },
        )

        ending_a = EndingScreen.objects.create(
            form=form,
            order=0,
            title="Thank you for your feedback!",
            description="Your insights directly influence our next release.",
            button_text="Submit another response",
            button_url="",
            show_confetti=True,
            is_default=True,
        )
        ending_b = EndingScreen.objects.create(
            form=form,
            order=1,
            title="Thanks — our team will follow up soon!",
            description="Keep an eye on your inbox within 1 business day.",
            button_text="Back to workspace",
            button_url="",
            show_confetti=True,
            is_default=False,
        )

        # Logic: low rating (<3) skips feature praise -> jumps directly to q3 improvement prompt
        LogicRule.objects.create(
            form=form,
            source_question=q0,
            condition_operator="lt",
            condition_value=3,
            target_type="question",
            target_question=q3,
            priority=0,
        )
        # Logic: if user says No to follow-up, jump straight to Ending A
        LogicRule.objects.create(
            form=form,
            source_question=q6,
            condition_operator="equals",
            condition_value="No",
            target_type="ending",
            target_ending=ending_a,
            priority=0,
        )
        # Logic: if user says Yes to follow-up, ensure q8 routes to ending_b
        LogicRule.objects.create(
            form=form,
            source_question=q8,
            condition_operator="is_answered",
            condition_value=None,
            target_type="ending",
            target_ending=ending_b,
            priority=0,
        )

        # Create sample uploaded file for one response
        sample_bytes = b"Product feedback attachment: dark mode & logic flowchart notes.\n"
        sample_file = UploadedFile.objects.create(
            form=form,
            question=q8,
            original_filename="feedback-notes.txt",
            content_type="text/plain",
            size_bytes=len(sample_bytes),
        )
        sample_file.file.save("feedback-notes.txt", ContentFile(sample_bytes), save=True)
        sample_file_ref = {
            "file_id": str(sample_file.id),
            "filename": sample_file.original_filename,
            "content_type": sample_file.content_type,
            "size_bytes": sample_file.size_bytes,
            "download_url": f"/api/files/{sample_file.id}/download/",
        }

        sample_respondents = [
            (5, ["Visual Form Builder", "Conditional Logic Jumps"], "Daily", "The keyboard shortcuts feel effortless.", 12, "Ada Lovelace", True, "ada@analytical.org", sample_file_ref, "desktop", 68),
            (5, ["Visual Form Builder", "Results & Analytics"], "Weekly", "Loving the drop-off funnel breakdown!", 8, "Grace Hopper", False, None, None, "desktop", 54),
            (4, ["Keyboard-First Experience"], "Weekly", "Would love Slack webhook alerts soon.", 5, "Alan Turing", True, "alan@bletchley.uk", None, "desktop", 72),
            (5, ["Conditional Logic Jumps", "Results & Analytics"], "Daily", "Logic jumps cut our survey abandonment in half.", 24, "Margaret Hamilton", True, "margaret@apollo.io", None, "mobile", 81),
            (2, None, None, "Needed faster CSV export on mobile.", 3, "Linus Torvalds", False, None, None, "mobile", 43),
            (4, ["Visual Form Builder"], "Monthly", "Great typography and theme presets.", 6, "Katherine Johnson", False, None, None, "desktop", 49),
            (5, ["Conditional Logic Jumps", "Keyboard-First Experience"], "Daily", "Barceloneta and Forest green themes look super sharp.", 15, "Tim Berners-Lee", True, "tim@w3.org", None, "desktop", 63),
            (3, ["Results & Analytics"], "Monthly", "More chart types in summary would be great.", 4, "Radia Perlman", False, None, None, "tablet", 57),
            (4, ["Visual Form Builder", "Results & Analytics"], "Weekly", "Smooth 400ms transitions.", 9, "Donald Knuth", False, None, None, "desktop", 61),
            (5, ["Conditional Logic Jumps"], "Daily", "Preview mode with mobile frame is super handy.", 18, "Barbara Liskov", True, "barbara@mit.edu", None, "desktop", 77),
            (1, None, None, "Had trouble finding the duplicate question button at first.", 2, "Ken Thompson", True, "ken@bell.dev", None, "desktop", 39),
            (4, ["Keyboard-First Experience", "Visual Form Builder"], "Weekly", "Very responsive and clean UI.", 11, "Frances Allen", False, None, None, "mobile", 52),
        ]

        all_questions = [q0, q1, q2, q3, q4, q5, q6, q7, q8]

        for idx, row in enumerate(sample_respondents):
            (
                rating,
                areas,
                freq,
                comment,
                team_sz,
                name,
                wants_followup,
                email,
                f_ref,
                device,
                dur,
            ) = row
            visited = [q0, q1, q2, q3, q4, q5, q6] if rating >= 3 else [q0, q3, q4, q5, q6]
            if wants_followup:
                visited.append(q7)
                if f_ref:
                    visited.append(q8)

            visited_ids = [str(vq.id) for vq in visited]
            partials = {
                str(q0.id): rating,
                str(q3.id): comment,
                str(q4.id): team_sz,
                str(q5.id): name,
                str(q6.id): wants_followup,
            }
            if areas is not None:
                partials[str(q1.id)] = areas
            if freq is not None:
                partials[str(q2.id)] = freq
            if email is not None:
                partials[str(q7.id)] = email
            if f_ref is not None:
                partials[str(q8.id)] = f_ref

            sess = FormSession.objects.create(
                form=form,
                session_token=f"seed-pf-{idx + 1}",
                is_preview=False,
                has_started=True,
                is_completed=True,
                partial_answers=partials,
                visited_question_ids=visited_ids,
                last_question=visited[-1],
                device_type=device,
                duration_seconds=dur,
                started_at=now - timedelta(hours=24 - idx),
                completed_at=now - timedelta(hours=24 - idx) + timedelta(seconds=dur),
            )

            ending = ending_b if (wants_followup and f_ref) else ending_a
            resp = Response.objects.create(
                form=form,
                session=sess,
                ending=ending,
                is_test=False,
                duration_seconds=dur,
                device_type=device,
                metadata={"visited_question_ids": visited_ids},
            )
            Response.objects.filter(id=resp.id).update(
                submitted_at=now - timedelta(hours=23 - idx)
            )

            raw_values = {
                q0.id: (rating, f"{rating} / 5"),
                q1.id: (areas, ", ".join(areas)) if areas else None,
                q2.id: (freq, freq) if freq else None,
                q3.id: (comment, comment),
                q4.id: (team_sz, str(team_sz)),
                q5.id: (name, name),
                q6.id: (wants_followup, "Yes" if wants_followup else "No"),
                q7.id: (email, email) if email else None,
                q8.id: (f_ref, f_ref["filename"]) if f_ref else None,
            }
            for q in all_questions:
                pair = raw_values.get(q.id)
                if pair is None:
                    continue
                ResponseAnswer.objects.create(
                    response=resp,
                    question=q,
                    question_title_snapshot=q.title,
                    question_type_snapshot=q.type,
                    value_json=pair[0],
                    value_text=pair[1],
                )

        # 3 drop-off sessions (started, not completed) for funnel realism
        dropoffs = [
            ("seed-pf-drop-1", [str(q0.id), str(q1.id)], q1, {str(q0.id): 4}, "mobile", 18),
            ("seed-pf-drop-2", [str(q0.id), str(q1.id), str(q2.id), str(q3.id)], q3, {str(q0.id): 5, str(q1.id): ["Visual Form Builder"], str(q2.id): "Weekly"}, "desktop", 31),
            ("seed-pf-drop-3", [str(q0.id)], q0, {}, "mobile", 7),
        ]
        for tok, v_ids, last_q, p_ans, dev, dur in dropoffs:
            FormSession.objects.create(
                form=form,
                session_token=tok,
                is_preview=False,
                has_started=True,
                is_completed=False,
                partial_answers=p_ans,
                visited_question_ids=v_ids,
                last_question=last_q,
                device_type=dev,
                duration_seconds=dur,
                started_at=now - timedelta(hours=5),
            )

        # 2 view-only sessions (landed on Welcome screen, never started)
        for i in range(1, 3):
            FormSession.objects.create(
                form=form,
                session_token=f"seed-pf-view-{i}",
                is_preview=False,
                has_started=False,
                is_completed=False,
                device_type="desktop" if i == 1 else "mobile",
            )

        # 1 seeded test response
        test_resp = Response.objects.create(
            form=form,
            ending=ending_a,
            is_test=True,
            duration_seconds=45,
            device_type="desktop",
            metadata={"visited_question_ids": [str(q0.id), str(q5.id), str(q6.id)]},
        )
        ResponseAnswer.objects.create(
            response=test_resp,
            question=q0,
            question_title_snapshot=q0.title,
            question_type_snapshot=q0.type,
            value_json=5,
            value_text="5 / 5",
        )
        ResponseAnswer.objects.create(
            response=test_resp,
            question=q5,
            question_title_snapshot=q5.title,
            question_type_snapshot=q5.type,
            value_json="Test Evaluator",
            value_text="Test Evaluator",
        )
        ResponseAnswer.objects.create(
            response=test_resp,
            question=q6,
            question_title_snapshot=q6.title,
            question_type_snapshot=q6.type,
            value_json=False,
            value_text="No",
        )

    def _seed_saas_onboarding_form(self, preset: ThemePreset) -> None:
        slug = "saas-onboarding-lead-qualification"
        if Form.objects.filter(slug=slug).exists():
            return

        now = timezone.now()
        form = Form.objects.create(
            title="SaaS Onboarding & Lead Qualification",
            slug=slug,
            description="Qualifies incoming workspace signups and routes enterprise leads.",
            status="published",
            workspace_name="My workspace",
            welcome_screen={
                "enabled": True,
                "title": "Welcome! Let's tailor your workspace",
                "description": "Tell us a little about your team in 60 seconds.",
                "button_text": "Get started",
                "image_url": "",
                "show_time_to_complete": True,
            },
            theme=dict(preset.config),
            theme_preset=preset,
            settings=default_form_settings(),
            published_at=now - timedelta(days=3),
        )

        q0 = Question.objects.create(
            form=form,
            type="dropdown",
            title="What best describes your role?",
            required=True,
            order=0,
            settings={
                "placeholder": "Select your role...",
                "choices": [
                    {"id": "r1", "label": "Founder / Executive"},
                    {"id": "r2", "label": "Product Manager"},
                    {"id": "r3", "label": "Engineering / Tech Lead"},
                    {"id": "r4", "label": "Marketing / Growth"},
                ],
            },
        )
        q1 = Question.objects.create(
            form=form,
            type="number",
            title="How large is your company?",
            description="Total headcount",
            required=True,
            order=1,
            settings={"placeholder": "e.g. 50", "min": 1, "max": 100000, "step": 1},
        )
        q2 = Question.objects.create(
            form=form,
            type="multiple_choice",
            title="What is your primary use case?",
            required=True,
            order=2,
            settings={
                "choices": [
                    {"id": "u1", "label": "Customer Feedback"},
                    {"id": "u2", "label": "Lead Capture"},
                    {"id": "u3", "label": "Employee Onboarding"},
                    {"id": "u4", "label": "User Research"},
                ],
                "allow_multiple": False,
                "randomize": False,
                "allow_other": False,
            },
        )
        q3 = Question.objects.create(
            form=form,
            type="email",
            title="What is your work email?",
            required=True,
            order=3,
            settings={"placeholder": "you@company.com"},
        )
        q4 = Question.objects.create(
            form=form,
            type="yes_no",
            title="Would you like a live 15-minute architecture walkthrough?",
            required=True,
            order=4,
            settings={"yes_label": "Yes", "no_label": "No"},
        )
        q5 = Question.objects.create(
            form=form,
            type="long_text",
            title="Any specific goals or integrations you want to cover?",
            required=False,
            order=5,
            settings={"placeholder": "Tell us what matters most...", "max_length": 1500},
        )

        ending_demo = EndingScreen.objects.create(
            form=form,
            order=0,
            title="Your walkthrough request is confirmed!",
            description="A solutions architect will reach out with calendar slots.",
            button_text="Explore documentation",
            button_url="",
            show_confetti=True,
            is_default=True,
        )
        ending_self_serve = EndingScreen.objects.create(
            form=form,
            order=1,
            title="You're all set to explore!",
            description="Your workspace templates have been tailored to your role.",
            button_text="Start another check-in",
            button_url="",
            show_confetti=False,
            is_default=False,
        )

        LogicRule.objects.create(
            form=form,
            source_question=q4,
            condition_operator="equals",
            condition_value="No",
            target_type="ending",
            target_ending=ending_self_serve,
            priority=0,
        )

        leads = [
            ("Product Manager", 120, "User Research", "elena@acme.io", True, "SSO + Slack integration.", "desktop", 52),
            ("Founder / Executive", 18, "Lead Capture", "marcus@launchkit.co", True, "Embedding on pricing page.", "desktop", 44),
            ("Engineering / Tech Lead", 450, "Customer Feedback", "priya@cloudscale.dev", False, None, "desktop", 38),
            ("Marketing / Growth", 65, "Lead Capture", "lucas@brightpath.com", True, "HubSpot sync timeline.", "mobile", 61),
            ("Product Manager", 210, "Employee Onboarding", "hannah@verve.org", False, None, "desktop", 35),
            ("Founder / Executive", 9, "User Research", "omar@tinyforge.ai", True, "Custom themes & API webhooks.", "tablet", 48),
        ]

        for idx, (role, size, use_case, email, wants_demo, notes, dev, dur) in enumerate(leads):
            visited = [q0, q1, q2, q3, q4] + ([q5] if wants_demo else [])
            v_ids = [str(q.id) for q in visited]
            partials = {
                str(q0.id): role,
                str(q1.id): size,
                str(q2.id): use_case,
                str(q3.id): email,
                str(q4.id): wants_demo,
            }
            if notes:
                partials[str(q5.id)] = notes

            sess = FormSession.objects.create(
                form=form,
                session_token=f"seed-saas-{idx + 1}",
                is_preview=False,
                has_started=True,
                is_completed=True,
                partial_answers=partials,
                visited_question_ids=v_ids,
                last_question=visited[-1],
                device_type=dev,
                duration_seconds=dur,
                started_at=now - timedelta(hours=12 - idx),
                completed_at=now - timedelta(hours=12 - idx) + timedelta(seconds=dur),
            )
            resp = Response.objects.create(
                form=form,
                session=sess,
                ending=ending_demo if wants_demo else ending_self_serve,
                is_test=False,
                duration_seconds=dur,
                device_type=dev,
                metadata={"visited_question_ids": v_ids},
            )
            for q, val_j, val_t in [
                (q0, role, role),
                (q1, size, str(size)),
                (q2, use_case, use_case),
                (q3, email, email),
                (q4, wants_demo, "Yes" if wants_demo else "No"),
            ]:
                ResponseAnswer.objects.create(
                    response=resp,
                    question=q,
                    question_title_snapshot=q.title,
                    question_type_snapshot=q.type,
                    value_json=val_j,
                    value_text=val_t,
                )
            if notes:
                ResponseAnswer.objects.create(
                    response=resp,
                    question=q5,
                    question_title_snapshot=q5.title,
                    question_type_snapshot=q5.type,
                    value_json=notes,
                    value_text=notes,
                )

        # 2 drop-off sessions
        FormSession.objects.create(
            form=form,
            session_token="seed-saas-drop-1",
            is_preview=False,
            has_started=True,
            is_completed=False,
            partial_answers={str(q0.id): "Marketing / Growth"},
            visited_question_ids=[str(q0.id), str(q1.id)],
            last_question=q1,
            device_type="mobile",
            duration_seconds=14,
            started_at=now - timedelta(hours=2),
        )
        FormSession.objects.create(
            form=form,
            session_token="seed-saas-view-1",
            is_preview=False,
            has_started=False,
            is_completed=False,
            device_type="desktop",
        )

    def _seed_event_draft_form(self, preset: ThemePreset) -> None:
        slug = "event-registration-draft"
        if Form.objects.filter(slug=slug).exists():
            return

        form = Form.objects.create(
            title="Event Registration (Draft)",
            slug=slug,
            description="Annual Design & Engineering Summit RSVP form (ready to edit & preview).",
            status="draft",
            workspace_name="My workspace",
            welcome_screen={
                "enabled": True,
                "title": "Design & Builders Summit 2026",
                "description": "Reserve your seat and pick your workshop track.",
                "button_text": "Register now",
                "image_url": "",
                "show_time_to_complete": True,
            },
            theme=dict(preset.config),
            theme_preset=preset,
            settings=default_form_settings(),
        )

        Question.objects.create(
            form=form,
            type="short_text",
            title="Full name",
            required=True,
            order=0,
            settings={"placeholder": "Type your full name...", "max_length": 255},
        )
        Question.objects.create(
            form=form,
            type="email",
            title="Email address for your ticket",
            required=True,
            order=1,
            settings={"placeholder": "name@example.com"},
        )
        Question.objects.create(
            form=form,
            type="multiple_choice",
            title="Which workshop track are you joining?",
            required=True,
            order=2,
            settings={
                "choices": [
                    {"id": "t1", "label": "Frontend Systems & Design Tokens"},
                    {"id": "t2", "label": "AI Workflows & Product Engineering"},
                    {"id": "t3", "label": "Scaling APIs & Reliability"},
                ],
                "allow_multiple": False,
                "randomize": False,
                "allow_other": False,
            },
        )
        Question.objects.create(
            form=form,
            type="dropdown",
            title="Dietary preference",
            required=False,
            order=3,
            settings={
                "placeholder": "Select preference...",
                "choices": [
                    {"id": "dp1", "label": "No preference"},
                    {"id": "dp2", "label": "Vegetarian"},
                    {"id": "dp3", "label": "Vegan"},
                    {"id": "dp4", "label": "Gluten-free"},
                ],
            },
        )
        Question.objects.create(
            form=form,
            type="yes_no",
            title="Will you attend the evening networking mixer?",
            required=False,
            order=4,
            settings={"yes_label": "Yes", "no_label": "No"},
        )

        EndingScreen.objects.create(
            form=form,
            order=0,
            title="See you at the Summit!",
            description="Your spot is reserved. Check your inbox for your QR badge.",
            button_text="Submit another RSVP",
            button_url="",
            show_confetti=True,
            is_default=True,
        )
