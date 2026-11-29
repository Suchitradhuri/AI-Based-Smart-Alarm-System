from extensions import db


# User Table
class User(db.Model):

    id = db.Column(db.Integer, primary_key=True)

    username = db.Column(db.String(100), unique=True, nullable=False)

    password_hash = db.Column(db.String(200), nullable=False)

    mode = db.Column(db.String(30), nullable=False)

    # One user can have multiple alarms
    alarms = db.relationship("Alarm", backref="user", lazy=True)


# Alarm Table
class Alarm(db.Model):

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)

    alarm_time = db.Column(db.String(10), nullable=False)

    repeat_days = db.Column(db.Text, nullable=False)

    sound = db.Column(db.String(50), nullable=False)

    status = db.Column(db.String(20), default="enabled")


# Activity Table
class Activity(db.Model):

    id = db.Column(db.Integer, primary_key=True)

    activity_name = db.Column(db.String(100), unique=True, nullable=False)

    enabled = db.Column(db.Boolean, default=True)