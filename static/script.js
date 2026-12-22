
let vehicleCount = 0;
let accidentDetected = false;
let trafficTimer;

let deviceOnline = false;
let dataLoaded = false;
let demoMode = false;
let loadingData = false;

let currentTrafficLight = "Red";
let greenDuration = 5;

let pendingSync = Promise.resolve();


// Enable or disable simulation buttons
function updateButtons() {

    const buttons = document.querySelectorAll(
        ".simulation-section button"
    );

    buttons.forEach(button => {
        button.disabled = deviceOnline || !dataLoaded;
    });
}


// Update vehicle count and traffic density
function updateTraffic() {

    document.getElementById("vehicle-count").textContent =
        vehicleCount;

    let density;

    if (vehicleCount <= 5) {
        density = "Low";
    } else if (vehicleCount <= 10) {
        density = "Medium";
    } else {
        density = "High";
    }

    document.getElementById("traffic-density").textContent =
        density;

    syncTrafficData();
}


// Add vehicle
function addVehicle() {

    if (deviceOnline || !dataLoaded) return;

    startDemoMode();

    vehicleCount++;

    updateTraffic();
}


// Remove vehicle
function removeVehicle() {

    if (deviceOnline || !dataLoaded) return;

    startDemoMode();

    if (vehicleCount > 0) {
        vehicleCount--;
    }

    updateTraffic();
}


// Reset vehicles
function resetVehicles() {

    if (deviceOnline || !dataLoaded) return;

    startDemoMode();

    vehicleCount = 0;

    updateTraffic();
}


// Calculate green light duration
function getGreenTime() {

    if (vehicleCount <= 5) {
        return 5000;
    } else if (vehicleCount <= 10) {
        return 10000;
    } else {
        return 15000;
    }
}


// Change dashboard traffic light
function changeLight(color, status, textColor) {

    document.getElementById("red")
        .classList.remove("active");

    document.getElementById("yellow")
        .classList.remove("active");

    document.getElementById("green")
        .classList.remove("active");

    document.getElementById(color)
        .classList.add("active");

    const signalStatus =
        document.getElementById("signal-status");

    signalStatus.textContent = status;

    signalStatus.style.color = textColor;

    currentTrafficLight =
        color.charAt(0).toUpperCase() + color.slice(1);
}


// Display ESP32 traffic light
function displayLiveTrafficLight(light) {

    if (accidentDetected) {

        changeLight(
            "red",
            "EMERGENCY STOP",
            "#ef4444"
        );

        return;
    }

    if (light === "Green") {

        changeLight("green", "GO", "#22c55e");

    } else if (light === "Yellow") {

        changeLight("yellow", "CAUTION", "#facc15");

    } else if (light === "Red") {

        changeLight("red", "STOP", "#ef4444");

    } else {

        displayOfflineTrafficLight();
    }
}


// Display unavailable traffic signal
function displayOfflineTrafficLight() {

    document.getElementById("red")
        .classList.remove("active");

    document.getElementById("yellow")
        .classList.remove("active");

    document.getElementById("green")
        .classList.remove("active");

    const signalStatus =
        document.getElementById("signal-status");

    signalStatus.textContent = "Signal Unavailable";

    signalStatus.style.color = "#94a3b8";
}


// Start demo mode
function startDemoMode() {

    if (deviceOnline || !dataLoaded || demoMode) return;

    demoMode = true;

    updateSystemStatus();

    if (!accidentDetected) {
        trafficCycle();
    }
}


// Adaptive traffic control for demo mode
function trafficCycle() {

    clearTimeout(trafficTimer);

    if (deviceOnline || accidentDetected || !demoMode) {
        return;
    }

    changeLight("red", "STOP", "#ef4444");

    syncTrafficData();

    trafficTimer = setTimeout(() => {

        if (deviceOnline || accidentDetected || !demoMode) {
            return;
        }

        greenDuration = getGreenTime() / 1000;

        changeLight("green", "GO", "#22c55e");

        syncTrafficData();

        trafficTimer = setTimeout(() => {

            if (deviceOnline || accidentDetected || !demoMode) {
                return;
            }

            changeLight(
                "yellow",
                "CAUTION",
                "#facc15"
            );

            syncTrafficData();

            trafficTimer = setTimeout(
                trafficCycle,
                2000
            );

        }, greenDuration * 1000);

    }, 5000);
}


// Update system and accident status
function updateSystemStatus() {

    const accidentStatus =
        document.getElementById("accident-status");

    const systemStatus =
        document.getElementById("system-status");

    const alertMessage =
        document.getElementById("alert-message");

    if (accidentDetected) {

        accidentStatus.textContent =
            "Accident Detected";

        accidentStatus.style.color = "#ef4444";

        systemStatus.textContent =
            "Emergency Mode";

        systemStatus.style.color = "#ef4444";

        alertMessage.textContent =
            "WARNING: Accident reported!";

        alertMessage.style.color = "#ef4444";

    } else {

        accidentStatus.textContent =
            "No Accident";

        accidentStatus.style.color = "#38bdf8";

        alertMessage.textContent =
            "No emergency alerts";

        alertMessage.style.color = "#4ade80";

        if (deviceOnline) {

            systemStatus.textContent =
                "IoT Live Mode";

            systemStatus.style.color = "#22c55e";

        } else if (demoMode) {

            systemStatus.textContent =
                "Demo Mode";

            systemStatus.style.color = "#38bdf8";

        } else {

            systemStatus.textContent =
                "Device Offline";

            systemStatus.style.color = "#ef4444";

            alertMessage.textContent =
                "ESP32 offline. Displaying last saved data.";

            alertMessage.style.color = "#facc15";
        }
    }

    if (!deviceOnline && !demoMode && accidentDetected) {

        systemStatus.textContent = "Device Offline";

        alertMessage.textContent =
            "ESP32 offline. Last saved status: Emergency.";

        alertMessage.style.color = "#ef4444";
    }
}


// Simulate accident
function detectAccident() {

    if (deviceOnline || !dataLoaded) return;

    demoMode = true;

    accidentDetected = true;

    clearTimeout(trafficTimer);

    changeLight(
        "red",
        "EMERGENCY STOP",
        "#ef4444"
    );

    updateSystemStatus();

    syncTrafficData();
}


// Clear simulated accident
function clearAccident() {

    if (deviceOnline || !dataLoaded || !accidentDetected) {
        return;
    }

    demoMode = true;

    accidentDetected = false;

    clearTimeout(trafficTimer);

    updateSystemStatus();

    trafficCycle();
}


// Send demo data to Flask backend
function syncTrafficData() {

    if (deviceOnline || !dataLoaded || !demoMode) return;

    const data = {

        vehicle_count: vehicleCount,

        accident_detected: accidentDetected,

        traffic_light: currentTrafficLight

    };

    pendingSync = pendingSync.then(async () => {

        if (deviceOnline || !dataLoaded || !demoMode) return;

        try {

            const response = await fetch("/api/traffic", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(data)

            });

            if (response.status === 409) {

                deviceOnline = true;

                demoMode = false;

                clearTimeout(trafficTimer);

                updateButtons();

                loadTrafficData();

                return;
            }

            if (!response.ok) {

                throw new Error(
                    "Failed to update traffic data"
                );
            }

            const result = await response.json();

            console.log("Backend updated:", result);

        } catch (error) {

            console.error("Connection error:", error);
        }
    });
}


// Receive live data from Flask backend
async function loadTrafficData() {

    if (loadingData) return;

    loadingData = true;

    try {

        const response = await fetch("/api/traffic", {

            cache: "no-store"

        });

        if (!response.ok) {

            throw new Error(
                "Failed to load traffic data"
            );
        }

        const data = await response.json();

        const wasOnline = deviceOnline;

        deviceOnline = data.device_online === true;

        dataLoaded = true;


        // Live ESP32 mode
        if (deviceOnline) {

            demoMode = false;

            clearTimeout(trafficTimer);

            vehicleCount = data.vehicle_count;

            accidentDetected = data.accident_detected;

            greenDuration = data.green_duration;

            document.getElementById("vehicle-count")
                .textContent = vehicleCount;

            document.getElementById("traffic-density")
                .textContent = data.traffic_density;

            // Display actual ESP32 traffic light
            displayLiveTrafficLight(data.traffic_light);

            updateSystemStatus();

        }


        // Offline mode
        else if (!demoMode || wasOnline) {

            demoMode = false;

            clearTimeout(trafficTimer);

            vehicleCount = data.vehicle_count;

            accidentDetected = data.accident_detected;

            greenDuration = data.green_duration;

            document.getElementById("vehicle-count")
                .textContent = vehicleCount;

            document.getElementById("traffic-density")
                .textContent = data.traffic_density;

            displayOfflineTrafficLight();

            updateSystemStatus();

        }


        // Update green duration if element exists
        const greenDurationElement =
            document.getElementById("green-duration");

        if (greenDurationElement) {

            greenDurationElement.textContent =
                greenDuration + " sec";
        }

        updateButtons();

        console.log("Database data loaded:", data);

    } catch (error) {

        console.error("Loading error:", error);

        dataLoaded = false;

        demoMode = false;

        clearTimeout(trafficTimer);

        displayOfflineTrafficLight();

        updateButtons();

        document.getElementById("system-status")
            .textContent = "Connection Error";

        document.getElementById("system-status")
            .style.color = "#ef4444";

        document.getElementById("alert-message")
            .textContent = "Unable to load traffic data.";

    } finally {

        loadingData = false;
    }
}


// Start dashboard
updateButtons();

loadTrafficData();


// Automatically update dashboard every second
setInterval(loadTrafficData, 1000);
