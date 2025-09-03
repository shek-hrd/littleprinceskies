/**
 * Planet class - represents the asteroid-like planets in the game
 */
class Planet {
    constructor(x, y, radius, speed = 0.5, depth = 1.0) {
        this.position = new Vector2(x, y);
        this.radius = radius;
        this.speed = speed;
        this.depth = depth; // 1.0 = foreground, < 1.0 = background
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 0.02;
        
        // Generate rough surface points for asteroid-like appearance
        this.surfacePoints = this.generateSurface();
        this.isCurrent = false; // Is this the planet the prince is on?
        
        // Animation properties for planet switching
        this.targetDepth = depth;
        this.targetRadius = radius;
        this.actualRadius = radius;
        this.animationSpeed = 0.1;
    }

    generateSurface() {
        const points = [];
        const numPoints = 16 + Math.floor(Math.random() * 8); // 16-24 points for variety
        
        for (let i = 0; i < numPoints; i++) {
            const angle = (i / numPoints) * Math.PI * 2;
            // Add some randomness to make it asteroid-like
            const radiusVariation = 0.8 + Math.random() * 0.4; // 0.8 to 1.2 times radius
            const roughness = this.radius * radiusVariation;
            
            points.push({
                angle: angle,
                radius: roughness
            });
        }
        
        return points;
    }

    update(deltaTime) {
        // Update rotation
        this.rotation += this.rotationSpeed;
        
        // Move the planet across the screen
        this.position.x -= this.speed * this.depth;
        
        // Wrap around when it goes off screen
        if (this.position.x < -this.radius - 100) {
            this.position.x = 1300 + this.radius;
            // Regenerate surface for variety
            this.surfacePoints = this.generateSurface();
        }
        
        // Animate depth and radius changes for planet switching
        const depthDiff = this.targetDepth - this.depth;
        const radiusDiff = this.targetRadius - this.actualRadius;
        
        if (Math.abs(depthDiff) > 0.01) {
            this.depth += depthDiff * this.animationSpeed;
        }
        
        if (Math.abs(radiusDiff) > 0.5) {
            this.actualRadius += radiusDiff * this.animationSpeed;
        }
    }

    draw(ctx, cameraRotation = 0) {
        ctx.save();
        
        // Apply depth-based scaling and opacity
        const scale = this.depth;
        const opacity = Math.max(0.3, this.depth);
        
        ctx.globalAlpha = opacity;
        ctx.translate(this.position.x, this.position.y);
        ctx.rotate(this.rotation + cameraRotation * (1 - this.depth)); // Background rotates less
        ctx.scale(scale, scale);
        
        // Draw the asteroid surface
        ctx.strokeStyle = this.isCurrent ? '#ffffff' : '#888888';
        ctx.lineWidth = 2 / scale; // Adjust line width for scaling
        ctx.beginPath();
        
        // Draw the rough surface
        for (let i = 0; i < this.surfacePoints.length; i++) {
            const point = this.surfacePoints[i];
            const nextPoint = this.surfacePoints[(i + 1) % this.surfacePoints.length];
            
            const x1 = Math.cos(point.angle) * point.radius;
            const y1 = Math.sin(point.angle) * point.radius;
            const x2 = Math.cos(nextPoint.angle) * nextPoint.radius;
            const y2 = Math.sin(nextPoint.angle) * nextPoint.radius;
            
            if (i === 0) {
                ctx.moveTo(x1, y1);
            }
            ctx.lineTo(x2, y2);
        }
        
        ctx.closePath();
        ctx.stroke();
        
        // Add some surface details for the current planet
        if (this.isCurrent && this.depth > 0.8) {
            ctx.strokeStyle = '#666666';
            ctx.lineWidth = 1 / scale;
            
            // Draw some surface features
            for (let i = 0; i < 3; i++) {
                const angle = (i / 3) * Math.PI * 2 + this.rotation * 0.5;
                const innerRadius = this.actualRadius * 0.3;
                const outerRadius = this.actualRadius * 0.8;
                
                const x1 = Math.cos(angle) * innerRadius;
                const y1 = Math.sin(angle) * innerRadius;
                const x2 = Math.cos(angle) * outerRadius;
                const y2 = Math.sin(angle) * outerRadius;
                
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
            }
        }
        
        ctx.restore();
    }

    // Get surface height at a given angle (for prince walking)
    getSurfaceHeight(angle) {
        // Find the two closest surface points
        const normalizedAngle = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        
        let closestIndex = 0;
        let minDiff = Math.abs(this.surfacePoints[0].angle - normalizedAngle);
        
        for (let i = 1; i < this.surfacePoints.length; i++) {
            const diff = Math.abs(this.surfacePoints[i].angle - normalizedAngle);
            if (diff < minDiff) {
                minDiff = diff;
                closestIndex = i;
            }
        }
        
        // Interpolate between the two closest points
        const point1 = this.surfacePoints[closestIndex];
        const point2 = this.surfacePoints[(closestIndex + 1) % this.surfacePoints.length];
        
        // Simple interpolation
        const t = (normalizedAngle - point1.angle) / (point2.angle - point1.angle);
        return point1.radius + (point2.radius - point1.radius) * Math.max(0, Math.min(1, t));
    }

    // Check if a point is inside this planet (for click detection)
    containsPoint(point) {
        const distance = Vector2.distance(this.position, point);
        return distance <= this.actualRadius * this.depth;
    }

    // Set this planet as the current one (prince is on it)
    setCurrent(current) {
        this.isCurrent = current;
        if (current) {
            this.targetDepth = 1.0;
            this.targetRadius = this.radius;
        } else {
            this.targetDepth = Math.random() * 0.4 + 0.3; // 0.3 to 0.7
            this.targetRadius = this.radius * this.targetDepth;
        }
    }

    // Get the position on the surface at a given angle
    getSurfacePosition(angle) {
        const height = this.getSurfaceHeight(angle);
        return new Vector2(
            this.position.x + Math.cos(angle) * height,
            this.position.y + Math.sin(angle) * height
        );
    }
}