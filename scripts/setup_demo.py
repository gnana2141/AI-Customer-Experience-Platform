"""Create synthetic data and generated local credentials. Safe to run more than once."""

import json
import os
import secrets
from pathlib import Path
from sqlalchemy import select
from backend.app.database import SessionLocal
from backend.app.models import Conversation, Customer, Knowledge, Order, User
from backend.app.security import passwords
from backend.app.services import audit, process_message

ROOT = Path(__file__).resolve().parents[1]


def seed(db, seed_conversations=True):
    if db.scalar(select(Customer)):
        return None
    customers = [
        Customer(
            id="customer-maya", name="Maya Chen", email="maya@synthetic.example", segment="Plus"
        ),
        Customer(
            id="customer-jordan",
            name="Jordan Ellis",
            email="jordan@synthetic.example",
            segment="Standard",
        ),
        Customer(
            id="customer-amara",
            name="Amara Okafor",
            email="amara@synthetic.example",
            segment="Plus",
        ),
        Customer(
            id="customer-leo",
            name="Leo Martinez",
            email="leo@synthetic.example",
            segment="Standard",
        ),
    ]
    db.add_all(customers)
    db.flush()
    db.add_all(
        [
            Order(
                id="NX-1042",
                customer_id=customers[0].id,
                product="Arc wireless headphones",
                amount_cents=12900,
                status="in transit",
                delivery="Estimated delivery: within two business days (synthetic).",
            ),
            Order(
                id="NX-1043",
                customer_id=customers[1].id,
                product="Everyday canvas backpack",
                amount_cents=7900,
                status="delivered",
                delivery="Delivered yesterday in the synthetic scenario.",
            ),
            Order(
                id="NX-1044",
                customer_id=customers[2].id,
                product="Focus desk lamp",
                amount_cents=6400,
                status="processing",
                delivery="Preparing for dispatch in the synthetic scenario.",
            ),
            Order(
                id="NX-1045",
                customer_id=customers[3].id,
                product="Studio mechanical keyboard",
                amount_cents=14900,
                status="delivered",
                delivery="Delivered three days ago in the synthetic scenario.",
            ),
        ]
    )
    credentials = {}
    for role, name in [
        ("admin", "Alex Morgan"),
        ("supervisor", "Sam Rivera"),
        ("agent", "Jamie Park"),
        ("customer", "Maya Chen"),
    ]:
        email = "maya@demo.solvemeld.test" if role == "customer" else f"{role}@demo.solvemeld.test"
        password = secrets.token_urlsafe(18)
        credentials[role] = {"email": email, "password": password}
        db.add(
            User(
                email=email,
                name=name,
                role=role,
                password_hash=passwords.hash(password),
                customer_id=customers[0].id if role == "customer" else None,
            )
        )
    for doc in json.loads((ROOT / "sample-data/knowledge.json").read_text()):
        db.add(Knowledge(**doc))
    db.flush()
    if seed_conversations:
        scenarios = [
            (0, "Where is my order NX-1042?"),
            (1, "I’d like a refund for order NX-1043."),
            (2, "Can I get tracking for my package NX-1044?"),
            (3, "I’m frustrated. I need help connecting my keyboard."),
            (0, "Can you change the color of my headphones?"),
        ]
        for index, (customer, message) in enumerate(scenarios):
            c = Conversation(
                customer_id=customers[customer].id,
                request_key=f"seed-scenario-{index}",
                subject=message,
                seeded=True,
            )
            db.add(c)
            db.flush()
            audit(
                db,
                "conversation.seeded",
                "demo setup",
                "Synthetic scenario executed through the real workflow.",
                c.id,
            )
            process_message(db, c, message, f"seed-message-{index}")
    return credentials


if __name__ == "__main__":
    with SessionLocal.begin() as db:
        credentials = seed(db)
    if credentials:
        path = Path(os.getenv("SOLVEMELD_CREDENTIALS_PATH", str(ROOT / ".demo-credentials.json")))
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w") as f:
            json.dump(credentials, f, indent=2)
        print(
            "Synthetic workspace ready. Generated credentials: .demo-credentials.json (owner-readable, git-ignored)."
        )
    else:
        print("Workspace already initialized; existing data and credentials preserved.")
