"""Small helpers shared by the routers."""
from fastapi import HTTPException
from sqlalchemy.orm import Session

from . import models, schemas


def get_user_or_404(db: Session, user_id: int) -> models.User:
    user = db.get(models.User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    return user


def get_course_or_404(db: Session, course_id: int) -> models.Course:
    course = db.get(models.Course, course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    return course


def require_owner(course: models.Course, user_id: int) -> None:
    if course.instructor_id != user_id:
        raise HTTPException(status_code=403, detail="Only the instructor who created this course can change it.")


def course_to_out(course: models.Course) -> schemas.CourseOut:
    return schemas.CourseOut(
        id=course.id,
        title=course.title,
        description=course.description,
        category=course.category,
        instructor_id=course.instructor_id,
        instructor_name=course.instructor.full_name,
        material_count=len(course.materials),
        enrollment_count=len(course.enrollments),
        created_at=course.created_at,
    )


def progress_summary(db: Session, user_id: int, course: models.Course) -> schemas.ProgressOut:
    enrolled = (
        db.query(models.Enrollment).filter_by(user_id=user_id, course_id=course.id).first() is not None
    )
    valid_ids = {m.id for m in course.materials}
    done_ids = [
        row.material_id
        for row in db.query(models.CourseProgress).filter_by(user_id=user_id, course_id=course.id)
        if row.material_id in valid_ids
    ]
    total = len(valid_ids)
    percent = round(len(done_ids) / total * 100) if total else 0
    return schemas.ProgressOut(
        enrolled=enrolled,
        completed_material_ids=done_ids,
        completed_count=len(done_ids),
        total_count=total,
        percent=percent,
    )
