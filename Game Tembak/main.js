const player = document.getElementById("player");
const gameArea = document.getElementById("gameArea");
const scoreDisplay = document.getElementById("score");
const livesDisplay = document.getElementById("lives"); 

let levelDisplay = document.getElementById("level");
if (!levelDisplay) {
    levelDisplay = document.createElement("span");
    levelDisplay.id = "level";
    if(scoreDisplay && scoreDisplay.parentElement) {
        let levelWrapper = document.createElement("div");
        levelWrapper.innerHTML = "Level: <span id='level'>1</span>";
        scoreDisplay.parentElement.appendChild(levelWrapper);
        levelDisplay = document.getElementById("level");
    }
}

// POSISI AWAL PLAYER (4 Arah)
let playerX = 180; 
let playerY = 620; 

let score = 0;
let lives = 3; 
let currentLevel = 1;
let isBossActive = false;
let bossHP = 25; 
let gameLoop;

// MEKANIK HARDCORE STATUS & VISUAL
let isConfused = false; 
let curseTimeout;
let darknessOverlay = null;

let lastShotTime = 0;
const fireCooldown = 250; 

// Set posisi awal player
player.style.left = playerX + "px";
player.style.top = playerY + "px";

// Fungsi memperbarui pusat cahaya senter di Level 4 & 5
function updateFlashlight() {
    if (darknessOverlay) {
        darknessOverlay.style.setProperty('--px', (playerX + 35) + 'px');
        darknessOverlay.style.setProperty('--py', (playerY + 35) + 'px');
    }
}

// Kontrol Player (Mendukung Efek Kebalik/Confused)
document.addEventListener("keydown", function(e){
    let tombol = e.key;

    // Jika terkena kutukan status Confused, arah tombol dibalik!
    if (isConfused) {
        if (tombol === "ArrowLeft") tombol = "ArrowRight";
        else if (tombol === "ArrowRight") tombol = "ArrowLeft";
        else if (tombol === "ArrowUp") tombol = "ArrowDown";
        else if (tombol === "ArrowDown") tombol = "ArrowUp";
    }

    if (tombol === "ArrowLeft"){
        playerX -= 20;
    } else if (tombol === "ArrowRight"){
        playerX += 20;
    } else if (tombol === "ArrowUp"){
        playerY -= 20;
    } else if (tombol === "ArrowDown"){
        playerY += 20;
    } else if (e.code === "Space"){
        menembak();
    }

    // Batasan Pergerakan Player
    if (playerX < 0) playerX = 0;
    if (playerX > 330) playerX = 330; 
    if (playerY < 0) playerY = 0;
    if (playerY > 630) playerY = 630; 

    player.style.left = playerX + "px";
    player.style.top = playerY + "px";

    updateFlashlight(); // Sinkronisasi senter kegelapan
});

function menembak() {
    let waktuSekarang = Date.now();
    if (waktuSekarang - lastShotTime < fireCooldown) return;
    lastShotTime = waktuSekarang;

    let bullet = document.createElement("div");
    let shot = new Audio("yippe.mp3.mp3"); 
    shot.play().catch(() => {});
    
    bullet.classList.add("bullet");

    let bulletX = playerX + 10; 
    let bulletY = playerY - 30; 

    bullet.style.left = bulletX + "px";
    bullet.style.top = bulletY + "px";
    gameArea.appendChild(bullet);

    let bInterval = setInterval(() => {
        bulletY -= 15;
        bullet.style.top = bulletY + "px";

        document.querySelectorAll(".enemy").forEach(enemy => {
            let ex = enemy.offsetLeft;
            let ey = enemy.offsetTop;
            let ew = enemy.offsetWidth;
            let eh = enemy.offsetHeight;

            if (
                bulletX < ex + ew &&
                bulletX + 50 > ex && 
                bulletY < ey + eh &&
                bulletY + 50 > ey
            ) {
                let enemyHP = parseInt(enemy.getAttribute("data-hp")) || 1;
                enemyHP--;

                bullet.remove();
                clearInterval(bInterval);

                if (enemyHP <= 0) {
                    let enemyIntervalId = enemy.getAttribute("data-id");
                    clearInterval(enemyIntervalId);
                    
                    acakDropLoot(ex, ey); // Sistem drop barang dirombak acak
                    enemy.remove();
                    tambahSkor();
                } else {
                    enemy.setAttribute("data-hp", enemyHP);
                    enemy.style.filter = "brightness(3) hue-rotate(120deg)";
                    setTimeout(() => { 
                        if (enemy) enemy.style.filter = "hue-rotate(120deg) saturate(2) contrast(1.2)"; 
                    }, 50);
                }
            }
        });

        let boss = document.getElementById("boss");
        if (boss) {
            let bx = boss.offsetLeft;
            let by = boss.offsetTop;
            let bw = boss.offsetWidth;
            let bh = boss.offsetHeight;

            if (
                bulletX < bx + bw &&
                bulletX + 50 > bx &&
                bulletY < by + bh &&
                bulletY + 50 > by
            ) {
                bullet.remove();
                clearInterval(bInterval);
                bossHP--;
                
                let hpText = document.getElementById("boss-hp");
                if (hpText) hpText.textContent = "HP: " + bossHP;

                boss.style.filter = "brightness(3)";
                setTimeout(() => { boss.style.filter = "none"; }, 50);

                if (bossHP <= 0) {
                    boss.remove();
                    if (darknessOverlay) { darknessOverlay.remove(); darknessOverlay = null; }
                    
                    if (currentLevel === 3) {
                        setTimeout(() => {
                            alert("HEBAT! Kamu berhasil mengalahkan Boss Gengar Level 3! Siap-siap, kegelapan mencekam menantimu di Level 4...");
                            currentLevel = 4;
                            levelDisplay.textContent = currentLevel;
                            isBossActive = false;
                            gameLoop = setInterval(buatMusuh, 1000);
                            cekLevel(); 
                        }, 100);
                    } else if (currentLevel === 5) {
                        setTimeout(() => {
                            alert("LUAR BIASA! KAMU ADALAH DEWA SHOOTER! FINAL BOSS TAMAT! Skor Akhir: " + score);
                            location.reload();
                        }, 100);
                    }
                }
            }
        }

        if (bulletY < -50) {
            bullet.remove();
            clearInterval(bInterval);
        }
    }, 20);
}

function tambahSkor() {
    score++;
    scoreDisplay.textContent = score;
    cekLevel();
}

function cekLevel() {
    if (score >= 60 && currentLevel === 4) {
        currentLevel = 5;
        levelDisplay.textContent = currentLevel + " (FINAL BOSS STAGE)";
        mulaiBossStage();
    } else if (score >= 40 && currentLevel === 2) {
        currentLevel = 3;
        levelDisplay.textContent = currentLevel + " (BOSS STAGE)";
        mulaiBossStage();
    } else if (score >= 20 && currentLevel === 1) {
        currentLevel = 2;
        levelDisplay.textContent = currentLevel;
    }

    // AKTIVASI LEVEL KEGELAPAN (Level 4 & 5)
    if (currentLevel >= 4 && !darknessOverlay) {
        darknessOverlay = document.createElement("div");
        darknessOverlay.classList.add("darkness-overlay");
        gameArea.appendChild(darknessOverlay);
        updateFlashlight();
    }
}

function buatMusuh() {
    if (isBossActive) return;

    let enemy = document.createElement("div");
    enemy.classList.add("enemy");

    let enemyX = Math.random() * 360; 
    let enemyY = -50; 

    let enemyHP = 1;
    let kecepatanMusuh = 3 + currentLevel; 

    if (currentLevel >= 2 && Math.random() < 0.3) {
        enemyHP = 2; 
        kecepatanMusuh = 2 + currentLevel; 
        enemy.style.filter = "hue-rotate(120deg) saturate(2) contrast(1.2)"; 
        enemy.style.transform = "scale(1.15)"; 
    }

    enemy.setAttribute("data-hp", enemyHP);
    enemy.style.left = enemyX + "px";
    enemy.style.top = enemyY + "px";
    gameArea.appendChild(enemy);

    let eInterval = setInterval(() => {
        enemyY += kecepatanMusuh;
        enemy.style.top = enemyY + "px";

        let playerW = 70;
        let playerH = 60; 
        let ew = enemy.offsetWidth || 50; 
        let eh = enemy.offsetHeight || 50;

        if (
            enemyX < playerX + playerW &&
            enemyX + ew > playerX &&
            enemyY < playerY + playerH &&
            enemyY + eh > playerY
        ) {
            clearInterval(eInterval);
            enemy.remove();
            kurangiNyawa();
            return; 
        }

        if (enemyY > 660) {
            clearInterval(eInterval);
            if(enemy.parentElement) {
                enemy.remove(); 
                if (score > 0) {
                    score--; 
                    scoreDisplay.textContent = score;
                }
            }
        }
    }, 30);

    enemy.setAttribute("data-id", eInterval);
}

function mulaiBossStage() {
    isBossActive = true;
    clearInterval(gameLoop); 
    if (currentLevel === 3) bossHP = 20;
    else if (currentLevel === 5) bossHP = 40;
    setTimeout(buatBoss, 1500);
}

function buatBoss() {
    let boss = document.createElement("div");
    boss.id = "boss";
    let bossX = 140; 
    let bossY = 30;
    let bossSpeedX = currentLevel === 5 ? 6 : 4; 

    boss.style.left = bossX + "px";
    boss.style.top = bossY + "px";

    let hpText = document.createElement("div");
    hpText.id = "boss-hp";
    hpText.classList.add("boss-hp-text");
    hpText.textContent = "HP: " + bossHP;
    boss.appendChild(hpText);

    gameArea.appendChild(boss);
    let maxHP = currentLevel === 5 ? 50 : 25;

    let bossInterval = setInterval(() => {
        if (bossHP <= 0 || lives <= 0) {
            clearInterval(bossInterval);
            return;
        }

        bossX += bossSpeedX;
        if (bossX <= 0 || bossX >= 260) { bossSpeedX = -bossSpeedX; }
        boss.style.left = bossX + "px";

        let tembakanChance = currentLevel === 5 ? 0.07 : 0.03;
        if (Math.random() < tembakanChance) {
            let isPhase2 = bossHP < (maxHP / 2);
            
            if (currentLevel === 5 && Math.random() < 0.4) {
                // MEKANIK BARU: 40% Peluang Boss Level 5 menembakkan HOMING BALL (Pelacak)
                buatTembakanBoss(bossX + 48, bossY + 110, 0, true);
            } else if (isPhase2) {
                buatTembakanBoss(bossX + 48, bossY + 110, -3, false); 
                buatTembakanBoss(bossX + 48, bossY + 110, 0, false);  
                buatTembakanBoss(bossX + 48, bossY + 110, 3, false);  
            } else {
                buatTembakanBoss(bossX + 48, bossY + 110, 0, false);
            }
        }
    }, 30);
}

// Fungsi tembakan mendukung logika pelacak (Homing)
function buatTembakanBoss(bx, by, speedX, isHoming = false) {
    let bBullet = document.createElement("div");
    bBullet.classList.add("boss-bullet"); 
    if (isHoming) bBullet.classList.add("homing");
    
    bBullet.style.left = bx + "px";
    bBullet.style.top = by + "px";
    gameArea.appendChild(bBullet);

    let currentBulletX = bx;

    let bbInterval = setInterval(() => {
        // Jika bertipe homing, peluru bergeser perlahan mengikuti X player secara cerdas
        if (isHoming) {
            by += 5; 
            if (currentBulletX < playerX + 20) currentBulletX += 3.5;
            else if (currentBulletX > playerX + 50) currentBulletX -= 3.5;
        } else {
            by += 7;
            currentBulletX += speedX;
        }
        
        bBullet.style.top = by + "px";
        bBullet.style.left = currentBulletX + "px";

        let playerW = 70;
        let playerH = 60;

        if (
            currentBulletX < playerX + playerW &&
            currentBulletX + 25 > playerX &&
            by < playerY + playerH &&
            by + 25 > playerY
        ) {
            clearInterval(bbInterval);
            bBullet.remove();
            kurangiNyawa();
        }

        if (by > 660 || currentBulletX < -30 || currentBulletX > 430) {
            clearInterval(bbInterval);
            bBullet.remove();
        }
    }, 30);
}

// MEKANIK BARU: Sistem Drop Loot Terbagi (Hati ❤️ & Kutukan 💀)
function acakDropLoot(x, y) {
    let acak = Math.random();
    if (acak > 0.4) return; // Peluang drop total 40%

    let item = document.createElement("div");
    let jenisLoot = "nyawa";

    if (acak < 0.15) {
        // Drop Kutukan (💀) - Peluang 15%
        item.classList.add("curse-item");
        item.innerHTML = "💀";
        jenisLoot = "kutukan";
    } else {
        // Drop Nyawa (❤️) - Peluang sisa
        item.classList.add("heal-item");
        item.innerHTML = "❤️";
        jenisLoot = "nyawa";
    }

    let itemX = x; 
    let itemY = y; 
    item.style.left = itemX + "px";
    item.style.top = itemY + "px";
    gameArea.appendChild(item);

    let itemInterval = setInterval(() => {
        itemY += 4; 
        item.style.top = itemY + "px";

        let playerW = 70;
        let playerH = 60;

        if (
            itemX < playerX + playerW &&
            itemX + 35 > playerX && 
            itemY < playerY + playerH &&
            itemY + 35 > playerY
        ) {
            clearInterval(itemInterval);
            item.remove();
            
            if (jenisLoot === "nyawa") {
                lives++;
                if (livesDisplay) livesDisplay.textContent = lives;
            } else if (jenisLoot === "kutukan") {
                // Efek status terbalik aktif selama 4 detik!
                isConfused = true;
                player.classList.add("cursed-player");
                
                clearTimeout(curseTimeout);
                curseTimeout = setTimeout(() => {
                    isConfused = false;
                    player.classList.remove("cursed-player");
                }, 4000);
            }
            return;
        }

        if (itemY > 650) {
            clearInterval(itemInterval);
            if (item.parentElement) item.remove();
        }
    }, 30);
}

function kurangiNyawa() {
    lives--;
    if (livesDisplay) livesDisplay.textContent = lives;

    if (lives <= 0) {
        if (darknessOverlay) { darknessOverlay.remove(); darknessOverlay = null; }
        alert("WKWKWKWK KAMU KALAH! Skor kamu hanya: " + score);
        location.reload();
    }
}

gameLoop = setInterval(buatMusuh, 1000);