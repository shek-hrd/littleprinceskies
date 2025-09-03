/**
 * Prince class - the main character
 */
class Prince {
    constructor(x, y) {
        this.position = new Vector2(x, y);
        this.angleOnPlanet = -Math.PI / 2; // Start at the top of the planet
        this.planet = null;
        this.isJumping = false;
        this.jumpVelocity = new Vector2(0, 0);
        this.jumpStartTime = 0;
        this.walkSpeed = 0.03; // Radians per frame
        this.jumpForce = 8;
        this.gravity = 0.5;
        
        // Visual properties
        this.size = 15;
        this.swordAngle = 0; // Angle the sword points (follows mouse)
        this.swordLength = 20;
        
        // Animation properties
        this.walkAnimation = 0;
        this.walkAnimSpeed = 0.2;
        
        // Input state
        this.keys = {
            left: false,
            right: false,
            space: false
        };
    }

    setPlanet(planet) {
        this.planet = planet;
        if (planet) {
            // Position the prince on top of the planet
            this.angleOnPlanet = -Math.PI / 2;
            this.updatePositionOnPlanet();
            this.isJumping = false;
            this.jumpVelocity = new Vector2(0, 0);
        }
    }

    updatePositionOnPlanet() {
        if (!this.planet) return;
        
        const surfaceHeight = this.planet.getSurfaceHeight(this.angleOnPlanet);
        this.position = new Vector2(
            this.planet.position.x + Math.cos(this.angleOnPlanet) * (surfaceHeight + this.size * 0.5),
            this.planet.position.y + Math.sin(this.angleOnPlanet) * (surfaceHeight + this.size * 0.5)
        );
    }

    handleInput(keys) {
        this.keys = keys;
    }

    update(deltaTime, mousePosition) {
        // Update sword angle to point toward mouse
        if (mousePosition) {
            this.swordAngle = this.position.angleTo(mousePosition);
        }
        
        if (this.isJumping) {
            this.updateJump(deltaTime);
        } else if (this.planet) {
            this.updateOnPlanet(deltaTime);
        }
        
        // Update walk animation
        if (this.keys.left || this.keys.right) {
            this.walkAnimation += this.walkAnimSpeed;
        }
    }

    updateOnPlanet(deltaTime) {
        // Handle walking
        if (this.keys.left) {
            this.angleOnPlanet -= this.walkSpeed;
        }
        if (this.keys.right) {
            this.angleOnPlanet += this.walkSpeed;
        }
        
        // Handle jumping
        if (this.keys.space && !this.isJumping) {
            this.startJump();
        }
        
        // Update position on planet surface
        this.updatePositionOnPlanet();
    }

    updateJump(deltaTime) {
        // Apply gravity
        this.jumpVelocity.y += this.gravity;
        
        // Update position
        this.position = this.position.add(this.jumpVelocity);
        
        // Check if we should land back on the planet
        if (this.planet && this.jumpVelocity.y > 0) {
            const distanceToCenter = Vector2.distance(this.position, this.planet.position);
            const surfaceHeight = this.planet.getSurfaceHeight(this.angleOnPlanet);
            
            if (distanceToCenter <= surfaceHeight + this.size * 0.5) {
                this.landOnPlanet();
            }
        }
    }

    startJump() {
        if (!this.planet) return;
        
        this.isJumping = true;
        this.jumpStartTime = Date.now();
        
        // Calculate jump direction (perpendicular to planet surface)
        const surfaceNormal = new Vector2(
            Math.cos(this.angleOnPlanet),
            Math.sin(this.angleOnPlanet)
        );
        
        this.jumpVelocity = surfaceNormal.multiply(this.jumpForce);
        
        // Add some horizontal velocity if moving
        if (this.keys.left) {
            const tangent = new Vector2(-surfaceNormal.y, surfaceNormal.x);
            this.jumpVelocity = this.jumpVelocity.add(tangent.multiply(-2));
        }
        if (this.keys.right) {
            const tangent = new Vector2(-surfaceNormal.y, surfaceNormal.x);
            this.jumpVelocity = this.jumpVelocity.add(tangent.multiply(2));
        }
    }

    landOnPlanet() {
        this.isJumping = false;
        this.jumpVelocity = new Vector2(0, 0);
        
        // Calculate the angle we landed at
        const direction = this.position.subtract(this.planet.position);
        this.angleOnPlanet = Math.atan2(direction.y, direction.x);
        
        // Snap to planet surface
        this.updatePositionOnPlanet();
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.position.x, this.position.y);
        
        // Draw the Little Prince
        this.drawPrince(ctx);
        
        // Draw the sword
        this.drawSword(ctx);
        
        ctx.restore();
    }

    drawPrince(ctx) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        
        // Body
        ctx.beginPath();
        ctx.moveTo(0, -this.size * 0.5);
        ctx.lineTo(0, this.size * 0.3);
        ctx.stroke();
        
        // Head
        ctx.beginPath();
        ctx.arc(0, -this.size * 0.7, this.size * 0.2, 0, Math.PI * 2);
        ctx.stroke();
        
        // Arms
        const armOffset = Math.sin(this.walkAnimation) * 0.2;
        ctx.beginPath();
        ctx.moveTo(-this.size * 0.3, -this.size * 0.2 + armOffset);
        ctx.lineTo(this.size * 0.3, -this.size * 0.2 - armOffset);
        ctx.stroke();
        
        // Legs
        const legOffset = Math.sin(this.walkAnimation + Math.PI) * 0.3;
        ctx.beginPath();
        ctx.moveTo(-this.size * 0.2, this.size * 0.3);
        ctx.lineTo(-this.size * 0.2 + legOffset, this.size * 0.6);
        ctx.moveTo(this.size * 0.2, this.size * 0.3);
        ctx.lineTo(this.size * 0.2 - legOffset, this.size * 0.6);
        ctx.stroke();
        
        // Cape (simple line)
        if (!this.isJumping) {
            ctx.beginPath();
            ctx.moveTo(-this.size * 0.1, -this.size * 0.3);
            ctx.lineTo(-this.size * 0.4, this.size * 0.1);
            ctx.stroke();
        }
    }

    drawSword(ctx) {
        ctx.save();
        ctx.rotate(this.swordAngle);
        
        ctx.strokeStyle = '#cccccc';
        ctx.lineWidth = 2;
        
        // Sword blade
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(this.swordLength, 0);
        ctx.stroke();
        
        // Sword hilt
        ctx.beginPath();
        ctx.moveTo(-3, -2);
        ctx.lineTo(-3, 2);
        ctx.stroke();
        
        // Sword tip (small cross)
        ctx.beginPath();
        ctx.moveTo(this.swordLength - 2, -2);
        ctx.lineTo(this.swordLength + 2, 2);
        ctx.moveTo(this.swordLength - 2, 2);
        ctx.lineTo(this.swordLength + 2, -2);
        ctx.stroke();
        
        ctx.restore();
    }

    // Check if the prince can teleport to a planet
    canTeleportTo(planet) {
        return planet !== this.planet;
    }

    // Get the current world position (for camera following)
    getWorldPosition() {
        return this.position.clone();
    }
}