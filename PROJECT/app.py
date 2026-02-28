from flask import Flask, render_template, request, jsonify
from database import init_db, save_contact, get_all_contacts, save_bmi_record, get_all_bmi_records # pyright: ignore[reportUnknownVariableType]
from is_valid_email import is_valid_email # pyright: ignore[reportUnknownVariableType]

app = Flask(__name__, template_folder=".", static_folder=".", static_url_path="")

# Simple admin key for protecting admin endpoints
ADMIN_KEY = "fitpath2026"


# Initialize the database tables on startup
init_db()


# ===================== Page Routes =====================

@app.route("/")
@app.route("/index.html")
def home():
    return render_template("index.html")


@app.route("/bmi")
@app.route("/bmi.html")
def bmi_page():
    return render_template("bmi.html")


# ===================== Contact API =====================

@app.route("/api/contact", methods=["POST"])
def api_contact():
    """Handle contact form submissions."""
    data = request.get_json()

    # Validate required fields
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip()
    subject = (data.get("subject") or "").strip()
    message = (data.get("message") or "").strip()

    if not name or not email or not message:
        return jsonify({"success": False, "error": "Name, email, and message are required."}), 400

    if not is_valid_email(email):
        return jsonify({"success": False, "error": "Please enter a valid email address."}), 400

    save_contact(name, email, subject, message)
    return jsonify({"success": True, "message": "Thank you! We'll get back to you within 24 hours."})


@app.route("/api/contacts", methods=["GET"])
def api_contacts():
    """Return all contact submissions (admin endpoint)."""
    if request.args.get("key") != ADMIN_KEY:
        return jsonify({"error": "Unauthorized. Provide a valid admin key."}), 401
    contacts = get_all_contacts()
    return jsonify(contacts)


# ===================== BMI API =====================

@app.route("/api/bmi", methods=["POST"])
def api_bmi():
    """Calculate BMI and store the record."""
    data = request.get_json()

    gender = (data.get("gender") or "").strip()
    age = data.get("age")
    height_cm = data.get("height")
    weight_kg = data.get("weight")

    # Validate
    try:
        height_cm = float(height_cm)
        weight_kg = float(weight_kg)
        age = int(age) if age else None
    except (TypeError, ValueError):
        return jsonify({"success": False, "error": "Invalid height or weight values."}), 400

    if height_cm <= 0 or weight_kg <= 0:
        return jsonify({"success": False, "error": "Height and weight must be positive numbers."}), 400

    # Calculate BMI
    height_m = height_cm / 100
    bmi = round(weight_kg / (height_m * height_m), 1)

    # Determine category and tip
    if bmi < 18.5:
        category = "Underweight"
        color = "#4d96ff"
        position = (bmi / 18.5) * 25
        tip = ("You are underweight. Consider a balanced diet rich in proteins, "
               "healthy fats, and complex carbs. Strength training can help build muscle mass.")
    elif bmi < 25:
        category = "Normal Weight"
        color = "#6bcb77"
        position = 25 + ((bmi - 18.5) / 6.5) * 25
        tip = ("Great job! You are at a healthy weight. Maintain your fitness "
               "with regular exercise and a balanced diet.")
    elif bmi < 30:
        category = "Overweight"
        color = "#ffd93d"
        position = 50 + ((bmi - 25) / 5) * 25
        tip = ("You are slightly overweight. Regular cardio exercise and a "
               "calorie-controlled diet can help you get back on track.")
    else:
        category = "Obese"
        color = "#ff6b6b"
        position = min(75 + ((bmi - 30) / 10) * 25, 98)
        tip = ("Your BMI indicates obesity. We recommend consulting a healthcare "
               "professional and starting with low-impact exercises.")

    # Save to database
    save_bmi_record(gender, age, height_cm, weight_kg, bmi, category)

    return jsonify({
        "success": True,
        "bmi": bmi,
        "category": category,
        "color": color,
        "position": position,
        "tip": tip,
    })


@app.route("/api/bmi-history", methods=["GET"])
def api_bmi_history():
    """Return all BMI records (admin endpoint)."""
    if request.args.get("key") != ADMIN_KEY:
        return jsonify({"error": "Unauthorized. Provide a valid admin key."}), 401
    records = get_all_bmi_records()
    return jsonify(records)


# ===================== Run =====================

if __name__ == "__main__":
    app.run(debug=True, port=5000)
