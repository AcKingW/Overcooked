class Player {
    constructor(id, color, startX, startY) {
        this.id = id;
        this.x = startX;
        this.y = startY;
        this.radius = 20;
        this.speed = 250; // pixels per second
        this.color = color;
        
        // Direction vector
        this.dx = 0;
        this.dy = 1;
        
        this.heldItem = null;
    }

    update(dt, inputDir, isActionJustPressed, isActionDown, map, tileSize, game) {
        // Movement
        if (inputDir.dx !== 0 || inputDir.dy !== 0) {
            this.dx = inputDir.dx;
            this.dy = inputDir.dy;
            
            const nextX = this.x + this.dx * this.speed * dt;
            const nextY = this.y + this.dy * this.speed * dt;
            
            // Collision detection with map
            if (!this.checkCollision(nextX, this.y, map, tileSize)) {
                this.x = nextX;
            }
            if (!this.checkCollision(this.x, nextY, map, tileSize)) {
                this.y = nextY;
            }
        }

        // Keep player in bounds
        this.x = Math.max(this.radius, Math.min(game.canvas.width - this.radius, this.x));
        this.y = Math.max(this.radius, Math.min(game.canvas.height - this.radius, this.y));

        // Get the grid cell the player is facing
        const faceCol = Math.floor((this.x + this.dx * tileSize * 0.6) / tileSize);
        const faceRow = Math.floor((this.y + this.dy * tileSize * 0.6) / tileSize);

        let targetStation = null;
        if (map[faceRow] && map[faceRow][faceCol]) {
            targetStation = map[faceRow][faceCol];
        }

        if (targetStation instanceof Station) {
            if (isActionJustPressed) {
                targetStation.interact(this, game);
            } else if (isActionDown && targetStation.interactHold) {
                targetStation.interactHold(this, dt);
            }
        }
    }

    checkCollision(newX, newY, map, tileSize) {
        // Simple bounding box for player vs grid cells
        const leftCol = Math.floor((newX - this.radius) / tileSize);
        const rightCol = Math.floor((newX + this.radius) / tileSize);
        const topRow = Math.floor((newY - this.radius) / tileSize);
        const bottomRow = Math.floor((newY + this.radius) / tileSize);

        for (let r = topRow; r <= bottomRow; r++) {
            for (let c = leftCol; c <= rightCol; c++) {
                if (map[r] && map[r][c] !== null) {
                    // It's a station or wall
                    return true;
                }
            }
        }
        return false;
    }

    draw(ctx) {
        // Draw shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y + this.radius * 0.8, this.radius, this.radius * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Draw body
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Draw direction indicator (eyes or hat)
        ctx.fillStyle = '#fff';
        const eyeOffsetX = this.dx * this.radius * 0.5;
        const eyeOffsetY = this.dy * this.radius * 0.5;
        ctx.beginPath();
        ctx.arc(this.x + eyeOffsetX, this.y + eyeOffsetY, 5, 0, Math.PI * 2);
        ctx.fill();

        // Draw held item
        if (this.heldItem) {
            this.heldItem.draw(ctx, this.x, this.y - this.radius - 10, 30);
        }
    }
}
