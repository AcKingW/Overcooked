class Station {
    constructor(col, row) {
        this.col = col;
        this.row = row;
        this.item = null; // Some stations can hold items
    }

    // Called when a player interacts with this station
    // player.heldItem is what the player is holding
    interact(player, game) {
        // Base interaction: swap items or put/take
        if (this.item && !player.heldItem) {
            // Take item from station
            player.heldItem = this.item;
            this.item = null;
        } else if (!this.item && player.heldItem) {
            // Put item on station
            this.item = player.heldItem;
            player.heldItem = null;
        } else if (this.item && player.heldItem) {
            // Combine logic (e.g. putting ingredient on plate)
            if (this.item.type === ITEM_TYPES.PLATE && player.heldItem.type !== ITEM_TYPES.PLATE) {
                if (this.item.addItem(player.heldItem)) {
                    player.heldItem = null;
                } else {
                    game.addFloatingText(player.x, player.y - 30, '❌ 需要先加工！');
                }
            } else if (player.heldItem.type === ITEM_TYPES.PLATE && this.item.type !== ITEM_TYPES.PLATE) {
                if (player.heldItem.addItem(this.item)) {
                    this.item = null;
                } else {
                    game.addFloatingText(player.x, player.y - 30, '❌ 需要先加工！');
                }
            } else {
                game.addFloatingText(player.x, player.y - 30, '❌ 需要盘子！');
            }
        }
    }

    update(dt) {
        // Default: nothing
    }

    draw(ctx, tileSize) {
        const x = this.col * tileSize;
        const y = this.row * tileSize;
        ctx.fillStyle = '#95a5a6'; // Default grey counter
        ctx.fillRect(x, y, tileSize, tileSize);
        ctx.strokeStyle = '#7f8c8d';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, tileSize, tileSize);

        if (this.item) {
            this.item.draw(ctx, x + tileSize / 2, y + tileSize / 2, tileSize * 0.6);
        }
    }
}

class CrateStation extends Station {
    constructor(col, row, itemType) {
        super(col, row);
        this.itemType = itemType;
    }

    interact(player, game) {
        if (!player.heldItem) {
            player.heldItem = new Item(this.itemType, ITEM_STATES.RAW);
        }
    }

    draw(ctx, tileSize) {
        const x = this.col * tileSize;
        const y = this.row * tileSize;
        ctx.fillStyle = '#d35400'; // Wooden crate color
        ctx.fillRect(x, y, tileSize, tileSize);
        
        // Draw icon on crate
        let icon = new Item(this.itemType, ITEM_STATES.RAW);
        icon.draw(ctx, x + tileSize / 2, y + tileSize / 2, tileSize * 0.5);
    }
}

class ChoppingBoard extends Station {
    constructor(col, row) {
        super(col, row);
        this.progress = 0;
        this.maxProgress = 2.0; // Seconds to chop
    }

    interact(player, game) {
        if (!this.item && player.heldItem) {
            if (player.heldItem.type === ITEM_TYPES.PLATE) {
                game.addFloatingText(player.x, player.y - 30, '❌ 盘子不能放这！');
                return;
            }
            if (player.heldItem.state !== ITEM_STATES.RAW) {
                game.addFloatingText(player.x, player.y - 30, '❌ 这个不需要切！');
                return;
            }
        }
        super.interact(player, game);
    }

    // Called while action button is HELD DOWN by player next to this station
    interactHold(player, dt) {
        if (this.item && this.item.state === ITEM_STATES.RAW && this.item.type !== ITEM_TYPES.PLATE) {
            this.progress += dt;
            if (this.progress >= this.maxProgress) {
                this.item.state = ITEM_STATES.CHOPPED;
                this.progress = 0;
            }
        }
    }

    draw(ctx, tileSize) {
        super.draw(ctx, tileSize);
        const x = this.col * tileSize;
        const y = this.row * tileSize;

        // Draw chopping board graphic
        ctx.fillStyle = '#f39c12';
        ctx.fillRect(x + tileSize * 0.1, y + tileSize * 0.1, tileSize * 0.8, tileSize * 0.8);
        
        // Draw Knife icon as visual cue
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🔪', x + tileSize / 2, y + tileSize / 2 - 15);

        if (this.item && this.item.state === ITEM_STATES.RAW) {
            // Draw progress bar
            if (this.progress > 0) {
                ctx.fillStyle = 'rgba(0,0,0,0.5)';
                ctx.fillRect(x, y - 10, tileSize, 8);
                ctx.fillStyle = '#2ecc71';
                ctx.fillRect(x, y - 10, tileSize * (this.progress / this.maxProgress), 8);
            }
        }
        
        if (this.item) {
            this.item.draw(ctx, x + tileSize / 2, y + tileSize / 2, tileSize * 0.6);
        }
    }
}

class Stove extends Station {
    constructor(col, row) {
        super(col, row);
        this.progress = 0;
        this.cookTime = 4.0;
        this.burnTime = 8.0;
    }

    interact(player, game) {
        // Prevent placing invalid items on the stove
        if (!this.item && player.heldItem) {
            if (player.heldItem.type === ITEM_TYPES.PLATE) {
                game.addFloatingText(player.x, player.y - 30, '❌ 盘子不能放这！');
                return;
            }
            if (player.heldItem.type !== ITEM_TYPES.MEAT) {
                game.addFloatingText(player.x, player.y - 30, '❌ 只能烤肉！');
                return;
            }
            if (player.heldItem.state === ITEM_STATES.RAW) {
                game.addFloatingText(player.x, player.y - 30, '❌ 必须先在案板切碎！');
                return;
            }
        }

        super.interact(player, game);
        // Reset progress if we place a new item
        if (this.item && this.item.state === ITEM_STATES.CHOPPED) {
            this.progress = 0;
        }
    }

    update(dt) {
        if (this.item && (this.item.state === ITEM_STATES.CHOPPED || this.item.state === ITEM_STATES.COOKED)) {
            // Only meat can be cooked for now
            if (this.item.type === ITEM_TYPES.MEAT) {
                this.progress += dt;
                
                if (this.item.state === ITEM_STATES.CHOPPED && this.progress >= this.cookTime) {
                    this.item.state = ITEM_STATES.COOKED;
                } else if (this.item.state === ITEM_STATES.COOKED && this.progress >= this.burnTime) {
                    this.item.state = ITEM_STATES.BURNED;
                }
            }
        } else {
            this.progress = 0;
        }
    }

    draw(ctx, tileSize) {
        super.draw(ctx, tileSize);
        const x = this.col * tileSize;
        const y = this.row * tileSize;

        // Draw stove burner
        ctx.fillStyle = '#34495e';
        ctx.beginPath();
        ctx.arc(x + tileSize / 2, y + tileSize / 2, tileSize * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e74c3c';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Draw fire icon as visual cue
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🔥', x + tileSize / 2, y + tileSize / 2 - 15);

        if (this.item && this.item.type === ITEM_TYPES.MEAT) {
            if (this.progress > 0) {
                ctx.fillStyle = 'rgba(0,0,0,0.5)';
                ctx.fillRect(x, y - 10, tileSize, 8);
                
                let percent = 0;
                if (this.item.state === ITEM_STATES.CHOPPED) {
                    percent = this.progress / this.cookTime;
                    ctx.fillStyle = '#f1c40f'; // Cooking (Yellow)
                } else if (this.item.state === ITEM_STATES.COOKED) {
                    percent = (this.progress - this.cookTime) / (this.burnTime - this.cookTime);
                    ctx.fillStyle = '#e74c3c'; // Burning (Red)
                }
                ctx.fillRect(x, y - 10, tileSize * Math.min(percent, 1), 8);
            }
        }

        if (this.item) {
            this.item.draw(ctx, x + tileSize / 2, y + tileSize / 2, tileSize * 0.6);
        }
    }
}

class PlateStation extends Station {
    interact(player, game) {
        if (!player.heldItem) {
            player.heldItem = new Plate();
        }
    }

    draw(ctx, tileSize) {
        super.draw(ctx, tileSize);
        const x = this.col * tileSize;
        const y = this.row * tileSize;
        let plate = new Plate();
        plate.draw(ctx, x + tileSize/2, y + tileSize/2, tileSize * 0.7);
    }
}

class DeliveryWindow extends Station {
    interact(player, game) {
        if (player.heldItem) {
            if (player.heldItem.type !== ITEM_TYPES.PLATE) {
                game.addFloatingText(player.x, player.y - 30, '❌ 必须用盘子装配！');
                return;
            }
            if (player.heldItem.items.length === 0) {
                game.addFloatingText(player.x, player.y - 30, '❌ 空盘子不能上菜！');
                return;
            }

            const result = game.submitOrder(player.heldItem);
            
            if (result.success) {
                game.addFloatingText(player.x, player.y - 30, `${result.msg} +${result.points}`, '#2ecc71');
                player.heldItem = null;
            } else {
                if (result.keepPlate) {
                    game.addFloatingText(player.x, player.y - 30, result.msg, '#f39c12');
                    // Player keeps the plate, do not set player.heldItem = null
                } else {
                    game.addFloatingText(player.x, player.y - 30, `${result.msg} ${result.points}分`, '#e74c3c');
                    player.heldItem = null; // Destroy the bad plate
                }
            }
        }
    }

    draw(ctx, tileSize) {
        const x = this.col * tileSize;
        const y = this.row * tileSize;
        ctx.fillStyle = '#3498db'; // Blue delivery window
        ctx.fillRect(x, y, tileSize, tileSize);
        ctx.fillStyle = '#fff';
        ctx.font = '20px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('OUT', x + tileSize/2, y + tileSize/2);
    }
}

class TrashCan extends Station {
    interact(player, game) {
        if (player.heldItem) {
            player.heldItem = null; // Destroy item
        }
    }

    draw(ctx, tileSize) {
        const x = this.col * tileSize;
        const y = this.row * tileSize;
        ctx.fillStyle = '#7f8c8d';
        ctx.fillRect(x, y, tileSize, tileSize);
        
        ctx.fillStyle = '#2c3e50';
        ctx.fillRect(x + tileSize * 0.2, y + tileSize * 0.2, tileSize * 0.6, tileSize * 0.6);
        
        ctx.fillStyle = '#fff';
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🗑️', x + tileSize/2, y + tileSize/2);
    }
}
