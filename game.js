let isPlaying = false, shopOpen = false;
let player = { x: 0, y: 1.7, z: 38, vy: 0, yaw: 0, pitch: 0, hp: 100, armor: 0, money: 800, round: 1 };
const weapons = {
    glock: { name: 'GLOCK-18', dmg: 24, clip: 20, maxClip: 20, rate: 14, auto: false, color: 0x333333 },
    ak47:  { name: 'AK-47',    dmg: 45, clip: 30, maxClip: 30, rate: 7,  auto: true,  color: 0x8b4513 },
    awp:   { name: 'AWP',      dmg: 150, clip: 5, maxClip: 5,  rate: 45, auto: false, color: 0x2e4d23 }
};
let curWep = { ...weapons.glock }, fireTimer = 0, mouseDown = false, gunMesh, muzzleFlash;
const keys = {};

initMap();

// Model broni gracza w widoku FPP
function createViewModel() {
    gunMesh = new THREE.Group();
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.65), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.7 }));
    barrel.position.set(0.28, -0.24, -0.45);
    muzzleFlash = new THREE.PointLight(0xffaa00, 0, 5);
    muzzleFlash.position.set(0.28, -0.2, -0.85);
    gunMesh.add(barrel, muzzleFlash);
    camera.add(gunMesh);
    scene.add(camera);
}
createViewModel();

// Sterowanie myszką (Pointer Lock)
document.addEventListener('mousemove', e => {
    if (document.pointerLockElement === renderer.domElement && isPlaying && !shopOpen) {
        player.yaw -= e.movementX * 0.0022;
        player.pitch = Math.max(-1.4, Math.min(1.4, player.pitch - e.movementY * 0.0022));
    }
});

window.addEventListener('mousedown', () => {
    if (!isPlaying || shopOpen) return;
    if (document.pointerLockElement !== renderer.domElement) renderer.domElement.requestPointerLock();
    mouseDown = true;
    shoot();
});
window.addEventListener('mouseup', () => mouseDown = false);

window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (e.code === 'KeyR' && isPlaying) { curWep.clip = curWep.maxClip; updateHUD(); }
    if (e.code === 'KeyB' && isPlaying) toggleShop();
});
window.addEventListener('keyup', e => keys[e.code] = false);

function startGame() {
    document.getElementById('start-screen').classList.add('hidden');
    player = { x: 0, y: 1.7, z: 38, vy: 0, yaw: 0, pitch: 0, hp: 100, armor: 0, money: 800, round: 1 };
    curWep = { ...weapons.glock };
    startRound();
    isPlaying = true;
    renderer.domElement.requestPointerLock();
}

function startRound() {
    player.x = 0; player.z = 38; player.yaw = 0; player.pitch = 0;
    curWep.clip = curWep.maxClip;
    spawnBots(3 + player.round);
    updateHUD();
}

function toggleShop() {
    shopOpen = !shopOpen;
    const menu = document.getElementById('shop-menu');
    if (shopOpen) {
        menu.classList.remove('hidden');
        document.getElementById('shop-money').innerText = player.money;
        document.exitPointerLock();
    } else {
        menu.classList.add('hidden');
        renderer.domElement.requestPointerLock();
    }
}

function buyItem(item) {
    if (item === 'ak47' && player.money >= 2700) { player.money -= 2700; curWep = { ...weapons.ak47 }; }
    else if (item === 'awp' && player.money >= 4750) { player.money -= 4750; curWep = { ...weapons.awp }; }
    else if (item === 'armor' && player.money >= 650) { player.money -= 650; player.armor = 100; }
    else if (item === 'medkit' && player.money >= 400) { player.money -= 400; player.hp = 100; }
    gunMesh.children[0].material.color.setHex(curWep.color);
    document.getElementById('shop-money').innerText = player.money;
    updateHUD();
}

function shoot() {
    if (fireTimer > 0 || curWep.clip <= 0) return;
    curWep.clip--;
    fireTimer = curWep.rate;
    gunMesh.position.z = 0.08; // Odrzut broni
    muzzleFlash.intensity = 4;
    updateHUD();

    // Raycast ze środka celownika
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(0, 0), camera);

    const targets = [...obstacles.map(o => o.mesh)];
    bots.forEach(b => targets.push(b.body, b.head));

    const hits = ray.intersectObjects(targets);
    if (hits.length > 0) {
        const hitObj = hits[0].object;
        const botIndex = bots.findIndex(b => b.body === hitObj || b.head === hitObj);
        if (botIndex !== -1) {
            const bot = bots[botIndex];
            const isHeadshot = hitObj.userData.isHead;
            bot.hp -= isHeadshot ? curWep.dmg * 2.5 : curWep.dmg;
            if (bot.hp <= 0) {
                scene.remove(bot.group);
                bots.splice(botIndex, 1);
                player.money += isHeadshot ? 600 : 300;
                document.getElementById('kill-feed').innerText = isHeadshot ? '🎯 HEADSHOT! +$600' : '💀 Zlikwidowano wroga +$300';
                updateHUD();
                if (bots.length === 0) {
                    player.round++; player.money += 1500;
                    setTimeout(startRound, 1500);
                }
            }
        }
    }
}

function updateHUD() {
    document.getElementById('round-val').innerText = player.round;
    document.getElementById('enemies-val').innerText = bots.length;
    document.getElementById('money-val').innerText = player.money;
    document.getElementById('hp-val').innerText = Math.max(0, Math.round(player.hp));
    document.getElementById('armor-val').innerText = Math.round(player.armor);
    document.getElementById('weapon-name').innerText = curWep.name;
    document.getElementById('ammo-val').innerText = `${curWep.clip} / ${curWep.maxClip}`;
}

function animate() {
    requestAnimationFrame(animate);
    if (fireTimer > 0) fireTimer--;
    if (gunMesh.position.z > 0) gunMesh.position.z = Math.max(0, gunMesh.position.z - 0.01);
    if (muzzleFlash.intensity > 0) muzzleFlash.intensity = Math.max(0, muzzleFlash.intensity - 0.8);

    if (isPlaying && !shopOpen) {
        if (mouseDown && curWep.auto) shoot();

        // Ruch gracza WSAD + Skok
        const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
        const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
        let move = new THREE.Vector3();

        if (keys['KeyW']) move.add(forward);
        if (keys['KeyS']) move.sub(forward);
        if (keys['KeyD']) move.add(right);
        if (keys['KeyA']) move.sub(right);
        if (move.length() > 0) move.normalize().multiplyScalar(0.18);

        if (!checkCollision(player.x + move.x, player.z)) player.x += move.x;
        if (!checkCollision(player.x, player.z + move.z)) player.z += move.z;

        if (keys['Space'] && player.y <= 1.7) player.vy = 0.22;
        player.y += player.vy;
        if (player.y > 1.7) player.vy -= 0.012;
        else { player.y = 1.7; player.vy = 0; }

        camera.position.set(player.x, player.y, player.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = player.yaw;
        camera.rotation.x = player.pitch;

        // AI Botów
        const pPos = new THREE.Vector3(player.x, 1.2, player.z);
        bots.forEach(b => {
            b.group.lookAt(player.x, 0, player.z);
            const dist = b.group.position.distanceTo(pPos);

            // Ruch taktyczny (uniki na boki i zbliżanie się)
            b.strafeTimer--;
            if (b.strafeTimer <= 0) { b.strafeDir *= -1; b.strafeTimer = 50 + Math.random() * 50; }
            const dir = new THREE.Vector3().subVectors(pPos, b.group.position).normalize();
            const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(b.strafeDir * 0.05);
            const step = (dist > 14 ? dir.multiplyScalar(0.06) : new THREE.Vector3()).add(side);

            if (!checkCollision(b.group.position.x + step.x, b.group.position.z)) b.group.position.x += step.x;
            if (!checkCollision(b.group.position.x, b.group.position.z + step.z)) b.group.position.z += step.z;

            // Strzelanie bota do gracza (sprawdza czy ściana nie zasłania)
            b.shootCooldown--;
            if (b.shootCooldown <= 0 && dist < 45) {
                b.shootCooldown = 70 + Math.random() * 50;
                const ray = new THREE.Raycaster(b.head.getWorldPosition(new THREE.Vector3()), dir);
                const wallHits = ray.intersectObjects(obstacles.map(o => o.mesh));
                if (wallHits.length === 0 || wallHits[0].distance > dist) {
                    if (Math.random() < 0.45) { // Celność bota
                        let dmg = 12;
                        if (player.armor > 0) { player.armor = Math.max(0, player.armor - 8); dmg = 5; }
                        player.hp -= dmg;
                        document.getElementById('damage-flash').style.opacity = 1;
                        setTimeout(() => document.getElementById('damage-flash').style.opacity = 0, 120);
                        updateHUD();
                        if (player.hp <= 0) {
                            isPlaying = false; document.exitPointerLock();
                            document.getElementById('start-screen').classList.remove('hidden');
                            document.querySelector('#start-screen h1').innerText = 'ZOSTAŁEŚ ZLIKWIDOWANY';
                        }
                    }
                }
            }
        });
    }
    renderer.render(scene, camera);
}
animate();
