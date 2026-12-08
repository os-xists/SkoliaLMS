"""Pydantic schemas: validate incoming data and shape outgoing data."""
from datetime import datetime
from typing import List, Literal

from pydantic import (BaseModel, ConfigDict, EmailStr, Field, field_validator,
                      model_validator)


def _strip(cls, value):
    return value.strip() if isinstance(value, str) else value


# ---------- Users ----------
class UserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

    clean_name = field_validator("full_name", mode="before")(_strip)

    @field_validator("password")
    @classmethod
    def password_needs_letters_and_numbers(cls, value):
        if not any(c.isalpha() for c in value) or not any(c.isdigit() for c in value):
            raise ValueError("must include at least one letter and one number")
        return value


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    full_name: str
    email: EmailStr
    created_at: datetime


# ---------- Courses ----------
class CourseBase(BaseModel):
    title: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=10, max_length=2000)
    category: str = Field(min_length=2, max_length=60)

    clean_text = field_validator("title", "description", "category", mode="before")(_strip)


class CourseCreate(CourseBase):
    instructor_id: int


class CourseUpdate(CourseBase):
    pass


class MaterialCreate(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    material_type: Literal["reading", "video", "file", "link"]
    content: str = Field(min_length=1, max_length=20000)

    clean_text = field_validator("title", "content", mode="before")(_strip)

    @model_validator(mode="after")
    def links_need_a_web_address(self):
        if self.material_type != "reading" and not self.content.lower().startswith(("http://", "https://")):
            raise ValueError("videos, files and links need a web address starting with http:// or https://")
        return self


class MaterialOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    course_id: int
    title: str
    material_type: str
    content: str
    position: int


class CourseOut(BaseModel):
    id: int
    title: str
    description: str
    category: str
    instructor_id: int
    instructor_name: str
    material_count: int
    enrollment_count: int
    created_at: datetime


class CourseDetail(CourseOut):
    materials: List[MaterialOut]


# ---------- Enrolment and progress ----------
class EnrollmentCreate(BaseModel):
    user_id: int
    course_id: int


class EnrollmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    course_id: int
    enrolled_at: datetime


class ProgressCreate(BaseModel):
    user_id: int
    material_id: int


class ProgressOut(BaseModel):
    enrolled: bool
    completed_material_ids: List[int]
    completed_count: int
    total_count: int
    percent: int


class EnrolledCourseOut(BaseModel):
    course: CourseOut
    completed_count: int
    total_count: int
    percent: int
