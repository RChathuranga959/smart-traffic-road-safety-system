
from flask import Flask, render_template, jsonify, request
import sqlite3
from pathlib import Path

app = Flask(__name__)

DB_NAME = Path(__file__).resolve().parent / "traffic.db"


# Create database
def init_db():

    with sqlite3.connect(DB_NAME) as conn:

        conn.execute("""
            CREATE TABLE IF NOT EXISTS traffic (
                id INTEGER PRIMARY KEY,
                vehicle_count INTEGER NOT NULL,
                traffic_density TEXT NOT NULL,
                accident_detected INTEGER NOT NULL
            )
        """)

        conn.execute("""
            INSERT OR IGNORE INTO traffic
            VALUES (1, 0, 'Low', 0)
        """)


# Dashboard page
@app.route("/")
def home():
    return render_template("index.html")


# Read data from database
@app.route("/api/traffic", methods=["GET"])
def get_traffic():

    with sqlite3.connect(DB_NAME) as conn:

        row = conn.execute("""
            SELECT vehicle_count,
                   traffic_density,
                   accident_detected
            FROM traffic
            WHERE id = 1
        """).fetchone()

    return jsonify({
        "vehicle_count": row[0],
        "traffic_density": row[1],
        "accident_detected": bool(row[2])
    })


# Update database
@app.route("/api/traffic", methods=["POST"])
def update_traffic():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON data"}), 400

    count = data.get("vehicle_count")
    accident = data.get("accident_detected")

    if type(count) is not int or count < 0:
        return jsonify({"error": "Invalid vehicle count"}), 400

    if type(accident) is not bool:
        return jsonify({"error": "Invalid accident status"}), 400

    if count <= 5:
        density = "Low"
    elif count <= 10:
        density = "Medium"
    else:
        density = "High"

    with sqlite3.connect(DB_NAME) as conn:

        conn.execute("""
            UPDATE traffic
            SET vehicle_count = ?,
                traffic_density = ?,
                accident_detected = ?
            WHERE id = 1
        """, (count, density, int(accident)))

    return jsonify({
        "vehicle_count": count,
        "traffic_density": density,
        "accident_detected": accident
    })


# Initialize database
init_db()

# Start server
if __name__ == "__main__":
    app.run(port=5000)
