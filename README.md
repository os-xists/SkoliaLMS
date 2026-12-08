# Skolia: Student Learning Management System

A full-stack web app where people create courses, add learning materials, browse and search courses, enrol, and track their progress.

**Stack:** HTML, CSS and JavaScript (`fetch()`) · Python and FastAPI · MySQL and SQLAlchemy · Pydantic validation · bcrypt password hashing.
As agreed for this stage of the programme, there is no JWT or role-based access control.

## Features
- Register and sign in (passwords are hashed and verified with bcrypt)
- Create, edit and delete courses (title, description, category)
- Browse and search courses by title or category
- Add and delete learning materials (reading, video link, file link, web link)
- Enrol and unenrol, view enrolled courses
- Mark materials complete and see a progress percentage

## Folder structure
```
skolia/
├── backend/
│   ├── app/
│   │   ├── main.py        # app, CORS, error handler, serves the frontend
│   │   ├── database.py    # engine, session, Base
│   │   ├── models.py      # users, courses, course_materials, enrollments, course_progress
│   │   ├── schemas.py     # Pydantic validation
│   │   ├── security.py    # password hashing
│   │   ├── services.py    # shared helpers
│   │   └── routers/       # users.py, courses.py, learning.py
│   ├── seed.py            # optional sample data
│   └── requirements.txt
├── database/schema.sql    # creates the empty database
└── frontend/              # HTML pages, css/styles.css, js/app.js, js/pages/*.js
```

## Run it
1. **Create the database** in MySQL: run `database/schema.sql` (or `CREATE DATABASE skolia_db;`).
2. **Install the backend:**
   ```
   cd backend
   python -m venv venv
   venv\Scripts\activate        # Mac/Linux: source venv/bin/activate
   pip install -r requirements.txt
   ```
3. **Add your MySQL details:** copy `.env.example` to `.env` and edit `DATABASE_URL`.
4. **(Optional) Add the sample courses:** `python seed.py`
5. **Start the API:** `uvicorn app.main:app --reload`
6. Open **http://127.0.0.1:8000** for the app, or **http://127.0.0.1:8000/docs** to try the API.

If you open the HTML files from another server (for example VS Code Live Server), keep the API running on port 8000. `API_BASE` at the top of `frontend/js/app.js` points to it.

## Sample accounts (after `python seed.py`)
| Role | Email | Password |
|------|-------|----------|
| Learner | ama@skolia.app | Learner123 |
| Instructor | luis@skolia.app | Teacher123 |

The other instructors are maya@, amara@, chen@, sofia@ and daniel@skolia.app (same password). The material links in the sample data are placeholders (`example.org`).

## API summary
| Method | Path | Purpose |
|--------|------|---------|
| POST | `/users/register`, `/users/login` | Sign up and sign in |
| GET | `/courses?search=&category=&limit=` | List and search (newest first) |
| GET | `/courses/categories` | Category list |
| POST | `/courses` | Create a course |
| GET / PUT / DELETE | `/courses/{id}` | Read, update (`?user_id=`), delete (`?user_id=`) |
| GET / POST | `/courses/{id}/materials` | List, add (`?user_id=`) |
| DELETE | `/materials/{id}?user_id=` | Delete a material |
| POST / DELETE | `/enrollments` | Enrol (body) / unenrol (`?user_id=&course_id=`) |
| GET | `/users/{id}/enrollments`, `/users/{id}/courses` | My learning, courses I teach |
| GET | `/courses/{id}/progress?user_id=` | Progress for one course |
| POST / DELETE | `/progress` | Mark a material complete / not complete |

## Good to know
- The signed-in user is kept in the browser (`localStorage`) and the API checks `user_id` so only a course's creator can edit or delete it. This is a simple check for learning purposes, not real security. JWT would replace it later.
- Tables are created automatically when the API starts.
- Newest courses appear first on the homepage and in Browse, so new courses show up straight away.

## Working together on GitHub
Use one branch per feature (for example `feature/courses-api`, `feature/browse-page`), open pull requests, and review each other's code before merging into `main`. Never commit your `.env` file (it is already in `.gitignore`).
