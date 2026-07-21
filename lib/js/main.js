const canvas = document.getElementById("main-canvas");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

const gameState = Object.freeze({
    MENU: "MENU",
    PLAYING: "PLAYING",
    GAME_OVER: "GAME_OVER"
});

let currentState = gameState.PLAYING;

let lastTime = 0;
let lastDt = 0;

function gameLoop(timestamp) {
    const dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;
    lastDt = dt;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
}

function update(dt) {
    switch(currentState) {
        case gameState.PLAYING:
            plane.update(dt);
            break;
        case gameState.GAME_OVER:
            break;
    }
}

function render() {
    const w = canvas.width / (window.devicePixelRatio || 1);
    const h = canvas.height / (window.devicePixelRatio || 1);

    ctx.fillStyle = "#0a181a";
    ctx.fillRect(0,0,w,h);

    switch(currentState) {
        case gameState.PLAYING: {
            updateCamera(lastDt, w, h);
            ctx.save();
            ctx.translate(-camera.x, -camera.y);

            drawTerrain(camera.x, w);
            plane.draw(ctx);

            ctx.restore();

            drawUI(w,h);
            break;
        }
        case gameState.GAME_OVER:
            drawGameOver(w,h);        
            break;
    }
}

// function drawScene(w,h) {
//     ctx.strokeStyle = "#33ff33";
//     ctx.lineWidth = 2;

//     drawTerrain(w,h);

//     plane.draw(ctx);
// }

function drawGameOver(w,h) {
    ctx.fillStyle = "#ff2222";
    ctx.fillText("GAME", w / 2, h / 2 - 40);
    ctx.fillText("OVER", w / 2, h / 2 + 60)
}

// function drawTerrain(w,h) {
//     const groundY = h * 0.75;
//     const segementWidth = 40;
//     const segments = Math.ceil(w / segementWidth) + 1;

//     ctx.beginPath();
//     ctx.moveTo(0, groundY);

//     for(let i = 0; i <= segments; i++) {
//         const x = i * segementWidth;
//         const y = groundY - (Math.sin(i * 0.7) * 10 + (i % 2 === 0 ? 8 : 0));
//         ctx.lineTo(x,y);
//     }

//     ctx.stroke();

//     ctx.beginPath();
//     ctx.moveTo(0, groundY + 15);
//     ctx.lineTo(w, groundY + 15);
//     ctx.stroke();
// }

// Input handling
const keys = {
    up: false,
    down: false,
    left: false,
    right: false
};

window.addEventListener("keydown", (e) => {
    switch(e.code) {
        case "ArrowUp":
        case "KeyW":
            keys.up = true;
            break;
        case "ArrowDown":
        case "KeyS":
            keys.down = true;
            break;
        case "ArrowLeft":
        case "KeyA":
            keys.left = true;
            break;
        case "ArrowRight":
        case "KeyD":
            keys.right = true;
            break;
    }
});

window.addEventListener("keyup", (e) => {
    switch(e.code) {
        case "ArrowUp":
        case "KeyW":
            keys.up = false;
            break;
        case "ArrowDown":
        case "KeyS":
            keys.down = false;
            break;
        case "ArrowLeft":      
        case "KeyA":
            keys.left = false;
            break;
        case "ArrowRight":
        case "KeyD":
            keys.right = false;
            break;
    }
});

// Plane
class Plane {
    constructor(x,y) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.angle = 0;

        this.thrust = 0;
        this.maxThrust = 260;
        this.thrustAccel = 400;
        this.gravity = 180;
        this.drag = 0.995;
        this.turnSpeed = 2.2;
        this.maxSpeed = 320;
    }

    update(dt) {
        if(keys.left) {
            this.angle -= this.turnSpeed * dt;
        }

        if(keys.right) {
            this.angle += this.turnSpeed * dt;
        }

        if(keys.up) {
            this.thrust = Math.min(this.thrust + this.thrustAccel * dt, this.maxThrust);
        } else if (keys.down) {
            this.thrust = Math.max(this.thrust - this.thrustAccel * dt, 0);
        }

        const ax = Math.cos(this.angle) * this.thrust;
        const ay = Math.sin(this.angle) * this.thrust;

        this.vx += ax * dt;
        this.vy += (ay + this.gravity) * dt;

        this.vx *= this.drag;
        this.vy *= this.drag;

        const speed = Math.hypot(this.vx, this.vy);

        if(speed > this.maxSpeed) {
            const scale = this.maxSpeed / speed;
            this.vx *= scale;
            this.vy *= scale;
        }

        this.x += this.vx * dt;
        this.y += this.vy * dt;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        ctx.strokeStyle = "#ffcc00";
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(-30, 0);
        ctx.lineTo(25, 0);
        ctx.lineTo(35, -3);
        ctx.lineTo(25, -6);
        ctx.lineTo(-30, -6)
        ctx.closePath();
        
        ctx.moveTo(-8, -6);
        ctx.lineTo(-2, -22);
        ctx.lineTo(18, -22);
        ctx.lineTo(12, -6);

        ctx.moveTo(22, -6);
        ctx.lineTo(30, -16);
        ctx.moveTo(25, 0);
        ctx.lineTo(30, 4);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-30, -6);
        ctx.lineTo(-30 - 6 * Math.cos(performance.now() * 0.05), -3 - 6 * Math.sin(performance.now() * 0.05));
        ctx.stroke();

        ctx.restore();
    }
}

const plane = new Plane(150, 200);

const camera = { x: 0, y: 0};
const CAMERA_SMOOTHING = 4;

function updateCamera(dt, viewW, viewH) {
    const targetX = plane.x - viewW / 2;
    const targetY = plane.y - viewH / 2;

    const t = 1 - Math.exp(-CAMERA_SMOOTHING * dt);
    camera.x += (targetX - camera.x) * t;
    camera.y += (targetY - camera.y) * t;
}

const GROUND_BASE_Y = 500;
const SEGMENT_WIDTH = 40;

function terrainHeightAt(worldX) {
    const segment = Math.floor(worldX / SEGMENT_WIDTH);
    const hash = Math.sin(segment * 12.9898) * 43758.5453;
    const noise = (hash - Math.floor(hash)) * 2 - 1;

    return GROUND_BASE_Y + noise * 15 + Math.sin(segment * 0.3) * 20;
}

function drawTerrain(viewLeftWorldX, viewWidth) {
    ctx.strokeStyle = "#33ff33";
    ctx.lineWidth = 2;
    ctx.beginPath();

    const startSegment = Math.floor(viewLeftWorldX / SEGMENT_WIDTH) - 1;
    const endSegment = Math.ceil((viewLeftWorldX + viewWidth) / SEGMENT_WIDTH) + 1;

    for (let s = startSegment; s <= endSegment; s++) {
        const worldX = s * SEGMENT_WIDTH;
        const worldY = terrainHeightAt(worldX);
        if(s === startSegment) {
            ctx.moveTo(worldX, worldY);
        } else {
            ctx.lineTo(worldX, worldY);
        }
    }
    ctx.stroke();
}

function drawUI(w, h) {

}

requestAnimationFrame(gameLoop);