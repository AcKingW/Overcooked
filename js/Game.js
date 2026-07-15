class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Define internal resolution
        this.canvas.width = 960;
        this.canvas.height = 720;
        
        this.tileSize = 60;
        this.cols = this.canvas.width / this.tileSize;
        this.rows = this.canvas.height / this.tileSize;

        this.input = new InputManager();
        this.orderManager = new OrderManager();
        
        this.score = 0;
        this.timeLeft = 180; // 3 minutes
        this.isGameOver = false;
        
        this.floatingTexts = [];
        
        this.lastTime = performance.now();

        this.setupMap();
        
        // Spawn players below the middle island
        this.players = [
            new Player(1, '#3498db', this.canvas.width/2 - 50, this.canvas.height/2 + 60), // P1 Blue
            new Player(2, '#e74c3c', this.canvas.width/2 + 50, this.canvas.height/2 + 60)  // P2 Red
        ];

        this.scoreElement = document.getElementById('score');
        this.timerElement = document.getElementById('timer');
        
        requestAnimationFrame((t) => this.loop(t));
    }

    setupMap() {
        this.map = Array(this.rows).fill(null).map(() => Array(this.cols).fill(null));

        // Create outer walls / counters
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                if (r === 0 || r === this.rows - 1 || c === 0 || c === this.cols - 1) {
                    this.map[r][c] = new Station(c, r); // Default empty counter
                }
            }
        }

        // Top wall - Ingredients
        this.map[0][2] = new CrateStation(2, 0, ITEM_TYPES.TOMATO);
        this.map[0][4] = new CrateStation(4, 0, ITEM_TYPES.LETTUCE);
        this.map[0][6] = new CrateStation(6, 0, ITEM_TYPES.MEAT);
        
        // Left wall - Plates and Delivery
        this.map[2][0] = new PlateStation(0, 2);
        this.map[3][0] = new PlateStation(0, 3);
        
        this.map[this.rows - 4][0] = new DeliveryWindow(0, this.rows - 4);
        this.map[this.rows - 3][0] = new DeliveryWindow(0, this.rows - 3);

        // Right wall - Trash and Chopping
        this.map[2][this.cols - 1] = new TrashCan(this.cols - 1, 2);
        this.map[4][this.cols - 1] = new ChoppingBoard(this.cols - 1, 4);
        this.map[6][this.cols - 1] = new ChoppingBoard(this.cols - 1, 6);

        // Bottom wall - Stoves
        this.map[this.rows - 1][4] = new Stove(4, this.rows - 1);
        this.map[this.rows - 1][6] = new Stove(6, this.rows - 1);
        this.map[this.rows - 1][8] = new Stove(8, this.rows - 1);

        // Middle Island
        for (let c = 5; c <= 10; c++) {
            this.map[5][c] = new Station(c, 5);
        }
    }

    addScore(points) {
        this.score += points;
        if (this.score < 0) this.score = 0;
        this.scoreElement.innerText = this.score;
        
        // Pop effect
        this.scoreElement.style.transform = 'scale(1.5)';
        this.scoreElement.style.color = points > 0 ? '#2ecc71' : '#e74c3c';
        setTimeout(() => {
            this.scoreElement.style.transform = 'scale(1)';
            this.scoreElement.style.color = 'white';
        }, 200);
    }

    addFloatingText(x, y, text, color = '#e74c3c') {
        this.floatingTexts.push({
            x: x,
            y: y,
            text: text,
            color: color,
            life: 1.5,
            maxLife: 1.5
        });
    }

    submitOrder(plate) {
        return this.orderManager.checkDelivery(plate, this);
    }

    loop(timestamp) {
        if (this.isGameOver) return;

        const dt = (timestamp - this.lastTime) / 1000; // in seconds
        this.lastTime = timestamp;

        this.update(dt);
        this.draw();

        requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
        // Global Timer
        this.timeLeft -= dt;
        if (this.timeLeft <= 0) {
            this.timeLeft = 0;
            this.endGame();
        }
        
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = Math.floor(this.timeLeft % 60).toString().padStart(2, '0');
        this.timerElement.innerText = `${minutes}:${seconds}`;

        if (this.timeLeft < 30) {
            this.timerElement.style.color = '#e74c3c';
        }

        // Orders
        this.orderManager.update(dt, this);

        // Map Stations
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                if (this.map[r][c]) {
                    this.map[r][c].update(dt);
                }
            }
        }

        // Players
        this.players[0].update(
            dt, 
            this.input.getP1Dir(), 
            this.input.isP1ActionJustPressed(), 
            this.input.isP1ActionDown(), 
            this.map, 
            this.tileSize, 
            this
        );
        
        this.players[1].update(
            dt, 
            this.input.getP2Dir(), 
            this.input.isP2ActionJustPressed(), 
            this.input.isP2ActionDown(), 
            this.map, 
            this.tileSize, 
            this
        );

        // Reset inputs
        this.input.clearJustPressed();
    }

    draw() {
        // Clear background
        this.ctx.fillStyle = '#d1d8e0'; // Floor color
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw floor grid faintly
        this.ctx.strokeStyle = '#a5b1c2';
        this.ctx.lineWidth = 1;
        for (let r = 0; r <= this.rows; r++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, r * this.tileSize);
            this.ctx.lineTo(this.canvas.width, r * this.tileSize);
            this.ctx.stroke();
        }
        for (let c = 0; c <= this.cols; c++) {
            this.ctx.beginPath();
            this.ctx.moveTo(c * this.tileSize, 0);
            this.ctx.lineTo(c * this.tileSize, this.canvas.height);
            this.ctx.stroke();
        }

        // Draw Map Stations
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                if (this.map[r][c]) {
                    this.map[r][c].draw(this.ctx, this.tileSize);
                }
            }
        }

        // Draw Players (sort by Y for simple depth)
        const sortedPlayers = [...this.players].sort((a, b) => a.y - b.y);
        for (let p of sortedPlayers) {
            p.draw(this.ctx);
        }

        // Update and Draw Floating Texts
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            let ft = this.floatingTexts[i];
            ft.life -= 0.016; // approximate dt for simplicity in draw loop, or just update it here
            ft.y -= 1; // move up
            
            if (ft.life <= 0) {
                this.floatingTexts.splice(i, 1);
                continue;
            }
            
            this.ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
            this.ctx.fillStyle = ft.color;
            this.ctx.font = 'bold 20px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(ft.text, ft.x, ft.y);
            
            // outline
            this.ctx.strokeStyle = 'white';
            this.ctx.lineWidth = 1;
            this.ctx.strokeText(ft.text, ft.x, ft.y);
            this.ctx.globalAlpha = 1.0;
        }
    }

    endGame() {
        this.isGameOver = true;
        const screen = document.getElementById('game-over-screen');
        const finalScore = document.getElementById('final-score');
        finalScore.innerText = this.score;
        screen.classList.remove('hidden');

        document.getElementById('restart-btn').onclick = () => {
            location.reload(); // Simple reload to restart
        };
    }
}

// Start game when page loads
window.onload = () => {
    new Game();
};
