let bots = [];

function spawnBots(count) {
    bots.forEach(b => scene.remove(b.group));
    bots = [];

    const suitMat = new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.6 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0xe0ac69, roughness: 0.5 });
    const gunMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.8 });

    for (let i = 0; i < count; i++) {
        let bx, bz;
        do {
            bx = (Math.random() - 0.5) * 80;
            bz = -15 - Math.random() * 28; // Spawn wrogów po stronie T/CT na północy
        } while (checkCollision(bx, bz));

        const group = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.4, 12), suitMat);
        body.position.y = 0.7; body.castShadow = true;

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), headMat);
        head.position.y = 1.65; head.castShadow = true;

        const gun = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.15, 0.9), gunMat);
        gun.position.set(0.35, 1.15, 0.4);

        group.add(body, head, gun);
        group.position.set(bx, 0, bz);
        scene.add(group);

        // Przypisanie referencji do trafień (headshot = 2.5x obrażeń)
        head.userData = { isHead: true };
        bots.push({
            group, body, head, hp: 100,
            shootCooldown: 60 + Math.random() * 60,
            strafeDir: Math.random() > 0.5 ? 1 : -1,
            strafeTimer: 50
        });
    }
    document.getElementById('enemies-val').innerText = bots.length;
}
