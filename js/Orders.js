class OrderManager {
    constructor() {
        this.orders = [];
        this.maxOrders = 4;
        this.timeSinceLastOrder = 0;
        this.orderInterval = 10; // New order every 10 seconds initially
        
        this.container = document.getElementById('orders-container');
    }

    update(dt, game) {
        this.timeSinceLastOrder += dt;

        // Generate new order
        if (this.timeSinceLastOrder >= this.orderInterval && this.orders.length < this.maxOrders) {
            this.generateOrder();
            this.timeSinceLastOrder = 0;
            // Slightly speed up order generation over time
            this.orderInterval = Math.max(5, this.orderInterval - 0.2); 
        }

        // Update existing orders
        for (let i = this.orders.length - 1; i >= 0; i--) {
            let order = this.orders[i];
            order.timeLeft -= dt;

            // Update UI timer bar
            if (order.uiElement) {
                const bar = order.uiElement.querySelector('.order-timer-bar');
                const percent = order.timeLeft / order.totalTime;
                bar.style.width = `${percent * 100}%`;
                
                if (percent < 0.25) {
                    bar.className = 'order-timer-bar danger';
                } else if (percent < 0.5) {
                    bar.className = 'order-timer-bar warning';
                }
            }

            // Expired
            if (order.timeLeft <= 0) {
                this.failOrder(i, game);
            }
        }
    }

    generateOrder() {
        const recipeTemplate = RECIPES[Math.floor(Math.random() * RECIPES.length)];
        
        let order = {
            id: Date.now() + Math.random(),
            recipe: recipeTemplate,
            totalTime: 40, // 40 seconds to complete an order
            timeLeft: 40,
            uiElement: null
        };

        this.orders.push(order);
        this.renderOrder(order);
    }

    renderOrder(order) {
        const card = document.createElement('div');
        card.className = 'order-card';
        card.id = `order-${order.id}`;

        const title = document.createElement('div');
        title.className = 'order-title';
        title.innerText = order.recipe.name;
        card.appendChild(title);

        const ingredientsDiv = document.createElement('div');
        ingredientsDiv.className = 'order-ingredients';
        
        order.recipe.ingredients.forEach(req => {
            const dummyItem = new Item(req.type, req.state);
            const visuals = dummyItem.getVisuals();
            const span = document.createElement('span');
            span.className = 'ingredient-icon';
            span.innerText = visuals.text;
            ingredientsDiv.appendChild(span);
        });
        
        card.appendChild(ingredientsDiv);

        const timerBar = document.createElement('div');
        timerBar.className = 'order-timer-bar';
        card.appendChild(timerBar);

        this.container.appendChild(card);
        order.uiElement = card;
    }

    failOrder(index, game) {
        const order = this.orders[index];
        game.addScore(-10); // Penalty
        
        if (order.uiElement) {
            order.uiElement.style.animation = 'fadeOutUp 0.5s ease-in forwards';
            order.uiElement.style.borderColor = '#e74c3c';
            setTimeout(() => {
                order.uiElement.remove();
            }, 500);
        }
        this.orders.splice(index, 1);
    }

    completeOrder(index, game) {
        const order = this.orders[index];
        game.addScore(order.recipe.score);
        
        if (order.uiElement) {
            order.uiElement.style.animation = 'fadeOutUp 0.5s ease-in forwards';
            order.uiElement.style.borderColor = '#2ecc71';
            order.uiElement.style.backgroundColor = 'rgba(46, 204, 113, 0.4)';
            setTimeout(() => {
                order.uiElement.remove();
            }, 500);
        }
        this.orders.splice(index, 1);
    }

    checkDelivery(plate, game) {
        // Exact match
        for (let i = 0; i < this.orders.length; i++) {
            if (checkRecipeMatch(plate.items, this.orders[i].recipe.ingredients)) {
                const points = this.orders[i].recipe.score;
                this.completeOrder(i, game);
                return { success: true, points: points, msg: '✅ 上菜成功！' };
            }
        }

        // Partial match check (if they are building a correct dish but haven't finished)
        for (let i = 0; i < this.orders.length; i++) {
            let isPartial = true;
            for (let item of plate.items) {
                const found = this.orders[i].recipe.ingredients.find(req => req.type === item.type && req.state === item.state);
                if (!found) { isPartial = false; break; }
            }
            if (isPartial && plate.items.length < this.orders[i].recipe.ingredients.length) {
                return { success: false, points: 0, msg: '❌ 菜还没拼完！', keepPlate: true };
            }
        }
        
        // No match found -> failed delivery, minus points
        game.addScore(-5);
        return { success: false, points: -5, msg: '❌ 错误订单！', keepPlate: false };
    }
}
