/**
 * Little Prince Skies - Main Game Class
 */
class LittlePrinceGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Game state
        this.prince = null;
        this.planets = [];
        this.currentPlanet = null;
        this.camera = new Vector2(0, 0);
        this.cameraRotation = 0;
        this.targetCameraRotation = 0;
        
        // Input handling
        this.keys = {
            left: false,
            right: false,
            space: false
        };
        this.mousePosition = new Vector2(0, 0);
        
        // Game timing
        this.lastFrameTime = 0;
        this.isRunning = false;
        
        this.init();
    }

    init() {
        this.setupInput();
        this.createInitialScene();
        this.start();
    }

    setupInput() {
        // Keyboard input
        document.addEventListener('keydown', (e) => {
            switch(e.key) {
                case 'ArrowLeft':
                case 'a':
                case 'A':
                    this.keys.left = true;
                    e.preventDefault();
                    break;
                case 'ArrowRight':
                case 'd':
                case 'D':
                    this.keys.right = true;
                    e.preventDefault();
                    break;
                case ' ':
                    this.keys.space = true;
                    e.preventDefault();
                    break;
            }
        });

        document.addEventListener('keyup', (e) => {
            switch(e.key) {
                case 'ArrowLeft':
                case 'a':
                case 'A':
                    this.keys.left = false;
                    break;
                case 'ArrowRight':
                case 'd':
                case 'D':
                    this.keys.right = false;
                    break;
                case ' ':
                    this.keys.space = false;
                    break;
            }
        });

        // Mouse input
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mousePosition.x = e.clientX - rect.left;
            this.mousePosition.y = e.clientY - rect.top;
        });

        this.canvas.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const clickPos = new Vector2(
                e.clientX - rect.left,
                e.clientY - rect.top
            );
            
            this.handlePlanetClick(clickPos);
        });

        // Prevent context menu on right click
        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
    }

    createInitialScene() {
        // Create the prince
        this.prince = new Prince(600, 300);
        
        // Create planets
        this.createPlanets();
        
        // Set the first planet as current
        if (this.planets.length > 0) {
            this.currentPlanet = this.planets[0];
            this.currentPlanet.setCurrent(true);
            this.prince.setPlanet(this.currentPlanet);
        }
    }

    createPlanets() {
        // Create the main planet (where prince starts)
        const mainPlanet = new Planet(600, 400, 80, 0, 1.0);
        this.planets.push(mainPlanet);
        
        // Create background planets at various depths and positions
        for (let i = 0; i < 8; i++) {
            const x = Math.random() * 1400 + 100;
            const y = Math.random() * 600 + 100;
            const radius = 30 + Math.random() * 40;
            const speed = 0.2 + Math.random() * 1.0;
            const depth = 0.3 + Math.random() * 0.4; // Background planets
            
            const planet = new Planet(x, y, radius, speed, depth);
            this.planets.push(planet);
        }
        
        // Add some more distant planets
        for (let i = 0; i < 6; i++) {
            const x = Math.random() * 1600 + 200;
            const y = Math.random() * 800 + 50;
            const radius = 20 + Math.random() * 30;
            const speed = 0.1 + Math.random() * 0.5;
            const depth = 0.1 + Math.random() * 0.3; // Very background
            
            const planet = new Planet(x, y, radius, speed, depth);
            this.planets.push(planet);
        }
    }

    handlePlanetClick(clickPos) {
        // Find the planet that was clicked
        let clickedPlanet = null;
        let maxDepth = -1;
        
        for (const planet of this.planets) {
            if (planet.containsPoint(clickPos) && planet !== this.currentPlanet) {
                // Prefer planets that are more in the foreground
                if (planet.depth > maxDepth) {
                    maxDepth = planet.depth;
                    clickedPlanet = planet;
                }
            }
        }
        
        if (clickedPlanet) {
            this.teleportToPlanet(clickedPlanet);
        }
    }

    teleportToPlanet(targetPlanet) {
        // Set old planet to background
        if (this.currentPlanet) {
            this.currentPlanet.setCurrent(false);
        }
        
        // Set new planet as current
        this.currentPlanet = targetPlanet;
        this.currentPlanet.setCurrent(true);
        this.prince.setPlanet(this.currentPlanet);
        
        // Update camera target
        this.updateCamera();
    }

    updateCamera() {
        if (this.prince && this.currentPlanet) {
            // Camera follows the prince but stays centered on the current planet
            const targetX = this.canvas.width / 2 - this.currentPlanet.position.x;
            const targetY = this.canvas.height / 2 - this.currentPlanet.position.y;
            
            this.camera.x += (targetX - this.camera.x) * 0.1;
            this.camera.y += (targetY - this.camera.y) * 0.1;
            
            // Calculate rotation based on prince movement
            if (this.keys.left || this.keys.right) {
                const rotationAmount = 0.005;
                if (this.keys.left) {
                    this.targetCameraRotation += rotationAmount;
                }
                if (this.keys.right) {
                    this.targetCameraRotation -= rotationAmount;
                }
            }
            
            // Smooth camera rotation
            const rotationDiff = this.targetCameraRotation - this.cameraRotation;
            this.cameraRotation += rotationDiff * 0.1;
        }
    }

    update(deltaTime) {
        // Update prince
        if (this.prince) {
            this.prince.handleInput(this.keys);
            this.prince.update(deltaTime, this.mousePosition);
        }
        
        // Update planets
        for (const planet of this.planets) {
            planet.update(deltaTime);
        }
        
        // Update camera
        this.updateCamera();
        
        // Spawn new planets as old ones move off screen
        this.spawnNewPlanets();
    }

    spawnNewPlanets() {
        // Count visible background planets
        const backgroundPlanets = this.planets.filter(p => !p.isCurrent && p.position.x > -200);
        
        if (backgroundPlanets.length < 10) {
            // Spawn a new planet on the right side
            const x = 1300 + Math.random() * 200;
            const y = Math.random() * 600 + 100;
            const radius = 25 + Math.random() * 35;
            const speed = 0.2 + Math.random() * 0.8;
            const depth = 0.2 + Math.random() * 0.5;
            
            const newPlanet = new Planet(x, y, radius, speed, depth);
            this.planets.push(newPlanet);
        }
        
        // Remove planets that are far off screen
        this.planets = this.planets.filter(planet => {
            return planet.isCurrent || planet.position.x > -300;
        });
    }

    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Apply camera transform
        this.ctx.save();
        this.ctx.translate(this.camera.x, this.camera.y);
        this.ctx.rotate(this.cameraRotation);
        
        // Draw stars background
        this.drawStars();
        
        // Sort planets by depth (background to foreground)
        const sortedPlanets = [...this.planets].sort((a, b) => a.depth - b.depth);
        
        // Draw planets
        for (const planet of sortedPlanets) {
            planet.draw(this.ctx, this.cameraRotation);
        }
        
        // Draw prince
        if (this.prince) {
            this.prince.draw(this.ctx);
        }
        
        this.ctx.restore();
        
        // Draw UI elements (not affected by camera)
        this.drawUI();
    }

    drawStars() {
        // Simple starfield that moves with camera rotation
        this.ctx.fillStyle = '#ffffff';
        
        for (let i = 0; i < 50; i++) {
            const angle = (i / 50) * Math.PI * 2 + this.cameraRotation * 0.2;
            const distance = 300 + Math.sin(i * 1.3) * 200;
            const x = Math.cos(angle) * distance;
            const y = Math.sin(angle) * distance;
            const size = 1 + Math.sin(i * 2.7) * 0.5;
            
            this.ctx.globalAlpha = 0.6 + Math.sin(i * 1.9) * 0.3;
            this.ctx.beginPath();
            this.ctx.arc(x, y, size, 0, Math.PI * 2);
            this.ctx.fill();
        }
        
        this.ctx.globalAlpha = 1.0;
    }

    drawUI() {
        // Draw crosshair at mouse position
        const mouseX = this.mousePosition.x;
        const mouseY = this.mousePosition.y;
        
        this.ctx.strokeStyle = '#666666';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(mouseX - 10, mouseY);
        this.ctx.lineTo(mouseX + 10, mouseY);
        this.ctx.moveTo(mouseX, mouseY - 10);
        this.ctx.lineTo(mouseX, mouseY + 10);
        this.ctx.stroke();
    }

    gameLoop(currentTime) {
        if (!this.isRunning) return;
        
        const deltaTime = currentTime - this.lastFrameTime;
        this.lastFrameTime = currentTime;
        
        this.update(deltaTime);
        this.draw();
        
        requestAnimationFrame((time) => this.gameLoop(time));
    }

    start() {
        this.isRunning = true;
        this.lastFrameTime = performance.now();
        requestAnimationFrame((time) => this.gameLoop(time));
    }

    stop() {
        this.isRunning = false;
    }
}

// Start the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    const game = new LittlePrinceGame();
});

// Handle window resize
window.addEventListener('resize', () => {
    const canvas = document.getElementById('gameCanvas');
    const container = document.getElementById('game-container');
    
    // Maintain aspect ratio
    const containerRect = container.getBoundingClientRect();
    canvas.style.width = containerRect.width + 'px';
    canvas.style.height = containerRect.height + 'px';
});