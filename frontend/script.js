const API_BASE_URL = "https://act2wake-backend.onrender.com";
// =====================================================
// INDEX PAGE (index.html)
// =====================================================

// Select User Mode
function selectMode(mode) {

    // Save selected mode
    localStorage.setItem("userMode", mode);

    // Go to login page
    window.location.href = "login.html";
}


// =====================================================
// LOGIN PAGE (login.html)
// =====================================================

// Get selected user mode
const userMode = localStorage.getItem("userMode");

// Display selected mode
if (userMode) {

    const selectedMode =
        document.getElementById("selectedMode");

    if (selectedMode && userMode) {

        selectedMode.innerText =
            "Selected Mode: " + userMode;

    }
}


// Login function
async function loginUser() {

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const errorMessage = document.getElementById("errorMessage");

    if (username === "" || password === "") {
        errorMessage.innerText = "Please enter username and password.";
        return;
    }

    try {

        const response = await fetch(`${API_BASE_URL}/api/login`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                username: username,
                password: password
            })

        });

        const data = await response.json();

        if (response.ok) {

            localStorage.setItem("username", data.username);
            localStorage.setItem("user_id", data.user_id);
            localStorage.setItem("userMode", data.mode);

            window.location.href = "dashboard.html";

        } else {

            errorMessage.innerText = data.message;

        }

    } catch (error) {

        errorMessage.innerText = "Unable to connect to the server.";

        console.error(error);

    }
}
// =====================================================
// DASHBOARD PAGE (dashboard.html)
// =====================================================

// Get username from localStorage
const savedUsername = localStorage.getItem("username");

// Display username on dashboard
const welcomeUsername =
    document.getElementById("welcomeUsername");

if (welcomeUsername && savedUsername) {
    welcomeUsername.innerText = savedUsername;
}


// Open Add Alarm page
function openAddAlarm() {
    window.location.href = "add-alarm.html";
}
// SAVE NEW ALARM OR UPDATE EXISTING ALARM

async function saveAlarm() {

    const params = new URLSearchParams(window.location.search);
    const editId = params.get("edit");

    const userId = localStorage.getItem("user_id");

    const alarmTime = document.getElementById("alarmTime").value;

    const repeatDays = Array.from(
        document.querySelectorAll(
            ".days-container input[type='checkbox']:checked"
        )
    ).map(input => input.value);

    const sound = document.getElementById("alarmSound").value;

    const status = document.querySelector(
        "input[name='status']:checked"
    ).value;

    const message = document.getElementById("alarmMessage");

    if (!alarmTime) {
        message.textContent = "Please select an alarm time.";
        return;
    }

    if (!userId) {
        message.textContent = "Please login again.";
        return;
    }

    const alarmData = {
        user_id: Number(userId),
        alarm_time: alarmTime,
        repeat_days: repeatDays,
        sound: sound,
        status: status
    };

    try {

        let response;

        if (editId) {

            // UPDATE EXISTING ALARM
            response = await fetch(
                `${API_BASE_URL}/api/alarms/${editId}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(alarmData)
                }
            );

        } else {

            // SAVE NEW ALARM
            // SAVE NEW ALARM
response = await fetch(
    API_BASE_URL + "/api/alarms",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(alarmData)
                }
            );

        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to save alarm.");
        }

        message.textContent = editId
            ? "Alarm updated successfully!"
            : "Alarm saved successfully!";

        setTimeout(() => {
            window.location.href = "dashboard.html";
        }, 1000);

    } catch (error) {

        console.error("Error saving alarm:", error);
        message.textContent = error.message;

    }
}



// ==========================================
// DISPLAY SAVED ALARMS ON DASHBOARD
// ==========================================

async function loadAlarms() {

    const userId = localStorage.getItem("user_id");

    const alarmList = document.getElementById("alarmList");
    const alarmCount = document.getElementById("alarmCount");
    const noAlarmMessage = document.getElementById("noAlarmMessage");

    if (!alarmList) return;

    if (!userId) return;

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/alarms?user_id=${userId}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        alarmList.innerHTML = "";

        const alarms = data.alarms;

        alarmCount.innerText =
            alarms.length + (alarms.length === 1 ? " Alarm" : " Alarms");

        if (alarms.length === 0) {
            noAlarmMessage.style.display = "block";
            return;
        }

        noAlarmMessage.style.display = "none";

        alarms.forEach(function (alarm) {

            const card = document.createElement("div");

            card.className = "alarm-card";

            const isEnabled = alarm.status === "enabled";

            card.innerHTML = `

                <div class="alarm-details">

                    <h2>${alarm.alarm_time}</h2>

                    <p>Repeat Days: ${alarm.repeat_days}</p>

                    <p>Sound: ${alarm.sound}</p>

                    <p>Status: ${isEnabled ? "ENABLED" : "DISABLED"}</p>

                </div>

                <div class="alarm-actions">

                    <button onclick="editAlarm(${alarm.id})">
                        Edit
                    </button>

                    <button onclick="toggleAlarm(${alarm.id}, '${alarm.status}')">
                        ${isEnabled ? "Disable" : "Enable"}
                    </button>

                    <button onclick="deleteAlarm(${alarm.id})">
                        Delete
                    </button>

                </div>
            `;

            alarmList.appendChild(card);

        });

    } catch (error) {

        console.error("Error loading alarms:", error);

        alarmList.innerHTML =
            "<p>Unable to load alarms. Please check the server.</p>";
    }
}


// Load alarms when dashboard opens
if (document.getElementById("alarmList")) {
    loadAlarms();
}


/* ==========================================
   ACT2WAKE - ALARM DETECTION
========================================== */

let scheduledAlarms = [];
let alarmCheckInterval = null;
let alarmRefreshInterval = null;
let alarmsBeingTriggered = new Set();

// Track the alarm currently waiting for activity completion
let currentAlarm = null;

// Get today's date in YYYY-MM-DD format
function getTodayDate() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


// Convert repeat days into an array
function getRepeatDays(alarm) {

    if (Array.isArray(alarm.repeat_days)) {
        return alarm.repeat_days;
    }

    if (!alarm.repeat_days) {
        return [];
    }

    return String(alarm.repeat_days)
        .split(",")
        .map(day => day.trim())
        .filter(day => day !== "");
}


// Check whether the alarm should ring today
function shouldAlarmRingToday(alarm) {

    const repeatDays = getRepeatDays(alarm);

    // No repeat days means one-time alarm
    if (repeatDays.length === 0) {
        return true;
    }

    const today = new Date().toLocaleDateString("en-US", {
        weekday: "long"
    });

    return repeatDays.includes(today);
}



// Check whether this scheduled occurrence has already rung
function hasAlarmAlreadyRung(alarm) {

    const key = `act2wake_fired_${alarm.id}_${getTodayDate()}_${alarm.alarm_time}`;

    return localStorage.getItem(key) === "true";
}


// Mark this scheduled occurrence as rung
function markAlarmAsRung(alarm) {

    const key = `act2wake_fired_${alarm.id}_${getTodayDate()}_${alarm.alarm_time}`;

    localStorage.setItem(key, "true");
}


// Temporary trigger for testing alarm detection


// Trigger alarm and confirm that sound starts

async function handleAlarmTrigger(alarm) {

    console.log("========== ALARM TRIGGERED ==========");
    console.log("Alarm details:", alarm);
    console.log("Selected sound:", alarm.sound);

    const audio = document.getElementById("alarmAudio");

    const soundFile = alarmSoundFiles[alarm.sound];

    if (!audio || !soundFile) {
        console.error("Audio element or sound file missing!");
        return false;
    }

    try {

        audio.pause();
        audio.currentTime = 0;

        audio.src = soundFile;
        audio.loop = true;

        await audio.play();

        console.log("SOUND PLAYING SUCCESSFULLY");

        return true;

    } catch (error) {

        console.error("SOUND PLAY ERROR:", error);

        return false;
    }
}

// Handle successful alarm triggering


async function triggerScheduledAlarm(alarm) {

    // Prevent multiple attempts for the same alarm
    if (alarmsBeingTriggered.has(alarm.id)) {
        return;
    }

    alarmsBeingTriggered.add(alarm.id);

    try {

        const soundStarted = await handleAlarmTrigger(alarm);

        // If sound fails, do not mark the alarm as rung
        if (!soundStarted) {
            console.log("Alarm sound failed. Will retry.");
            return;
        }

        // Mark alarm as triggered
        markAlarmAsRung(alarm);

        // Open a random activity after the alarm starts
        startRandomActivity(alarm);

        console.log("Alarm successfully triggered.");
        console.log("Waiting for activity completion...");

        // IMPORTANT:
        // Do not disable the alarm here.
        // It will be disabled after successful activity completion.

    } finally {

        alarmsBeingTriggered.delete(alarm.id);

    }
}



// Automatically disable a one-time alarm
async function disableOneTimeAlarm(alarm) {

    const userId = Number(localStorage.getItem("user_id"));

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/alarms/${alarm.id}/status`,
            {
                method: "PUT",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    user_id: userId,
                    status: "disabled"
                })
            }
        );

        if (!response.ok) {
            console.error("Unable to disable one-time alarm.");
            return;
        }

        console.log("One-time alarm disabled:", alarm.id);

        loadAlarms();

    } catch (error) {

        console.error("Error disabling one-time alarm:", error);

    }
}


async function stopAlarmAfterActivitySuccess(alarm) {

    const audio = document.getElementById("alarmAudio");

    // Stop the alarm sound
    if (audio) {
        audio.pause();
        audio.currentTime = 0;
    }

    console.log("Activity completed successfully!");
    console.log("Alarm sound stopped.");

    // Disable only one-time alarms
    if (getRepeatDays(alarm).length === 0) {
        await disableOneTimeAlarm(alarm);
    }
}

// ==========================================
// RANDOM ACTIVITY SELECTION
// ==========================================

function startRandomActivity(alarm) {

    const overlay = document.getElementById("activityOverlay");
    const frame = document.getElementById("activityFrame");

    if (!overlay || !frame) {
        console.error("Activity overlay or iframe not found!");
        return;
    }

    const activities = [
        "ACT2WAKE_ACTIVITIES/Math Challenge/index.html",
        "ACT2WAKE_ACTIVITIES/Read a Sentence Aloud/index.html",
        "ACT2WAKE_ACTIVITIES/Clap_detection/index.html"
    ];

    const randomIndex = Math.floor(Math.random() * activities.length);

    currentAlarm = alarm;

    frame.src = activities[randomIndex];

    overlay.style.display = "flex";

    console.log("Selected activity:", activities[randomIndex]);
}


// ==========================================
// RECEIVE ACTIVITY COMPLETION MESSAGE
// ==========================================

window.addEventListener("message", async function (event) {

    const frame = document.getElementById("activityFrame");

    if (!frame || event.source !== frame.contentWindow) {
        return;
    }

    if (!event.data || event.data.type !== "ACTIVITY_COMPLETED") {
        return;
    }

    if (!currentAlarm) {
        return;
    }

    console.log("Activity completed successfully!");

    const completedAlarm = currentAlarm;

    currentAlarm = null;

    // // Hide the activity window
    // document.getElementById("activityOverlay").style.display = "none";

    // // Clear the activity page
    // frame.src = "";

    // // Stop the alarm and disable it if it is one-time
    // await stopAlarmAfterActivitySuccess(completedAlarm);

    // Hide the activity window
    document.getElementById("activityOverlay").style.display = "none";

    // Clear the activity page
    frame.src = "";

    // Stop the alarm
    await stopAlarmAfterActivitySuccess(completedAlarm);

    // Show Mission Accomplished message
document.getElementById("successMessage").style.display = "flex";

console.log("SUCCESS MESSAGE DISPLAYED");

setTimeout(() => {
    console.log(
        "Success message display:",
        document.getElementById("successMessage").style.display
    );
}, 3000);

});

// Check all saved alarms

function checkScheduledAlarms() {

    const now = new Date();

    const currentTime =
        String(now.getHours()).padStart(2, "0") +
        ":" +
        String(now.getMinutes()).padStart(2, "0");

    console.log("Current time:", currentTime);

    scheduledAlarms.forEach(alarm => {

        console.log("Checking alarm:", alarm);

        // Ignore disabled alarms
        if (alarm.status !== "enabled") {
            return;
        }

        // Check scheduled time
        if (alarm.alarm_time.trim().slice(0, 5) !== currentTime) {
            return;
        }

        console.log("Alarm time matched!");

        // Check repeat day
        if (!shouldAlarmRingToday(alarm)) {
            console.log("Today is not a selected repeat day.");
            return;
        }

        // Prevent repeated triggering
        if (hasAlarmAlreadyRung(alarm)) {
            console.log("Alarm has already rung today.");
            return;
        }

        console.log("ABOUT TO TRIGGER ALARM");

        // Start alarm process
        triggerScheduledAlarm(alarm);

    });

}




// Fetch latest alarms from backend
async function refreshScheduledAlarms() {

    const userId = localStorage.getItem("user_id");

    if (!userId) return;

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/alarms?user_id=${userId}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to fetch alarms.");
        }

        scheduledAlarms = data.alarms || [];
        console.log("Fetched alarms:", scheduledAlarms);

    } catch (error) {

        console.error("Alarm detection error:", error);

    }
}


// Start alarm detection on dashboard
function startAlarmDetection() {

    if (!document.getElementById("alarmList")) {
        return;
    }

    // Prevent multiple timers
    if (alarmCheckInterval !== null) {
        return;
    }

    refreshScheduledAlarms();

    // Check the time every second
    alarmCheckInterval = setInterval(
        checkScheduledAlarms,
        1000
    );

    // Refresh saved alarms every 30 seconds
    alarmRefreshInterval = setInterval(
        refreshScheduledAlarms,
        30000
    );

    console.log("ACT2WAKE alarm detection started.");
}


// Start after dashboard loads
if (document.getElementById("alarmList")) {

    startAlarmDetection();

}


// ==========================================
// ENABLE / DISABLE ALARM
// ==========================================

async function toggleAlarm(alarmId, currentStatus) {

    const userId = Number(localStorage.getItem("user_id"));

    const newStatus =
        currentStatus === "enabled" ? "disabled" : "enabled";

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/alarms/${alarmId}/status`,
            {
                method: "PUT",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    user_id: userId,
                    status: newStatus
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        alert(data.message);

        loadAlarms();

    } catch (error) {

        console.error(error);
        alert("Unable to update alarm status.");
    }
}


// ==========================================
// DELETE ALARM
// ==========================================

async function deleteAlarm(alarmId) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this alarm?"
    );

    if (!confirmDelete) return;

    const userId = Number(localStorage.getItem("user_id"));

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/alarms/${alarmId}`,
            {
                method: "DELETE",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    user_id: userId
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        alert(data.message);

        loadAlarms();

    } catch (error) {

        console.error(error);
        alert("Unable to delete alarm.");
    }
}


// ==========================================
// EDIT ALARM
// ==========================================

function editAlarm(alarmId) {
    window.location.href = `add-alarm.html?edit=${alarmId}`;
}
// LOAD EXISTING ALARM DETAILS FOR EDITING

document.addEventListener("DOMContentLoaded", async function () {

    const params = new URLSearchParams(window.location.search);
    const editId = params.get("edit");

    // If no edit ID, this is a new alarm
    if (!editId) {
        return;
    }

    // Change heading and button text
    document.querySelector(".add-alarm-card h1").textContent = "Edit Alarm";

    document.querySelector(".save-alarm-button").innerHTML =
        '<i class="fa-solid fa-check"></i> Update Alarm';

    const userId = localStorage.getItem("user_id");

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/alarms?user_id=${userId}`
        );

        if (!response.ok) {
            throw new Error("Unable to fetch alarms");
        }

        const result = await response.json();

        console.log("Backend response:", result);

        const alarms = result.alarms;

        const alarm = alarms.find(
            a => String(a.id) === String(editId)
        );

        if (!alarm) {
            alert("Alarm not found!");
            return;
        }

        // Fill alarm time
        document.getElementById("alarmTime").value =
            alarm.alarm_time;

        // Fill repeat days
        const selectedDays = alarm.repeat_days
            ? alarm.repeat_days.split(",").map(day => day.trim())
            : [];

        document.querySelectorAll(
            ".days-container input[type='checkbox']"
        ).forEach(input => {
            input.checked = selectedDays.includes(input.value);
        });

        // Fill alarm sound
        document.getElementById("alarmSound").value =
            alarm.sound;

        // Fill alarm status
        document.querySelectorAll(
            "input[name='status']"
        ).forEach(input => {
            input.checked = input.value === alarm.status;
        });

    } catch (error) {

        console.error("Error loading alarm:", error);
        alert("Unable to load alarm details.");

    }

});



/* ==========================================
   ACT2WAKE - ALARM SOUND PREVIEW
========================================== */

const alarmSoundFiles = {
    "ringtone": "sound/ringtone.mp3",
    "WakeUp": "sound/WakeUp.mp3",
    "Siren voice": "sound/Siren_voice.mp3"
};

function previewAlarmSound() {

    const selectedSound =
        document.getElementById("alarmSound").value;

    const audio =
        document.getElementById("soundPreview");

    const filePath = alarmSoundFiles[selectedSound];

    if (!filePath) {
        alert("Please select a valid alarm sound.");
        return;
    }

    audio.pause();
    audio.currentTime = 0;

    audio.src = filePath;
    audio.load();

    audio.play().catch(error => {
        console.error("Audio error:", error);

        document.getElementById("alarmMessage").textContent =
            "Unable to play sound. Check your audio file path.";
    });
}

// // Close Mission Accomplished Message
// function closeSuccessMessage() {

//     document.getElementById("successMessage").style.display = "none";

// }

// Close Mission Accomplished Message
function closeSuccessMessage() {

    console.log("THANK YOU button clicked!");

    document.getElementById("successMessage").style.display = "none";

}