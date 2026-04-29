/* ===================================================================
   main.js – Three.js 3D Background + GSAP Scroll Animations
   Enhanced: Per-section 3D animations + Interactive click effects
   =================================================================== */

// ─── THREE.JS SCENE ───────────────────────────────────────────────
const canvas = document.getElementById('scene3d');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 30;

const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// ─── PARTICLES (Floating Data Nodes) ─────────────────────────────
const particleCount = 400;
const positions = new Float32Array(particleCount * 3);
const colors = new Float32Array(particleCount * 3);
const sizes = new Float32Array(particleCount);
const originalPositions = new Float32Array(particleCount * 3);

const palette = [
    new THREE.Color(0x6366f1),
    new THREE.Color(0x8b5cf6),
    new THREE.Color(0x06b6d4),
    new THREE.Color(0xa78bfa),
    new THREE.Color(0x22d3ee),
];

for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3;
    positions[i3]     = (Math.random() - 0.5) * 60;
    positions[i3 + 1] = (Math.random() - 0.5) * 60;
    positions[i3 + 2] = (Math.random() - 0.5) * 40;

    originalPositions[i3]     = positions[i3];
    originalPositions[i3 + 1] = positions[i3 + 1];
    originalPositions[i3 + 2] = positions[i3 + 2];

    const color = palette[Math.floor(Math.random() * palette.length)];
    colors[i3]     = color.r;
    colors[i3 + 1] = color.g;
    colors[i3 + 2] = color.b;

    sizes[i] = Math.random() * 3 + 1;
}

const particleGeometry = new THREE.BufferGeometry();
particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
particleGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

const particleMaterial = new THREE.ShaderMaterial({
    uniforms: {
        uTime: { value: 0.0 },
        uPulse: { value: 0.0 },
    },
    vertexShader: `
        attribute float size;
        varying vec3 vColor;
        uniform float uTime;
        uniform float uPulse;
        void main() {
            vColor = color;
            vec3 pos = position;
            pos.y += sin(uTime * 0.3 + position.x * 0.5) * 0.6;
            pos.x += cos(uTime * 0.2 + position.y * 0.3) * 0.4;
            float pulse = 1.0 + uPulse * sin(uTime * 3.0 + length(position.xy) * 0.3) * 0.3;
            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
            gl_PointSize = size * pulse * (20.0 / -mvPosition.z);
            gl_Position = projectionMatrix * mvPosition;
        }
    `,
    fragmentShader: `
        varying vec3 vColor;
        void main() {
            float d = distance(gl_PointCoord, vec2(0.5));
            if (d > 0.5) discard;
            float alpha = 1.0 - smoothstep(0.0, 0.5, d);
            alpha *= 0.6;
            gl_FragColor = vec4(vColor, alpha);
        }
    `,
    transparent: true,
    depthWrite: false,
    vertexColors: true,
});

const particles = new THREE.Points(particleGeometry, particleMaterial);
scene.add(particles);

// ─── CONNECTION LINES ─────────────────────────────────────────────
const lineGeometry = new THREE.BufferGeometry();
const lineMaterial = new THREE.LineBasicMaterial({
    color: 0x6366f1,
    transparent: true,
    opacity: 0.04,
});

function updateLines() {
    const linePositions = [];
    const posArr = particleGeometry.attributes.position.array;
    const maxDist = 8;
    const maxLines = 200;
    let lineCount = 0;
    for (let i = 0; i < particleCount && lineCount < maxLines; i++) {
        for (let j = i + 1; j < particleCount && lineCount < maxLines; j++) {
            const dx = posArr[i * 3] - posArr[j * 3];
            const dy = posArr[i * 3 + 1] - posArr[j * 3 + 1];
            const dz = posArr[i * 3 + 2] - posArr[j * 3 + 2];
            const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (dist < maxDist) {
                linePositions.push(posArr[i * 3], posArr[i * 3 + 1], posArr[i * 3 + 2]);
                linePositions.push(posArr[j * 3], posArr[j * 3 + 1], posArr[j * 3 + 2]);
                lineCount++;
            }
        }
    }
    lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
}
updateLines();
const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
scene.add(lines);

// ─── FLOATING GEOMETRIC SHAPES ────────────────────────────────────
const shapes = [];

function createFloatingShape(geometry, color, x, y, z, scale, extraData = {}) {
    const material = new THREE.MeshBasicMaterial({
        color,
        wireframe: true,
        transparent: true,
        opacity: 0.14,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(scale);
    mesh.userData = {
        rotSpeedX: (Math.random() - 0.5) * 0.008,
        rotSpeedY: (Math.random() - 0.5) * 0.008,
        floatSpeed: Math.random() * 0.3 + 0.2,
        floatAmp: Math.random() * 0.5 + 0.3,
        baseY: y,
        baseScale: scale,
        ...extraData,
    };
    scene.add(mesh);
    shapes.push(mesh);
    return mesh;
}

// Hero shapes
createFloatingShape(new THREE.IcosahedronGeometry(1, 1), 0x6366f1, -18, 8, -5, 2.5, { section: 'hero' });
createFloatingShape(new THREE.OctahedronGeometry(1, 0), 0x06b6d4, 20, -5, -10, 2, { section: 'hero' });
createFloatingShape(new THREE.TorusGeometry(1, 0.3, 8, 24), 0x22d3ee, 16, 12, -12, 1.5, { section: 'hero' });

// About shapes
createFloatingShape(new THREE.DodecahedronGeometry(1, 0), 0xa78bfa, -20, -20, -6, 2.8, { section: 'about' });
createFloatingShape(new THREE.TorusKnotGeometry(1, 0.3, 64, 8, 2, 3), 0x6366f1, 22, -28, -10, 1.2, { section: 'about' });

// Experience shapes
createFloatingShape(new THREE.TetrahedronGeometry(1, 1), 0x8b5cf6, -16, -44, -8, 2.2, { section: 'experience' });
createFloatingShape(new THREE.SphereGeometry(1, 8, 6), 0x06b6d4, 20, -50, -12, 1.8, { section: 'experience' });

// Projects shapes
createFloatingShape(new THREE.ConeGeometry(1, 2, 6), 0x22d3ee, -18, -68, -7, 2, { section: 'projects' });
createFloatingShape(new THREE.IcosahedronGeometry(1, 0), 0xa78bfa, 18, -72, -10, 2.5, { section: 'projects' });
createFloatingShape(new THREE.TorusGeometry(1, 0.4, 6, 16), 0x8b5cf6, 0, -78, -14, 1.6, { section: 'projects' });
createFloatingShape(new THREE.DodecahedronGeometry(1, 0), 0x06b6d4, -12, -75, -12, 1.8, { section: 'projects' });

// Contact shapes
createFloatingShape(new THREE.OctahedronGeometry(1, 1), 0x6366f1, -14, -90, -6, 3, { section: 'contact' });
createFloatingShape(new THREE.DodecahedronGeometry(1, 1), 0x22d3ee, 16, -95, -10, 2.2, { section: 'contact' });

// ─── CLICK RIPPLE PARTICLES ──────────────────────────────────────
const rippleGroup = new THREE.Group();
scene.add(rippleGroup);
const ripples = [];

function createClickRipple(screenX, screenY) {
    // Convert screen coords to 3D world coords
    const ndcX = (screenX / window.innerWidth) * 2 - 1;
    const ndcY = -(screenY / window.innerHeight) * 2 + 1;
    const worldPos = new THREE.Vector3(ndcX * 20, ndcY * 12, 0);

    const count = 24;
    const ripplePositions = new Float32Array(count * 3);
    const rippleVelocities = [];

    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const speed = 0.15 + Math.random() * 0.2;
        ripplePositions[i * 3] = worldPos.x;
        ripplePositions[i * 3 + 1] = worldPos.y;
        ripplePositions[i * 3 + 2] = worldPos.z;
        rippleVelocities.push({
            x: Math.cos(angle) * speed,
            y: Math.sin(angle) * speed,
            z: (Math.random() - 0.5) * speed * 0.3,
        });
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(ripplePositions, 3));

    const mat = new THREE.PointsMaterial({
        color: 0x22d3ee,
        size: 3,
        transparent: true,
        opacity: 1,
        sizeAttenuation: true,
    });

    const pts = new THREE.Points(geom, mat);
    rippleGroup.add(pts);
    ripples.push({ mesh: pts, velocities: rippleVelocities, life: 1.0 });
}

// ─── CLICK RING EFFECT (on 3D canvas) ────────────────────────────
function createClickRing(screenX, screenY) {
    const ndcX = (screenX / window.innerWidth) * 2 - 1;
    const ndcY = -(screenY / window.innerHeight) * 2 + 1;
    const worldPos = new THREE.Vector3(ndcX * 20, ndcY * 12, 2);

    const ringGeo = new THREE.RingGeometry(0.1, 0.3, 32);
    const ringMat = new THREE.MeshBasicMaterial({
        color: 0x6366f1,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(worldPos);
    scene.add(ring);

    gsap.to(ring.scale, { x: 12, y: 12, z: 12, duration: 0.8, ease: 'power2.out' });
    gsap.to(ringMat, {
        opacity: 0,
        duration: 0.8,
        ease: 'power2.out',
        onComplete: () => { scene.remove(ring); ringGeo.dispose(); ringMat.dispose(); }
    });
}

// Global click → 3D ripple + ring
document.addEventListener('click', (e) => {
    createClickRipple(e.clientX, e.clientY);
    createClickRing(e.clientX, e.clientY);

    // Pulse particles on click
    gsap.to(particleMaterial.uniforms.uPulse, {
        value: 1,
        duration: 0.15,
        yoyo: true,
        repeat: 1,
        ease: 'power2.inOut',
        onComplete: () => { particleMaterial.uniforms.uPulse.value = 0; }
    });
});

// ─── MOUSE TRACKING ──────────────────────────────────────────────
const mouse = { x: 0, y: 0, target: { x: 0, y: 0 } };

document.addEventListener('mousemove', (e) => {
    mouse.target.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.target.y = -(e.clientY / window.innerHeight) * 2 + 1;

    const glow = document.getElementById('cursor-glow');
    glow.style.left = e.clientX + 'px';
    glow.style.top = e.clientY + 'px';
    glow.style.opacity = '1';
});

// ─── ANIMATION LOOP ──────────────────────────────────────────────
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const elapsed = clock.getElapsedTime();
    particleMaterial.uniforms.uTime.value = elapsed;

    // Smooth mouse follow
    mouse.x += (mouse.target.x - mouse.x) * 0.05;
    mouse.y += (mouse.target.y - mouse.y) * 0.05;

    // Rotate entire particle system gently
    particles.rotation.y = elapsed * 0.02 + mouse.x * 0.1;
    particles.rotation.x = mouse.y * 0.05;
    lines.rotation.y = particles.rotation.y;
    lines.rotation.x = particles.rotation.x;

    // Animate shapes with floating + rotation
    shapes.forEach((s) => {
        s.rotation.x += s.userData.rotSpeedX;
        s.rotation.y += s.userData.rotSpeedY;
        s.position.y = s.userData.baseY + Math.sin(elapsed * s.userData.floatSpeed) * s.userData.floatAmp;
    });

    // Animate ripple particles
    for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        const posArr = r.mesh.geometry.attributes.position.array;
        for (let j = 0; j < r.velocities.length; j++) {
            posArr[j * 3]     += r.velocities[j].x;
            posArr[j * 3 + 1] += r.velocities[j].y;
            posArr[j * 3 + 2] += r.velocities[j].z;
        }
        r.mesh.geometry.attributes.position.needsUpdate = true;
        r.life -= 0.02;
        r.mesh.material.opacity = Math.max(0, r.life);
        if (r.life <= 0) {
            rippleGroup.remove(r.mesh);
            r.mesh.geometry.dispose();
            r.mesh.material.dispose();
            ripples.splice(i, 1);
        }
    }

    renderer.render(scene, camera);
}

animate();

// ─── RESIZE ──────────────────────────────────────────────────────
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// ===================================================================
// ─── GSAP SCROLL ANIMATIONS ──────────────────────────────────────
// ===================================================================
gsap.registerPlugin(ScrollTrigger);

// ─── HERO: Grand entrance cascade ────────────────────────────────
const heroTimeline = gsap.timeline({ delay: 0.2 });
heroTimeline
    .fromTo('.hero-badge', { opacity: 0, y: -20, scale: 0.8 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'back.out(1.5)' })
    .fromTo('.hero-title', { opacity: 0, y: 60, skewY: 3 }, { opacity: 1, y: 0, skewY: 0, duration: 0.9, ease: 'power4.out' }, '-=0.3')
    .fromTo('.hero-subtitle', { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: 0.7, ease: 'power3.out' }, '-=0.5')
    .fromTo('.hero-description', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, '-=0.4')
    .fromTo('.hero-cta .btn', { opacity: 0, y: 20, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, stagger: 0.12, ease: 'back.out(1.3)' }, '-=0.3')
    .fromTo('.stat-item', { opacity: 0, y: 30, scale: 0.8 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, stagger: 0.1, ease: 'back.out(1.4)' }, '-=0.3');

// ─── ABOUT: gsap.set initial states + scroll reveals ─────────────
// Hide elements initially
gsap.set('.about-section .section-title', { opacity: 0, x: -60 });
gsap.set('.about-text p', { opacity: 0, y: 40 });
gsap.set('.skill-card', { opacity: 0, y: 60, scale: 0.7, rotateY: 20 });

// Section title
gsap.to('.about-section .section-title', {
    scrollTrigger: { trigger: '#about', start: 'top 80%' },
    opacity: 1, x: 0, duration: 0.8, ease: 'power3.out'
});

// About text paragraphs
gsap.to('.about-text p', {
    scrollTrigger: { trigger: '.about-text', start: 'top 82%' },
    opacity: 1, y: 0, duration: 0.7, stagger: 0.2, ease: 'power3.out'
});

// Skill cards — one by one with dramatic entrance
document.querySelectorAll('.skill-card').forEach((card, i) => {
    const tl = gsap.timeline({
        scrollTrigger: { trigger: '.skills-grid', start: 'top 80%' }
    });

    tl.to(card, {
        opacity: 1, y: 0, scale: 1, rotateY: 0,
        duration: 0.6,
        delay: i * 0.25,  // 0.25s between each skill card
        ease: 'back.out(1.4)',
        onStart: () => {
            // Flash glow when each card appears
            gsap.fromTo(card,
                { boxShadow: '0 0 0px rgba(99,102,241,0)' },
                { boxShadow: '0 0 30px rgba(99,102,241,0.5)', duration: 0.3, yoyo: true, repeat: 1 }
            );
        }
    });

    // Animate inner elements of each card after it appears
    gsap.fromTo(card.querySelector('.skill-icon'),
        { scale: 0, rotation: -180 },
        {
            scrollTrigger: { trigger: '.skills-grid', start: 'top 80%' },
            scale: 1, rotation: 0,
            duration: 0.5,
            delay: i * 0.25 + 0.15,
            ease: 'back.out(2)'
        }
    );

    gsap.fromTo(card.querySelector('h4'),
        { opacity: 0, x: -20 },
        {
            scrollTrigger: { trigger: '.skills-grid', start: 'top 80%' },
            opacity: 1, x: 0,
            duration: 0.4,
            delay: i * 0.25 + 0.25,
            ease: 'power3.out'
        }
    );

    gsap.fromTo(card.querySelector('p'),
        { opacity: 0 },
        {
            scrollTrigger: { trigger: '.skills-grid', start: 'top 80%' },
            opacity: 1,
            duration: 0.4,
            delay: i * 0.25 + 0.35,
            ease: 'power2.out'
        }
    );
});

// ─── EXPERIENCE: Timeline stagger ─────────────────────────────────
gsap.set('.experience-section .section-title', { opacity: 0, x: -60 });
gsap.set('.timeline-dot', { scale: 0, opacity: 0 });
gsap.set('.timeline-card', { opacity: 0, x: 80, rotateY: -10 });
gsap.set('.tag', { opacity: 0, scale: 0.5 });

gsap.to('.experience-section .section-title', {
    scrollTrigger: { trigger: '#experience', start: 'top 80%' },
    opacity: 1, x: 0, duration: 0.8, ease: 'power3.out'
});

document.querySelectorAll('.timeline-item').forEach((item, i) => {
    const tl = gsap.timeline({
        scrollTrigger: { trigger: item, start: 'top 82%' }
    });

    tl.to(item.querySelector('.timeline-dot'), {
        scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(2.5)'
    });
    tl.to(item.querySelector('.timeline-card'), {
        opacity: 1, x: 0, rotateY: 0, duration: 0.7, ease: 'power3.out'
    }, '-=0.2');
    tl.to(item.querySelectorAll('.tag'), {
        opacity: 1, scale: 1, duration: 0.3, stagger: 0.08, ease: 'back.out(1.5)'
    }, '-=0.3');
});

// ─── PROJECTS: Dramatic card entrances ───────────────────────────
gsap.set('.projects-section .section-title', { opacity: 0, x: -60 });
gsap.set('.project-card', { opacity: 0, y: 100, rotateX: 15, scale: 0.8 });

gsap.to('.projects-section .section-title', {
    scrollTrigger: { trigger: '#projects', start: 'top 80%' },
    opacity: 1, x: 0, duration: 0.8, ease: 'power3.out'
});

document.querySelectorAll('.project-card').forEach((card, i) => {
    const tl = gsap.timeline({
        scrollTrigger: { trigger: '.projects-grid', start: 'top 82%' }
    });

    // Card flies in
    tl.to(card, {
        opacity: 1, y: 0, rotateX: 0, scale: 1,
        duration: 0.8,
        delay: i * 0.2,
        ease: 'power3.out',
        onStart: () => {
            // Gradient border glow on entrance
            gsap.fromTo(card,
                { boxShadow: '0 0 0px rgba(6,182,212,0)' },
                { boxShadow: '0 0 40px rgba(6,182,212,0.35)', duration: 0.4, yoyo: true, repeat: 1 }
            );
        }
    });

    // Icon spins in
    const icon = card.querySelector('.project-icon');
    if (icon) {
        gsap.fromTo(icon,
            { scale: 0, rotation: -90 },
            {
                scrollTrigger: { trigger: '.projects-grid', start: 'top 82%' },
                scale: 1, rotation: 0,
                duration: 0.5,
                delay: i * 0.2 + 0.3,
                ease: 'back.out(2)'
            }
        );
    }

    // Title slides in
    const title = card.querySelector('.project-title');
    if (title) {
        gsap.fromTo(title,
            { opacity: 0, x: -30 },
            {
                scrollTrigger: { trigger: '.projects-grid', start: 'top 82%' },
                opacity: 1, x: 0,
                duration: 0.5,
                delay: i * 0.2 + 0.4,
                ease: 'power3.out'
            }
        );
    }

    // Tags pop in one by one
    const tags = card.querySelectorAll('.project-tags span');
    if (tags.length) {
        gsap.fromTo(tags,
            { opacity: 0, scale: 0, y: 10 },
            {
                scrollTrigger: { trigger: '.projects-grid', start: 'top 82%' },
                opacity: 1, scale: 1, y: 0,
                duration: 0.3,
                delay: i * 0.2 + 0.55,
                stagger: 0.06,
                ease: 'back.out(2)'
            }
        );
    }
});

// ─── CONTACT: Zoom-in entrance ────────────────────────────────────
gsap.set('.contact-section .section-title', { opacity: 0, scale: 0.7, y: 40 });
gsap.set('.contact-text', { opacity: 0, y: 30 });
gsap.set('#contact-btn', { opacity: 0, scale: 0.7, y: 20 });

const contactTl = gsap.timeline({
    scrollTrigger: { trigger: '#contact', start: 'top 75%' }
});

contactTl
    .to('.contact-section .section-title',
        { opacity: 1, scale: 1, y: 0, duration: 0.8, ease: 'back.out(1.3)' }
    )
    .to('.contact-text',
        { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' },
        '-=0.4'
    )
    .to('#contact-btn',
        { opacity: 1, scale: 1, y: 0, duration: 0.6, ease: 'back.out(1.5)' },
        '-=0.3'
    );

// ─── COUNT-UP STATS ──────────────────────────────────────────────
document.querySelectorAll('.stat-number').forEach((el) => {
    const target = parseInt(el.getAttribute('data-target'));
    gsap.to(el, {
        scrollTrigger: { trigger: el, start: 'top 90%' },
        innerText: target,
        duration: 1.5,
        ease: 'power2.out',
        snap: { innerText: 1 },
        onUpdate: function () {
            el.innerText = Math.round(parseFloat(el.innerText));
        },
    });
});

// ─── PARALLAX: Particles follow scroll ───────────────────────────
gsap.to(particles.position, {
    scrollTrigger: { trigger: 'body', start: 'top top', end: 'bottom bottom', scrub: 1 },
    y: -8,
    ease: 'none',
});

// ─── SECTION-SPECIFIC 3D: Shapes react to sections ──────────────
shapes.forEach((s) => {
    if (!s.userData.section) return;
    const sectionEl = document.getElementById(s.userData.section);
    if (!sectionEl) return;

    // Scale up when section is in view
    gsap.fromTo(s.scale,
        { x: 0, y: 0, z: 0 },
        {
            scrollTrigger: {
                trigger: sectionEl,
                start: 'top 90%',
                end: 'bottom 10%',
                toggleActions: 'play reverse play reverse',
            },
            x: s.userData.baseScale,
            y: s.userData.baseScale,
            z: s.userData.baseScale,
            duration: 1.2,
            ease: 'elastic.out(1, 0.5)',
        }
    );

    // Spin faster when section is visible
    gsap.to(s.userData, {
        scrollTrigger: {
            trigger: sectionEl,
            start: 'top 80%',
            end: 'bottom 20%',
            toggleActions: 'play reverse play reverse',
        },
        rotSpeedX: s.userData.rotSpeedX * 4,
        rotSpeedY: s.userData.rotSpeedY * 4,
        duration: 1,
        ease: 'power2.out',
    });
});

// ===================================================================
// ─── INTERACTIVE CLICK ANIMATIONS ON CARDS ───────────────────────
// ===================================================================

// Skill cards — click to pop
document.querySelectorAll('.skill-card').forEach((card) => {
    card.style.cursor = 'pointer';
    card.addEventListener('click', () => {
        gsap.timeline()
            .to(card, { scale: 1.08, rotateY: 8, duration: 0.15, ease: 'power2.out' })
            .to(card, { scale: 1, rotateY: 0, duration: 0.4, ease: 'elastic.out(1, 0.4)' });

        // Glow pulse
        gsap.fromTo(card, { boxShadow: '0 0 0px rgba(99,102,241,0)' },
            { boxShadow: '0 0 40px rgba(99,102,241,0.5)', duration: 0.3, yoyo: true, repeat: 1 });
    });
});

// Project cards — click 3D tilt + glow
document.querySelectorAll('.project-card').forEach((card) => {
    card.style.cursor = 'pointer';
    card.style.transformStyle = 'preserve-3d';
    card.style.perspective = '800px';

    card.addEventListener('click', () => {
        gsap.timeline()
            .to(card, { rotateY: 12, rotateX: -5, scale: 1.04, duration: 0.2, ease: 'power2.out' })
            .to(card, { rotateY: 0, rotateX: 0, scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.35)' });

        gsap.fromTo(card, { boxShadow: '0 0 0px rgba(6,182,212,0)' },
            { boxShadow: '0 0 50px rgba(6,182,212,0.4)', duration: 0.3, yoyo: true, repeat: 1 });
    });

    // 3D tilt on mouse move
    card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        gsap.to(card, { rotateY: x * 12, rotateX: -y * 8, duration: 0.3, ease: 'power2.out' });
    });

    card.addEventListener('mouseleave', () => {
        gsap.to(card, { rotateY: 0, rotateX: 0, duration: 0.5, ease: 'power3.out' });
    });
});

// Timeline cards — click bounce
document.querySelectorAll('.timeline-card').forEach((card) => {
    card.style.cursor = 'pointer';
    card.addEventListener('click', () => {
        gsap.timeline()
            .to(card, { x: 10, scale: 1.03, duration: 0.12, ease: 'power2.out' })
            .to(card, { x: 0, scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.35)' });

        gsap.fromTo(card, { boxShadow: '0 0 0px rgba(139,92,246,0)' },
            { boxShadow: '0 0 45px rgba(139,92,246,0.45)', duration: 0.3, yoyo: true, repeat: 1 });
    });
});

// Buttons — satisfying press effect
document.querySelectorAll('.btn').forEach((btn) => {
    btn.addEventListener('mousedown', () => {
        gsap.to(btn, { scale: 0.93, duration: 0.1, ease: 'power2.out' });
    });
    btn.addEventListener('mouseup', () => {
        gsap.to(btn, { scale: 1, duration: 0.4, ease: 'elastic.out(1, 0.3)' });
    });
    btn.addEventListener('mouseleave', () => {
        gsap.to(btn, { scale: 1, duration: 0.3, ease: 'power2.out' });
    });
});

// Contact button special glow animation loop
const contactBtn = document.getElementById('contact-btn');
if (contactBtn) {
    gsap.to(contactBtn, {
        boxShadow: '0 0 30px rgba(99,102,241,0.5), 0 0 60px rgba(6,182,212,0.2)',
        duration: 1.5,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
    });
}

// ===================================================================
// ─── NAVBAR SCROLL ───────────────────────────────────────────────
// ===================================================================
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
    if (window.scrollY > 60) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
});

// Active nav link tracking
const sections = document.querySelectorAll('.section');
const navLinks = document.querySelectorAll('.nav-link');

const navObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                navLinks.forEach((link) => link.classList.remove('active'));
                const activeLink = document.querySelector(`.nav-link[data-section="${entry.target.id}"]`);
                if (activeLink) activeLink.classList.add('active');
            }
        });
    },
    { rootMargin: '-40% 0px -50% 0px' }
);

sections.forEach((section) => navObserver.observe(section));

// ===================================================================
// ─── MOBILE MENU ─────────────────────────────────────────────────
// ===================================================================
const menuToggle = document.getElementById('menu-toggle');
const mobileMenu = document.getElementById('mobile-menu');

menuToggle.addEventListener('click', () => {
    menuToggle.classList.toggle('active');
    mobileMenu.classList.toggle('open');
});

document.querySelectorAll('.mobile-link').forEach((link) => {
    link.addEventListener('click', () => {
        menuToggle.classList.remove('active');
        mobileMenu.classList.remove('open');
    });
});

// ===================================================================
// ─── SMOOTH SCROLL FOR NAV LINKS ─────────────────────────────────
// ===================================================================
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});
