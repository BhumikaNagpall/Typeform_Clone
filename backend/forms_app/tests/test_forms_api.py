"""Tests for Health, ThemePresets, Creator Form/Question/Ending/LogicRule CRUD, and seed_demo."""

from django.core.management import call_command
from rest_framework import status
from rest_framework.test import APITestCase

from forms_app.models import EndingScreen, Form, LogicRule, Question, ThemePreset


class FormsCreatorAPITests(APITestCase):
    def test_health_endpoint(self):
        resp = self.client.get("/api/health/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["status"], "ok")
        self.assertEqual(resp.data["database"], "sqlite")
        self.assertIn("timestamp", resp.data)

    def test_seed_demo_is_idempotent_and_themes_endpoint(self):
        call_command("seed_demo")
        call_command("seed_demo")

        self.assertEqual(ThemePreset.objects.count(), 9)
        self.assertEqual(Form.objects.count(), 3)

        resp = self.client.get("/api/themes/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp.data), 9)
        swatches = {item["swatch_color"] for item in resp.data}
        self.assertEqual(
            swatches,
            {
                "#86A329",
                "#5CD6C8",
                "#FBCE37",
                "#FA6B05",
                "#379CFB",
                "#D65C99",
                "#521442",
                "#026451",
                "#0487AF",
            },
        )

    def test_create_list_filter_patch_publish_delete_form(self):
        # Create form -> auto-creates 1 short_text question + 1 default ending
        create_resp = self.client.post(
            "/api/forms/", {"title": "Customer Intake", "description": "Initial survey"}, format="json"
        )
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        form_id = create_resp.data["id"]
        self.assertEqual(create_resp.data["status"], "draft")
        self.assertEqual(len(create_resp.data["questions"]), 1)
        self.assertEqual(create_resp.data["questions"][0]["type"], "short_text")
        self.assertEqual(len(create_resp.data["endings"]), 1)
        self.assertTrue(create_resp.data["endings"][0]["is_default"])

        # Unique slug generation on identical title
        create_resp_2 = self.client.post(
            "/api/forms/", {"title": "Customer Intake"}, format="json"
        )
        self.assertEqual(create_resp_2.status_code, status.HTTP_201_CREATED)
        self.assertNotEqual(create_resp.data["slug"], create_resp_2.data["slug"])

        # Publish first form
        pub_resp = self.client.post(
            f"/api/forms/{form_id}/publish/", {"status": "published"}, format="json"
        )
        self.assertEqual(pub_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(pub_resp.data["status"], "published")
        self.assertIsNotNone(pub_resp.data["published_at"])

        # List with search & status filters
        list_pub = self.client.get("/api/forms/?status=published&search=Intake")
        self.assertEqual(list_pub.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_pub.data), 1)
        self.assertEqual(list_pub.data[0]["id"], form_id)

        # Partial PATCH of welcome_screen & theme
        patch_resp = self.client.patch(
            f"/api/forms/{form_id}/",
            {
                "title": "Customer Intake v2",
                "welcome_screen": {"enabled": False},
                "theme": {"alignment": "center"},
            },
            format="json",
        )
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_resp.data["title"], "Customer Intake v2")
        self.assertFalse(patch_resp.data["welcome_screen"]["enabled"])
        self.assertEqual(patch_resp.data["welcome_screen"]["button_text"], "Start")
        self.assertEqual(patch_resp.data["theme"]["alignment"], "center")

        # Delete
        del_resp = self.client.delete(f"/api/forms/{form_id}/")
        self.assertEqual(del_resp.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Form.objects.filter(id=form_id).exists())

    def test_question_crud_duplicate_and_reorder(self):
        create_resp = self.client.post("/api/forms/", {"title": "Q Test"}, format="json")
        form_id = create_resp.data["id"]
        q0_id = create_resp.data["questions"][0]["id"]

        # Add multiple_choice question
        q1_resp = self.client.post(
            f"/api/forms/{form_id}/questions/",
            {"type": "multiple_choice", "title": "Favorite color?", "required": True},
            format="json",
        )
        self.assertEqual(q1_resp.status_code, status.HTTP_201_CREATED)
        q1_id = q1_resp.data["id"]
        self.assertEqual(q1_resp.data["order"], 1)
        self.assertIn("choices", q1_resp.data["settings"])

        # Duplicate q0 -> should land at order 1, pushing q1 to order 2
        dup_resp = self.client.post(f"/api/forms/{form_id}/questions/{q0_id}/duplicate/")
        self.assertEqual(dup_resp.status_code, status.HTTP_201_CREATED)
        dup_id = dup_resp.data["id"]
        self.assertEqual(dup_resp.data["order"], 1)

        # Reorder [q1, dup, q0]
        reorder_resp = self.client.post(
            f"/api/forms/{form_id}/questions/reorder/",
            {"question_ids": [q1_id, dup_id, q0_id]},
            format="json",
        )
        self.assertEqual(reorder_resp.status_code, status.HTTP_200_OK)
        self.assertEqual([q["id"] for q in reorder_resp.data], [q1_id, dup_id, q0_id])
        self.assertEqual([q["order"] for q in reorder_resp.data], [0, 1, 2])

        # Delete middle question and verify contiguous normalization 0..1
        del_resp = self.client.delete(f"/api/forms/{form_id}/questions/{dup_id}/")
        self.assertEqual(del_resp.status_code, status.HTTP_204_NO_CONTENT)
        orders = list(
            Question.objects.filter(form_id=form_id)
            .order_by("order")
            .values_list("order", flat=True)
        )
        self.assertEqual(orders, [0, 1])

    def test_endings_block_last_delete_and_logic_rule_validation(self):
        f1 = self.client.post("/api/forms/", {"title": "Form One"}, format="json").data
        f2 = self.client.post("/api/forms/", {"title": "Form Two"}, format="json").data
        f1_id = f1["id"]
        e1_id = f1["endings"][0]["id"]
        q1_id = f1["questions"][0]["id"]
        f2_q_id = f2["questions"][0]["id"]

        # Cannot delete last ending
        del_last = self.client.delete(f"/api/forms/{f1_id}/endings/{e1_id}/")
        self.assertEqual(del_last.status_code, status.HTTP_400_BAD_REQUEST)

        # Create second ending and second question
        e2 = self.client.post(
            f"/api/forms/{f1_id}/endings/",
            {"title": "VIP Ending", "show_confetti": True},
            format="json",
        )
        self.assertEqual(e2.status_code, status.HTTP_201_CREATED)
        e2_id = e2.data["id"]

        q2 = self.client.post(
            f"/api/forms/{f1_id}/questions/",
            {"type": "email", "title": "Email"},
            format="json",
        ).data
        q2_id = q2["id"]

        # Cross-form target question must fail validation
        bad_rule = self.client.post(
            f"/api/forms/{f1_id}/logic-rules/",
            {
                "source_question": q1_id,
                "condition_operator": "is_answered",
                "target_type": "question",
                "target_question": f2_q_id,
            },
            format="json",
        )
        self.assertEqual(bad_rule.status_code, status.HTTP_400_BAD_REQUEST)

        # Valid rule
        good_rule = self.client.post(
            f"/api/forms/{f1_id}/logic-rules/",
            {
                "source_question": q1_id,
                "condition_operator": "equals",
                "condition_value": "VIP",
                "target_type": "ending",
                "target_ending": e2_id,
            },
            format="json",
        )
        self.assertEqual(good_rule.status_code, status.HTTP_201_CREATED)

        # Duplicate whole form -> remaps questions, endings, and logic rules
        dup_form_resp = self.client.post(f"/api/forms/{f1_id}/duplicate/")
        self.assertEqual(dup_form_resp.status_code, status.HTTP_201_CREATED)
        dup_data = dup_form_resp.data
        self.assertEqual(dup_data["status"], "draft")
        self.assertEqual(len(dup_data["questions"]), 2)
        self.assertEqual(len(dup_data["endings"]), 2)
        self.assertEqual(len(dup_data["logic_rules"]), 1)
        remapped_rule = dup_data["logic_rules"][0]
        self.assertNotEqual(str(remapped_rule["source_question"]), str(q1_id))
        self.assertNotEqual(str(remapped_rule["target_ending"]), str(e2_id))
        self.assertIn(
            str(remapped_rule["target_ending"]),
            {str(e["id"]) for e in dup_data["endings"]},
        )

        # Apply theme preset via PATCH
        call_command("seed_demo")
        preset = ThemePreset.objects.get(slug="inky-black")
        theme_patch = self.client.patch(
            f"/api/forms/{f1_id}/",
            {"theme_preset_id": str(preset.id)},
            format="json",
        )
        self.assertEqual(theme_patch.status_code, status.HTTP_200_OK)
        self.assertEqual(str(theme_patch.data["theme_preset"]), str(preset.id))
        self.assertEqual(theme_patch.data["theme"]["background_color"], "#191919")

        # Now deleting e2 on original works cleanly
        del_e2 = self.client.delete(f"/api/forms/{f1_id}/endings/{e2_id}/")
        self.assertEqual(del_e2.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(EndingScreen.objects.filter(form_id=f1_id).count(), 1)
        self.assertEqual(LogicRule.objects.filter(form_id=f1_id).count(), 0)
