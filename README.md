# Task Manager

A multi-user task management web app built with Django. Each user signs up, manages their own tasks, and can only see their own data.

## Features
- Signup, login and logout (login with username or email, email optional at signup)
- Add, edit and delete tasks (delete is a POST request with confirmation)
- Task fields: title, description, deadline, priority (High/Medium/Low), status (Pending/Completed)
- Search, status and priority filters, and counts (total, pending, completed, overdue)
- Past deadlines are blocked when a new deadline is set
- Per-user data isolation: every query is filtered by `request.user`, and another user's task returns 404
- Account settings with 4 tabs: Profile, Password, Sessions, Delete account
- Dark/light theme and responsive Bootstrap UI

## Tech Stack
Python 3.13, Django 6.1, SQLite, HTML, CSS, Bootstrap 5, JavaScript

## Setup
```
git clone https://github.com/vanshcoder13/task-manager.git
cd task-manager
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```
Open http://127.0.0.1:8000/

## Environment variables (optional for local, set them on deploy)
- `DJANGO_SECRET_KEY`
- `DJANGO_DEBUG` (set `0` in production)
- `DJANGO_ALLOWED_HOSTS` (comma separated)