
// Wi-Fi and MQTT libraries
#include <WiFi.h>
#include <PubSubClient.h>

// Traffic light pins
#define RED_LED 25
#define YELLOW_LED 26
#define GREEN_LED 27

// Ultrasonic sensor pins
#define TRIG_PIN 18
#define ECHO_PIN 19

// Emergency system pins
#define ACCIDENT_BUTTON 32
#define BUZZER_PIN 23

// Wi-Fi configuration
const char* WIFI_SSID = "Wokwi-GUEST";
const char* WIFI_PASSWORD = "";

// MQTT configuration
const char* MQTT_BROKER = "broker.hivemq.com";
const int MQTT_PORT = 1883;

const char* MQTT_TOPIC =
  "smart-traffic/eei5376/484002111209980929/data";

WiFiClient espClient;
PubSubClient mqttClient(espClient);

// Timing variables
unsigned long lastReading = 0;
unsigned long lightStartTime = 0;
unsigned long lastPublish = 0;
unsigned long lastMQTTAttempt = 0;
unsigned long lastWiFiAttempt = 0;

unsigned long redDuration = 5000;
unsigned long yellowDuration = 2000;
unsigned long greenDuration = 5000;

// System variables
int vehicleCount = 0;
int lightState = 0;

bool vehiclePresent = false;
bool accidentDetected = false;

bool lastButtonReading = HIGH;
bool stableButtonState = HIGH;

unsigned long lastDebounceTime = 0;

String trafficDensity = "Low";

bool dataChanged = true;


// Determine traffic density
void updateTrafficDensity() {

  if (vehicleCount <= 5) {
    trafficDensity = "Low";
  }
  else if (vehicleCount <= 10) {
    trafficDensity = "Medium";
  }
  else {
    trafficDensity = "High";
  }
}


// Determine green light duration
void updateGreenDuration() {

  if (vehicleCount <= 5) {
    greenDuration = 5000;
  }
  else if (vehicleCount <= 10) {
    greenDuration = 10000;
  }
  else {
    greenDuration = 15000;
  }
}


// Control traffic lights
void setTrafficLight(int state) {

  digitalWrite(RED_LED, state == 0);
  digitalWrite(GREEN_LED, state == 1);
  digitalWrite(YELLOW_LED, state == 2);
}


// Start Wi-Fi connection
void connectWiFi() {

  WiFi.mode(WIFI_STA);

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD, 6);

  Serial.println("Connecting to Wi-Fi...");
}


// Maintain Wi-Fi and MQTT connection
void maintainConnection() {

  unsigned long currentTime = millis();

  // Reconnect Wi-Fi if disconnected
  if (WiFi.status() != WL_CONNECTED) {

    if (currentTime - lastWiFiAttempt >= 10000) {

      lastWiFiAttempt = currentTime;

      WiFi.reconnect();

      Serial.println("Reconnecting Wi-Fi...");
    }

    return;
  }

  // Reconnect MQTT if disconnected
  if (!mqttClient.connected()) {

    if (currentTime - lastMQTTAttempt >= 5000) {

      lastMQTTAttempt = currentTime;

      Serial.println("Wi-Fi Connected");
      Serial.println("Connecting to MQTT Broker...");

      String clientId = "SmartTraffic-";
      clientId += String((uint32_t)ESP.getEfuseMac(), HEX);
      clientId += "-";
      clientId += String(esp_random(), HEX);

      if (mqttClient.connect(clientId.c_str())) {

        Serial.println("MQTT Broker Connected!");

        dataChanged = true;
      }
      else {

        Serial.print("MQTT Connection Failed: ");
        Serial.println(mqttClient.state());
      }
    }
  }
  else {

    mqttClient.loop();
  }
}


// Publish traffic data to MQTT broker
void publishTrafficData() {

  if (!mqttClient.connected()) {
    return;
  }

  unsigned long currentTime = millis();

  // Determine current traffic light
  const char* trafficLight = "Red";

  if (!accidentDetected) {
    if (lightState == 1) {
      trafficLight = "Green";
    }
    else if (lightState == 2) {
      trafficLight = "Yellow";
    }
  }

  static String lastTrafficLight = "";

  // Send changed data or periodic update
  if (!dataChanged &&
      lastTrafficLight == trafficLight &&
      currentTime - lastPublish < 5000) {
    return;
  }

  char payload[256];

  snprintf(
    payload,
    sizeof(payload),
    "{\"vehicle_count\":%d,"
    "\"traffic_density\":\"%s\","
    "\"accident_detected\":%s,"
    "\"traffic_light\":\"%s\","
    "\"green_duration\":%lu}",
    vehicleCount,
    trafficDensity.c_str(),
    accidentDetected ? "true" : "false",
    trafficLight,
    greenDuration / 1000
  );

  if (mqttClient.publish(MQTT_TOPIC, payload)) {

    lastPublish = currentTime;

    lastTrafficLight = trafficLight;

    dataChanged = false;

    Serial.print("MQTT Data Sent: ");
    Serial.println(payload);
  }
}


// Accident detection and emergency control
void checkAccidentButton() {

  bool reading = digitalRead(ACCIDENT_BUTTON);

  if (reading != lastButtonReading) {
    lastDebounceTime = millis();
  }

  if (millis() - lastDebounceTime >= 50) {

    if (reading != stableButtonState) {

      stableButtonState = reading;

      if (stableButtonState == LOW) {

        accidentDetected = !accidentDetected;

        dataChanged = true;

        if (accidentDetected) {

          setTrafficLight(0);

          tone(BUZZER_PIN, 1000);

          Serial.println(
            "EMERGENCY: Accident Detected!"
          );
        }
        else {

          noTone(BUZZER_PIN);

          lightState = 0;

          lightStartTime = millis();

          setTrafficLight(lightState);

          Serial.println("Emergency Cleared");
        }
      }
    }
  }

  lastButtonReading = reading;
}


// System setup
void setup() {

  Serial.begin(115200);

  pinMode(RED_LED, OUTPUT);
  pinMode(YELLOW_LED, OUTPUT);
  pinMode(GREEN_LED, OUTPUT);

  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);

  pinMode(ACCIDENT_BUTTON, INPUT_PULLUP);
  pinMode(BUZZER_PIN, OUTPUT);

  lightStartTime = millis();

  setTrafficLight(0);

  Serial.println("Smart Traffic System Started");

  // Start Wi-Fi
  connectWiFi();

  // Configure MQTT
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setSocketTimeout(2);
}


// Main program
void loop() {

  // Check emergency button
  checkAccidentButton();

  unsigned long currentTime = millis();

  // Emergency mode
  if (accidentDetected) {

    setTrafficLight(0);
  }

  // Normal adaptive traffic light control
  else {

    if (lightState == 0 &&
        currentTime - lightStartTime >= redDuration) {

      updateGreenDuration();

      lightState = 1;

      lightStartTime = currentTime;

      setTrafficLight(lightState);
    }

    else if (lightState == 1 &&
             currentTime - lightStartTime >= greenDuration) {

      lightState = 2;

      lightStartTime = currentTime;

      setTrafficLight(lightState);
    }

    else if (lightState == 2 &&
             currentTime - lightStartTime >= yellowDuration) {

      lightState = 0;

      lightStartTime = currentTime;

      setTrafficLight(lightState);
    }
  }


  // Ultrasonic sensor
  if (currentTime - lastReading >= 500) {

    lastReading = currentTime;

    digitalWrite(TRIG_PIN, LOW);
    delayMicroseconds(2);

    digitalWrite(TRIG_PIN, HIGH);
    delayMicroseconds(10);

    digitalWrite(TRIG_PIN, LOW);

    long duration = pulseIn(ECHO_PIN, HIGH, 30000);

    if (duration == 0) {

      Serial.println("No sensor echo");
    }
    else {

      float distance = duration * 0.0343 / 2;

      // Count each vehicle only once
      if (distance <= 20 && !vehiclePresent) {

        vehicleCount++;

        vehiclePresent = true;

        dataChanged = true;
      }

      if (distance > 25) {

        vehiclePresent = false;
      }

      updateTrafficDensity();

      // Display system information
      Serial.print("Distance: ");
      Serial.print(distance);

      Serial.print(" cm | Vehicle Count: ");
      Serial.print(vehicleCount);

      Serial.print(" | Density: ");
      Serial.print(trafficDensity);

      Serial.print(" | Green Time: ");
      Serial.print(greenDuration / 1000);

      Serial.print(" sec | Accident: ");

      if (accidentDetected) {

        Serial.println("DETECTED");
      }
      else {

        Serial.println("No Accident");
      }
    }
  }

  // Maintain IoT connection
  maintainConnection();

  // Send data to Flask through MQTT
  publishTrafficData();
}
