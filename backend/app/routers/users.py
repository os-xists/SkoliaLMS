"""Registration, login and a user's own course lists."""
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, services
from ..database import get_db
from ..security import hash_password, verify_password

router = APIRouter(prefix="/users", tags=["Users"])


@router.post("/register", response_model=schemas.UserOut, status_code=201)
def register(data: schemas.UserCreate, db: Session = Depends(get_db)):
    email = data.email.lower()
    if db.query(models.User).filter(models.User.email == email).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists.")
    user = models.User(full_name=data.full_name, email=email, password_hash=hash_password(data.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=schemas.UserOut)
def login(data: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == data.email.lower()).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect email or password.")
    return user


@router.get("/{user_id}/courses", response_model=List[schemas.CourseOut])
def courses_taught(user_id: int, db: Session = Depends(get_db)):
    services.get_user_or_404(db, user_id)
    courses = (
        db.query(models.Course).filter(models.Course.instructor_id == user_id)
        .order_by(models.Course.id.desc()).all()
    )
    return [services.course_to_out(c) for c in courses]


@router.get("/{user_id}/enrollments", response_model=List[schemas.EnrolledCourseOut])
def enrolled_courses(user_id: int, db: Session = Depends(get_db)):
    services.get_user_or_404(db, user_id)
    rows = (
        db.query(models.Enrollment).filter(models.Enrollment.user_id == user_id)
        .order_by(models.Enrollment.id.desc()).all()
    )
    result = []
    for row in rows:
        summary = services.progress_summary(db, user_id, row.course)
        result.append(schemas.EnrolledCourseOut(
            course=services.course_to_out(row.course),
            completed_count=summary.completed_count,
            total_count=summary.total_count,
            percent=summary.percent,
        ))
    return result
