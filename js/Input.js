class InputManager {
    constructor() {
        this.keys = {};
        
        // P1 Controls
        this.p1Controls = {
            up: 'KeyW',
            down: 'KeyS',
            left: 'KeyA',
            right: 'KeyD',
            action: 'Space' // Interact / Pick up / Drop
        };

        // P2 Controls
        this.p2Controls = {
            up: 'ArrowUp',
            down: 'ArrowDown',
            left: 'ArrowLeft',
            right: 'ArrowRight',
            action: 'Enter'
        };

        // To track "just pressed" for action keys
        this.justPressed = {};

        window.addEventListener('keydown', (e) => this.onKeyDown(e));
        window.addEventListener('keyup', (e) => this.onKeyUp(e));
    }

    onKeyDown(e) {
        if (!this.keys[e.code]) {
            this.justPressed[e.code] = true;
        }
        this.keys[e.code] = true;
    }

    onKeyUp(e) {
        this.keys[e.code] = false;
        this.justPressed[e.code] = false;
    }

    update() {
        // Reset "just pressed" state every frame after it's been consumed
        // Note: The game loop needs to call this AFTER handling inputs
    }

    clearJustPressed() {
        for (let key in this.justPressed) {
            this.justPressed[key] = false;
        }
    }

    // P1 Checks
    getP1Dir() {
        let dx = 0;
        let dy = 0;
        if (this.keys[this.p1Controls.up]) dy -= 1;
        if (this.keys[this.p1Controls.down]) dy += 1;
        if (this.keys[this.p1Controls.left]) dx -= 1;
        if (this.keys[this.p1Controls.right]) dx += 1;

        // Normalize if moving diagonally
        if (dx !== 0 && dy !== 0) {
            const length = Math.sqrt(dx*dx + dy*dy);
            dx /= length;
            dy /= length;
        }
        return { dx, dy };
    }

    isP1ActionJustPressed() {
        return this.justPressed[this.p1Controls.action];
    }
    
    isP1ActionDown() {
        return this.keys[this.p1Controls.action];
    }

    // P2 Checks
    getP2Dir() {
        let dx = 0;
        let dy = 0;
        if (this.keys[this.p2Controls.up]) dy -= 1;
        if (this.keys[this.p2Controls.down]) dy += 1;
        if (this.keys[this.p2Controls.left]) dx -= 1;
        if (this.keys[this.p2Controls.right]) dx += 1;

        if (dx !== 0 && dy !== 0) {
            const length = Math.sqrt(dx*dx + dy*dy);
            dx /= length;
            dy /= length;
        }
        return { dx, dy };
    }

    isP2ActionJustPressed() {
        return this.justPressed[this.p2Controls.action];
    }

    isP2ActionDown() {
        return this.keys[this.p2Controls.action];
    }
}
