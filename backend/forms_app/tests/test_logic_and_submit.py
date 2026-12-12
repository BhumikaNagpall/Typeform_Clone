"""Tests for public respondent endpoints, validation, logic engine, sessions, and preview-submit."""

from rest_framework import status
from rest_framework.test import APITestCase

from forms_app.models import Form, FormSession, Response


class LogicAndSubmitTests(APITestCase):
    def setUp(self):
        form_resp = self.client.post("/api/forms/", {"title": "Branched Survey"}, format="json")
        self.form_id = form_resp.data["id"]
        self.slug = form_resp.data["slug"]
        self.q0_id = form_resp.data["questions"][0]["id"]  # short_text
        self.e0_id = form_resp.data["endings"][0]["id"]

        # Update q0 to required rating
        self.client.patch(
            f"/api/forms/{self.form_id}/questions/{self.q0_id}/",
            {"type": "rating", "title": "Rate us", "required": True, "settings": {"max_rating": 5}},
            format="json",
        )
        # q1: email (required)
        self.q1_id = self.client.post(
            f"/api/forms/{self.form_id}/questions/",
            {"type": "email", "title": "Work email", "required": True},
            format="json",
        ).data["id"]
        # q2: number (min 1, max 100)
        self.q2_id = self.client.post(
            f"/api/forms/{self.form_id}/questions/",
            {
                "type": "number",
                "title": "Team size",
                "required": False,
                "settings": {"min": 1, "max": 100},
            },
            format="json",
        ).data["id"]
        # q3: yes_no
        self.q3_id = self.client.post(
            f"/api/forms/{self.form_id}/questions/",
            {"type": "yes_no", "title": "Recommend?", "required": True},
            format="json",
        ).data["id"]

        # Ending 2
        self.e1_id = self.client.post(
            f"/api/forms/{self.form_id}/endings/",
            {"title": "Detractor Ending", "description": "Sorry to hear that."},
            format="json",
        ).data["id"]

        # Rule: if rating < 3 -> jump straight to q3 (skipping q1 email & q2 number)
        self.client.post(
            f"/api/forms/{self.form_id}/logic-rules/",
            {
                "source_question": self.q0_id,
                "condition_operator": "lt",
                "condition_value": 3,
                "target_type": "question",
                "target_question": self.q3_id,
                "priority": 0,
            },
            format="json",
        )
        # Rule: if q3 yes_no equals false -> jump to Detractor Ending
        self.client.post(
            f"/api/forms/{self.form_id}/logic-rules/",
            {
                "source_question": self.q3_id,
                "condition_operator": "equals",
                "condition_value": False,
                "target_type": "ending",
                "target_ending": self.e1_id,
                "priority": 0,
            },
            format="json",
        )

    def test_draft_hidden_from_public_but_preview_submit_works(self):
        public_get = self.client.get(f"/api/public/forms/{self.slug}/")
        self.assertEqual(public_get.status_code, status.HTTP_404_NOT_FOUND)

        preview_resp = self.client.post(
            f"/api/forms/{self.form_id}/preview-submit/",
            {
                "visited_question_ids": [self.q0_id, self.q3_id],
                "answers": [
                    {"question_id": self.q0_id, "value": 2},
                    {"question_id": self.q3_id, "value": False},
                ],
            },
            format="json",
        )
        self.assertEqual(preview_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(preview_resp.data["ending"]["id"], self.e1_id)
        resp_obj = Response.objects.get(id=preview_resp.data["response_id"])
        self.assertTrue(resp_obj.is_test)

    def test_validation_errors_on_types_and_required_visited_path(self):
        self.client.post(f"/api/forms/{self.form_id}/publish/", {"status": "published"}, format="json")

        # Invalid rating (6 > max 5), invalid email, number out of range, missing required q3
        bad_submit = self.client.post(
            f"/api/public/forms/{self.slug}/submit/",
            {
                "visited_question_ids": [self.q0_id, self.q1_id, self.q2_id, self.q3_id],
                "answers": [
                    {"question_id": self.q0_id, "value": 6},
                    {"question_id": self.q1_id, "value": "not-an-email"},
                    {"question_id": self.q2_id, "value": 999},
                ],
            },
            format="json",
        )
        self.assertEqual(bad_submit.status_code, status.HTTP_400_BAD_REQUEST)
        errors = bad_submit.data["errors"]
        self.assertIn(self.q0_id, errors)
        self.assertIn(self.q1_id, errors)
        self.assertIn(self.q2_id, errors)
        self.assertIn(self.q3_id, errors)

    def test_session_tracking_branching_submit_and_completion(self):
        self.client.post(f"/api/forms/{self.form_id}/publish/", {"status": "published"}, format="json")

        # Create session
        sess_resp = self.client.post(
            f"/api/public/forms/{self.slug}/sessions/",
            {"device_type": "mobile"},
            format="json",
        )
        self.assertEqual(sess_resp.status_code, status.HTTP_201_CREATED)
        token = sess_resp.data["session_token"]

        # Patch partial answers
        patch_resp = self.client.patch(
            f"/api/public/forms/{self.slug}/sessions/{token}/",
            {
                "has_started": True,
                "partial_answers": {self.q0_id: 2},
                "visited_question_ids": [self.q0_id, self.q3_id],
                "last_question_id": self.q3_id,
                "duration_seconds": 19,
            },
            format="json",
        )
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertTrue(patch_resp.data["has_started"])

        # Submit branched path (q1 required email was skipped by rating < 3 rule!)
        submit_resp = self.client.post(
            f"/api/public/forms/{self.slug}/submit/",
            {
                "session_token": token,
                "duration_seconds": 25,
                "device_type": "mobile",
                "visited_question_ids": [self.q0_id, self.q3_id],
                "answers": [
                    {"question_id": self.q0_id, "value": 2},
                    {"question_id": self.q3_id, "value": False},
                ],
            },
            format="json",
        )
        self.assertEqual(submit_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(submit_resp.data["ending"]["id"], self.e1_id)

        session_obj = FormSession.objects.get(session_token=token)
        self.assertTrue(session_obj.is_completed)
        self.assertIsNotNone(session_obj.completed_at)

    def test_multiple_choice_dropdown_and_logic_operators(self):
        from forms_app.logic_engine import evaluate_condition

        self.assertTrue(evaluate_condition("is_answered", None, "hello"))
        self.assertFalse(evaluate_condition("is_answered", None, ""))
        self.assertFalse(evaluate_condition("is_answered", None, []))
        self.assertTrue(evaluate_condition("equals", "Pro", ["Starter", "Pro"]))
        self.assertTrue(evaluate_condition("equals", "Yes", True))
        self.assertTrue(evaluate_condition("not_equals", "No", True))
        self.assertFalse(evaluate_condition("not_equals", "Yes", None))
        self.assertTrue(evaluate_condition("contains", "type", "Typeform Builder"))
        self.assertTrue(evaluate_condition("gt", 3, 5))
        self.assertFalse(evaluate_condition("lt", 3, 5))

        # Add multiple_choice (multi-select) & dropdown to verify choice validation
        mc_id = self.client.post(
            f"/api/forms/{self.form_id}/questions/",
            {
                "type": "multiple_choice",
                "title": "Tags",
                "required": True,
                "settings": {
                    "choices": [{"id": "a", "label": "Fast"}, {"id": "b", "label": "Clean"}],
                    "allow_multiple": True,
                },
            },
            format="json",
        ).data["id"]
        dd_id = self.client.post(
            f"/api/forms/{self.form_id}/questions/",
            {
                "type": "dropdown",
                "title": "Region",
                "required": True,
                "settings": {"choices": [{"id": "r1", "label": "US"}, {"id": "r2", "label": "EU"}]},
            },
            format="json",
        ).data["id"]
        self.client.post(f"/api/forms/{self.form_id}/publish/", {"status": "published"}, format="json")

        bad = self.client.post(
            f"/api/public/forms/{self.slug}/submit/",
            {
                "visited_question_ids": [mc_id, dd_id],
                "answers": [
                    {"question_id": mc_id, "value": ["UnknownOption"]},
                    {"question_id": dd_id, "value": "APAC"},
                ],
            },
            format="json",
        )
        self.assertEqual(bad.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn(mc_id, bad.data["errors"])
        self.assertIn(dd_id, bad.data["errors"])

        good = self.client.post(
            f"/api/public/forms/{self.slug}/submit/",
            {
                "visited_question_ids": [mc_id, dd_id],
                "answers": [
                    {"question_id": mc_id, "value": ["Fast", "Clean"]},
                    {"question_id": dd_id, "value": "EU"},
                ],
            },
            format="json",
        )
        self.assertEqual(good.status_code, status.HTTP_201_CREATED)
