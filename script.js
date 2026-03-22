document.addEventListener('DOMContentLoaded', () => {
    // Custom Cursor
    const cursor = document.querySelector('.cursor');
    const follower = document.querySelector('.cursor-follower');
    const links = document.querySelectorAll('a, .btn, .social-link, .nav-link, .menu-toggle, .project-item');
    
    // Only run custom cursor logic if it's not a touch device
    if (window.matchMedia("(pointer: fine)").matches) {
        let mouseX = 0, mouseY = 0;
        let followerX = 0, followerY = 0;
        
        document.addEventListener('mousemove', (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
            
            cursor.style.left = mouseX + 'px';
            cursor.style.top = mouseY + 'px';
        });

        // Smooth follower animation
        gsap.to({}, 0.016, {
            repeat: -1,
            onRepeat: () => {
                followerX += (mouseX - followerX) * 0.15;
                followerY += (mouseY - followerY) * 0.15;
                
                follower.style.left = followerX + 'px';
                follower.style.top = followerY + 'px';
            }
        });

        links.forEach(link => {
            link.addEventListener('mouseenter', () => {
                cursor.classList.add('hovered');
                follower.classList.add('hovered');
            });
            link.addEventListener('mouseleave', () => {
                cursor.classList.remove('hovered');
                follower.classList.remove('hovered');
            });
        });
    }

    // GSAP Animations
    gsap.registerPlugin(ScrollTrigger);

    // Initial Load Animation
    const heroTl = gsap.timeline();
    
    heroTl.to('.hero-text-line', {
        y: '0%',
        duration: 1,
        stagger: 0.2,
        ease: 'power4.out',
        delay: 0.2
    })
    .from('.hero-subtitle', {
        opacity: 0,
        y: 20,
        duration: 0.6,
        ease: 'power3.out'
    }, '-=0.5')
    .from('.hero-desc', {
        opacity: 0,
        y: 20,
        duration: 0.6,
        ease: 'power3.out'
    }, '-=0.5')
    .from('.scroll-indicator', {
        opacity: 0,
        duration: 0.6,
        ease: 'power3.out'
    }, '-=0.3')
    .from('nav', {
        opacity: 0,
        y: -20,
        duration: 0.6,
        ease: 'power3.out'
    }, '-=0.6');

    // Projects stagger animation on scroll
    gsap.utils.toArray('.project-item').forEach(project => {
        gsap.from(project, {
            scrollTrigger: {
                trigger: project,
                start: 'top 85%',
                toggleActions: 'play none none reverse'
            },
            opacity: 0,
            y: 50,
            duration: 0.8,
            ease: 'power3.out'
        });
    });

    // About section animation
    gsap.from('.about-desc', {
        scrollTrigger: {
            trigger: '.about',
            start: 'top 70%'
        },
        opacity: 0,
        y: 30,
        duration: 1,
        ease: 'power3.out'
    });

    gsap.from('.about-image-placeholder', {
        scrollTrigger: {
            trigger: '.about',
            start: 'top 70%'
        },
        opacity: 0,
        scale: 0.95,
        duration: 1.2,
        ease: 'power3.out'
    });

    // === Three.js 3D Animation ===
    const canvasContainer = document.getElementById('canvas-container');
    if (canvasContainer && typeof THREE !== 'undefined') {
        // Scene setup
        const scene = new THREE.Scene();
        
        // Camera setup
        const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        camera.position.z = 4;

        // Renderer setup
        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        canvasContainer.appendChild(renderer.domElement);

        // Create an abstract 3D object (Points Torus Knot)
        const geometry = new THREE.TorusKnotGeometry(1.2, 0.4, 150, 30);
        
        // === Custom Shader Material for Mouse Split Effect ===
        // Material
        const uniforms = {
            uTime: { value: 0 },
            uMouse: { value: new THREE.Vector3(0, 0, 0) },
            uColor: { value: new THREE.Color(0xff4500) }
        };

        const material = new THREE.ShaderMaterial({
            uniforms: uniforms,
            vertexShader: `
                uniform float uTime;
                uniform vec3 uMouse;
                
                varying vec2 vUv;
                
                void main() {
                    vUv = uv;
                    
                    // Original position
                    vec3 pos = position;

                    // Project the mouse position into world space briefly to get a direction
                    // Simple distance from mouse to vertex in object space
                    float dist = distance(pos, uMouse);
                    
                    // Repel force
                    float repelRadius = 1.0;
                    float force = max(0.0, repelRadius - dist);
                    
                    // Direction vector away from mouse
                    vec3 dir = normalize(pos - uMouse);
                    
                    // Apply force to position
                    pos += dir * (force * force * 1.5); 

                    // Breathing effect
                    float breathe = sin(uTime * 0.5) * 0.05 + 1.0;
                    pos *= breathe;

                    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                    gl_Position = projectionMatrix * mvPosition;
                    
                    // Size attenuation
                    gl_PointSize = 2.5 * (1.0 / -mvPosition.z);
                }
            `,
            fragmentShader: `
                uniform vec3 uColor;
                
                void main() {
                    // Make it circular
                    float dist = length(gl_PointCoord - vec2(0.5));
                    if (dist > 0.5) discard;
                    
                    // Soft edge
                    float alpha = smoothstep(0.5, 0.4, dist);
                    
                    gl_FragColor = vec4(uColor, alpha * 0.8);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const particles = new THREE.Points(geometry, material);
        scene.add(particles);

        // Raycaster for mouse tracking in 3D space
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2(999, 999); // Start off-screen

        // Mouse interaction
        let mouseX = 0;
        let mouseY = 0;
        let targetX = 0;
        let targetY = 0;
        const windowHalfX = window.innerWidth / 2;
        const windowHalfY = window.innerHeight / 2;

        document.addEventListener('mousemove', (event) => {
            mouseX = (event.clientX - windowHalfX);
            mouseY = (event.clientY - windowHalfY);
            
            // Normalize mouse coordinates for Raycaster (-1 to +1)
            mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        });

        // Animation loop
        const clock = new THREE.Clock();
        const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); // Raycast target plane
        const intersectPoint = new THREE.Vector3();

        function animate() {
            requestAnimationFrame(animate);
            const elapsedTime = clock.getElapsedTime();

            // Update Uniforms
            uniforms.uTime.value = elapsedTime;

            // Find mouse position in 3D space for the shader
            raycaster.setFromCamera(mouse, camera);
            raycaster.ray.intersectPlane(plane, intersectPoint);
            
            // Transform the intersection point into the local space of the torus knot
            geometry.computeBoundingBox();
            particles.worldToLocal(intersectPoint);
            
            // Smoothly move the shader mouse target
            uniforms.uMouse.value.lerp(intersectPoint, 0.1);

            // 1. Interactive Rotation
            targetX = mouseX * 0.002;
            targetY = mouseY * 0.002;
            
            particles.rotation.y += 0.05 * (targetX - particles.rotation.y);
            particles.rotation.x += 0.05 * (targetY - particles.rotation.x);
            
            // Continuous slow background rotation
            particles.rotation.z += 0.002;

            // 2. Camera Parallax Effect
            camera.position.x += (mouseX * 0.002 - camera.position.x) * 0.05;
            camera.position.y += (-mouseY * 0.002 - camera.position.y) * 0.05;
            camera.lookAt(scene.position);

            renderer.render(scene, camera);
        }
        
        animate();

        // Handle window resize
        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }
});
