
# Smart Traffic and Road Safety Management System

## EEI5376 - Embedded Systems and IoT Design Project

## 1. Project Overview

The Smart Traffic and Road Safety Management System is an IoT-based prototype developed to improve traffic management and road safety.

The system uses an ESP32 microcontroller and an ultrasonic sensor to detect and count vehicles. Traffic signal timing is adjusted according to the vehicle count.

An emergency mode is also included to simulate accident reporting. When an emergency is activated, the traffic light turns red and a buzzer provides a warning.

A web-based dashboard allows users to monitor traffic information received from the ESP32 through MQTT communication.

## 2. Project Objectives

- Detect and count vehicles using an ultrasonic sensor.
- Identify different traffic density levels.
- Adjust traffic light timing according to traffic conditions.
- Simulate accident detection and emergency alerts.
- Establish IoT communication using MQTT.
- Display traffic information through a web dashboard.
- Store the latest traffic information in a database.

## 3. Main Features

- Automatic vehicle counting
- Adaptive traffic light control
- Low, medium and high traffic density classification
- Emergency traffic control
- Buzzer warning system
- MQTT-based IoT communication
- Live traffic monitoring dashboard
- Device online and offline status
- SQLite database integration
- Manual dashboard simulation

## 4. Technologies Used

| Technology | Purpose |
|---|---|
| ESP32 | Main microcontroller |
| Arduino C++ | Embedded system programming |
| Wokwi | Hardware simulation |
| MQTT | IoT data communication |
| HiveMQ | MQTT broker |
| Python | Backend programming |
| Flask | Web application and REST API |
| SQLite | Data storage |
| HTML | Dashboard structure |
| CSS | Dashboard styling |
| JavaScript | Dashboard functionality |
| Git and GitHub | Version control |
| Visual Studio Code | Development environment |

## 5. Hardware Components

| Component | Quantity |
|---|---:|
| ESP32 Development Board | 1 |
| HC-SR04 Ultrasonic Sensor | 1 |
| Red LED | 1 |
| Yellow LED | 1 |
| Green LED | 1 |
| Resistors | 3 |
| Push Button | 1 |
| Buzzer | 1 |
| Connecting Wires | As required |

## 6. ESP32 Pin Configuration

| Component | ESP32 Pin |
|---|---|
| Red LED | GPIO 25 |
| Yellow LED | GPIO 26 |
| Green LED | GPIO 27 |
| Ultrasonic Sensor TRIG | GPIO 18 |
| Ultrasonic Sensor ECHO | GPIO 19 |
| Emergency Push Button | GPIO 32 |
| Buzzer | GPIO 23 |

## 7. System Architecture

The ultrasonic sensor and emergency push button provide input to the ESP32. The ESP32 processes the input and controls the traffic lights and buzzer.

Traffic information is transmitted through the MQTT broker to the Flask backend. The backend stores the latest information in the SQLite database.

The web dashboard retrieves the information through the REST API and displays the current system status.

```mermaid
flowchart TD
    A[Ultrasonic Sensor] --> C[ESP32]
    B[Emergency Push Button] --> C
    C --> D[Traffic Lights]
    C --> E[Buzzer]
    C --> F[Wi-Fi Connection]
    F --> G[MQTT Broker]
    G --> H[Flask Backend]
    H <--> I[SQLite Database]
    H --> J[REST API]
    J --> K[Web Dashboard]
```

## 8. Traffic Density and Signal Timing

The green light duration is adjusted according to the detected vehicle count.

| Vehicle Count | Traffic Density | Green Light Duration |
|---|---|---|
| 0 - 5 | Low | 5 seconds |
| 6 - 10 | Medium | 10 seconds |
| Above 10 | High | 15 seconds |

The normal red light duration is 5 seconds and the yellow light duration is 2 seconds.

## 9. Vehicle Detection

The ultrasonic sensor measures the distance between the sensor and an object.

- A vehicle is detected when the distance is 20 cm or less.
- The vehicle count increases only once for each detection.
- When the distance increases above 25 cm, the sensor becomes ready to detect another vehicle.

## 10. Emergency Mode

The push button is used to simulate an accident or emergency situation.

When the button is pressed:

- Emergency mode is activated.
- The red traffic light is switched on.
- The buzzer produces a warning sound.
- Accident information is sent to the dashboard.

When the button is pressed again:

- Emergency mode is cleared.
- The buzzer is switched off.
- Normal traffic light operation resumes.

## 11. Project Structure

```text
smart-traffic-road-safety-system/
|
|-- esp32-simulation/
|   |-- sketch.ino
|   |-- diagram.json
|   |-- libraries.txt
|
|-- static/
|   |-- script.js
|   |-- style.css
|
|-- templates/
|   |-- index.html
|
|-- app.py
|-- requirements.txt
|-- README.md
|-- .gitignore
```

The traffic.db database file is created automatically when the Flask application starts.

## 12. Installation Instructions

### Step 1: Clone the Repository

```bash
git clone https://github.com/RChathuranga959/smart-traffic-road-safety-system.git
```

### Step 2: Open the Project Folder

```bash
cd smart-traffic-road-safety-system
```

### Step 3: Create a Virtual Environment

```bash
python -m venv .venv
```

### Step 4: Activate the Virtual Environment

For Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

### Step 5: Install Required Libraries

```bash
python -m pip install -r requirements.txt
```

### Step 6: Run the Flask Application

```bash
python app.py
```

### Step 7: Open the Dashboard

Open the following address in a web browser:

http://127.0.0.1:5000

## 13. Wokwi Simulation

The ESP32 circuit and embedded program are simulated using Wokwi.

Simulation link:

https://wokwi.com/projects/484002111209980929

Start the simulation while the Flask application is running.

Wait until the ESP32 connects to Wi-Fi and the MQTT broker.

Change the ultrasonic sensor distance to simulate vehicle detection. Use the push button to test emergency mode.

## 14. MQTT Configuration

- Broker: broker.hivemq.com
- Port: 1883
- Protocol: MQTT
- Data format: JSON

MQTT Topic:

```text
smart-traffic/eei5376/484002111209980929/data
```

Example MQTT message:

```json
{
    "vehicle_count": 7,
    "traffic_density": "Medium",
    "accident_detected": false,
    "traffic_light": "Green",
    "green_duration": 10
}
```

## 15. REST API

| Method | Endpoint | Description |
|---|---|---|
| GET | / | Display web dashboard |
| GET | /api/traffic | Retrieve traffic information |
| POST | /api/traffic | Update simulated traffic information |

## 16. System Testing

The following functions can be tested using the Wokwi simulation and web dashboard:

- Vehicle detection and counting
- Traffic density classification
- Adaptive traffic signal timing
- Emergency mode activation
- Emergency mode clearing
- MQTT data transmission
- Database updates
- Dashboard synchronization
- Device connection status

## 17. System Limitations

- The hardware system is developed using a simulation environment.
- Accident reporting is simulated using a push button.
- Traffic density is estimated using the accumulated vehicle count.
- The IoT connection requires internet access.
- The public MQTT broker is used for demonstration purposes.
- The system is an educational prototype and is not intended for direct deployment on public roads.

## 18. Future Improvements

- Implement automatic accident detection using additional sensors.
- Use multiple sensors to monitor different traffic lanes.
- Calculate traffic density using vehicle counts within a defined time period.
- Add historical traffic records and analytics.
- Implement secure MQTT communication and authentication.
- Develop a physical hardware prototype.

## 19. Conclusion

The Smart Traffic and Road Safety Management System demonstrates how embedded systems and IoT technologies can be combined to develop an intelligent traffic management prototype.

The system integrates vehicle detection, adaptive traffic signal control, emergency alerts, wireless communication and web-based monitoring into a single application.

## Academic Purpose

This project was developed as part of the EEI5376 Embedded Systems and IoT Design course at the Open University of Sri Lanka.
