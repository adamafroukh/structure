/**
     * SOUND MANAGER — Warm, industrial tones
     */
class SoundManager {
    constructor() {
        this.ctx = null;
        this.muted = localStorage.getItem('structure_stack_muted') === 'true';
        this.updateBtnUI();
    }

    init() {
        if (!this.ctx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContext();
        }
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    }

    toggleMute() {
        this.muted = !this.muted;
        localStorage.setItem('structure_stack_muted', this.muted ? 'true' : 'false');
        this.updateBtnUI();
    }

    updateBtnUI() {
        const btn = document.getElementById('sound-toggle-btn');
        if (!btn) return;
        if (this.muted) {
            btn.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"/></svg>`;
        } else {
            btn.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"/></svg>`;
        }
    }

    playTone(freq, type = 'sine', duration = 0.14, gainVal = 0.14) {
        if (this.muted) return;
        this.init();
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
            gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + duration);
        } catch (e) { }
    }

    playStack(floor) {
        if (this.muted) return;
        const freq = 180 + (floor % 5) * 32;
        this.playTone(freq, 'triangle', 0.16, 0.11);
        this.playTone(freq * 1.5, 'sine', 0.22, 0.05);
    }

    playPerfect() {
        if (this.muted) return;
        this.playTone(360, 'sine', 0.24, 0.12);
        this.playTone(540, 'sine', 0.28, 0.06);
    }

    playSlice() {
        if (this.muted) return;
        this.playTone(140, 'sawtooth', 0.07, 0.09);
    }

    playGameOver() {
        if (this.muted) return;
        this.init();
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(220, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(60, this.ctx.currentTime + 0.8);
            gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.8);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.8);
        } catch (e) { }
    }
}

const soundManager = new SoundManager();

/**
 * INDUSTRIAL CONSTRUCTION PALETTE
 */
const INDUSTRIAL_COLORS = [
    '#e07a5f', // Muted safety orange
    '#f4a261', // Warm terracotta
    '#e9c46a', // Dusty mustard
    '#81b29a', // Muted olive
    '#f4f1de', // Raw concrete
    '#d4a373'  // Warm sand
];

/**
 * GLOBAL STATE
 */
let gameState = 'MENU';

let scene, camera, renderer, controls;
let ambientLight, dirLight;
let gridHelper;

let basePlatformMesh;
let tower = [];
let fallingBlocks = [];
let dustParticles = [];

let activeBlock = null;
let activeBlockDirection = 1;
let blockSpeed = 0.11;
let maxSlideLimit = 6.0;
const blockHeight = 0.8;

let currentBlockSize = { width: 4.0, depth: 4.0 };

let score = 0;
let perfectCount = 0;
let stats = { totalDrops: 0 };

let targetCamPos = new THREE.Vector3(8.5, 9.5, 8.5);
let targetCamLookAt = new THREE.Vector3(0, 1, 0);
let cameraShake = 0;

const clock = new THREE.Clock();

/**
 * INIT THREE.JS SCENE — Industrial Architecture Studio
 */
function initWebGL() {
    const container = document.getElementById('canvas-container');

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2b3a4a); // Deep muted slate-blue

    // Subtle architectural grid overlay (blueprint style)
    createBlueprintGrid();

    camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.position.copy(targetCamPos);
    camera.lookAt(targetCamLookAt);

    renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Warm studio lighting
    ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambientLight);

    dirLight = new THREE.DirectionalLight(0xfff5e6, 0.85);
    dirLight.position.set(14, 26, 16);
    dirLight.castShadow = true;

    // Clean architectural shadows
    dirLight.shadow.mapSize.width = 1536;
    dirLight.shadow.mapSize.height = 1536;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 120;
    const shadowSize = 18;
    dirLight.shadow.camera.left = -shadowSize;
    dirLight.shadow.camera.right = shadowSize;
    dirLight.shadow.camera.top = shadowSize;
    dirLight.shadow.camera.bottom = -shadowSize;
    dirLight.shadow.bias = -0.001;
    dirLight.shadow.radius = 2.0;

    scene.add(dirLight);

    // OrbitControls
    if (typeof THREE.OrbitControls === 'function') {
        controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.07;
        controls.maxPolarAngle = Math.PI / 2 - 0.04;
        controls.minDistance = 5.5;
        controls.maxDistance = 110;
        controls.autoRotate = false;
        controls.target.copy(targetCamLookAt);
    }

    createBasePlatform();

    animate();
}

/**
 * SUBTLE BLUEPRINT GRID OVERLAY
 */
function createBlueprintGrid() {
    // Create a large grid that sits behind the tower
    const gridSize = 100;
    const gridDivisions = 50;
    const gridColor = new THREE.Color(0xffffff);
    gridColor.setHex(0x3d4c5a); // Very subtle grid lines

    gridHelper = new THREE.GridHelper(gridSize, gridDivisions, gridColor, gridColor);
    gridHelper.position.y = -15;
    gridHelper.material.opacity = 0.15;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);
}

/**
 * BASE PLATFORM — Heavy concrete/steel
 */
function createBasePlatform() {
    const height = 22;
    const geo = new THREE.BoxGeometry(4, height, 4);

    const mat = new THREE.MeshStandardMaterial({
        color: 0x3a3a3a, // Dark steel/concrete
        roughness: 0.82,
        metalness: 0.15
    });

    basePlatformMesh = new THREE.Mesh(geo, mat);
    basePlatformMesh.position.set(0, -height / 2, 0);
    basePlatformMesh.receiveShadow = true;
    basePlatformMesh.castShadow = true;
    scene.add(basePlatformMesh);

    tower.push({
        mesh: basePlatformMesh,
        width: 4.0,
        depth: 4.0,
        position: new THREE.Vector3(0, -height / 2, 0)
    });
}

/**
 * INDUSTRIAL BLOCK COLOR
 */
function getIndustrialBlockColor(level) {
    const palette = INDUSTRIAL_COLORS;
    const idx = (level - 1) % palette.length;
    return new THREE.Color(palette[idx]);
}

/**
 * SPAWN NEW GLIDING BLOCK — Matte industrial finish
 */
function spawnNextBlock() {
    const isX = (tower.length % 2 === 1);
    const topBlock = tower[tower.length - 1];

    const width = currentBlockSize.width;
    const depth = currentBlockSize.depth;
    const y = (tower.length - 1) * blockHeight + blockHeight / 2;

    const color = getIndustrialBlockColor(tower.length);

    const geo = new THREE.BoxGeometry(width, blockHeight, depth);
    const mat = new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.75,
        metalness: 0.0
    });

    activeBlock = new THREE.Mesh(geo, mat);
    activeBlock.castShadow = true;
    activeBlock.receiveShadow = true;

    const spawnSide = (Math.random() > 0.5) ? 1 : -1;
    maxSlideLimit = Math.max(6.2, (isX ? width : depth) * 1.35 + 2.2);

    if (isX) {
        activeBlock.position.set(spawnSide * maxSlideLimit, y, topBlock.mesh.position.z);
    } else {
        activeBlock.position.set(topBlock.mesh.position.x, y, spawnSide * maxSlideLimit);
    }

    activeBlockDirection = -spawnSide;
    blockSpeed = Math.min(0.11 + (tower.length * 0.003), 0.38);

    scene.add(activeBlock);
    soundManager.playStack(tower.length - 1);
}

/**
 * CORE SLICING LOGIC
 */
function dropBlock() {
    if (gameState !== 'PLAYING' || !activeBlock) return;

    stats.totalDrops++;

    const topBlock = tower[tower.length - 1];
    const isX = (tower.length % 2 === 1);

    let delta, width, depth, activePos, targetPos;

    if (isX) {
        activePos = activeBlock.position.x;
        targetPos = topBlock.mesh.position.x;
        delta = activePos - targetPos;
        width = currentBlockSize.width;
        depth = currentBlockSize.depth;
    } else {
        activePos = activeBlock.position.z;
        targetPos = topBlock.mesh.position.z;
        delta = activePos - targetPos;
        width = currentBlockSize.width;
        depth = currentBlockSize.depth;
    }

    const absDelta = Math.abs(delta);
    const currentDimension = isX ? width : depth;
    const perfectTolerance = 0.14;

    if (absDelta < perfectTolerance) {
        // Perfect placement — subtle dust puff + camera shake
        perfectCount++;
        score += 2;
        soundManager.playPerfect();

        if (isX) activeBlock.position.x = targetPos;
        else activeBlock.position.z = targetPos;

        // Subtle camera shake for impact feel
        cameraShake = 0.5;

        // Dust particle puff
        createDustPuff(activeBlock.position.clone(), currentBlockSize.width, currentBlockSize.depth);

        showFloatingText('PERFECT', activeBlock.position.x, activeBlock.position.y + 1.1, activeBlock.position.z);

        finalizeBlock(activeBlock, width, depth);
    }
    else if (absDelta < currentDimension) {
        // Clean slice
        soundManager.playSlice();

        let newWidth = width;
        let newDepth = depth;
        let newX = activeBlock.position.x;
        let newZ = activeBlock.position.z;

        let cutWidth = width;
        let cutDepth = depth;
        let cutX = activeBlock.position.x;
        let cutZ = activeBlock.position.z;

        if (isX) {
            newWidth = width - absDelta;
            newX = targetPos + delta / 2;
            cutWidth = absDelta;
            cutX = targetPos + Math.sign(delta) * (width / 2 + absDelta / 2);
        } else {
            newDepth = depth - absDelta;
            newZ = targetPos + delta / 2;
            cutDepth = absDelta;
            cutZ = targetPos + Math.sign(delta) * (depth / 2 + absDelta / 2);
        }

        scene.remove(activeBlock);

        const color = activeBlock.material.color;
        const placedMat = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.75,
            metalness: 0.0
        });

        const placedBlock = new THREE.Mesh(
            new THREE.BoxGeometry(newWidth, blockHeight, newDepth),
            placedMat
        );
        placedBlock.position.set(newX, activeBlock.position.y, newZ);
        placedBlock.castShadow = true;
        placedBlock.receiveShadow = true;
        scene.add(placedBlock);

        score += 1;

        createFallingDebris(cutWidth, blockHeight, cutDepth, cutX, activeBlock.position.y, cutZ, color, isX, Math.sign(delta));

        currentBlockSize.width = newWidth;
        currentBlockSize.depth = newDepth;

        showFloatingText('+1', placedBlock.position.x, placedBlock.position.y + 1.05, placedBlock.position.z);

        finalizeBlock(placedBlock, newWidth, newDepth);
    }
    else {
        // Complete miss — collapse
        soundManager.playGameOver();
        cameraShake = 0.8;

        createFallingDebris(width, blockHeight, depth, activeBlock.position.x, activeBlock.position.y, activeBlock.position.z, activeBlock.material.color, isX, Math.sign(delta) || 1);
        scene.remove(activeBlock);
        activeBlock = null;

        triggerTowerCollapse();
        endGame();
        return;
    }

    updateHUD();

    if (gameState === 'PLAYING') {
        spawnNextBlock();
    }
}

function finalizeBlock(mesh, width, depth) {
    tower.push({
        mesh,
        width,
        depth,
        position: mesh.position.clone()
    });
}

/**
 * DUST PARTICLE PUFF EFFECT (replaces neon sparks)
 */
function createDustPuff(pos, width, depth) {
    const particleCount = 12;
    const particleSize = 0.08;

    const particleGeo = new THREE.BoxGeometry(particleSize, particleSize, particleSize);
    const particleMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.6
    });

    for (let i = 0; i < particleCount; i++) {
        const mesh = new THREE.Mesh(particleGeo, particleMat.clone());
        mesh.position.set(
            pos.x + (Math.random() - 0.5) * width * 0.6,
            pos.y,
            pos.z + (Math.random() - 0.5) * depth * 0.6
        );

        const velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 0.12,
            0.08 + Math.random() * 0.08,
            (Math.random() - 0.5) * 0.12
        );

        scene.add(mesh);
        dustParticles.push({ mesh, velocity, life: 1.0, decay: 0.025 + Math.random() * 0.015 });
    }
}

/**
 * FALLING DEBRIS — Industrial matte
 */
function createFallingDebris(width, height, depth, x, y, z, color, isX, cutSign) {
    const geo = new THREE.BoxGeometry(width, height, depth);
    const mat = new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.78,
        metalness: 0.0
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    scene.add(mesh);

    fallingBlocks.push({
        mesh,
        vx: isX ? cutSign * (0.03 + Math.random() * 0.045) : (Math.random() - 0.5) * 0.05,
        vy: -0.025 - Math.random() * 0.03,
        vz: !isX ? cutSign * (0.03 + Math.random() * 0.045) : (Math.random() - 0.5) * 0.05,
        rx: (Math.random() - 0.5) * 0.11,
        ry: (Math.random() - 0.5) * 0.11,
        rz: (Math.random() - 0.5) * 0.11,
        gravity: 0.005
    });
}

/**
 * TOWER COLLAPSE
 */
function triggerTowerCollapse() {
    const collapseDirection = (Math.random() > 0.5 ? 1 : -1);
    for (let i = 1; i < tower.length; i++) {
        const item = tower[i];
        const heightRatio = i / tower.length;

        fallingBlocks.push({
            mesh: item.mesh,
            vx: (Math.random() - 0.5) * 0.055 + (collapseDirection * 0.048 * heightRatio),
            vy: -0.012 - (Math.random() * 0.035),
            vz: (Math.random() - 0.5) * 0.055,
            rx: (Math.random() - 0.5) * 0.07,
            ry: (Math.random() - 0.5) * 0.07,
            rz: collapseDirection * 0.055 * heightRatio,
            gravity: 0.004
        });
    }
    tower = [tower[0]];
}

/**
 * SUBTLE FLOATING TEXT FEEDBACK
 */
function showFloatingText(text, x, y, z) {
    const container = document.getElementById('floating-text-container');
    if (!container) return;

    const vector = new THREE.Vector3(x, y, z);
    vector.project(camera);

    const widthHalf = window.innerWidth / 2;
    const heightHalf = window.innerHeight / 2;

    const screenX = (vector.x * widthHalf) + widthHalf;
    const screenY = -(vector.y * heightHalf) + heightHalf;

    const div = document.createElement('div');
    div.className = `floating-text absolute text-[13px] text-white/70 pointer-events-none transform -translate-x-1/2 -translate-y-1/2 z-50 tracking-[0.05em] uppercase`;
    div.innerText = text;
    div.style.left = `${screenX}px`;
    div.style.top = `${screenY}px`;
    div.style.transition = 'all 1.1s cubic-bezier(0.25, 1, 0.3, 1)';
    div.style.opacity = '0.85';

    container.appendChild(div);

    setTimeout(() => {
        div.style.transform = 'translate(-50%, -60px)';
        div.style.opacity = '0';
    }, 40);

    setTimeout(() => {
        if (div.parentNode) div.parentNode.removeChild(div);
    }, 1200);
}

/**
 * UPDATE HUD
 */
function updateHUD() {
    const scoreEl = document.getElementById('hud-score');
    if (scoreEl) scoreEl.innerText = score;
}

/**
 * START / RESET GAME
 */
function startGame() {
    gameState = 'PLAYING';

    if (controls) {
        controls.enabled = false;
        controls.autoRotate = false;
    }

    resetGame();

    document.getElementById('menu-screen').classList.add('hidden');
    document.getElementById('gameover-screen').classList.add('hidden');
    document.getElementById('hud-screen').classList.remove('hidden');

    soundManager.playTone(340, 'sine', 0.14, 0.09);
}

function resetGame() {
    for (let i = 1; i < tower.length; i++) {
        scene.remove(tower[i].mesh);
        tower[i].mesh.geometry.dispose();
        tower[i].mesh.material.dispose();
    }
    tower = [tower[0]];

    if (activeBlock) {
        scene.remove(activeBlock);
        activeBlock.geometry.dispose();
        activeBlock.material.dispose();
        activeBlock = null;
    }

    fallingBlocks.forEach(fb => {
        scene.remove(fb.mesh);
        fb.mesh.geometry.dispose();
        if (fb.mesh.material) fb.mesh.material.dispose();
    });
    fallingBlocks = [];

    dustParticles.forEach(dp => {
        scene.remove(dp.mesh);
        dp.mesh.geometry.dispose();
        if (dp.mesh.material) dp.mesh.material.dispose();
    });
    dustParticles = [];

    score = 0;
    perfectCount = 0;
    stats = { totalDrops: 0 };
    currentBlockSize = { width: 4.0, depth: 4.0 };
    blockSpeed = 0.11;
    cameraShake = 0;

    targetCamLookAt.set(0, 1, 0);
    targetCamPos.set(8.5, 9.5, 8.5);
    camera.position.copy(targetCamPos);
    camera.lookAt(targetCamLookAt);

    if (controls) {
        controls.target.copy(targetCamLookAt);
        controls.update();
    }

    dirLight.position.y = 26;
    dirLight.target.position.y = 1;
    dirLight.target.updateMatrixWorld();

    updateHUD();
    spawnNextBlock();
}

function endGame() {
    gameState = 'GAMEOVER';

    if (controls) {
        controls.enabled = true;
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.55;
    }

    const bestScore = parseInt(localStorage.getItem('structure_stack_best') || '0', 10);
    if (score > bestScore) {
        localStorage.setItem('structure_stack_best', score.toString());
    }

    document.getElementById('final-score').innerText = score;
    document.getElementById('final-floors').innerText = Math.max(0, stats.totalDrops);
    document.getElementById('final-perfects').innerText = perfectCount;
    document.getElementById('menu-best-score').innerText = Math.max(score, bestScore);

    setTimeout(() => {
        if (gameState === 'GAMEOVER') {
            document.getElementById('gameover-screen').classList.remove('hidden');
            document.getElementById('hud-screen').classList.add('hidden');
        }
    }, 1600);
}

function returnToMenu() {
    gameState = 'MENU';

    document.getElementById('gameover-screen').classList.add('hidden');
    document.getElementById('hud-screen').classList.add('hidden');
    document.getElementById('menu-screen').classList.remove('hidden');

    if (controls) {
        controls.enabled = true;
        controls.autoRotate = false;
    }
}

/**BLUEPRINT
 * UI LISTENERS
 */
function initUI() {
    const best = localStorage.getItem('structure_stack_best') || '0';
    document.getElementById('menu-best-score').innerText = best;

    // Buttons
    document.getElementById('start-game-btn').addEventListener('click', e => { e.stopPropagation(); startGame(); });
    document.getElementById('replay-btn').addEventListener('click', e => { e.stopPropagation(); startGame(); });
    document.getElementById('menu-btn').addEventListener('click', e => { e.stopPropagation(); returnToMenu(); });

    const soundBtn = document.getElementById('sound-toggle-btn');
    if (soundBtn) {
        soundBtn.addEventListener('pointerdown', e => e.stopPropagation());
        soundBtn.addEventListener('click', e => { e.stopPropagation(); soundManager.toggleMute(); });
    }

    // Tap to place
    const canvasContainer = document.getElementById('canvas-container');
    canvasContainer.addEventListener('pointerdown', (e) => {
        if (gameState === 'PLAYING') dropBlock();
    });

    // Keyboard
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space' || e.code === 'Enter') {
            if (gameState === 'PLAYING') {
                e.preventDefault();
                dropBlock();
            } else if (gameState === 'MENU') {
                e.preventDefault();
                startGame();
            } else if (gameState === 'GAMEOVER') {
                e.preventDefault();
                startGame();
            }
        }
    });

    // Resize
    window.addEventListener('resize', () => {
        if (!camera || !renderer) return;
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}

/**
 * MAIN ANIMATION LOOP
 */
function animate() {
    requestAnimationFrame(animate);

    const deltaTime = clock.getDelta();
    const timeScale = deltaTime * 60;

    // Update controls when active
    if (controls && controls.enabled) {
        controls.update();
    }

    // Active block gliding
    if (gameState === 'PLAYING' && activeBlock) {
        const isX = (tower.length % 2 === 1);
        const speed = blockSpeed * activeBlockDirection * timeScale;

        if (isX) {
            activeBlock.position.x += speed;
            if (activeBlock.position.x > maxSlideLimit) {
                activeBlock.position.x = maxSlideLimit;
                activeBlockDirection = -1;
            } else if (activeBlock.position.x < -maxSlideLimit) {
                activeBlock.position.x = -maxSlideLimit;
                activeBlockDirection = 1;
            }
        } else {
            activeBlock.position.z += speed;
            if (activeBlock.position.z > maxSlideLimit) {
                activeBlock.position.z = maxSlideLimit;
                activeBlockDirection = -1;
            } else if (activeBlock.position.z < -maxSlideLimit) {
                activeBlock.position.z = -maxSlideLimit;
                activeBlockDirection = 1;
            }
        }
    }

    // Smooth camera tracking + shake
    if (gameState === 'PLAYING') {
        const targetY = (tower.length - 1) * blockHeight;

        targetCamLookAt.lerp(new THREE.Vector3(0, targetY + 1, 0), 0.085);
        targetCamPos.lerp(new THREE.Vector3(8.5, targetY + 9.5, 8.5), 0.065);

        // Apply camera shake for impacts
        let shakeOffset = new THREE.Vector3();
        if (cameraShake > 0) {
            shakeOffset.set(
                (Math.random() - 0.5) * cameraShake * 0.4,
                (Math.random() - 0.5) * cameraShake * 0.4,
                (Math.random() - 0.5) * cameraShake * 0.4
            );
            cameraShake = Math.max(0, cameraShake - 0.035 * timeScale);
        }

        camera.position.copy(targetCamPos).add(shakeOffset);
        camera.lookAt(targetCamLookAt);

        // Move light with tower
        dirLight.position.y = targetCamLookAt.y + 26;
        dirLight.target.position.y = targetCamLookAt.y;
        dirLight.target.updateMatrixWorld();
    }

    // Debris physics
    for (let i = fallingBlocks.length - 1; i >= 0; i--) {
        const fb = fallingBlocks[i];
        fb.mesh.position.x += fb.vx * timeScale;
        fb.mesh.position.y += fb.vy * timeScale;
        fb.mesh.position.z += fb.vz * timeScale;
        fb.vy -= fb.gravity * timeScale;

        fb.mesh.rotation.x += fb.rx * timeScale;
        fb.mesh.rotation.y += fb.ry * timeScale;
        fb.mesh.rotation.z += fb.rz * timeScale;

        if (fb.mesh.material) {
            fb.mesh.material.opacity = Math.max(0, (fb.mesh.position.y + 14) / 22);
            if (!fb.mesh.material.transparent) {
                fb.mesh.material.transparent = true;
            }
        }

        if (fb.mesh.position.y < -22) {
            scene.remove(fb.mesh);
            fb.mesh.geometry.dispose();
            if (fb.mesh.material) fb.mesh.material.dispose();
            fallingBlocks.splice(i, 1);
        }
    }

    // Dust particles
    for (let i = dustParticles.length - 1; i >= 0; i--) {
        const dp = dustParticles[i];
        dp.mesh.position.addScaledVector(dp.velocity, timeScale);
        dp.life -= dp.decay * timeScale;
        dp.mesh.scale.setScalar(dp.life);
        if (dp.mesh.material) dp.mesh.material.opacity = dp.life * 0.6;

        if (dp.life <= 0) {
            scene.remove(dp.mesh);
            dp.mesh.geometry.dispose();
            if (dp.mesh.material) dp.mesh.material.dispose();
            dustParticles.splice(i, 1);
        }
    }

    renderer.render(scene, camera);
}

// BOOTSTRAP
window.addEventListener('DOMContentLoaded', () => {
    initUI();
    initWebGL();
});