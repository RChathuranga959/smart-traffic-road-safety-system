from flask import Flask, render_template, jsonify, request
import sqlite3
from pathlib import Path
import paho.mqtt.client as mqtt
import json
import time

app = Flask(__name__)

last_mqtt_update = None

DB_NAME = Path(__file__).resolve().parent / "traffic.db"


# Create and update database
def init_db():

    with sqlite3.connect(DB_NAME) as conn:

        conn.execute("""
            CREATE TABLE IF NOT EXISTS traffic (
                id INTEGER PRIMARY KEY,
                vehicle_count INTEGER NOT NULL,
                traffic_density TEXT NOT NULL,
                accident_detected INTEGER NOT NULL,
                traffic_light TEXT NOT NULL DEFAULT 'Red',
                green_duration INTEGER NOT NULL DEFAULT 5
            )
        """)

        # Check existing database columns
        columns = [
            column[1]
            for column in conn.execute(
                "PRAGMA table_info(traffic)"
            ).fetchall()
        ]

        # Add new columns to existing database
        if "traffic_light" not in columns:

            conn.execute("""
                ALTER TABLE traffic
                ADD COLUMN traffic_light TEXT
                NOT NULL DEFAULT 'Red'
            """)

        if "green_duration" not in columns:

            conn.execute("""
                ALTER TABLE traffic
                ADD COLUMN green_duration INTEGER
                NOT NULL DEFAULT 5
            """)

        conn.execute("""
            INSERT OR IGNORE INTO traffic (
                id,
                vehicle_count,
                traffic_density,
                accident_detected,
                traffic_light,
                green_duration
            )
            VALUES (1, 0, 'Low', 0, 'Red', 5)
        """)


# Determine traffic density
def get_density(count):

    if count <= 5:
        return "Low"

    elif count <= 10:
        return "Medium"

    else:
        return "High"


# Determine green light duration
def get_green_duration(count):

    if count <= 5:
        return 5

    elif count <= 10:
        return 10

    else:
        return 15


# Check ESP32 connection status
def is_device_online():

    last_update = last_mqtt_update

    return (
        last_update is not None
        and time.monotonic() - last_update <= 30
    )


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
                   accident_detected,
                   traffic_light,
                   green_duration
            FROM traffic
            WHERE id = 1
        """).fetchone()

    return jsonify({
        "vehicle_count": row[0],
        "traffic_density": row[1],
        "accident_detected": bool(row[2]),
        "traffic_light": row[3],
        "green_duration": row[4],
        "device_online": is_device_online()
    })


# Update database from dashboard
@app.route("/api/traffic", methods=["POST"])
def update_traffic():

    # Prevent demo controls from overwriting live ESP32 data
    if is_device_online():

        return jsonify({
            "error": "ESP32 is online. Live mode is active."
        }), 409

    data = request.get_json(silent=True)

    if not isinstance(data, dict):

        return jsonify({
            "error": "Invalid JSON data"
        }), 400

    count = data.get("vehicle_count")
    accident = data.get("accident_detected")

    if type(count) is not int or count < 0:

        return jsonify({
            "error": "Invalid vehicle count"
        }), 400

    if type(accident) is not bool:

        return jsonify({
            "error": "Invalid accident status"
        }), 400

    density = get_density(count)

    green_duration = get_green_duration(count)

    traffic_light = data.get("traffic_light", "Red")

    if traffic_light not in ["Red", "Yellow", "Green"]:

        return jsonify({
            "error": "Invalid traffic light"
        }), 400

    if accident:
        traffic_light = "Red"

    with sqlite3.connect(DB_NAME) as conn:

        conn.execute("""
            UPDATE traffic
            SET vehicle_count = ?,
                traffic_density = ?,
                accident_detected = ?,
                traffic_light = ?,
                green_duration = ?
            WHERE id = 1
        """, (
            count,
            density,
            int(accident),
            traffic_light,
            green_duration
        ))

    return jsonify({
        "vehicle_count": count,
        "traffic_density": density,
        "accident_detected": accident,
        "traffic_light": traffic_light,
        "green_duration": green_duration,
        "device_online": False
    })


# MQTT Configuration
MQTT_BROKER = "broker.hivemq.com"
MQTT_PORT = 1883
MQTT_TOPIC = "smart-traffic/eei5376/484002111209980929/data"


# MQTT connection callback
def on_connect(client, userdata, flags,
               reason_code, properties):

    if reason_code == 0:

        print("MQTT Broker Connected Successfully")

        client.subscribe(MQTT_TOPIC)

        print("Subscribed to:", MQTT_TOPIC)

    else:

        print("MQTT Connection Failed:", reason_code)


# Receive data from ESP32
def on_message(client, userdata, msg):

    global last_mqtt_update

    try:

        payload = msg.payload.decode()

        print("ESP32 Data Received:", payload)

        data = json.loads(payload)

        if not isinstance(data, dict):

            print("Invalid MQTT data")
            return

        count = data.get("vehicle_count")

        accident = data.get("accident_detected")

        traffic_light = data.get("traffic_light")

        green_duration = data.get("green_duration")

        # Validate vehicle count
        if type(count) is not int or count < 0:

            print("Invalid vehicle count")
            return

        # Validate accident status
        if type(accident) is not bool:

            print("Invalid accident status")
            return

        # Validate traffic light
        if traffic_light not in ["Red", "Yellow", "Green"]:

            print("Invalid traffic light")
            return

        # Validate green duration
        if (
            type(green_duration) is not int
            or green_duration not in [5, 10, 15]
        ):

            print("Invalid green duration")
            return

        density = get_density(count)

        # Emergency mode
        if accident:

            traffic_light = "Red"

        # Save ESP32 data to database
        with sqlite3.connect(DB_NAME) as conn:

            conn.execute("""
                UPDATE traffic
                SET vehicle_count = ?,
                    traffic_density = ?,
                    accident_detected = ?,
                    traffic_light = ?,
                    green_duration = ?
                WHERE id = 1
            """, (
                count,
                density,
                int(accident),
                traffic_light,
                green_duration
            ))

        last_mqtt_update = time.monotonic()

        print("MQTT Data Saved to Database Successfully")

    except Exception as e:

        print("MQTT Data Error:", e)


# Create MQTT client
mqtt_client = mqtt.Client(
    mqtt.CallbackAPIVersion.VERSION2
)

mqtt_client.on_connect = on_connect
mqtt_client.on_message = on_message


# Initialize database
init_db()


# Start MQTT connection and Flask server
if __name__ == "__main__":

    mqtt_client.connect_async(
        MQTT_BROKER,
        MQTT_PORT,
        60
    )

    mqtt_client.loop_start()

    try:

        app.run(
            host="0.0.0.0",
            port=5000
        )

    finally:

        mqtt_client.disconnect()
        mqtt_client.loop_stop()