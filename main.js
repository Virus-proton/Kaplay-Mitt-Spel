// === Importera Kaplay ===
import kaplay from "https://unpkg.com/kaplay@3001.0.19/dist/kaplay.mjs";

// === Initiera spelet ===
kaplay({ background: [141, 183, 255] });

// === Ladda resurser ===
loadSprite("bean", "assets/sprites/bean.png");
loadSprite("grass", "assets/sprites/grass.png");
loadSprite("spike", "assets/sprites/spike.png");
loadSprite("coin", "assets/sprites/coin.png");
loadSprite("portal", "assets/sprites/portal.png");


loadSound("coinSfx", "sounds/bean_voice.wav");
loadSound("swoosh", "assets/sounds/bean_voice.wav");
loadSound("portalSfx", "sounds/bean_voice.wav");
loadSound("Elden Ring OST 66 The Final Battle", "assets/sounds/bean_voice.wav");
loadSound("Elden Ring  YOU DIED [Sound Effect]", "assets/sounds/The Final Battle.mp3",
    {
 
        volume: 0   // justera volym om du vill
    });
play("Elden Ring OST 66 The Final Battle", {
    loop: true,
    volume: 0.2  // justera volym om du vill
});
 
// =====================
// KONSTANTER & HJÄLP
// =====================
const TILE = 64;
const MOVE_SPEED = 180;
const Y_JUMP_FORCE = 1350;
const X_JUMP_FORCE = 360;
let POWER = 0.2;
let spaceheld = false;
let Dir = 1;
let XVelocity = 0;
let YVelocity = 0;
let Jumping = false;
let canMove;

let right;
let left;
 
function findCharPos(map, ch) {
    for (let y = 0; y < map.length; y++) {
        const x = map[y].indexOf(ch);
        if (x !== -1) return vec2(x * TILE + TILE / 2, (y + 1) * TILE);
    }
    return null;
}
 
function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
}
 
function followCamera(target, cols, rows) {
    const worldW = cols * TILE;
    const worldH = rows * TILE;
    onUpdate(() => {
        const halfW = width() / 2;
        const halfH = height() / 2;
        const minX = halfW;
        const maxX = Math.max(halfW, worldW - halfW);
        const maxY = -3000
        const minY = 2300
        const cx = 640;
        const cy = clamp(target.pos.y, maxY, minY);
        setCamPos(vec2(cx, cy));
        console.log(camPos.y)
    });
}
 
// =====================
// ASCII-KARTA
// =====================
 
 
const LEVEL = [
    "             ^^   E^^",
    "             ========",
    "                     ",
    "    ^^               ",
    "    ===              ",
    "          ^          ",
    "          =          ",
    "                     ",
    "                     ",
    "                     ",
    "       =             ",
    "                   = ",
    "                     ",
    "                     ",
    "            =        ",
    "            =        ",
    "            =        ",
    "            =        ",
    "        ====         ",
    "                     ",
    "           ^         ",
    "============         ",
    "                == = ",
    "                     ",
    "       ==  ==        ",
    "                     ",
    "==                   ",
    "     ==              ",
    "                     ",
    "^^^^^^^^^^^===       ",
    "==============       ",
    "                 ====",
    "                     ",
    "                     ",
    "       =======       ",
    "       =======       ",
    "                     ",
    "                     ",
    "=======         =====",
    "=======         =====",
    "=======    @    =====",
    "=======         =====",
    "=======         =====",
    "=====================",
];
 
 
const COLS = Math.max(...LEVEL.map((r) => r.length));
 
const levelConf = {
    tileWidth: TILE,
    tileHeight: TILE,
    tiles: {
        "=": () => [
            sprite("grass"),
            area(),
            body({ isStatic: true }),
            anchor("bot"),
            pos(0, -TILE / 2),   // <- flytta upp halva höjden
            "platform",
        ],
        "^": () => [
            sprite("spike"),
            scale(0.9, 1),
            area(),
            body({ isStatic: true }),
            anchor("bot"),
            pos(0, -TILE / 2),
            "danger",
        ],
        "$": () => [
            sprite("coin"),
            area(),
            anchor("bot"),
            pos(0, -TILE / 2 - 9), // coin ska sitta lite högre
            "coin",
        ],
        "E": () => [
            sprite("portal"),
            area({ scale: 0.5 }),
            anchor("bot"),
            pos(0, -TILE / 2 - 12),
            "exit",
        ],
        "@": () => [],
        " ": () => [],
    },
};
 
// =====================
// SPEL-SCENEN
// =====================
scene("game", () => {
 
    // Vänster svart vägg
    // Vänster svart vägg – med kollision
    // === Dynamisk höjd för väggar ===
 
    const wallHeight = 10000; // or even 20000
 
    const leftWall = add([
        rect(1000, wallHeight),
        pos(-1030, -5000), // shift upward so top is always above the view
        color(0, 0, 0),
        anchor("topleft"),
        area(),
        body({ isStatic: true }),
        "wall",
    ]);
 
    const rightWall = add([
        rect(1000, wallHeight),
        pos(1310, -5000), // same shift
        color(0, 0, 0),
        anchor("topleft"),
        area(),
        body({ isStatic: true }),
        "wall",
    ]);
 
 
    // === Make walls follow camera Y ===
    onUpdate(() => {
        const camY = camPos().y;
 
        // Keep same x, follow camera's y
        leftWall.pos.y = camY - height() / 2;
        rightWall.pos.y = camY - height() / 2;
    });
 
    addLevel(LEVEL, levelConf);
 
    const spawn = findCharPos(LEVEL, "@") ?? vec2(TILE * 2, TILE * (LEVEL.length - 1));
    const player = add([sprite("bean"), pos(spawn), area(), body(), anchor("bot")]);
 // --- SENSOR-INSTÄLLNINGAR (placera här, direkt efter att `player` skapats)
const SENSOR_W = 20;
const SENSOR_H = 48;
const SENSOR_OFFSET_X = 36;
const SENSOR_OFFSET_Y = -64; // hur långt från spelarens center sensorn sitter (justera efter sprite)
const BOUNCE_THRESHOLD = 50; // minimal horisontell hastighet för att orsaka studs
const BOUNCE_COOLDOWN_MS = 80; // kort cooldown för att undvika flera studsar samtidigt
let lastBounceTs = 0;

// skapa två osynliga sensorer (area utan body så de blockerar inte)
const leftSensor = add([
    rect(SENSOR_W, SENSOR_H),
    pos(player.pos.x - SENSOR_OFFSET_X, player.pos.y - TILE/2 + SENSOR_OFFSET_Y),
    anchor("center"),
    area(),
    opacity(0),        // gör osynlig; om kaplay inte stöder opacity, ta bort rect och använd area(...) istället
    "leftSensor",
]);

const rightSensor = add([
    rect(SENSOR_W, SENSOR_H),
    pos(player.pos.x + SENSOR_OFFSET_X, player.pos.y - TILE/2 + SENSOR_OFFSET_Y),
    anchor("center"),
    area(),
    opacity(0),
    "rightSensor",
]);

// uppdatera sensorer varje frame så de följer spelaren
onUpdate(() => {
    // eftersom player har anchor("bot"), så är centerY ungefär player.pos.y - TILE/2
    const centerY = player.pos.y - TILE/2;
    leftSensor.pos = vec2(player.pos.x - SENSOR_OFFSET_X, centerY);
    rightSensor.pos = vec2(player.pos.x + SENSOR_OFFSET_X, centerY);
});

// hjälpfunktion för studsbeteende
function trySideBounce(dir) {
    // dir = -1 för vänster-sensor (studs åt höger), dir = 1 för höger-sensor (studs åt vänster)
    const now = Date.now();
    if (now - lastBounceTs < BOUNCE_COOLDOWN_MS) return;
    if (player.isGrounded()) return; // ignorera om stående på marken
    if (Math.abs(XVelocity) < BOUNCE_THRESHOLD) return; // för långsamt -> ignorera

    // endast studsa om vi faktiskt rör oss mot sensorns sida
    if ((dir < 0 && XVelocity < 0) || (dir > 0 && XVelocity > 0)) {
        XVelocity = -XVelocity * 0.8;
        // liten puff så vi inte fastnar i vägg
        //player.move(dir * 6, 0);
        lastBounceTs = now;
    }
}

// koppla sensorer till plattform och vägg
leftSensor.onCollide("platform", () => trySideBounce(-1));
leftSensor.onCollide("wall", () => trySideBounce(-1));
rightSensor.onCollide("platform", () => trySideBounce(1));
rightSensor.onCollide("wall", () => trySideBounce(1));
 
 
 
    player.onCollide("danger", () => {
        play("Elden Ring  YOU DIED [Sound Effect]");
        go("lose");
    });
 
    player.onCollide("exit", () => {
        play("portalSfx");
        go("win", { coins });
    });
 
    const FALL_DEATH_Y = (LEVEL.length + 2) * TILE;
    player.onUpdate(() => {
        if (player.pos.y >= FALL_DEATH_Y) {
            play("Elden Ring  YOU DIED [Sound Effect]");
            go("lose");
        }
    });


    function Move(speed) {        
        if (player.isGrounded() && canMove) 
            XVelocity = speed * Dir;        
    }

//onKeyDown("left", () => Move(-MOVE_SPEED)); 
//onKeyDown("right", () => Move(MOVE_SPEED)); 
//nKeyRelease(["left", "right"], () => { if (player.isGrounded()) XVelocity = 0; }); 
onKeyDown("a", () => { left = true; }); 
onKeyRelease("a", () => { left = false; }); 
onKeyDown("d", () => { right = true; }); 
onKeyRelease("d", () => { right = false; }); 
onKeyDown("left", () => { left = true; }); 
onKeyRelease("left", () => { left = false; }); 
onKeyDown("right", () => { right = true; }); 
onKeyRelease("right", () => { right = false; });
 
    // Funktion för att hoppa
function jump(power) {
    if (player.isGrounded()) {
        Jumping = true;
        player.jump(Y_JUMP_FORCE * power);
        if (power < 0.6)
            power = 0.6;
        XVelocity = X_JUMP_FORCE * power * Dir; // Flyg åt sidan baserat på Dir
        POWER = 0.3;
        play("swoosh");
    }
}

// Håll ner space för att ladda hopp
onKeyDown("space", () => {
    spaceheld = true;
});

onKeyRelease("space", () => {
    if (spaceheld) {
        jump(POWER); // Hoppa med uppladdad kraft
        spaceheld = false;
        canMove = true;
        player.scale = vec2(1, 1);
    }
});

// Uppdatera spelaren varje frame
onUpdate(() => {
    if (left && !right)
        Dir = -1;
    else if (right && !left)
        Dir = 1;
    else
        Dir = 0;

    if (player.isGrounded()) {
        if (spaceheld) {
            // Ladda hopp
            canMove = false;
            XVelocity = 0; // Stå stilla medan hopp laddas
            player.scale = vec2(1, 0.8);
            POWER = Math.min(POWER + 1 * dt(), 1);

            if (POWER >= 1){
                jump(POWER); // Hoppa med uppladdad kraft
                spaceheld = false;
                canMove = true;
                player.scale = vec2(1, 1);
            }
        } else {
            // Markrörelse
            canMove = true;
            if (right && !left) {
                Dir = 1;
                XVelocity = MOVE_SPEED;
            } else if (left && !right) {
                Dir = -1;
                XVelocity = -MOVE_SPEED;
            } else {
                Dir = 0;
                XVelocity = 0;
            }
        }
    } else {
        // Under hopp: låt XVelocity fortsätta enligt Dir
        // (behåll XVelocity, ingen markkontroll)
    }

    // Flytta spelaren
    player.move(XVelocity * dt() * 100, 0);
});
    onKeyPress("f", () => setFullscreen(!isFullscreen()));
 
    setGravity(1800);
    followCamera(player, COLS, LEVEL.length);
});
 
 
// =====================
// VINST & FÖRLUST
// =====================
scene("win", ({ coins = 0 } = {}) => {
    add([text(`You Win!: \n\nTryck valfri knapp`), pos(center()), anchor("center")]);
    onKeyPress(() => go("game"));
});
 
scene("lose", () => {
    add([text("You Lose\n\nTryck valfri knapp"), pos(center()), anchor("center")]);
    XVelocity = 0;
    onKeyPress(() => go("game"));
});
go("game");