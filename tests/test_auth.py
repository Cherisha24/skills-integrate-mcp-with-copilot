import sys
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import HTTPException
from fastapi.routing import APIRoute
from starlette.requests import Request

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
import app


def make_request(cookie=None):
    headers = []
    if cookie:
        headers.append(
            (b"cookie", f"{app.SESSION_COOKIE}={cookie}".encode())
        )
    return Request({
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": "GET",
        "scheme": "http",
        "path": "/",
        "raw_path": b"/",
        "query_string": b"",
        "headers": headers,
        "client": ("testclient", 50000),
        "server": ("testserver", 80),
    })


class TeacherAuthorizationTests(unittest.TestCase):
    def test_requires_a_teacher_session(self):
        with patch.dict("os.environ", {"TEACHER_USERNAME": "teacher"}):
            with self.assertRaises(HTTPException) as raised:
                app.require_teacher(make_request())

        self.assertEqual(raised.exception.status_code, 401)

    def test_accepts_the_configured_teacher_session(self):
        with (
            patch.dict("os.environ", {"TEACHER_USERNAME": "teacher"}),
            patch.object(app, "SESSION_SECRET", "test-session-secret"),
        ):
            token = app._encode_session("teacher", int(time.time()) + 60)
            username = app.require_teacher(make_request(token))

        self.assertEqual(username, "teacher")

    def test_rejects_a_session_for_a_different_teacher(self):
        with (
            patch.dict("os.environ", {"TEACHER_USERNAME": "teacher"}),
            patch.object(app, "SESSION_SECRET", "test-session-secret"),
        ):
            token = app._encode_session("former-teacher", int(time.time()) + 60)
            with self.assertRaises(HTTPException) as raised:
                app.require_teacher(make_request(token))

        self.assertEqual(raised.exception.status_code, 401)

    def test_rejects_a_tampered_session(self):
        with (
            patch.dict("os.environ", {"TEACHER_USERNAME": "teacher"}),
            patch.object(app, "SESSION_SECRET", "test-session-secret"),
        ):
            token = app._encode_session("teacher", int(time.time()) + 60)
            with self.assertRaises(HTTPException) as raised:
                app.require_teacher(make_request(f"{token}x"))

        self.assertEqual(raised.exception.status_code, 401)

    def test_rejects_an_expired_session(self):
        with (
            patch.dict("os.environ", {"TEACHER_USERNAME": "teacher"}),
            patch.object(app, "SESSION_SECRET", "test-session-secret"),
        ):
            token = app._encode_session("teacher", int(time.time()) - 1)
            with self.assertRaises(HTTPException) as raised:
                app.require_teacher(make_request(token))

        self.assertEqual(raised.exception.status_code, 401)

    def test_registration_routes_require_teacher_authorization(self):
        routes = {
            route.path: route
            for route in app.app.routes
            if isinstance(route, APIRoute)
        }

        for path in (
            "/activities/{activity_name}/signup",
            "/activities/{activity_name}/unregister",
        ):
            dependencies = routes[path].dependant.dependencies
            self.assertIn(
                app.require_teacher,
                [dependency.call for dependency in dependencies],
            )


if __name__ == "__main__":
    unittest.main()
