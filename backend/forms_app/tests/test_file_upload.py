"""Tests for multipart file upload validation, storage, download, and submission linking."""

import shutil
import tempfile
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from forms_app.models import UploadedFile


class FileUploadTests(APITestCase):
    def setUp(self):
        self.temp_media = tempfile.mkdtemp()
        self.override = override_settings(MEDIA_ROOT=self.temp_media)
        self.override.enable()

        form_data = self.client.post("/api/forms/", {"title": "Upload Form"}, format="json").data
        self.form_id = form_data["id"]
        self.slug = form_data["slug"]
        self.q0_id = form_data["questions"][0]["id"]

        self.q_file_id = self.client.post(
            f"/api/forms/{self.form_id}/questions/",
            {
                "type": "file_upload",
                "title": "Attach resume",
                "required": True,
                "settings": {"max_size_mb": 1, "allowed_extensions": ["pdf", "txt", "png"]},
            },
            format="json",
        ).data["id"]

        self.client.post(f"/api/forms/{self.form_id}/publish/", {"status": "published"}, format="json")

    def tearDown(self):
        self.override.disable()
        shutil.rmtree(self.temp_media, ignore_errors=True)

    def test_upload_blocks_executable_and_disallowed_extensions(self):
        exe_file = SimpleUploadedFile("malware.exe", b"MZ...", content_type="application/octet-stream")
        resp = self.client.post(
            f"/api/public/forms/{self.slug}/upload/",
            {"file": exe_file, "question_id": self.q_file_id},
            format="multipart",
        )
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

        zip_file = SimpleUploadedFile("archive.zip", b"PK...", content_type="application/zip")
        resp_zip = self.client.post(
            f"/api/public/forms/{self.slug}/upload/",
            {"file": zip_file, "question_id": self.q_file_id},
            format="multipart",
        )
        self.assertEqual(resp_zip.status_code, status.HTTP_400_BAD_REQUEST)

    def test_upload_valid_file_download_and_submit(self):
        txt = SimpleUploadedFile("resume.txt", b"Ada Lovelace CV", content_type="text/plain")
        up_resp = self.client.post(
            f"/api/public/forms/{self.slug}/upload/",
            {"file": txt, "question_id": self.q_file_id},
            format="multipart",
        )
        self.assertEqual(up_resp.status_code, status.HTTP_201_CREATED)
        file_id = up_resp.data["file_id"]
        self.assertEqual(up_resp.data["filename"], "resume.txt")
        self.assertTrue(UploadedFile.objects.filter(id=file_id).exists())

        # Download attachment
        dl_resp = self.client.get(f"/api/files/{file_id}/download/")
        self.assertEqual(dl_resp.status_code, status.HTTP_200_OK)
        self.assertIn("attachment;", dl_resp["Content-Disposition"])
        self.assertEqual(b"".join(dl_resp.streaming_content), b"Ada Lovelace CV")

        # Inline preview for safe text/plain
        inline_resp = self.client.get(f"/api/files/{file_id}/download/?inline=1")
        self.assertEqual(inline_resp.status_code, status.HTTP_200_OK)
        self.assertIn("inline;", inline_resp["Content-Disposition"])

        # Submit referencing uploaded file
        sub_resp = self.client.post(
            f"/api/public/forms/{self.slug}/submit/",
            {
                "visited_question_ids": [self.q0_id, self.q_file_id],
                "answers": [
                    {"question_id": self.q0_id, "value": "Ada"},
                    {"question_id": self.q_file_id, "value": up_resp.data},
                ],
            },
            format="json",
        )
        self.assertEqual(sub_resp.status_code, status.HTTP_201_CREATED)
