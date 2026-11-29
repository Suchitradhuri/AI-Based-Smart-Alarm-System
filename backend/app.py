import os
from flask_cors import CORS
from flask import Flask, request, jsonify
from extensions import db
from werkzeug.security import generate_password_hash, check_password_hash
from models import User, Alarm, Activity

# Create Flask application
app = Flask(__name__)
CORS(app)

# Configure SQLite database
database_url = os.environ.get(
    "DATABASE_URL",
    "sqlite:///act2wake.db"
)

if database_url.startswith("postgres://"):
    database_url = database_url.replace(
        "postgres://",
        "postgresql://",
        1
    )

app.config["SQLALCHEMY_DATABASE_URI"] = database_url
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

# Connect database with Flask
db.init_app(app)


# Create database tables and default activities
with app.app_context():

    db.create_all()

    if Activity.query.count() == 0:

        activities = [
            Activity(activity_name="Clap Detection"),
            Activity(activity_name="Read a Sentence Aloud"),
            Activity(activity_name="Math Challenge")
        ]

        db.session.add_all(activities)
        db.session.commit()

    print("ACT2WAKE Database Created Successfully!")


# Home route
@app.route("/")
def home():

    return jsonify({
        "success": True,
        "message": "ACT2WAKE Backend is Running!"
    })




# User Login API
@app.route("/api/login", methods=["POST"])
def login():

    data = request.get_json(silent=True) or {}

    username = data.get("username", "").strip()
    password = data.get("password", "")

    if not username or not password:
        return jsonify({
            "success": False,
            "message": "Please enter username and password"
        }), 400

    user = User.query.filter_by(username=username).first()

    if user and check_password_hash(user.password_hash, password):

        return jsonify({
            "success": True,
            "message": "Login successful!",
            "user_id": user.id,
            "username": user.username,
            "mode": user.mode
        }), 200

    return jsonify({
        "success": False,
        "message": "Invalid username or password"
    }), 401

# User Registration API
@app.route("/api/register", methods=["POST"])
def register():

    data = request.get_json(silent=True) or {}

    username = data.get("username", "").strip()
    password = data.get("password", "")
    mode = data.get("mode", "")

    # Check empty fields
    if not username or not password or not mode:
        return jsonify({
            "success": False,
            "message": "Please fill all fields."
        }), 400

    # Check password length
    if len(password) < 6:
        return jsonify({
            "success": False,
            "message": "Password must contain at least 6 characters."
        }), 400

    # Check valid user mode
    if mode not in ["Single User", "Family/Hostel"]:
        return jsonify({
            "success": False,
            "message": "Invalid user mode."
        }), 400

    # Check if username already exists
    existing_user = User.query.filter_by(
        username=username
    ).first()

    if existing_user:
        return jsonify({
            "success": False,
            "message": "Username already exists."
        }), 409

    # Hash password
    hashed_password = generate_password_hash(password)

    # Create new user
    new_user = User(
        username=username,
        password_hash=hashed_password,
        mode=mode
    )

    # Save user in database
    try:
        db.session.add(new_user)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Registration successful!"
        }), 201

    except Exception as error:
        db.session.rollback()
        print(error)

        return jsonify({
            "success": False,
            "message": "Registration failed."
        }), 500


# Add Alarm API
@app.route("/api/alarms", methods=["POST"])
def add_alarm():

    data = request.get_json(silent=True) or {}

    user_id = data.get("user_id")
    alarm_time = data.get("alarm_time")
    repeat_days = data.get("repeat_days", [])
    sound = data.get("sound")
    status = data.get("status")

    # Check required fields (repeat days are optional)
    if not all([user_id, alarm_time, sound, status]):
        return jsonify({
            "success": False,
            "message": "Please fill all required fields"
        }), 400

    # Check whether user exists
    user = db.session.get(User, user_id)

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found"
        }), 404

    # Repeat days must be a list, but it can be empty
    if not isinstance(repeat_days, list):
        return jsonify({
            "success": False,
            "message": "Invalid repeat days"
        }), 400

    # Check alarm status
    if status not in ["enabled", "disabled"]:
        return jsonify({
            "success": False,
            "message": "Invalid alarm status"
        }), 400

    # Create new alarm
    new_alarm = Alarm(
        user_id=user.id,
        alarm_time=alarm_time,
        repeat_days=", ".join(repeat_days),
        sound=sound,
        status=status
    )

    db.session.add(new_alarm)
    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Alarm saved successfully!",
        "alarm_id": new_alarm.id
    }), 201


# Get Alarms API
@app.route("/api/alarms", methods=["GET"])
def get_alarms():

    user_id = request.args.get("user_id")

    if not user_id:
        return jsonify({
            "success": False,
            "message": "User ID is required"
        }), 400

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found"
        }), 404

    alarms = Alarm.query.filter_by(
        user_id=user.id
    ).all()

    alarm_list = []

    for alarm in alarms:

        alarm_list.append({
            "id": alarm.id,
            "alarm_time": alarm.alarm_time,
            "repeat_days": alarm.repeat_days,
            "sound": alarm.sound,
            "status": alarm.status
        })

    return jsonify({
        "success": True,
        "alarms": alarm_list
    }), 200

# ==========================================
# ENABLE / DISABLE ALARM API
# ==========================================

@app.route("/api/alarms/<int:alarm_id>/status", methods=["PUT"])
def change_alarm_status(alarm_id):

    data = request.get_json(silent=True) or {}

    user_id = data.get("user_id")
    status = data.get("status")

    # Find alarm
    alarm = db.session.get(Alarm, alarm_id)

    if not alarm or alarm.user_id != user_id:
        return jsonify({
            "success": False,
            "message": "Alarm not found"
        }), 404

    # Validate status
    if status not in ["enabled", "disabled"]:
        return jsonify({
            "success": False,
            "message": "Invalid alarm status"
        }), 400

    # Update status
    alarm.status = status

    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Alarm status updated successfully!",
        "status": alarm.status
    }), 200


# ==========================================
# EDIT ALARM API
# ==========================================


# ==========================================
# EDIT ALARM API
# ==========================================

@app.route("/api/alarms/<int:alarm_id>", methods=["PUT"])
def edit_alarm(alarm_id):

    data = request.get_json(silent=True) or {}

    user_id = data.get("user_id")

    # Find alarm
    alarm = db.session.get(Alarm, alarm_id)

    if not alarm or str(alarm.user_id) != str(user_id):
        return jsonify({
            "success": False,
            "message": "Alarm not found"
        }), 404

    alarm_time = data.get("alarm_time")
    repeat_days = data.get("repeat_days", [])
    sound = data.get("sound")
    status = data.get("status")

    # Check required fields
    # Repeat days are optional
    if not all([alarm_time, sound, status]):
        return jsonify({
            "success": False,
            "message": "Please fill all required fields"
        }), 400

    # Repeat days can be an empty list
    if not isinstance(repeat_days, list):
        return jsonify({
            "success": False,
            "message": "Invalid repeat days"
        }), 400

    # Validate status
    if status not in ["enabled", "disabled"]:
        return jsonify({
            "success": False,
            "message": "Invalid alarm status"
        }), 400

    # Update alarm details
    alarm.alarm_time = alarm_time
    alarm.repeat_days = ", ".join(repeat_days)
    alarm.sound = sound
    alarm.status = status

    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Alarm updated successfully!"
    }), 200



# ==========================================
# DELETE ALARM API
# ==========================================

@app.route("/api/alarms/<int:alarm_id>", methods=["DELETE"])
def delete_alarm(alarm_id):

    data = request.get_json(silent=True) or {}

    user_id = data.get("user_id")

    # Find alarm
    alarm = db.session.get(Alarm, alarm_id)

    if not alarm or alarm.user_id != user_id:
        return jsonify({
            "success": False,
            "message": "Alarm not found"
        }), 404

    # Delete alarm
    db.session.delete(alarm)
    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Alarm deleted successfully!"
    }), 200

# Run application
if __name__ == "__main__":
    app.run(debug=True)