"""Course and course-material CRUD, plus search."""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from .. import models, schemas, services
from ..database import get_db

router = APIRouter(tags=["Courses"])


@router.get("/courses", response_model=List[schemas.CourseOut])
def list_courses(
    search: Optional[str] = None,
    category: Optional[str] = None,
    limit: int = Query(60, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Newest first. `search` matches the title or the category."""
    query = db.query(models.Course)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(or_(models.Course.title.ilike(pattern), models.Course.category.ilike(pattern)))
    if category and category.strip():
        query = query.filter(models.Course.category == category.strip())
    courses = query.order_by(models.Course.id.desc()).limit(limit).all()
    return [services.course_to_out(c) for c in courses]


@router.get("/courses/categories", response_model=List[str])
def list_categories(db: Session = Depends(get_db)):
    rows = db.query(models.Course.category).distinct().order_by(models.Course.category).all()
    return [row[0] for row in rows]


@router.post("/courses", response_model=schemas.CourseOut, status_code=201)
def create_course(data: schemas.CourseCreate, db: Session = Depends(get_db)):
    services.get_user_or_404(db, data.instructor_id)
    course = models.Course(**data.model_dump())
    db.add(course)
    db.commit()
    db.refresh(course)
    return services.course_to_out(course)


@router.get("/courses/{course_id}", response_model=schemas.CourseDetail)
def get_course(course_id: int, db: Session = Depends(get_db)):
    course = services.get_course_or_404(db, course_id)
    base = services.course_to_out(course).model_dump()
    materials = [schemas.MaterialOut.model_validate(m) for m in course.materials]
    return schemas.CourseDetail(**base, materials=materials)


@router.put("/courses/{course_id}", response_model=schemas.CourseOut)
def update_course(course_id: int, data: schemas.CourseUpdate, user_id: int, db: Session = Depends(get_db)):
    course = services.get_course_or_404(db, course_id)
    services.require_owner(course, user_id)
    course.title, course.description, course.category = data.title, data.description, data.category
    db.commit()
    db.refresh(course)
    return services.course_to_out(course)


@router.delete("/courses/{course_id}", status_code=204)
def delete_course(course_id: int, user_id: int, db: Session = Depends(get_db)):
    course = services.get_course_or_404(db, course_id)
    services.require_owner(course, user_id)
    db.delete(course)
    db.commit()


# ---------- Materials ----------
@router.get("/courses/{course_id}/materials", response_model=List[schemas.MaterialOut])
def list_materials(course_id: int, db: Session = Depends(get_db)):
    return services.get_course_or_404(db, course_id).materials


@router.post("/courses/{course_id}/materials", response_model=schemas.MaterialOut, status_code=201)
def add_material(course_id: int, data: schemas.MaterialCreate, user_id: int, db: Session = Depends(get_db)):
    course = services.get_course_or_404(db, course_id)
    services.require_owner(course, user_id)
    next_position = max((m.position for m in course.materials), default=0) + 1
    material = models.CourseMaterial(course_id=course.id, position=next_position, **data.model_dump())
    db.add(material)
    db.commit()
    db.refresh(material)
    return material


@router.delete("/materials/{material_id}", status_code=204)
def delete_material(material_id: int, user_id: int, db: Session = Depends(get_db)):
    material = db.get(models.CourseMaterial, material_id)
    if not material:
        raise HTTPException(status_code=404, detail="Material not found.")
    services.require_owner(material.course, user_id)
    db.delete(material)
    db.commit()
