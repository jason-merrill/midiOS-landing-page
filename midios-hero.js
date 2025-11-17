class MidiosHero extends HTMLElement {
    constructor() {
        super();
        this.canvas = document.createElement("canvas");
        this.canvas.style.width = "100%";
        this.canvas.style.height = "100%";
        this.canvas.style.display = "block";
    }

    connectedCallback() {
        this.appendChild(this.canvas);
        this.loadThreeJS().then(() => this.startWebGL());
    }

    loadThreeJS() {
        return new Promise((resolve) => {
            if (window.THREE) {
                resolve();
                return;
            }
            const script = document.createElement("script");
            script.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r152/three.min.js";
            script.onload = resolve;
            document.head.appendChild(script);
        });
    }

    startWebGL() {
        const IMAGE_URL = "https://static.wixstatic.com/media/d1046e_e1855a5ccd8847a2abf64c536aec6026~mv2.png";

        const tiltStrength = 0.18;
        const tiltEasing   = 0.08;
        const padGlowMax   = 0.9;
        const padGlowIdle  = 0.08;
        const padGlowSpeed = 0.20;

        const canvas = this.canvas;
        const scene = new THREE.Scene();
        const renderer = new THREE.WebGLRenderer({
            canvas: canvas,
            antialias: true,
            alpha: true
        });

        const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
        camera.position.set(0, 0, 6);

        const group = new THREE.Group();
        scene.add(group);

        renderer.setPixelRatio(window.devicePixelRatio || 1);

        const loader = new THREE.TextureLoader();
        loader.crossOrigin = "anonymous";
        loader.load(IMAGE_URL, (texture) => {

            resizeCanvas();

            const planeHeight = 2.0;
            const planeWidth = planeHeight * (texture.image.width / texture.image.height);

            const geo = new THREE.PlaneGeometry(planeWidth, planeHeight);
            const mat = new THREE.MeshBasicMaterial({
                map: texture,
                transparent: true
            });

            const plane = new THREE.Mesh(geo, mat);
            group.add(plane);

            createPadGlows(planeWidth, planeHeight);
            animate();
        });

        let padMeshes = [];
        let hoveredPad = null;
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        let targetRotX = 0;
        let targetRotY = 0;

        function createPadGlows(planeWidth, planeHeight) {

            const padLayout = [
                { cx: 0.17, cy: 0.60, w: 0.18, h: 0.23 },
                { cx: 0.36, cy: 0.60, w: 0.18, h: 0.23 },
                { cx: 0.56, cy: 0.60, w: 0.18, h: 0.23 },
                { cx: 0.76, cy: 0.60, w: 0.18, h: 0.23 },
                { cx: 0.17, cy: 0.27, w: 0.18, h: 0.23 },
                { cx: 0.36, cy: 0.27, w: 0.18, h: 0.23 },
                { cx: 0.56, cy: 0.27, w: 0.18, h: 0.23 },
                { cx: 0.76, cy: 0.27, w: 0.18, h: 0.23 }
            ];

            const padColors = [
                0xffffff,
                0x1f8eff,
                0x32d45a,
                0xff3c2f,
                0xffd94a,
                0xd746ff,
                0xff8a3c,
                0x45c9ff
            ];

            padMeshes = padLayout.map((p, i) => {
                const w = planeWidth * p.w;
                const h = planeHeight * p.h;
                const x = planeWidth * (p.cx - 0.5);
                const y = planeHeight * (p.cy - 0.5);

                const geo = new THREE.PlaneGeometry(w, h);
                const mat = new THREE.MeshBasicMaterial({
                    color: padColors[i % padColors.length],
                    transparent: true,
                    opacity: padGlowIdle,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                });

                const pad = new THREE.Mesh(geo, mat);
                pad.position.set(x, y, 0.01);
                group.add(pad);

                return pad;
            });
        }

        canvas.addEventListener("mousemove", (ev) => {
            const rect = canvas.getBoundingClientRect();
            const x = (ev.clientX - rect.left) / rect.width;
            const y = (ev.clientY - rect.top) / rect.height;

            targetRotX = (y - 0.5) * -tiltStrength;
            targetRotY = (x - 0.5) * tiltStrength;

            mouse.x = x * 2 - 1;
            mouse.y = -(y * 2 - 1);

            raycaster.setFromCamera(mouse, camera);
            const hits = raycaster.intersectObjects(padMeshes);
            hoveredPad = hits.length ? hits[0].object : null;
        });

        function resizeCanvas() {
            const w = canvas.clientWidth;
            const h = canvas.clientHeight;
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        }

        const resizeObserver = new ResizeObserver(resizeCanvas);
        resizeObserver.observe(canvas);

        function animate() {
            requestAnimationFrame(animate);

            group.rotation.x += (targetRotX - group.rotation.x) * tiltEasing;
            group.rotation.y += (targetRotY - group.rotation.y) * tiltEasing;

            padMeshes.forEach((pad) => {
                const target = (pad === hoveredPad) ? padGlowMax : padGlowIdle;
                pad.material.opacity += (target - pad.material.opacity) * padGlowSpeed;
            });

            renderer.render(scene, camera);
        }
    }
}

customElements.define("midios-hero", MidiosHero);
