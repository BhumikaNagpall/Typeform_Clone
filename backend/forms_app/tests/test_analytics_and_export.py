"""Tests for analytics KPIs, drop-off funnel, test response generator, and CSV export."""

import csv
import io
from rest_framework import status
from rest_framework.test import APITestCase


class AnalyticsAndExportTests(APITestCase):
    def setUp(self):
        form_data = self.client.post("/api/forms/", {"title": "Analytics Form"}, format="json").data
        self.form_id = form_data["id"]
        self.slug = form_data["slug"]
        self.q0_id = form_data["questions"][0]["id"]

        self.q1_id = self.client.post(
            f"/api/forms/{self.form_id}/questions/",
            {"type": "rating", "title": "Score", "settings": {"max_rating": 5}},
            format="json",
        ).data["id"]
        self.q2_id = self.client.post(
            f"/api/forms/{self.form_id}/questions/",
            {
                "type": "multiple_choice",
                "title": "Plan",
                "settings": {
                    "choices": [{"id": "c1", "label": "Starter"}, {"id": "c2", "label": "Pro"}],
                    "allow_multiple": False,
                },
            },
            format="json",
        ).data["id"]

        self.client.post(f"/api/forms/{self.form_id}/publish/", {"status": "published"}, format="json")

    def test_analytics_funnel_summary_test_gen_and_csv_export(self):
        # Session 1: view only
        self.client.post(f"/api/public/forms/{self.slug}/sessions/", {}, format="json")

        # Session 2: started and dropped off at q1
        s2 = self.client.post(f"/api/public/forms/{self.slug}/sessions/", {}, format="json").data["session_token"]
        self.client.patch(
            f"/api/public/forms/{self.slug}/sessions/{s2}/",
            {
                "has_started": True,
                "partial_answers": {self.q0_id: "Alice"},
                "visited_question_ids": [self.q0_id, self.q1_id],
                "last_question_id": self.q1_id,
            },
            format="json",
        )

        # Session 3: completed
        s3 = self.client.post(f"/api/public/forms/{self.slug}/sessions/", {}, format="json").data["session_token"]
        self.client.patch(
            f"/api/public/forms/{self.slug}/sessions/{s3}/",
            {"has_started": True, "visited_question_ids": [self.q0_id, self.q1_id, self.q2_id]},
            format="json",
        )
        self.client.post(
            f"/api/public/forms/{self.slug}/submit/",
            {
                "session_token": s3,
                "duration_seconds": 40,
                "visited_question_ids": [self.q0_id, self.q1_id, self.q2_id],
                "answers": [
                    {"question_id": self.q0_id, "value": "Bob"},
                    {"question_id": self.q1_id, "value": 5},
                    {"question_id": self.q2_id, "value": "Pro"},
                ],
            },
            format="json",
        )

        # Generate 1 synthetic test response
        gen_resp = self.client.post(f"/api/forms/{self.form_id}/responses/generate-test/")
        self.assertEqual(gen_resp.status_code, status.HTTP_201_CREATED)
        self.assertTrue(gen_resp.data["is_test"])

        # Check analytics
        analytics = self.client.get(f"/api/forms/{self.form_id}/analytics/")
        self.assertEqual(analytics.status_code, status.HTTP_200_OK)
        perf = analytics.data["performance"]
        self.assertEqual(perf["views"], 3)
        self.assertEqual(perf["starts"], 2)
        self.assertEqual(perf["submissions"], 1)
        self.assertEqual(perf["test_submissions"], 1)
        self.assertEqual(perf["completion_rate"], 50.0)
        self.assertEqual(perf["avg_duration_seconds"], 40)

        funnel = analytics.data["funnel"]
        self.assertEqual(funnel[1]["reached_count"], 2)
        self.assertEqual(funnel[1]["dropoff_count"], 1)
        self.assertEqual(funnel[1]["dropoff_rate"], 50.0)

        summaries = analytics.data["question_summaries"]
        rating_summary = summaries[1]
        self.assertEqual(rating_summary["average"], 5.0)
        choice_summary = summaries[2]
        pro_bucket = next(b for b in choice_summary["distribution"] if b["label"] == "Pro")
        self.assertEqual(pro_bucket["count"], 1)

        # Responses list search & filter
        list_real = self.client.get(f"/api/forms/{self.form_id}/responses/?include_test=false&search=Bob")
        self.assertEqual(list_real.status_code, status.HTTP_200_OK)
        self.assertEqual(list_real.data["count"], 1)
        resp_id = list_real.data["results"][0]["id"]
        self.assertEqual(list_real.data["results"][0]["answers_preview"][self.q0_id], "Bob")

        # Detail endpoint
        detail = self.client.get(f"/api/forms/{self.form_id}/responses/{resp_id}/")
        self.assertEqual(detail.status_code, status.HTTP_200_OK)
        self.assertEqual(len(detail.data["answers"]), 3)

        # CSV Export
        csv_resp = self.client.get(f"/api/forms/{self.form_id}/responses/export/")
        self.assertEqual(csv_resp.status_code, status.HTTP_200_OK)
        self.assertIn("text/csv", csv_resp["Content-Type"])
        self.assertIn("attachment;", csv_resp["Content-Disposition"])
        rows = list(csv.reader(io.StringIO(csv_resp.content.decode("utf-8"))))
        self.assertEqual(len(rows), 3)  # header + 1 real + 1 test
        self.assertIn("Score", rows[0])

        # Delete response
        del_resp = self.client.delete(f"/api/forms/{self.form_id}/responses/{resp_id}/")
        self.assertEqual(del_resp.status_code, status.HTTP_204_NO_CONTENT)
