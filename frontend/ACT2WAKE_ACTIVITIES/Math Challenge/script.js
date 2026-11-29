let correctAnswer;
let correctCount = 0;
const totalQuestions = 3;

// Generate a random math question
function generateQuestion() {

    if (correctCount >= totalQuestions) {
        return;
    }

    let num1 = Math.floor(Math.random() * 20) + 1;
    let num2 = Math.floor(Math.random() * 20) + 1;

    let operations = ["+", "-", "*"];

    let operation = operations[
        Math.floor(Math.random() * operations.length)
    ];

    if (operation === "+") {
        correctAnswer = num1 + num2;
    }
    else if (operation === "-") {
        correctAnswer = num1 - num2;
    }
    else {
        correctAnswer = num1 * num2;
    }

    document.getElementById("question").innerText =
        num1 + " " + operation + " " + num2 + " = ?";

    document.getElementById("answer").value = "";
    document.getElementById("result").innerText = "";
}

// Check the user's answer
function checkAnswer() {

    let userAnswer = document.getElementById("answer").value;
    let result = document.getElementById("result");

    if (correctCount >= totalQuestions) {
        return;
    }

    if (userAnswer === "") {
        result.innerText = "Please enter your answer!";
        result.style.color = "orange";
        return;
    }

    if (Number(userAnswer) === correctAnswer) {

        correctCount++;

        if (correctCount === totalQuestions) {

            result.innerText =
                "3/3 - Activity Completed! 🎉";

            result.style.color = "green";

            document.getElementById("question").innerText =
                "Congratulations! You solved all 3 questions.";

            document.getElementById("answer").disabled = true;

            // Send completion message to main dashboard
            window.parent.postMessage(
                { type: "ACTIVITY_COMPLETED" },
                "*"
            );

            document.querySelectorAll("button").forEach(button => {
                button.disabled = true;
            });

        }
        else {

            result.innerText =
                "Correct! " + correctCount + "/3 completed. Keep going!";

            result.style.color = "green";

            // Automatically generate the next question
            generateQuestion();

            result.innerText =
                "Correct! " + correctCount + "/3 completed. Next question!";

        }

    }
    else {

        result.innerText =
            "Incorrect! Try Again. Alarm continues!";

        result.style.color = "red";
    }
}

// Generate the first question automatically
generateQuestion();
