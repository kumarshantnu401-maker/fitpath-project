import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fitpath.db")


def get_db():
    """Create a new database connection."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # Return rows as dict-like objects
    return conn


def init_db():
    """Create tables if they don't exist."""
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS contacts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            subject TEXT,
            message TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS bmi_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            gender TEXT,
            age INTEGER,
            height_cm REAL NOT NULL,
            weight_kg REAL NOT NULL,
            bmi REAL NOT NULL,
            category TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    conn.commit()
    conn.close()


# --------------- Contact helpers ---------------

def save_contact(name, email, subject, message):
    """Insert a new contact form submission."""
    conn = get_db()
    conn.execute(
        "INSERT INTO contacts (name, email, subject, message) VALUES (?, ?, ?, ?)",
        (name, email, subject, message),
    )
    conn.commit()
    conn.close()


def get_all_contacts():
    """Return all contact submissions, newest first."""
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM contacts ORDER BY created_at DESC"
    ).fetchall()
    conn.close()
    return [dict(row) for row in rows]


# --------------- BMI helpers ---------------

def save_bmi_record(gender, age, height_cm, weight_kg, bmi, category):
    """Insert a new BMI calculation record."""
    conn = get_db()
    conn.execute(
        "INSERT INTO bmi_records (gender, age, height_cm, weight_kg, bmi, category) "
        "VALUES (?, ?, ?, ?, ?, ?)",
        (gender, age, height_cm, weight_kg, bmi, category),
    )
    conn.commit()
    conn.close()


def get_all_bmi_records():
    """Return all BMI records, newest first."""
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM bmi_records ORDER BY created_at DESC"
    ).fetchall()
    conn.close()
    return [dict(row) for row in rows]
