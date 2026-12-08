"""Enrolment and progress tracking."""
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, services
from ..database import get_db

router = APIRouter(tags=["Learning"])


@router.post("/enrollments", response_model=schemas.EnrollmentOut, status_code=201)
def enroll(data: schemas.EnrollmentCreate, db: Session = Depends(get_db)):
    services.get_user_or_404(db, data.user_id)
    course = services.get_course_or_404(db, data.course_id)
    if course.instructor_id == data.user_id:
        raise HTTPException(status_code=400, detail="You teach this course, so you cannot enrol in it.")
    if db.query(models.Enrollment).filter_by(user_id=data.user_id, course_id=data.course_id).first():
        raise HTTPException(status_code=409, detail="You are already enrolled in this course.")
    enrollment = models.Enrollment(user_id=data.user_id, course_id=data.course_id)
    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)
    return enrollment


@router.delete("/enrollments", status_code=204)
def unenroll(user_id: int, course_id: int, db: Session = Depends(get_db)):
    enrollment = db.query(models.Enrollment).filter_by(user_id=user_id, course_id=course_id).first()
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrolment not found.")
    db.delete(enrollment)
    db.commit()


@router.get("/courses/{course_id}/progress", response_model=schemas.ProgressOut)
def course_progress(course_id: int, user_id: int, db: Session = Depends(get_db)):
    course = services.get_course_or_404(db, course_id)
    return services.progress_summary(db, user_id, course)


@router.post("/progress", response_model=schemas.ProgressOut)
def mark_complete(data: schemas.ProgressCreate, db: Session = Depends(get_db)):
    material = db.get(models.CourseMaterial, data.material_id)
    if not material:
        raise HTTPException(status_code=404, detail="Material not found.")
    summary = services.progress_summary(db, data.user_id, material.course)
    if not summary.enrolled:
        raise HTTPException(status_code=400, detail="Enrol in this course before tracking progress.")
    exists = db.query(models.CourseProgress).filter_by(user_id=data.user_id, material_id=material.id).first()
    if not exists:
        db.add(models.CourseProgress(
            user_id=data.user_id, course_id=material.course_id,
            material_id=material.id, completed_at=datetime.utcnow(),
        ))
        db.commit()
    return services.progress_summary(db, data.user_id, material.course)


@router.delete("/progress", response_model=schemas.ProgressOut)
def mark_incomplete(user_id: int, material_id: int, db: Session = Depends(get_db)):
    material = db.get(models.CourseMaterial, material_id)
    if not material:
        raise HTTPException(status_code=404, detail="Material not found.")
    row = db.query(models.CourseProgress).filter_by(user_id=user_id, material_id=material_id).first()
    if row:
        db.delete(row)
        db.commit()
    return services.progress_summary(db, user_id, material.course)
