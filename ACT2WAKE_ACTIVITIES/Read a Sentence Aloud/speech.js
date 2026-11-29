
// const sentence = "The early bird catches the worm.";

// function startSpeechRecognition() {

//     const SpeechRecognition =
//         window.SpeechRecognition ||
//         window.webkitSpeechRecognition;

//     if (!SpeechRecognition) {
//         document.getElementById("speechStatus").innerText =
//             "Speech recognition is not supported. Please use Chrome.";
//         return;
//     }

//     const recognition = new SpeechRecognition();

//     recognition.lang = "en-US";
//     recognition.continuous = false;
//     recognition.interimResults = false;

//     document.getElementById("speechStatus").innerText =
//         "Listening... Please read the sentence.";

//     recognition.start();

//     recognition.onresult = function(event) {

//         const spokenText =
//             event.results[0][0].transcript;

//         document.getElementById("speechResult").innerText =
//             "You said: " + spokenText;

//         const expected = sentence.toLowerCase()
//             .replace(/[.,!?]/g, "").trim();

//         const actual = spokenText.toLowerCase()
//             .replace(/[.,!?]/g, "").trim();

//         if (actual === expected) {

//             document.getElementById("speechStatus").innerText =
//                 "Correct! Activity Completed! 🎉";

//             document.getElementById("speechStatus").style.color =
//                 "green";

//         } else {

//             document.getElementById("speechStatus").innerText =
//                 "Incorrect! Please try again.";

//             document.getElementById("speechStatus").style.color =
//                 "red";
//         }
//     };

//     recognition.onerror = function(event) {

//         document.getElementById("speechStatus").innerText =
//             "Error: " + event.error + ". Please try again.";
//     };
// }

// Collection of sentences
const sentences = [
    "The early bird catches the worm.",
    "Practice makes a person better.",
    "The sun rises in the east.",
    "Everyday is a new beginning.",
    "Believe in yourself and work hard.",
    "Reading books improves our knowledge.",
    "A healthy mind lives in a healthy body.",
    "Small steps lead to big achievements.",
    "Honesty is the best policy.",
    "Time and tide wait for none.",
    "Learning is a lifelong journey.",
    "Never give up on your dreams."
];

let selectedSentences = [];
let currentIndex = 0;
let correctCount = 0;
let isListening = false;


// Randomly select 3 different sentences
function selectRandomSentences() {

    let shuffled = [...sentences];

    // Shuffle the sentence collection
    for (let i = shuffled.length - 1; i > 0; i--) {

        let j = Math.floor(Math.random() * (i + 1));

        [shuffled[i], shuffled[j]] =
            [shuffled[j], shuffled[i]];
    }

    selectedSentences = shuffled.slice(0, 3);

    // Display the first sentence
    document.getElementById("sentence").innerText =
        selectedSentences[currentIndex];
}


// Normalize sentences for comparison
function normalizeText(text) {

    return text.toLowerCase()
        .replace(/[.,!?;:'"]/g, "")
        .replace(/\s+/g, " ")
        .trim();
}


// Start speech recognition
function startSpeechRecognition() {

    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    const status = document.getElementById("speechStatus");
    const result = document.getElementById("speechResult");
    const button = document.querySelector("button");

    if (!SpeechRecognition) {

        status.innerText =
            "Speech recognition is not supported. Please use Chrome.";

        return;
    }

    if (correctCount >= 3 || isListening) {
        return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    isListening = true;
    button.disabled = true;

    status.innerText =
        "Listening... Please read the sentence.";

    status.style.color = "orange";

    result.innerText = "";

    recognition.onresult = function (event) {

        const spokenText =
            event.results[0][0].transcript;

        result.innerText =
            "You said: " + spokenText;

        const expected =
            normalizeText(selectedSentences[currentIndex]);

        const actual =
            normalizeText(spokenText);

        if (actual === expected) {

            correctCount++;
            currentIndex++;

            if (correctCount === 3) {

                status.innerText =
                    "3/3 - Activity Completed! 🎉";

                status.style.color = "green";

                button.innerText = "Activity Completed";
                button.disabled = true;

                // Send completion message to main dashboard
                window.parent.postMessage(
                    { type: "ACTIVITY_COMPLETED" },
                    "*"
                );

            } else {

                status.innerText =
                    "Correct! " + correctCount +
                    "/3 completed. Next sentence!";

                status.style.color = "green";

                document.getElementById("sentence").innerText =
                    selectedSentences[currentIndex];

                button.innerText = "Read Next Sentence 🎤";
            }

        } else {

            status.innerText =
                "Incorrect! Please try again.";

            status.style.color = "red";

        }
    };


    recognition.onerror = function (event) {

        status.innerText =
            "Error: " + event.error + ". Please try again.";

        status.style.color = "red";
    };


    recognition.onend = function () {

        isListening = false;

        if (correctCount < 3) {
            button.disabled = false;
        }
    };


    try {

        recognition.start();

    } catch (error) {

        isListening = false;
        button.disabled = false;

        status.innerText =
            "Unable to start microphone. Please try again.";

        status.style.color = "red";
    }
}


// Select 3 random sentences when page loads
selectRandomSentences();
