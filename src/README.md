# Mergington High School Activities API

A super simple FastAPI application that allows students to view and sign up for extracurricular activities.

## Features

- View all available extracurricular activities
- Teacher-only student registration and unregistration
- Teacher login with an expiring, signed session cookie

## Getting Started

1. Install the dependencies:

   ```
   pip install -r ../requirements.txt
   ```

2. Configure a teacher account and session signing key. For local HTTP development:

   ```
   export TEACHER_USERNAME=teacher
   export TEACHER_PASSWORD='choose-a-local-password'
   export SESSION_SECRET="$(python -c 'import secrets; print(secrets.token_urlsafe(32))')"
   export SESSION_COOKIE_SECURE=false
   ```

   Set `SESSION_COOKIE_SECURE=true` when serving the application over HTTPS. In production, set a persistent, randomly generated `SESSION_SECRET` and keep teacher credentials in a secret manager or environment configuration. Do not commit credentials.

3. Run the application from the `src` directory:

   ```
   uvicorn app:app --reload
   ```

4. Open your browser and go to:
   - API documentation: http://localhost:8000/docs
   - Alternative documentation: http://localhost:8000/redoc

## API Endpoints

| Method | Endpoint                                                          | Description                                                         |
| ------ | ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| GET    | `/activities`                                                     | Get all activities with their details and current participant count |
| GET    | `/auth/session`                                                   | Check whether the current browser has a teacher session              |
| POST   | `/auth/login`                                                      | Sign in with the configured teacher username and password            |
| POST   | `/auth/logout`                                                     | Clear the current teacher session                                    |
| POST   | `/activities/{activity_name}/signup?email=student@mergington.edu` | Teacher-only student registration                                    |
| DELETE | `/activities/{activity_name}/unregister?email=student@mergington.edu` | Teacher-only student unregistration                                 |

## Data Model

The application uses a simple data model with meaningful identifiers:

1. **Activities** - Uses activity name as identifier:

   - Description
   - Schedule
   - Maximum number of participants allowed
   - List of student emails who are signed up

2. **Students** - Uses email as identifier:
   - Name
   - Grade level

All data is stored in memory, which means data will be reset when the server restarts.
