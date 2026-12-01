let scene, camera, renderer, obstacles = [];
const MAP_LIMIT = 48;

function createSandTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c2a378';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3000; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#b39264' : '#d1b58c';
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(20, 20);
    return tex;
}

function initMap() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0xdcc7a1, 20, 110);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 500);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    document.body.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xfff5e4, 0x8d6e63, 0.75));
    const sun = new THREE.DirectionalLight(0xfff0d4, 0.9);
    sun.position.set(40, 70, 30);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    scene.add(sun);

    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(100, 100),
        new THREE.MeshStandardMaterial({ map: createSandTexture(), roughness: 0.9 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xd7be98, roughness: 0.85 });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.7 });

    function addBox(x, y, z, w, h, d, isCrate = false) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), isCrate ? crateMat : wallMat);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);
        obstacles.push({ mesh, minX: x - w / 2 - 0.6, maxX: x + w / 2 + 0.6, minZ: z - d / 2 - 0.6, maxZ: z + d / 2 + 0.6 });
    }

    addBox(0, 4, -50, 100, 8, 2);
    addBox(0, 4, 50, 100, 8, 2);
    addBox(-50, 4, 0, 2, 8, 100);
    addBox(50, 4, 0, 2, 8, 100);

    addBox(-18, 3, -15, 12, 6, 4);
    addBox(18, 3, -15, 12, 6, 4);
    addBox(0, 3, 12, 14, 6, 4);
    addBox(-22, 3, 18, 4, 6, 14);
    addBox(22, 3, 18, 4, 6, 14);

    const crateCoords = [
        { x: -8, z: -5 },
        { x: 8, z: -5 },
        { x: 0, z: -25 },
        { x: -12, z: 5 },
        { x: 12, z: 5 },
        { x: -28, z: -28 },
        { x: 28, z: -28 }
    ];
    crateCoords.forEach(c => {
        addBox(c.x, 1.25, c.z, 2.5, 2.5, 2.5, true);
        if (Math.random() > 0.4) {
            addBox(c.x + 1.5, 1.25, c.z + 1.2, 2.2, 2.5, 2.2, true);
        }
    });

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}

function checkCollision(x, z) {
    if (Math.abs(x) > MAP_LIMIT || Math.abs(z) > MAP_LIMIT) return true;
    for (let o of obstacles) {
        if (x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ) return true;
    }
    return false;
}
