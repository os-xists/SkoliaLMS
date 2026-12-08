"""Optional: fill the database with the sample courses from the Skolia mockups.

Run once from the backend folder:   python seed.py
Delete the sample courses any time by removing them in the app or the database.
"""
from app import models
from app.database import Base, SessionLocal, engine
from app.security import hash_password

TEACHER_PASSWORD = "Teacher123"
LEARNER_PASSWORD = "Learner123"

# Listed in the order they appear on the homepage. They are inserted in reverse
# so the first one in this list is the newest course.
COURSES = [
    {
        "title": "Foundations of Personal Finance", "category": "Finance",
        "instructor": ("Maya Okafor", "maya@skolia.app"),
        "description": "Build a calm, practical relationship with money. Learn to plan a budget, set goals and make sense of everyday financial choices.",
        "materials": [
            ("Welcome and course map", "reading", "Welcome! Over four short lessons you will see where your money goes, plan a monthly budget and set goals you can keep.\nWork at your own pace and come back to any lesson whenever you like."),
            ("Understanding your money mindset", "reading", "Most money habits come from how we were taught to think about money, not from maths.\nNotice your first reaction to spending, saving and debt. That reaction is where good planning starts."),
            ("Monthly budget worksheet", "file", "https://example.org/budget-worksheet.pdf"),
            ("Recommended podcast episode", "link", "https://example.org/money-podcast"),
        ],
    },
    {
        "title": "Design Thinking for Everyday Problems", "category": "Design",
        "instructor": ("Luis Ferreira", "luis@skolia.app"),
        "description": "Use a simple, repeatable design process to understand people, frame problems clearly and test ideas quickly, at work or at home.",
        "materials": [
            ("Welcome to design thinking", "reading", "Design thinking is a way of solving problems by starting with the people who have them.\nIn this course you will practise it on small, everyday problems."),
            ("The five stages", "reading", "Empathise, define, ideate, prototype and test. The stages are a loop, not a straight line, so expect to go back and forth."),
            ("Problem framing template", "file", "https://example.org/problem-framing-template.pdf"),
            ("Watch: a design sprint in action", "video", "https://example.org/design-sprint-video"),
        ],
    },
    {
        "title": "Public Speaking with Confidence", "category": "Personal growth",
        "instructor": ("Amara Singh", "amara@skolia.app"),
        "description": "Calm your nerves, organise your ideas and deliver talks people remember, whether to a classroom, a team or a crowd.",
        "materials": [
            ("Why speaking feels scary", "reading", "Nerves are your body preparing to perform. The goal is not to remove them but to give them somewhere useful to go."),
            ("Breathing and pacing", "reading", "Slow your breathing before you begin, pause between ideas and let silence do some of the work for you."),
            ("Practice script template", "file", "https://example.org/practice-script.pdf"),
            ("Talk recording to study", "video", "https://example.org/talk-recording"),
        ],
    },
    {
        "title": "Introduction to Human Anatomy", "category": "Health & Science",
        "instructor": ("Dr. Chen Wei", "chen@skolia.app"),
        "description": "A friendly tour of the major body systems, how they work together and the vocabulary you need to keep studying with confidence.",
        "materials": [
            ("How to study the body", "reading", "Learn one system at a time and connect each part to what it does. Draw and label as you go."),
            ("Major body systems at a glance", "reading", "The skeletal, muscular, circulatory, respiratory, digestive and nervous systems each have a clear job, and they rely on each other."),
            ("Labelled diagram pack", "file", "https://example.org/anatomy-diagrams.pdf"),
            ("Interactive body explorer", "link", "https://example.org/body-explorer"),
        ],
    },
    {
        "title": "Conversational Spanish, Week by Week", "category": "Languages",
        "instructor": ("Sofia Marin", "sofia@skolia.app"),
        "description": "Start speaking from week one. Short weekly lessons build the phrases you need for travel, work and making friends.",
        "materials": [
            ("Greetings and introductions", "reading", "Hola, buenos dias, me llamo... Start by introducing yourself out loud. Speaking early matters more than speaking perfectly."),
            ("Weekly vocabulary list", "file", "https://example.org/spanish-vocabulary.pdf"),
            ("Listening practice", "video", "https://example.org/spanish-listening"),
            ("Find a conversation partner", "link", "https://example.org/conversation-partners"),
        ],
    },
    {
        "title": "Research Methods for Undergraduates", "category": "Academic",
        "instructor": ("Prof. Daniel Hart", "daniel@skolia.app"),
        "description": "Choose a strong research question, find and judge sources, and plan a study you can finish, from first idea to final write-up.",
        "materials": [
            ("Choosing a research question", "reading", "A good question is specific, answerable and interesting to you. Start broad, then narrow it until you could realistically answer it."),
            ("Qualitative and quantitative methods", "reading", "Quantitative methods measure and compare. Qualitative methods explore meaning and experience. Many projects use both."),
            ("Literature review checklist", "file", "https://example.org/literature-review-checklist.pdf"),
            ("University writing centre guide", "link", "https://example.org/writing-centre"),
        ],
    },
]


def main():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(models.User).filter_by(email="maya@skolia.app").first():
            print("Sample data is already in the database. Nothing to do.")
            return

        teachers = {}
        for item in COURSES:
            name, email = item["instructor"]
            teacher = models.User(full_name=name, email=email, password_hash=hash_password(TEACHER_PASSWORD))
            db.add(teacher)
            teachers[email] = teacher
        learner = models.User(full_name="Ama Mensah", email="ama@skolia.app", password_hash=hash_password(LEARNER_PASSWORD))
        db.add(learner)
        db.flush()

        created = {}
        for item in reversed(COURSES):  # last in the list is inserted first
            course = models.Course(
                title=item["title"], description=item["description"], category=item["category"],
                instructor_id=teachers[item["instructor"][1]].id,
            )
            db.add(course)
            db.flush()
            for position, (title, kind, content) in enumerate(item["materials"], start=1):
                db.add(models.CourseMaterial(course_id=course.id, title=title, material_type=kind, content=content, position=position))
            db.flush()
            created[item["title"]] = course

        # Give the demo learner some enrolments and progress, like the mockup.
        for title, done in [("Public Speaking with Confidence", 3), ("Foundations of Personal Finance", 2), ("Conversational Spanish, Week by Week", 1)]:
            course = created[title]
            db.add(models.Enrollment(user_id=learner.id, course_id=course.id))
            for material in course.materials[:done]:
                db.add(models.CourseProgress(user_id=learner.id, course_id=course.id, material_id=material.id))
        db.commit()
        print("Sample data added.")
        print(f"  Learner:    ama@skolia.app  / {LEARNER_PASSWORD}")
        print(f"  Instructor: luis@skolia.app / {TEACHER_PASSWORD}  (and maya@, amara@, chen@, sofia@, daniel@skolia.app)")
    finally:
        db.close()


if __name__ == "__main__":
    main()
