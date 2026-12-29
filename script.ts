let score = 0;
let time = 15;
let timer: number;

const target = document.getElementById("target")!;
const start = document.getElementById("start")!;
const scoreText = document.getElementById("score")!;
const timeText = document.getElementById("time")!;

function moveTarget() {
    target.style.left =
        Math.random() * Math.max(0, innerWidth - target.offsetWidth) + "px";
    target.style.top =
        Math.random() * Math.max(0, innerHeight - target.offsetHeight) + "px";
}

start.onclick = () => {
    clearInterval(timer);

    score = 0;
    time = 15;

    scoreText.textContent = "Score: 0";
    timeText.textContent = "Time: 15";

    target.style.display = "block";
    moveTarget();

    timer = window.setInterval(() => {
        time--;
        timeText.textContent = `Time: ${time}`;

        if (time <= 0) {
            clearInterval(timer);
            target.style.display = "none";
            alert(`Game over! Score: ${score}`);
        }
    }, 1000);
};

target.onclick = () => {
    score++;
    scoreText.textContent = `Score: ${score}`;
    moveTarget();
};