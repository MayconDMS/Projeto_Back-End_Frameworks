from decimal import Decimal

from app.extensions import db


class Product(db.Model):
    __tablename__ = "products"
    __table_args__ = (
        db.UniqueConstraint("organization_id", "sku", name="uq_products_org_sku"),
        db.CheckConstraint("quantity >= 0", name="ck_products_quantity_nonnegative"),
        db.CheckConstraint("minimum_stock >= 0", name="ck_products_minimum_stock_nonnegative"),
        db.CheckConstraint("unit_price >= 0", name="ck_products_unit_price_nonnegative"),
    )

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(160), nullable=False)
    sku = db.Column(db.String(40), nullable=False)
    description = db.Column(db.String(500), nullable=False, default="")
    quantity = db.Column(db.Integer, nullable=False, default=0)
    minimum_stock = db.Column(db.Integer, nullable=False, default=0)
    unit_price = db.Column(db.Numeric(12, 2), nullable=False, default=Decimal("0.00"))
    organization_id = db.Column(
        db.Integer,
        db.ForeignKey("organizations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    category_id = db.Column(db.Integer, db.ForeignKey("categories.id"), nullable=False, index=True)
    organization = db.relationship("Organization", back_populates="products")
    category = db.relationship("Category", back_populates="products")
