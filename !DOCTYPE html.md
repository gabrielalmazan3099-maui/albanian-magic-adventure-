<!DOCTYPE html>  
<html lang="en">  
<head>  
<meta charset="UTF-8">  
<meta name="viewport" content="width=device-width, initial-scale=1.0">  
<title>🦅 Albanian Magic Adventure 🏖️</title>  
  
<style>  
@import url('https://fonts.googleapis.com/css2?family=Comic+Neue:wght@400;700&display=swap');  
  
body {  
    font-family: 'Comic Neue', cursive;  
    background: linear-gradient(135deg, #87CEEB, #FF69B4, #00FF7F);  
    margin:0;  
    padding:10px;  
    text-align:center;  
    color:#333;  
    overflow-x:hidden;  
}  
  
h1 {  
    color:#FFD700;  
    text-shadow: 4px 4px #FF1493;  
    font-size:2.4em;  
    margin:10px;  
    animation: float 3s infinite ease-in-out;  
}  
  
@keyframes float {  
    0% { transform:translateY(0); }  
    50% { transform:translateY(-10px); }  
    100% { transform:translateY(0); }  
}  
  
button {  
    font-size:1.5em;  
    padding:18px 40px;  
    margin:12px;  
    background:#FF69B4;  
    color:white;  
    border:none;  
    border-radius:50px;  
    box-shadow:0 10px #FFD700;  
    cursor:pointer;  
    transition:0.3s;  
}  
button:hover { transform:scale(1.1); }  
  
.section {  
    display:none;  
    padding:20px;  
    background:rgba(255,255,255,0.95);  
    border-radius:30px;  
    margin:15px auto;  
    max-width:720px;  
    box-shadow:0 10px 30px rgba(0,0,0,0.2);  
    animation: fadeIn 0.5s ease;  
}  
.active { display:block; }  
  
@keyframes fadeIn {  
    from { opacity:0; transform:scale(0.95); }  
    to { opacity:1; transform:scale(1); }  
}  
  
.character {  
    display:inline-block;  
    margin:15px;  
    padding:10px;  
    background:white;  
    border-radius:20px;  
    cursor:pointer;  
    transition:all 0.3s;  
    box-shadow:0 5px 15px rgba(0,0,0,0.1);  
    font-size:2.5em;  
}  
.character:hover { transform:scale(1.2) rotate(5deg); }  
  
.word {  
    font-size:1.7em;  
    padding:15px;  
    margin:10px;  
    background:#E0FFFF;  
    border-radius:20px;  
    cursor:pointer;  
    transition:0.3s;  
}  
.word:hover { background:#B0FFFF; transform:scale(1.1); }  
  
canvas {  
    border:8px solid #FFD700;  
    border-radius:25px;  
    background:#fff;  
    touch-action:none;  
    max-width:100%;  
}  
  
#colorPicker {  
    margin:15px;  
    width:120px;  
    height:50px;  
    border-radius:15px;  
    border:4px solid #FF69B4;  
}  
  
/* Reward Stars */  
#stars {  
    font-size:2.5em;  
    margin-top:10px;  
}  
  
/* Confetti */  
.confetti {  
    position: fixed;  
    width: 10px;  
    height: 10px;  
    background: gold;  
    animation: fall 3s linear forwards;  
    top: -10px;  
}  
  
@keyframes fall {  
    to { transform: translateY(120vh) rotate(720deg); }  
}  
</style>  
</head>  
  
<body>  
  
<h1>🦅 Albanian Magic Adventure 🏖️</h1>  
  
<button onclick="showSection('characters')">Characters</button>  
<button onclick="showSection('words')">Learn Words</button>  
<button onclick="showSection('draw')">Drawing</button>  
<button onclick="showSection('game')">Mini‑Game</button>  
  
<div id="stars">⭐ 0</div>  
  
<!-- CHARACTER SECTION -->  
<div id="characters" class="section">  
    <h2>Pick Your Magical Friend</h2>  
    <div class="character" onclick="chooseCharacter('🦅 Shqiponja')">🦅</div>  
    <div class="character" onclick="chooseCharacter('🐺 Ujku')">🐺</div>  
    <div class="character" onclick="chooseCharacter('🐻 Ariu')">🐻</div>  
    <div class="character" onclick="chooseCharacter('🦊 Dhelpra')">🦊</div>  
</div>  
  
<!-- WORDS SECTION -->  
<div id="words" class="section">  
    <h2>Learn Albanian Words</h2>  
    <div class="word" onclick="speak('Deti')">🌊 Deti (Sea)</div>  
    <div class="word" onclick="speak('Mali')">⛰️ Mali (Mountain)</div>  
    <div class="word" onclick="speak('Dielli')">☀️ Dielli (Sun)</div>  
    <div class="word" onclick="speak('Hëna')">🌙 Hëna (Moon)</div>  
    <div class="word" onclick="speak('Ylli')">⭐ Ylli (Star)</div>  
    <div class="word" onclick="speak('Lulja')">🌸 Lulja (Flower)</div>  
</div>  
  
<!-- DRAWING SECTION -->  
<div id="draw" class="section">  
    <h2>Draw Something Magical</h2>  
    <input type="color" id="colorPicker" value="#000000">  
    <br>  
    <canvas id="canvas" width="600" height="400"></canvas>  
    <br>  
    <button onclick="clearCanvas()">Clear</button>  
</div>  
  
<!-- MINI GAME -->  
<div id="game" class="section">  
    <h2>🎮 Find the Word</h2>  
    <p id="gamePrompt">Tap the correct word for: <b>Deti</b></p>  
    <div id="gameOptions"></div>  
</div>  
  
<script>  
// SECTION SWITCHING  
function showSection(id) {  
    document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));  
    document.getElementById(id).classList.add('active');  
}  
  
// SOUND EFFECT  
const ding = new Audio("https://cdn.pixabay.com/download/audio/2022/03/15/audio_7b3e8b8b4d.mp3?filename=correct-2-46134.mp3");  
  
// REWARD SYSTEM  
let stars = 0;  
function addStar() {  
    stars++;  
    document.getElementById("stars").innerText = "⭐ " + stars;  
    ding.play();  
    confetti();  
}  
  
// CONFETTI  
function confetti() {  
    for (let i = 0; i < 20; i++) {  
        let c = document.createElement("div");  
        c.classList.add("confetti");  
        c.style.left = Math.random() * 100 + "vw";  
        c.style.background = ["gold","pink","cyan","lime"][Math.floor(Math.random()*4)];  
        document.body.appendChild(c);  
        setTimeout(() => c.remove(), 3000);  
    }  
}  
  
// CHARACTER SELECTION  
function chooseCharacter(name) {  
    alert("You chose: " + name);  
    addStar();  
}  
  
// SPEAK WORDS  
function speak(word) {  
    const msg = new SpeechSynthesisUtterance(word);  
    msg.lang = "sq-AL";  
    speechSynthesis.speak(msg);  
    addStar();  
}  
  
// DRAWING  
const canvas = document.getElementById("canvas");  
const ctx = canvas.getContext("2d");  
let drawing = false;  
  
canvas.addEventListener("mousedown", () => drawing = true);  
canvas.addEventListener("mouseup", () => drawing = false);  
canvas.addEventListener("mousemove", draw);  
  
function draw(e) {  
    if (!drawing) return;  
    ctx.fillStyle = document.getElementById("colorPicker").value;  
    ctx.beginPath();  
    ctx.arc(e.offsetX, e.offsetY, 6, 0, Math.PI * 2);  
    ctx.fill();  
}  
  
function clearCanvas() {  
    ctx.clearRect(0, 0, canvas.width, canvas.height);  
}  
  
// MINI GAME  
const words = ["Deti","Mali","Dielli","Hëna","Ylli","Lulja"];  
let currentWord = "Deti";  
  
function loadGame() {  
    document.getElementById("gamePrompt").innerHTML =  
        "Tap the correct word for: <b>" + currentWord + "</b>";  
  
    let options = [...words].sort(() => Math.random() - 0.5).slice(0,3);  
    if (!options.includes(currentWord)) options[0] = currentWord;  
    options.sort(() => Math.random() - 0.5);  
  
    let html = "";  
    options.forEach(w => {  
        html += `<div class="word" onclick="checkGame('${w}')">${w}</div>`;  
    });  
  
    document.getElementById("gameOptions").innerHTML = html;  
}  
  
function checkGame(choice) {  
    if (choice === currentWord) {  
        alert("Correct!");  
        addStar();  
        currentWord = words[Math.floor(Math.random()*words.length)];  
        loadGame();  
    } else {  
        alert("Try again!");  
    }  
}  
  
loadGame();  
</script>  
  
</body>  
</html>  
  
