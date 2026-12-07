from decimal import Decimal

from flask import current_app

from app import create_app
from app.extensions import db
from app.models import Category, Organization, Product, User
from app.utils.security import hash_password

DEMO_ORGANIZATION = "OneLog Demonstração"
DEMO_USERS = (
    {
        "name": "Ana Demonstração",
        "email": "admin@demo.onelog.local",
        "password": "OneLogAdmin2026!",
        "role": "admin",
    },
    {
        "name": "Lucas Demonstração",
        "email": "viewer@demo.onelog.local",
        "password": "OneLogViewer2026!",
        "role": "viewer",
    },
)

CATEGORY_TREE = {
    "Equipamentos": ("Leitores", "Coletores", "Impressoras", "Balanças"),
    "Suprimentos": ("Etiquetas", "Bobinas", "Ribbons"),
    "Segurança": ("Lacres", "EPIs"),
}

PRODUCTS = (
    ("EQP-0142", "Scanner Zebra DS2208", "Equipamentos", "Leitores", 24, 8, "789.90", "Leitor de código de barras 2D com conexão USB."),
    ("SUP-0281", "Etiqueta térmica 100x50", "Suprimentos", "Etiquetas", 6, 20, "38.50", "Rolo com 500 etiquetas adesivas para impressão térmica."),
    ("EQP-0108", "Coletor de dados TC21", "Equipamentos", "Coletores", 0, 4, "2890.00", "Coletor móvel Android para operações logísticas."),
    ("SUP-0194", "Bobina térmica 80mm", "Suprimentos", "Bobinas", 78, 15, "6.90", "Bobina de papel térmico para impressora de etiquetas."),
    ("EQP-0237", "Impressora ZD230", "Equipamentos", "Impressoras", 3, 5, "1649.00", "Impressora desktop de etiquetas com resolução de 203 dpi."),
    ("SUP-0315", "Ribbon cera 110x74", "Suprimentos", "Ribbons", 42, 12, "22.40", "Ribbon de cera para etiquetas de papel couchê."),
    ("EQP-0092", "Balança industrial 150kg", "Equipamentos", "Balanças", 11, 3, "1280.00", "Balança plataforma digital para expedição."),
    ("SEG-0058", "Lacre de segurança numerado", "Segurança", "Lacres", 1480, 300, "0.82", "Lacre plástico numerado para controle de carga."),
)


def get_or_create_category(
    organization: Organization,
    name: str,
    parent: Category | None = None,
) -> tuple[Category, bool]:
    category = Category.query.filter_by(
        organization_id=organization.id,
        parent_id=parent.id if parent else None,
        name=name,
    ).first()
    if category:
        return category, False
    category = Category(name=name, organization=organization, parent=parent)
    db.session.add(category)
    db.session.flush()
    return category, True


def seed_demo() -> tuple[int, int, int]:
    if current_app.config.get("ENVIRONMENT") == "production":
        raise RuntimeError("The demonstration seeder cannot run in production.")

    organization = Organization.query.filter_by(name=DEMO_ORGANIZATION).first()
    existing_users = {
        fixture["email"]: User.query.filter_by(email=fixture["email"]).first()
        for fixture in DEMO_USERS
    }
    for email, user in existing_users.items():
        if user is not None and (organization is None or user.organization_id != organization.id):
            raise RuntimeError(
                f"{email} already belongs to another organization; demo data was not changed."
            )

    if organization is None:
        organization = Organization(name=DEMO_ORGANIZATION)
        db.session.add(organization)
        db.session.flush()

    for fixture in DEMO_USERS:
        user = existing_users[fixture["email"]]
        if user is None:
            user = User(
                name=fixture["name"],
                email=fixture["email"],
                password_hash=hash_password(fixture["password"]),
                role=fixture["role"],
                organization=organization,
            )
            db.session.add(user)
        else:
            user.name = fixture["name"]
            user.role = fixture["role"]

    categories: dict[tuple[str, str], Category] = {}
    created_categories = 0
    for parent_name, child_names in CATEGORY_TREE.items():
        parent, created = get_or_create_category(organization, parent_name)
        created_categories += int(created)
        categories[(parent_name, "")] = parent
        for child_name in child_names:
            child, created = get_or_create_category(organization, child_name, parent)
            created_categories += int(created)
            categories[(parent_name, child_name)] = child

    created_products = 0
    for sku, name, parent_name, child_name, quantity, minimum_stock, price, description in PRODUCTS:
        product = Product.query.filter_by(organization_id=organization.id, sku=sku).first()
        if product is None:
            product = Product(sku=sku, organization=organization)
            db.session.add(product)
            created_products += 1
        product.name = name
        product.category = categories[(parent_name, child_name)]
        product.quantity = quantity
        product.minimum_stock = minimum_stock
        product.unit_price = Decimal(price)
        product.description = description

    db.session.commit()
    return 2, created_categories, created_products


if __name__ == "__main__":
    app = create_app()
    with app.app_context():
        users, created_categories, created_products = seed_demo()
        organization = Organization.query.filter_by(name=DEMO_ORGANIZATION).one()
        category_count = Category.query.filter_by(organization_id=organization.id).count()
        product_count = Product.query.filter_by(organization_id=organization.id).count()
        print(
            "Demonstração pronta: "
            f"{users} contas, {category_count} categorias ({created_categories} novas), "
            f"{product_count} produtos ({created_products} novos)."
        )
