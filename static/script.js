
let vehicleCount = 0;
let accidentDetected = false;
let trafficTimer;

// Vehicle detection
function updateTraffic() {

    document.getElementById("vehicle-count").textContent = vehicleCount;

    let density;

    if (vehicleCount <= 5) {
        density = "Low";
    } else if (vehicleCount <= 10) {
        density = "Medium";
    } else {
        density = "High";
    }

    document.getElementById("traffic-density").textContent = density;

    syncTrafficData();
}


function addVehicle() {
    vehicleCount++;
    updateTraffic();
}

function removeVehicle() {
    if (vehicleCount > 0) {
        vehicleCount--;
    }

    updateTraffic();
}

function resetVehicles() {
    vehicleCount = 0;
    updateTraffic();
}

// Green light duration
function getGreenTime() {

    if (vehicleCount <= 5) {
        return 5000;
    } else if (vehicleCount <= 10) {
        return 10000;
    } else {
        return 15000;
    }
}

// Change traffic light
function changeLight(color, status, textColor) {

    document.getElementById("red").classList.remove("active");
    document.getElementById("yellow").classList.remove("active");
    document.getElementById("green").classList.remove("active");

    document.getElementById(color).classList.add("active");

    const signalStatus = document.getElementById("signal-status");

    signalStatus.textContent = status;
    signalStatus.style.color = textColor;
}

// Adaptive traffic control
function trafficCycle() {

    if (accidentDetected) {
        return;
    }

    changeLight("red", "STOP", "#ef4444");

    trafficTimer = setTimeout(() => {

        changeLight("green", "GO", "#22c55e");

        trafficTimer = setTimeout(() => {

            changeLight("yellow", "CAUTION", "#facc15");

            trafficTimer = setTimeout(trafficCycle, 2000);

        }, getGreenTime());

    }, 5000);
}

// Accident detection
function detectAccident() {

    accidentDetected = true;

    clearTimeout(trafficTimer);

    changeLight("red", "EMERGENCY STOP", "#ef4444");

    document.getElementById("accident-status").textContent =
        "Accident Detected";

    document.getElementById("accident-status").style.color =
        "#ef4444";

    document.getElementById("system-status").textContent =
        "Emergency Mode";

    document.getElementById("system-status").style.color =
        "#ef4444";

    document.getElementById("alert-message").textContent =
        "WARNING: Simulated accident detected!";

    document.getElementById("alert-message").style.color =
        "#ef4444";

    syncTrafficData();
}

// Clear emergency
function clearAccident() {

    if (!accidentDetected) {
        return;
    }

    accidentDetected = false;

    clearTimeout(trafficTimer);

    document.getElementById("accident-status").textContent =
        "No Accident";

    document.getElementById("accident-status").style.color =
        "#38bdf8";

    document.getElementById("system-status").textContent =
        "Demo Mode";

    document.getElementById("system-status").style.color =
        "#38bdf8";

    document.getElementById("alert-message").textContent =
        "No emergency alerts";

    document.getElementById("alert-message").style.color =
        "#4ade80";

    trafficCycle();

    syncTrafficData();
}


let pendingSync = Promise.resolve();

// Send traffic data to Python backend
function syncTrafficData() {

    const data = {
        vehicle_count: vehicleCount,
        accident_detected: accidentDetected
    };

    pendingSync = pendingSync.then(async () => {

        try {
            const response = await fetch("/api/traffic", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(data)
            });

            if (!response.ok) {
                throw new Error("Failed to update traffic data");
            }

            const result = await response.json();

            console.log("Backend updated:", result);

        } catch (error) {
            console.error("Connection error:", error);
        }
    });
}


async function loadTrafficData() {

    const buttons = document.querySelectorAll(
        ".simulation-section button"
    );

    buttons.forEach(button => button.disabled = true);

    try {
        const response = await fetch("/api/traffic", {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Failed to load traffic data");
        }

        const data = await response.json();

        vehicleCount = data.vehicle_count;
        accidentDetected = data.accident_detected;

        document.getElementById("vehicle-count").textContent =
            vehicleCount;

        document.getElementById("traffic-density").textContent =
            data.traffic_density;

        if (accidentDetected) {
            detectAccident();
        } else {
            trafficCycle();
        }

        buttons.forEach(button => button.disabled = false);

        console.log("Database data loaded:", data);

    } catch (error) {
        console.error("Loading error:", error);

        document.getElementById("system-status").textContent =
            "Connection Error";

        document.getElementById("alert-message").textContent =
            "Unable to load data. Refresh to retry.";
    }
}

// Start system using saved database data
loadTrafficData();

