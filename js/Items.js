const ITEM_TYPES = {
    TOMATO: 'Tomato',
    LETTUCE: 'Lettuce',
    MEAT: 'Meat',
    PLATE: 'Plate'
};

const ITEM_STATES = {
    RAW: 'raw',
    CHOPPED: 'chopped',
    COOKED: 'cooked',
    BURNED: 'burned'
};

class Item {
    constructor(type, state = ITEM_STATES.RAW) {
        this.type = type;
        this.state = state;
    }

    // Properties for rendering
    getVisuals() {
        if (this.type === ITEM_TYPES.TOMATO) {
            if (this.state === ITEM_STATES.RAW) return { color: '#e74c3c', text: '🍅', label: 'Tomato' };
            if (this.state === ITEM_STATES.CHOPPED) return { color: '#c0392b', text: '🥫', label: 'Chopped Tomato' }; // 🥫 stands for chopped
        }
        if (this.type === ITEM_TYPES.LETTUCE) {
            if (this.state === ITEM_STATES.RAW) return { color: '#2ecc71', text: '🥬', label: 'Lettuce' };
            if (this.state === ITEM_STATES.CHOPPED) return { color: '#27ae60', text: '🥗', label: 'Chopped Lettuce' };
        }
        if (this.type === ITEM_TYPES.MEAT) {
            if (this.state === ITEM_STATES.RAW) return { color: '#e67e22', text: '🥩', label: 'Meat' };
            if (this.state === ITEM_STATES.CHOPPED) return { color: '#d35400', text: '🍘', label: 'Raw Patty' };
            if (this.state === ITEM_STATES.COOKED) return { color: '#8e44ad', text: '🧆', label: 'Cooked Patty' };
            if (this.state === ITEM_STATES.BURNED) return { color: '#2c3e50', text: '⬛', label: 'Burned Meat' };
        }
        return { color: '#fff', text: '?', label: 'Unknown' };
    }

    draw(ctx, x, y, size = 40) {
        const visuals = this.getVisuals();
        ctx.fillStyle = visuals.color;
        ctx.beginPath();
        ctx.arc(x, y, size / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = `${size/1.5}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(visuals.text, x, y);
    }
}

class Plate {
    constructor() {
        this.type = ITEM_TYPES.PLATE;
        this.items = []; // Array of Item objects
    }

    canAccept(item) {
        // Only accept chopped or cooked ingredients, not raw
        if (item.type === ITEM_TYPES.PLATE) return false;
        if (item.state === ITEM_STATES.RAW) return false;
        if (item.state === ITEM_STATES.BURNED) return false;
        
        // Prevent duplicate types for simplicity
        if (this.items.some(i => i.type === item.type)) return false;

        return true;
    }

    addItem(item) {
        if (this.canAccept(item)) {
            this.items.push(item);
            return true;
        }
        return false;
    }

    draw(ctx, x, y, size = 48) {
        // Draw plate
        ctx.fillStyle = '#f5f6fa';
        ctx.beginPath();
        ctx.arc(x, y, size / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#dcdde1';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Draw items on plate
        if (this.items.length === 1) {
            this.items[0].draw(ctx, x, y, size * 0.7);
        } else if (this.items.length > 1) {
            const radius = size * 0.25;
            this.items.forEach((item, index) => {
                const angle = (index / this.items.length) * Math.PI * 2;
                const ix = x + Math.cos(angle) * radius;
                const iy = y + Math.sin(angle) * radius;
                item.draw(ctx, ix, iy, size * 0.5);
            });
        }
    }
}

const RECIPES = [
    {
        id: 'salad',
        name: '沙拉 (Salad)',
        ingredients: [
            { type: ITEM_TYPES.TOMATO, state: ITEM_STATES.CHOPPED },
            { type: ITEM_TYPES.LETTUCE, state: ITEM_STATES.CHOPPED }
        ],
        score: 20
    },
    {
        id: 'burger',
        name: '汉堡 (Burger Plate)',
        ingredients: [
            { type: ITEM_TYPES.MEAT, state: ITEM_STATES.COOKED },
            { type: ITEM_TYPES.LETTUCE, state: ITEM_STATES.CHOPPED }
        ],
        score: 40
    }
];

function checkRecipeMatch(plateItems, recipeIngredients) {
    if (plateItems.length !== recipeIngredients.length) return false;

    // Check if every ingredient in the recipe is on the plate
    for (let req of recipeIngredients) {
        const found = plateItems.find(item => item.type === req.type && item.state === req.state);
        if (!found) return false;
    }
    return true;
}
