
// let audioContext;
// let microphone;
// let analyser;
// let microphoneStream;
// let dataArray;

// let clapDetected = false;
// let soundCount = 0;

// // Start clap detection
// async function startClapDetection() {

//     const status = document.getElementById("clapStatus");

//     try {

//         clapDetected = false;
//         soundCount = 0;

//         // Request microphone permission
//         microphoneStream = await navigator.mediaDevices.getUserMedia({
//             audio: true
//         });

//         // Create audio context
//         const AudioContextClass =
//             window.AudioContext || window.webkitAudioContext;

//         audioContext = new AudioContextClass();

//         await audioContext.resume();

//         // Connect microphone
//         microphone = audioContext.createMediaStreamSource(
//             microphoneStream
//         );

//         analyser = audioContext.createAnalyser();

//         analyser.fftSize = 512;
//         analyser.smoothingTimeConstant = 0;

//         dataArray = new Uint8Array(analyser.frequencyBinCount);

//         microphone.connect(analyser);

//         status.innerText = "Listening... Clap your hands! 👏";
//         status.style.color = "orange";

//         detectClap();

//     } catch (error) {

//         status.innerText =
//             "Microphone error! Please allow microphone access.";

//         status.style.color = "red";

//         console.error(error);
//     }
// }


// // Detect clap
// function detectClap() {

//     if (clapDetected) {
//         return;
//     }

//     analyser.getByteFrequencyData(dataArray);

//     let total = 0;

//     for (let i = 0; i < dataArray.length; i++) {

//         total += dataArray[i];

//     }

//     let average = total / dataArray.length;

//     // Check sound intensity
//     if (average > 35) {

//         soundCount++;

//     } else {

//         soundCount = 0;

//     }

//     // Require two consecutive high readings
//     if (soundCount >= 2) {

//         clapDetected = true;

//         document.getElementById("clapStatus").innerText =
//             "Clap Detected! Activity Completed! 🎉";

//         document.getElementById("clapStatus").style.color = "green";

//         // Stop microphone
//         microphoneStream.getTracks().forEach(track => track.stop());

//         // Close audio context
//         audioContext.close();

//         // Send completion message to main dashboard
//         window.parent.postMessage(
//             { type: "ACTIVITY_COMPLETED" },
//             "*"
//         );

//         return;
//     }

//     requestAnimationFrame(detectClap);
// }


let audioContext;
let microphone;
let analyser;
let microphoneStream;
let dataArray;

let clapDetected = false;
let clapCount = 0;

let previousLevel = 0;
let clapReady = true;
let lastClapTime = 0;


// Start clap detection
async function startClapDetection() {

    const status = document.getElementById("clapStatus");

    try {

        clapDetected = false;
        clapCount = 0;
        previousLevel = 0;
        clapReady = true;
        lastClapTime = 0;

        // Request microphone permission
        microphoneStream = await navigator.mediaDevices.getUserMedia({
            audio: {
                echoCancellation: false,
                noiseSuppression: false,
                autoGainControl: false
            }
        });

        // Create audio context
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        audioContext = new AudioContextClass();

        await audioContext.resume();

        // Connect microphone
        microphone = audioContext.createMediaStreamSource(
            microphoneStream
        );

        analyser = audioContext.createAnalyser();

        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0;

        dataArray = new Uint8Array(analyser.frequencyBinCount);

        microphone.connect(analyser);

        status.innerText = "Listening... Clap your hands! 👏";
        status.style.color = "orange";

        detectClap();

    } catch (error) {

        status.innerText =
            "Microphone error! Please allow microphone access.";

        status.style.color = "red";

        console.error(error);
    }
}


// Detect sudden clap sounds
function detectClap() {

    if (clapDetected) {
        return;
    }

    analyser.getByteFrequencyData(dataArray);

    let total = 0;

    for (let i = 0; i < dataArray.length; i++) {
        total += dataArray[i];
    }

    let average = total / dataArray.length;

    let currentTime = Date.now();

    // Detect sudden increase in sound
    let suddenIncrease = average - previousLevel;

    // Allow next clap after sound becomes quiet
    if (average < 18) {
        clapReady = true;
    }

    // Detect clap
    if (
        clapReady &&
        average > 30 &&
        suddenIncrease > 8 &&
        currentTime - lastClapTime > 400
    ) {

        clapCount++;

        clapReady = false;
        lastClapTime = currentTime;

        const status = document.getElementById("clapStatus");

        if (clapCount === 1) {

            status.innerText = "1/3 claps completed. Keep going! 👏";
            status.style.color = "orange";

        } else if (clapCount === 2) {

            status.innerText = "2/3 claps completed. One more! 👏";
            status.style.color = "orange";

        } else if (clapCount === 3) {

            clapDetected = true;

            status.innerText = "3/3 - Activity Completed! 🎉";
            status.style.color = "green";

            // Stop microphone
            microphoneStream.getTracks().forEach(track => track.stop());

            // Close audio context
            audioContext.close();

            // Send completion message to main dashboard
            window.parent.postMessage(
                { type: "ACTIVITY_COMPLETED" },
                "*"
            );

            return;
        }
    }

    previousLevel = average;

    requestAnimationFrame(detectClap);
}

