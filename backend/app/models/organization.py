from datetime import datetime, timezone

from app.extensions import db


class Organization(db.Model):
    __tablename__ = "organizations"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    users = db.relationship("User", back_populates="organization", cascade="all, delete-orphan")
    categories = db.relationship("Category", back_populates="organization", cascade="all, delete-orphan")
    products = db.relationship("Product", back_populates="organization", cascade="all, delete-orphan")

    def to_dict(self) -> dict[str, int | str]:
        return {"id": self.id, "name": self.name}
