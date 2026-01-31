// Naval Combat - Two Player Game
// Player 1: WASD + Left Shift to fire
// Player 2: Arrow Keys + Space to fire
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 3 + 1;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.life = 30 + Math.random() * 20;
        this.maxLife = this.life;
        this.color = color;
        this.size = Math.random() * 4 + 2;
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vx *= 0.98;
        this.vy *= 0.98;
        this.life--;
        return this.life > 0;
    }
    draw(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.fillStyle = this.color;
        ctx.globalAlpha = alpha;
        ctx.fillRect(Math.floor(this.x - this.size / 2), Math.floor(this.y - this.size / 2), Math.floor(this.size), Math.floor(this.size));
        ctx.globalAlpha = 1;
    }
}
class Projectile {
    constructor(x, y, angle, owner, damage) {
        this.x = x;
        this.y = y;
        const speed = 4.5;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.owner = owner;
        this.damage = damage;
        this.life = 150;
    }
    update(canvasWidth, canvasHeight) {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
        return this.life > 0 && this.x > -20 && this.x < canvasWidth + 20 && this.y > -20 && this.y < canvasHeight + 20;
    }
    draw(ctx) {
        const x = Math.floor(this.x);
        const y = Math.floor(this.y);
        // Outer glow
        ctx.fillStyle = this.owner === 1 ? '#ff6600' : '#0066ff';
        ctx.fillRect(x - 8, y - 8, 16, 16);
        // Cannonball body
        ctx.fillStyle = this.owner === 1 ? '#ffaa00' : '#44aaff';
        ctx.fillRect(x - 6, y - 6, 12, 12);
        // Hot core / highlight
        ctx.fillStyle = this.owner === 1 ? '#ffff66' : '#aaddff';
        ctx.fillRect(x - 4, y - 4, 8, 8);
        // Bright center
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 2, y - 2, 4, 4);
    }
}
class PowerUp {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.life = 600; // 10 seconds at 60fps
        this.bobOffset = Math.random() * Math.PI * 2;
    }
    update() {
        this.life--;
        this.bobOffset += 0.1;
        return this.life > 0;
    }
    draw(ctx) {
        const bobY = Math.sin(this.bobOffset) * 3;
        const y = Math.floor(this.y + bobY);
        const x = Math.floor(this.x);
        // Draw crate base
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(x - 12, y - 12, 24, 24);
        ctx.fillStyle = '#A0522D';
        ctx.fillRect(x - 10, y - 10, 20, 20);
        // Draw icon based on type
        switch (this.type) {
            case 'health':
                // Red cross
                ctx.fillStyle = '#ff4444';
                ctx.fillRect(x - 2, y - 8, 4, 16);
                ctx.fillRect(x - 8, y - 2, 16, 4);
                break;
            case 'speed':
                // Lightning bolt (yellow)
                ctx.fillStyle = '#ffff00';
                ctx.fillRect(x - 2, y - 6, 6, 4);
                ctx.fillRect(x - 4, y - 2, 6, 4);
                ctx.fillRect(x - 2, y + 2, 6, 4);
                break;
            case 'damage':
                // Explosion (orange)
                ctx.fillStyle = '#ff8800';
                ctx.fillRect(x - 4, y - 4, 8, 8);
                ctx.fillStyle = '#ffaa00';
                ctx.fillRect(x - 2, y - 6, 4, 4);
                ctx.fillRect(x - 2, y + 2, 4, 4);
                ctx.fillRect(x - 6, y - 2, 4, 4);
                ctx.fillRect(x + 2, y - 2, 4, 4);
                break;
            case 'multishot':
                // Triple dots (purple)
                ctx.fillStyle = '#aa44ff';
                ctx.fillRect(x - 6, y - 2, 4, 4);
                ctx.fillRect(x - 2, y - 2, 4, 4);
                ctx.fillRect(x + 2, y - 2, 4, 4);
                break;
        }
        // Blinking effect when about to expire
        if (this.life < 120 && Math.floor(this.life / 10) % 2 === 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.fillRect(x - 12, y - 12, 24, 24);
        }
    }
}
class Debris {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.size = type === 'rock' ? 30 + Math.random() * 20 : type === 'wreckage' ? 35 + Math.random() * 15 : 20;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 0.01;
    }
    update() {
        this.rotation += this.rotationSpeed;
    }
    getCollisionRadius() {
        return this.size * 0.4;
    }
    draw(ctx) {
        ctx.save();
        ctx.translate(Math.floor(this.x), Math.floor(this.y));
        ctx.rotate(this.rotation);
        const s = Math.floor(this.size);
        switch (this.type) {
            case 'rock':
                // Dark rocky debris
                ctx.fillStyle = '#4a4a4a';
                ctx.fillRect(-s / 2, -s / 2, s, s);
                ctx.fillStyle = '#3a3a3a';
                ctx.fillRect(-s / 2 + 4, -s / 2 + 4, s - 8, s - 8);
                // Jagged edges
                ctx.fillStyle = '#5a5a5a';
                ctx.fillRect(-s / 2 - 4, -s / 4, 8, s / 2);
                ctx.fillRect(s / 2 - 4, -s / 3, 8, s / 2);
                ctx.fillRect(-s / 4, -s / 2 - 4, s / 2, 8);
                ctx.fillRect(-s / 3, s / 2 - 4, s / 2, 8);
                // Highlight
                ctx.fillStyle = '#6a6a6a';
                ctx.fillRect(-s / 4, -s / 4, s / 3, s / 3);
                break;
            case 'wreckage':
                // Broken ship pieces
                ctx.fillStyle = '#5c4033';
                ctx.fillRect(-s / 2, -s / 4, s, s / 2);
                ctx.fillStyle = '#4a3528';
                ctx.fillRect(-s / 2 + 4, -s / 4 + 4, s - 8, s / 2 - 8);
                // Broken mast
                ctx.fillStyle = '#3d2817';
                ctx.fillRect(-4, -s / 2, 8, s);
                // Torn sail
                ctx.fillStyle = '#d4c4a8';
                ctx.fillRect(4, -s / 2 + 4, s / 3, s / 2);
                ctx.fillStyle = '#c4b498';
                ctx.fillRect(4 + s / 6, -s / 2 + 8, s / 6, s / 3);
                break;
            case 'barrel':
                // Floating barrel
                ctx.fillStyle = '#6b4423';
                ctx.fillRect(-s / 2, -s / 2, s, s);
                ctx.fillStyle = '#5a3a1d';
                ctx.fillRect(-s / 2 + 3, -s / 2 + 3, s - 6, s - 6);
                // Metal bands
                ctx.fillStyle = '#3a3a3a';
                ctx.fillRect(-s / 2 - 2, -s / 4, s + 4, 4);
                ctx.fillRect(-s / 2 - 2, s / 4 - 4, s + 4, 4);
                break;
        }
        ctx.restore();
    }
}
// Enemy projectile class
class EnemyProjectile {
    constructor(x, y, angle, speed, damage, color = '#ff0000', size = 6) {
        this.x = x;
        this.y = y;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.damage = damage;
        this.life = 180;
        this.color = color;
        this.size = size;
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
        return this.life > 0 && this.x > -50 && this.x < 1250 && this.y > -50 && this.y < 850;
    }
    draw(ctx) {
        const x = Math.floor(this.x);
        const y = Math.floor(this.y);
        ctx.fillStyle = this.color;
        ctx.fillRect(x - this.size / 2, y - this.size / 2, this.size, this.size);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - this.size / 4, y - this.size / 4, this.size / 2, this.size / 2);
    }
}
// Base enemy class
class Enemy {
    constructor(x, y, type, healthMultiplier = 1) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.type = type;
        this.angle = 0;
        this.dead = false;
        this.fireTimer = 0;
        this.scoreValue = 100;
        // Set stats based on type
        switch (type) {
            case 'rusher':
                this.health = Math.floor(20 * healthMultiplier);
                this.maxHealth = this.health;
                this.damage = 15;
                this.speed = 2.5;
                this.scoreValue = 50;
                break;
            case 'shooter':
                this.health = Math.floor(40 * healthMultiplier);
                this.maxHealth = this.health;
                this.damage = 10;
                this.speed = 1.2;
                this.scoreValue = 100;
                break;
            case 'mine':
                this.health = Math.floor(10 * healthMultiplier);
                this.maxHealth = this.health;
                this.damage = 40;
                this.speed = 0.3;
                this.scoreValue = 25;
                break;
            case 'torpedo':
                this.health = Math.floor(30 * healthMultiplier);
                this.maxHealth = this.health;
                this.damage = 8;
                this.speed = 1.5;
                this.scoreValue = 150;
                break;
            case 'spiral':
                this.health = Math.floor(50 * healthMultiplier);
                this.maxHealth = this.health;
                this.damage = 5;
                this.speed = 1.0;
                this.scoreValue = 200;
                break;
            case 'bomber':
                this.health = Math.floor(60 * healthMultiplier);
                this.maxHealth = this.health;
                this.damage = 12;
                this.speed = 0.8;
                this.scoreValue = 250;
                break;
            default:
                this.health = Math.floor(30 * healthMultiplier);
                this.maxHealth = this.health;
                this.damage = 10;
                this.speed = 1;
        }
    }
    update(players, canvasWidth, canvasHeight) {
        if (this.dead)
            return [];
        const projectiles = [];
        // Find closest alive player
        let target = null;
        let minDist = Infinity;
        for (const p of players) {
            if (!p.dead) {
                const d = Math.sqrt((p.x - this.x) ** 2 + (p.y - this.y) ** 2);
                if (d < minDist) {
                    minDist = d;
                    target = p;
                }
            }
        }
        if (!target)
            return projectiles;
        // Angle to target
        const targetAngle = Math.atan2(target.y - this.y, target.x - this.x);
        // Behavior based on type
        switch (this.type) {
            case 'rusher':
                // Rush directly at player
                this.angle = targetAngle;
                this.vx += Math.cos(this.angle) * 0.15;
                this.vy += Math.sin(this.angle) * 0.15;
                break;
            case 'shooter':
                // Keep distance and shoot
                if (minDist > 250) {
                    this.vx += Math.cos(targetAngle) * 0.05;
                    this.vy += Math.sin(targetAngle) * 0.05;
                }
                else if (minDist < 150) {
                    this.vx -= Math.cos(targetAngle) * 0.05;
                    this.vy -= Math.sin(targetAngle) * 0.05;
                }
                this.angle = targetAngle;
                this.fireTimer--;
                if (this.fireTimer <= 0) {
                    projectiles.push(new EnemyProjectile(this.x, this.y, targetAngle, 4, this.damage, '#ff4444'));
                    this.fireTimer = 90;
                }
                break;
            case 'mine':
                // Float slowly toward player
                this.vx += Math.cos(targetAngle) * 0.02;
                this.vy += Math.sin(targetAngle) * 0.02;
                this.angle += 0.05; // Spin
                break;
            case 'torpedo':
                // Strafe and fire torpedoes
                const strafeAngle = targetAngle + Math.PI / 2;
                this.vx += Math.cos(strafeAngle) * 0.03 * Math.sin(Date.now() / 500);
                this.vy += Math.sin(strafeAngle) * 0.03 * Math.sin(Date.now() / 500);
                if (minDist > 200) {
                    this.vx += Math.cos(targetAngle) * 0.04;
                    this.vy += Math.sin(targetAngle) * 0.04;
                }
                this.angle = targetAngle;
                this.fireTimer--;
                if (this.fireTimer <= 0) {
                    // Fire spread of 3 torpedoes
                    for (let i = -1; i <= 1; i++) {
                        projectiles.push(new EnemyProjectile(this.x, this.y, targetAngle + i * 0.3, 3.5, this.damage, '#44ff44', 8));
                    }
                    this.fireTimer = 120;
                }
                break;
            case 'spiral':
                // Spiral pattern while shooting
                const spiralTime = Date.now() / 300;
                const spiralRadius = 100 + Math.sin(spiralTime) * 50;
                const desiredX = target.x + Math.cos(spiralTime) * spiralRadius;
                const desiredY = target.y + Math.sin(spiralTime) * spiralRadius;
                this.vx += (desiredX - this.x) * 0.005;
                this.vy += (desiredY - this.y) * 0.005;
                this.angle = spiralTime;
                this.fireTimer--;
                if (this.fireTimer <= 0) {
                    // Fire in 8 directions
                    for (let i = 0; i < 8; i++) {
                        const angle = (i / 8) * Math.PI * 2 + spiralTime;
                        projectiles.push(new EnemyProjectile(this.x, this.y, angle, 2.5, this.damage, '#ff44ff', 5));
                    }
                    this.fireTimer = 60;
                }
                break;
            case 'bomber':
                // Fly overhead and drop bombs
                this.vy = Math.sin(Date.now() / 1000) * 0.5;
                if (this.x > canvasWidth + 50) {
                    this.x = -50;
                }
                this.vx = this.speed;
                this.angle = 0;
                this.fireTimer--;
                if (this.fireTimer <= 0 && Math.abs(this.x - target.x) < 100) {
                    // Drop bomb (slow falling projectile)
                    projectiles.push(new EnemyProjectile(this.x, this.y, Math.PI / 2, 1.5, this.damage * 2, '#ffaa00', 12));
                    this.fireTimer = 45;
                }
                break;
        }
        // Apply velocity limits
        const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        if (speed > this.speed) {
            this.vx = (this.vx / speed) * this.speed;
            this.vy = (this.vy / speed) * this.speed;
        }
        // Apply drag
        this.vx *= 0.98;
        this.vy *= 0.98;
        // Update position
        this.x += this.vx;
        this.y += this.vy;
        // Wrap around screen edges (except bomber which has special handling)
        if (this.type !== 'bomber') {
            if (this.x < -30)
                this.x = canvasWidth + 30;
            if (this.x > canvasWidth + 30)
                this.x = -30;
            if (this.y < -30)
                this.y = canvasHeight + 30;
            if (this.y > canvasHeight + 30)
                this.y = -30;
        }
        return projectiles;
    }
    takeDamage(amount) {
        this.health -= amount;
        if (this.health <= 0) {
            this.health = 0;
            this.dead = true;
        }
    }
    draw(ctx) {
        if (this.dead)
            return;
        ctx.save();
        ctx.translate(Math.floor(this.x), Math.floor(this.y));
        ctx.rotate(this.angle);
        switch (this.type) {
            case 'rusher':
                // Small fast triangular ship
                ctx.fillStyle = '#ff6644';
                ctx.beginPath();
                ctx.moveTo(15, 0);
                ctx.lineTo(-10, -10);
                ctx.lineTo(-10, 10);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#ffaa88';
                ctx.fillRect(-5, -5, 10, 10);
                break;
            case 'shooter':
                // Medium gunboat
                ctx.fillStyle = '#884422';
                ctx.fillRect(-18, -12, 36, 24);
                ctx.fillStyle = '#aa6644';
                ctx.fillRect(-14, -8, 28, 16);
                // Cannons
                ctx.fillStyle = '#333333';
                ctx.fillRect(10, -14, 8, 6);
                ctx.fillRect(10, 8, 8, 6);
                break;
            case 'mine':
                // Spiky mine
                ctx.fillStyle = '#444444';
                ctx.beginPath();
                ctx.arc(0, 0, 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#ff0000';
                ctx.beginPath();
                ctx.arc(0, 0, 6, 0, Math.PI * 2);
                ctx.fill();
                // Spikes
                ctx.fillStyle = '#666666';
                for (let i = 0; i < 8; i++) {
                    const a = (i / 8) * Math.PI * 2;
                    ctx.fillRect(Math.cos(a) * 10 - 3, Math.sin(a) * 10 - 3, 6, 6);
                }
                break;
            case 'torpedo':
                // Sleek torpedo boat
                ctx.fillStyle = '#226644';
                ctx.fillRect(-20, -8, 40, 16);
                ctx.fillStyle = '#44aa66';
                ctx.fillRect(-16, -5, 32, 10);
                // Torpedo tubes
                ctx.fillStyle = '#115533';
                ctx.fillRect(12, -10, 8, 4);
                ctx.fillRect(12, 6, 8, 4);
                ctx.fillRect(12, -2, 8, 4);
                break;
            case 'spiral':
                // Weird spiral ship
                ctx.fillStyle = '#8844aa';
                ctx.beginPath();
                ctx.arc(0, 0, 18, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#aa66cc';
                ctx.beginPath();
                ctx.arc(0, 0, 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#cc88ee';
                ctx.beginPath();
                ctx.arc(0, 0, 6, 0, Math.PI * 2);
                ctx.fill();
                // Orbiting dots
                for (let i = 0; i < 4; i++) {
                    const orbitAngle = Date.now() / 200 + (i / 4) * Math.PI * 2;
                    ctx.fillStyle = '#ff44ff';
                    ctx.fillRect(Math.cos(orbitAngle) * 22 - 3, Math.sin(orbitAngle) * 22 - 3, 6, 6);
                }
                break;
            case 'bomber':
                // Flying bomber
                ctx.fillStyle = '#666688';
                ctx.fillRect(-25, -10, 50, 20);
                ctx.fillStyle = '#8888aa';
                ctx.fillRect(-20, -6, 40, 12);
                // Wings
                ctx.fillStyle = '#555577';
                ctx.fillRect(-15, -20, 10, 40);
                ctx.fillRect(5, -20, 10, 40);
                // Bomb bay
                ctx.fillStyle = '#333344';
                ctx.fillRect(-8, 2, 16, 8);
                break;
        }
        ctx.restore();
        // Health bar for non-mine enemies
        if (this.type !== 'mine' && this.health < this.maxHealth) {
            const barWidth = 30;
            const barHeight = 4;
            const x = Math.floor(this.x - barWidth / 2);
            const y = Math.floor(this.y - 25);
            ctx.fillStyle = '#330000';
            ctx.fillRect(x, y, barWidth, barHeight);
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(x, y, barWidth * (this.health / this.maxHealth), barHeight);
        }
    }
}
// BOSS CLASS - THE KRAKEN'S REVENGE
class Boss {
    constructor(canvasWidth) {
        this.x = canvasWidth / 2;
        this.y = -100;
        this.health = 2000;
        this.maxHealth = 2000;
        this.phase = 0; // 0=entry, 1-3=combat phases
        this.phaseTimer = 0;
        this.angle = 0;
        this.dead = false;
        this.spawnTimer = 0;
        this.attackTimer = 0;
        this.attackPattern = 0;
        this.tentacleAngles = [0, 0, 0, 0, 0, 0];
        this.invulnerable = true;
        this.invulnerableTimer = 120;
        this.shakeAmount = 0;
        this.eyeGlow = 0;
    }
    update(players, canvasWidth, canvasHeight) {
        const result = { projectiles: [], enemies: [] };
        if (this.dead)
            return result;
        // Update effects
        this.shakeAmount *= 0.9;
        this.eyeGlow = 0.5 + Math.sin(Date.now() / 200) * 0.5;
        // Invulnerability
        if (this.invulnerable) {
            this.invulnerableTimer--;
            if (this.invulnerableTimer <= 0) {
                this.invulnerable = false;
            }
        }
        // Animate tentacles
        for (let i = 0; i < this.tentacleAngles.length; i++) {
            this.tentacleAngles[i] = Math.sin(Date.now() / 300 + i) * 0.3;
        }
        // Phase behavior
        switch (this.phase) {
            case 0: // Entry phase
                this.y += 1;
                if (this.y >= 120) {
                    this.y = 120;
                    this.phase = 1;
                    this.invulnerable = false;
                    soundManager.playExplosion();
                }
                break;
            case 1: // Phase 1 - Basic attacks (100-66% health)
                this.phaseTimer++;
                this.attackTimer--;
                // Slow side-to-side movement
                this.x = canvasWidth / 2 + Math.sin(this.phaseTimer / 100) * 200;
                // Attack patterns
                if (this.attackTimer <= 0) {
                    this.attackPattern = (this.attackPattern + 1) % 3;
                    switch (this.attackPattern) {
                        case 0: // Spread shot
                            for (let i = -3; i <= 3; i++) {
                                result.projectiles.push(new EnemyProjectile(this.x, this.y + 60, Math.PI / 2 + i * 0.2, 3, 12, '#ff4444', 10));
                            }
                            this.attackTimer = 60;
                            break;
                        case 1: // Aimed shots at both players
                            for (const p of players) {
                                if (!p.dead) {
                                    const angle = Math.atan2(p.y - this.y, p.x - this.x);
                                    result.projectiles.push(new EnemyProjectile(this.x, this.y + 60, angle, 4, 15, '#ff8844', 12));
                                }
                            }
                            this.attackTimer = 45;
                            break;
                        case 2: // Spawn rushers
                            this.spawnTimer = 0;
                            this.attackTimer = 90;
                            break;
                    }
                }
                // Spawn enemies periodically
                this.spawnTimer--;
                if (this.spawnTimer <= 0) {
                    const side = Math.random() < 0.5 ? -30 : canvasWidth + 30;
                    result.enemies.push(new Enemy(side, 100 + Math.random() * 300, 'rusher'));
                    this.spawnTimer = 180;
                }
                // Check phase transition
                if (this.health < this.maxHealth * 0.66) {
                    this.phase = 2;
                    this.invulnerable = true;
                    this.invulnerableTimer = 60;
                    this.shakeAmount = 20;
                    soundManager.playExplosion();
                }
                break;
            case 2: // Phase 2 - More aggressive (66-33% health)
                this.phaseTimer++;
                this.attackTimer--;
                // Faster movement
                this.x = canvasWidth / 2 + Math.sin(this.phaseTimer / 60) * 300;
                this.y = 120 + Math.sin(this.phaseTimer / 80) * 40;
                if (this.attackTimer <= 0) {
                    this.attackPattern = (this.attackPattern + 1) % 4;
                    switch (this.attackPattern) {
                        case 0: // Spiral attack
                            for (let i = 0; i < 12; i++) {
                                const angle = (i / 12) * Math.PI * 2 + this.phaseTimer / 10;
                                result.projectiles.push(new EnemyProjectile(this.x, this.y + 40, angle, 2.5, 10, '#ff44ff', 8));
                            }
                            this.attackTimer = 30;
                            break;
                        case 1: // Tentacle slam (big projectiles)
                            for (let i = -2; i <= 2; i++) {
                                result.projectiles.push(new EnemyProjectile(this.x + i * 60, this.y + 80, Math.PI / 2, 5, 20, '#44ffff', 16));
                            }
                            this.attackTimer = 50;
                            break;
                        case 2: // Spawn shooters
                            const side = Math.random() < 0.5 ? -30 : canvasWidth + 30;
                            result.enemies.push(new Enemy(side, 150 + Math.random() * 200, 'shooter'));
                            this.attackTimer = 40;
                            break;
                        case 3: // Spawn mines
                            for (let i = 0; i < 3; i++) {
                                result.enemies.push(new Enemy(100 + Math.random() * (canvasWidth - 200), canvasHeight + 30, 'mine'));
                            }
                            this.attackTimer = 90;
                            break;
                    }
                }
                // More frequent enemy spawns
                this.spawnTimer--;
                if (this.spawnTimer <= 0) {
                    const enemyTypes = ['rusher', 'rusher', 'shooter', 'torpedo'];
                    const type = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
                    const side = Math.random() < 0.5 ? -30 : canvasWidth + 30;
                    result.enemies.push(new Enemy(side, 100 + Math.random() * 400, type));
                    this.spawnTimer = 120;
                }
                if (this.health < this.maxHealth * 0.33) {
                    this.phase = 3;
                    this.invulnerable = true;
                    this.invulnerableTimer = 90;
                    this.shakeAmount = 30;
                    soundManager.playExplosion();
                }
                break;
            case 3: // Phase 3 - RAGE MODE (33-0% health)
                this.phaseTimer++;
                this.attackTimer--;
                // Erratic movement
                this.x = canvasWidth / 2 + Math.sin(this.phaseTimer / 40) * 350 + Math.sin(this.phaseTimer / 17) * 50;
                this.y = 100 + Math.sin(this.phaseTimer / 50) * 60;
                // Constant aggression
                if (this.attackTimer <= 0) {
                    this.attackPattern = (this.attackPattern + 1) % 5;
                    switch (this.attackPattern) {
                        case 0: // Bullet hell spiral
                            for (let i = 0; i < 16; i++) {
                                const angle = (i / 16) * Math.PI * 2 + this.phaseTimer / 5;
                                result.projectiles.push(new EnemyProjectile(this.x, this.y + 40, angle, 3, 8, '#ff0000', 6));
                            }
                            this.attackTimer = 15;
                            break;
                        case 1: // Laser beam (line of projectiles)
                            for (const p of players) {
                                if (!p.dead) {
                                    const angle = Math.atan2(p.y - this.y, p.x - this.x);
                                    for (let j = 0; j < 5; j++) {
                                        setTimeout(() => {
                                            if (!this.dead) {
                                                result.projectiles.push(new EnemyProjectile(this.x, this.y + 60, angle, 6, 10, '#ffff00', 10));
                                            }
                                        }, j * 50);
                                    }
                                }
                            }
                            this.attackTimer = 40;
                            break;
                        case 2: // Spawn spiral enemies
                            result.enemies.push(new Enemy(canvasWidth / 2, canvasHeight + 30, 'spiral'));
                            this.attackTimer = 60;
                            break;
                        case 3: // Spawn bombers
                            result.enemies.push(new Enemy(-50, 80, 'bomber'));
                            this.attackTimer = 80;
                            break;
                        case 4: // MEGA ATTACK - walls of projectiles
                            for (let i = 0; i < 20; i++) {
                                result.projectiles.push(new EnemyProjectile(50 + i * 55, -20, Math.PI / 2, 2.5, 15, '#ff4400', 14));
                            }
                            this.attackTimer = 50;
                            break;
                    }
                }
                // Constant spawning
                this.spawnTimer--;
                if (this.spawnTimer <= 0) {
                    const types = ['rusher', 'rusher', 'shooter', 'torpedo', 'mine', 'spiral'];
                    const type = types[Math.floor(Math.random() * types.length)];
                    const side = Math.random() < 0.5 ? -30 : canvasWidth + 30;
                    const y = type === 'bomber' ? 80 : 100 + Math.random() * 400;
                    result.enemies.push(new Enemy(side, y, type));
                    this.spawnTimer = 80;
                }
                break;
        }
        return result;
    }
    takeDamage(amount) {
        if (this.invulnerable)
            return;
        this.health -= amount;
        this.shakeAmount = Math.min(this.shakeAmount + 2, 10);
        if (this.health <= 0) {
            this.health = 0;
            this.dead = true;
        }
    }
    draw(ctx) {
        if (this.dead)
            return;
        const shakeX = (Math.random() - 0.5) * this.shakeAmount;
        const shakeY = (Math.random() - 0.5) * this.shakeAmount;
        ctx.save();
        ctx.translate(Math.floor(this.x + shakeX), Math.floor(this.y + shakeY));
        // Phase colors
        let mainColor = '#2a4a3a';
        let accentColor = '#3a6a4a';
        let eyeColor = `rgba(255, ${Math.floor(100 - this.phase * 30)}, 0, ${this.eyeGlow})`;
        if (this.phase >= 2) {
            mainColor = '#3a3a4a';
            accentColor = '#4a4a6a';
        }
        if (this.phase >= 3) {
            mainColor = '#4a2a2a';
            accentColor = '#6a3a3a';
            eyeColor = `rgba(255, 0, 0, ${this.eyeGlow})`;
        }
        // Tentacles (back layer)
        ctx.fillStyle = mainColor;
        for (let i = 0; i < 6; i++) {
            const baseAngle = ((i - 2.5) / 6) * Math.PI * 0.6 + Math.PI / 2;
            const tentacleAngle = baseAngle + this.tentacleAngles[i];
            ctx.save();
            ctx.rotate(tentacleAngle - Math.PI / 2);
            // Tentacle segments
            for (let j = 0; j < 4; j++) {
                const segY = 60 + j * 25;
                const segWidth = 20 - j * 3;
                const wobble = Math.sin(Date.now() / 200 + i + j) * (j * 2);
                ctx.fillRect(-segWidth / 2 + wobble, segY, segWidth, 28);
            }
            ctx.restore();
        }
        // Main body (kraken head)
        ctx.fillStyle = mainColor;
        ctx.beginPath();
        ctx.ellipse(0, 0, 80, 60, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.ellipse(0, -10, 60, 40, 0, 0, Math.PI * 2);
        ctx.fill();
        // Beak
        ctx.fillStyle = '#1a1a1a';
        ctx.beginPath();
        ctx.moveTo(-15, 40);
        ctx.lineTo(0, 70);
        ctx.lineTo(15, 40);
        ctx.closePath();
        ctx.fill();
        // Eyes
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.ellipse(-35, -5, 18, 22, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(35, -5, 18, 22, 0.2, 0, Math.PI * 2);
        ctx.fill();
        // Glowing pupils
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.ellipse(-35, -5, 10, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(35, -5, 10, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        // Eye highlights
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-40, -15, 4, 4);
        ctx.fillRect(30, -15, 4, 4);
        // Crown/head ridges
        ctx.fillStyle = accentColor;
        for (let i = -2; i <= 2; i++) {
            ctx.fillRect(i * 20 - 8, -55 - Math.abs(i) * 5, 16, 20);
        }
        // Invulnerability shield effect
        if (this.invulnerable) {
            ctx.strokeStyle = `rgba(100, 200, 255, ${0.5 + Math.sin(Date.now() / 100) * 0.3})`;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(0, 0, 100, 80, 0, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
        // Health bar at top of screen
        this.drawHealthBar(ctx);
    }
    drawHealthBar(ctx) {
        const barWidth = 600;
        const barHeight = 25;
        const x = (1200 - barWidth) / 2; // Centered on 1200px canvas
        const y = 15;
        // Background
        ctx.fillStyle = '#000000';
        ctx.fillRect(x - 3, y - 3, barWidth + 6, barHeight + 6);
        // Health bar background
        ctx.fillStyle = '#330000';
        ctx.fillRect(x, y, barWidth, barHeight);
        // Health fill with gradient based on phase
        const healthPercent = this.health / this.maxHealth;
        let healthColor = '#00ff00';
        if (this.phase >= 2)
            healthColor = '#ffff00';
        if (this.phase >= 3)
            healthColor = '#ff4400';
        ctx.fillStyle = healthColor;
        ctx.fillRect(x, y, barWidth * healthPercent, barHeight);
        // Segmented look
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        for (let i = 1; i < 20; i++) {
            ctx.fillRect(x + (barWidth / 20) * i - 1, y, 2, barHeight);
        }
        // Boss name
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        const phaseName = this.phase === 3 ? 'KRAKEN - RAGE MODE!' : this.phase === 2 ? 'KRAKEN - FURY' : 'THE KRAKEN';
        ctx.fillText(phaseName, x + barWidth / 2, y + 18);
        ctx.textAlign = 'left';
    }
}
class Ship {
    constructor(x, y, playerNum) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.angle = playerNum === 1 ? 0 : Math.PI;
        this.angularVelocity = 0;
        this.health = 100;
        this.maxHealth = 100;
        this.baseMaxSpeed = 1.6;
        this.maxSpeed = this.baseMaxSpeed;
        this.acceleration = 0.03;
        this.drag = 0.985;
        this.rotationAccel = 0.002;
        this.rotationDrag = 0.92;
        this.maxRotationSpeed = 0.025;
        this.playerNum = playerNum;
        this.fireCooldown = 0;
        this.baseDamage = 15;
        this.damage = this.baseDamage;
        this.multishot = false;
        this.speedBoostTime = 0;
        this.damageBoostTime = 0;
        this.multishotTime = 0;
        this.dead = false;
        this.throttle = 0;
        if (playerNum === 1) {
            this.color = '#cc4444';
            this.accentColor = '#ffaaaa';
        }
        else {
            // Yellow/gold color - stands out against blue water
            this.color = '#ccaa22';
            this.accentColor = '#ffdd66';
        }
    }
    update(keys, canvasWidth, canvasHeight) {
        if (this.dead)
            return [];
        const projectiles = [];
        // Update power-up timers
        if (this.speedBoostTime > 0) {
            this.speedBoostTime--;
            this.maxSpeed = this.baseMaxSpeed * 1.5;
        }
        else {
            this.maxSpeed = this.baseMaxSpeed;
        }
        if (this.damageBoostTime > 0) {
            this.damageBoostTime--;
            this.damage = this.baseDamage * 2;
        }
        else {
            this.damage = this.baseDamage;
        }
        if (this.multishotTime > 0) {
            this.multishotTime--;
            this.multishot = true;
        }
        else {
            this.multishot = false;
        }
        // Handle input based on player number (use only e.code to avoid shift key issues)
        let wantsForward = false;
        let wantsBackward = false;
        let wantsLeft = false;
        let wantsRight = false;
        let wantsFire = false;
        if (this.playerNum === 1) {
            wantsForward = keys['KeyW'];
            wantsBackward = keys['KeyS'];
            wantsLeft = keys['KeyA'];
            wantsRight = keys['KeyD'];
            wantsFire = keys['ShiftLeft'] || keys['ShiftRight'];
        }
        else {
            wantsForward = keys['ArrowUp'];
            wantsBackward = keys['ArrowDown'];
            wantsLeft = keys['ArrowLeft'];
            wantsRight = keys['ArrowRight'];
            wantsFire = keys['Space'];
        }
        // Calculate current speed for turn rate scaling
        const currentSpeed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        const speedRatio = Math.min(currentSpeed / this.maxSpeed, 1);
        // Ships turn slower when stationary, faster when moving (but still limited)
        const turnMultiplier = 0.3 + speedRatio * 0.7;
        // Apply rotation with momentum
        if (wantsLeft) {
            this.angularVelocity -= this.rotationAccel * turnMultiplier;
        }
        if (wantsRight) {
            this.angularVelocity += this.rotationAccel * turnMultiplier;
        }
        // Clamp angular velocity
        this.angularVelocity = Math.max(-this.maxRotationSpeed, Math.min(this.maxRotationSpeed, this.angularVelocity));
        // Apply angular drag
        this.angularVelocity *= this.rotationDrag;
        // Update angle
        this.angle += this.angularVelocity;
        // Apply thrust with momentum
        if (wantsForward) {
            this.throttle = Math.min(this.throttle + 0.05, 1);
        }
        else if (wantsBackward) {
            this.throttle = Math.max(this.throttle - 0.03, -0.3);
        }
        else {
            // Ease throttle back to zero
            this.throttle *= 0.95;
        }
        // Apply acceleration in the direction the ship is facing
        this.vx += Math.cos(this.angle) * this.acceleration * this.throttle;
        this.vy += Math.sin(this.angle) * this.acceleration * this.throttle;
        // Apply water drag
        this.vx *= this.drag;
        this.vy *= this.drag;
        // Clamp to max speed
        const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        if (speed > this.maxSpeed) {
            this.vx = (this.vx / speed) * this.maxSpeed;
            this.vy = (this.vy / speed) * this.maxSpeed;
        }
        // Update position
        this.x += this.vx;
        this.y += this.vy;
        // Handle fire
        if (wantsFire && this.fireCooldown <= 0) {
            projectiles.push(...this.fire());
        }
        // Bounce off walls with energy loss
        if (this.x < 30) {
            this.x = 30;
            this.vx *= -0.5;
        }
        if (this.x > canvasWidth - 30) {
            this.x = canvasWidth - 30;
            this.vx *= -0.5;
        }
        if (this.y < 30) {
            this.y = 30;
            this.vy *= -0.5;
        }
        if (this.y > canvasHeight - 30) {
            this.y = canvasHeight - 30;
            this.vy *= -0.5;
        }
        // Update fire cooldown
        if (this.fireCooldown > 0) {
            this.fireCooldown--;
        }
        return projectiles;
    }
    fire(playSound = true) {
        const projectiles = [];
        this.fireCooldown = 75;
        // Fire from port (left) and starboard (right) sides
        const portAngle = this.angle - Math.PI / 2;
        const starboardAngle = this.angle + Math.PI / 2;
        // Offset from center of ship
        const offsetDist = 15;
        const portX = this.x + Math.cos(portAngle) * offsetDist;
        const portY = this.y + Math.sin(portAngle) * offsetDist;
        const starboardX = this.x + Math.cos(starboardAngle) * offsetDist;
        const starboardY = this.y + Math.sin(starboardAngle) * offsetDist;
        if (this.multishot) {
            // Fire 3 shots from each side
            for (let i = -1; i <= 1; i++) {
                projectiles.push(new Projectile(portX, portY, portAngle + i * 0.2, this.playerNum, this.damage));
                projectiles.push(new Projectile(starboardX, starboardY, starboardAngle + i * 0.2, this.playerNum, this.damage));
            }
        }
        else {
            projectiles.push(new Projectile(portX, portY, portAngle, this.playerNum, this.damage));
            projectiles.push(new Projectile(starboardX, starboardY, starboardAngle, this.playerNum, this.damage));
        }
        // Play cannon sound
        if (playSound) {
            soundManager.playCannonFire();
        }
        return projectiles;
    }
    takeDamage(amount) {
        this.health -= amount;
        if (this.health <= 0) {
            this.health = 0;
            this.dead = true;
        }
    }
    applyPowerUp(type) {
        switch (type) {
            case 'health':
                this.health = Math.min(this.maxHealth, this.health + 30);
                break;
            case 'speed':
                this.speedBoostTime = 300; // 5 seconds
                break;
            case 'damage':
                this.damageBoostTime = 300; // 5 seconds
                break;
            case 'multishot':
                this.multishotTime = 300; // 5 seconds
                break;
        }
    }
    draw(ctx) {
        if (this.dead)
            return;
        ctx.save();
        ctx.translate(Math.floor(this.x), Math.floor(this.y));
        ctx.rotate(this.angle);
        // Ship hull (pixel art style)
        // Main body
        ctx.fillStyle = this.color;
        ctx.fillRect(-20, -10, 40, 20);
        // Bow (front)
        ctx.fillRect(16, -8, 4, 16);
        ctx.fillRect(20, -6, 4, 12);
        ctx.fillRect(24, -4, 4, 8);
        ctx.fillRect(28, -2, 4, 4);
        // Stern (back)
        ctx.fillRect(-24, -8, 4, 16);
        // Deck details
        ctx.fillStyle = this.accentColor;
        ctx.fillRect(-16, -6, 28, 12);
        // Mast
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(-2, -4, 4, 8);
        // Cannon positions (port and starboard)
        ctx.fillStyle = '#333333';
        ctx.fillRect(-8, -12, 6, 4);
        ctx.fillRect(-8, 8, 6, 4);
        ctx.fillRect(4, -12, 6, 4);
        ctx.fillRect(4, 8, 6, 4);
        // Player indicator flag
        ctx.fillStyle = this.playerNum === 1 ? '#ff0000' : '#0000ff';
        ctx.fillRect(-2, -8, 8, 6);
        // Power-up indicators
        let indicatorY = -20;
        if (this.speedBoostTime > 0) {
            ctx.fillStyle = '#ffff00';
            ctx.fillRect(-4, indicatorY, 8, 4);
            indicatorY -= 6;
        }
        if (this.damageBoostTime > 0) {
            ctx.fillStyle = '#ff8800';
            ctx.fillRect(-4, indicatorY, 8, 4);
            indicatorY -= 6;
        }
        if (this.multishotTime > 0) {
            ctx.fillStyle = '#aa44ff';
            ctx.fillRect(-4, indicatorY, 8, 4);
        }
        ctx.restore();
        // Health bar (above ship)
        this.drawHealthBar(ctx);
    }
    drawHealthBar(ctx) {
        const barWidth = 40;
        const barHeight = 6;
        const x = Math.floor(this.x - barWidth / 2);
        const y = Math.floor(this.y - 35);
        // Background
        ctx.fillStyle = '#333333';
        ctx.fillRect(x - 1, y - 1, barWidth + 2, barHeight + 2);
        // Health background
        ctx.fillStyle = '#660000';
        ctx.fillRect(x, y, barWidth, barHeight);
        // Health fill
        const healthPercent = this.health / this.maxHealth;
        const healthColor = healthPercent > 0.5 ? '#00cc00' : healthPercent > 0.25 ? '#cccc00' : '#cc0000';
        ctx.fillStyle = healthColor;
        ctx.fillRect(x, y, Math.floor(barWidth * healthPercent), barHeight);
    }
}
class SoundManager {
    constructor() {
        this.ctx = null;
        this.musicGain = null;
        this.sfxGain = null;
        this.musicPlaying = false;
        this.currentNoteIndex = 0;
        this.nextNoteTime = 0;
        this.tempo = 90; // BPM
        // Pirate shanty melody (notes in Hz) - A minor / dorian feel
        this.melody = [
            // Bar 1 - Main theme
            { freq: 220, duration: 0.5 }, // A3
            { freq: 262, duration: 0.5 }, // C4
            { freq: 294, duration: 0.5 }, // D4
            { freq: 330, duration: 0.5 }, // E4
            // Bar 2
            { freq: 294, duration: 0.75 }, // D4
            { freq: 262, duration: 0.25 }, // C4
            { freq: 220, duration: 1 }, // A3
            // Bar 3
            { freq: 196, duration: 0.5 }, // G3
            { freq: 220, duration: 0.5 }, // A3
            { freq: 262, duration: 0.5 }, // C4
            { freq: 220, duration: 0.5 }, // A3
            // Bar 4
            { freq: 196, duration: 1 }, // G3
            { freq: 165, duration: 1 }, // E3
            // Bar 5 - Response phrase
            { freq: 220, duration: 0.5 }, // A3
            { freq: 262, duration: 0.5 }, // C4
            { freq: 330, duration: 0.5 }, // E4
            { freq: 392, duration: 0.5 }, // G4
            // Bar 6
            { freq: 330, duration: 0.75 }, // E4
            { freq: 294, duration: 0.25 }, // D4
            { freq: 262, duration: 1 }, // C4
            // Bar 7
            { freq: 294, duration: 0.5 }, // D4
            { freq: 262, duration: 0.5 }, // C4
            { freq: 220, duration: 0.5 }, // A3
            { freq: 196, duration: 0.5 }, // G3
            // Bar 8 - Resolution
            { freq: 220, duration: 1.5 }, // A3
            { freq: 0, duration: 0.5 }, // Rest
        ];
        // Bass line
        this.bassLine = [
            { freq: 110, duration: 2 }, // A2
            { freq: 110, duration: 2 }, // A2
            { freq: 98, duration: 2 }, // G2
            { freq: 82, duration: 2 }, // E2
            { freq: 110, duration: 2 }, // A2
            { freq: 131, duration: 2 }, // C3
            { freq: 98, duration: 2 }, // G2
            { freq: 110, duration: 2 }, // A2
        ];
    }
    init() {
        if (this.ctx)
            return;
        this.ctx = new AudioContext();
        // Master gains
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.15;
        this.musicGain.connect(this.ctx.destination);
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.3;
        this.sfxGain.connect(this.ctx.destination);
    }
    // Create 8-bit style square wave oscillator
    createSquareOsc(freq, startTime, duration, gain, volume = 0.5) {
        if (!this.ctx)
            return;
        if (freq === 0)
            return; // Rest
        const osc = this.ctx.createOscillator();
        const oscGain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.value = freq;
        oscGain.gain.setValueAtTime(0, startTime);
        oscGain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
        oscGain.gain.setValueAtTime(volume, startTime + duration - 0.05);
        oscGain.gain.linearRampToValueAtTime(0, startTime + duration);
        osc.connect(oscGain);
        oscGain.connect(gain);
        osc.start(startTime);
        osc.stop(startTime + duration);
    }
    // Create triangle wave for bass
    createTriangleOsc(freq, startTime, duration, gain, volume = 0.4) {
        if (!this.ctx)
            return;
        if (freq === 0)
            return;
        const osc = this.ctx.createOscillator();
        const oscGain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        oscGain.gain.setValueAtTime(0, startTime);
        oscGain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
        oscGain.gain.setValueAtTime(volume * 0.7, startTime + duration - 0.1);
        oscGain.gain.linearRampToValueAtTime(0, startTime + duration);
        osc.connect(oscGain);
        oscGain.connect(gain);
        osc.start(startTime);
        osc.stop(startTime + duration);
    }
    startMusic() {
        if (!this.ctx || this.musicPlaying)
            return;
        this.musicPlaying = true;
        this.scheduleMusic();
    }
    scheduleMusic() {
        if (!this.ctx || !this.musicGain || !this.musicPlaying)
            return;
        const currentTime = this.ctx.currentTime;
        const secondsPerBeat = 60 / this.tempo;
        // Schedule ahead
        while (this.nextNoteTime < currentTime + 0.5) {
            // Melody
            const melodyNote = this.melody[this.currentNoteIndex % this.melody.length];
            const noteDuration = melodyNote.duration * secondsPerBeat;
            this.createSquareOsc(melodyNote.freq, this.nextNoteTime, noteDuration * 0.9, this.musicGain, 0.3);
            // Bass (every 2 beats worth of melody)
            const bassIndex = Math.floor(this.currentNoteIndex / 4) % this.bassLine.length;
            if (this.currentNoteIndex % 4 === 0) {
                const bassNote = this.bassLine[bassIndex];
                this.createTriangleOsc(bassNote.freq, this.nextNoteTime, bassNote.duration * secondsPerBeat * 0.9, this.musicGain, 0.4);
            }
            this.nextNoteTime += noteDuration;
            this.currentNoteIndex++;
        }
        // Keep scheduling
        if (this.musicPlaying) {
            setTimeout(() => this.scheduleMusic(), 200);
        }
    }
    stopMusic() {
        this.musicPlaying = false;
    }
    // Cannon fire sound - boom with decay
    playCannonFire() {
        if (!this.ctx || !this.sfxGain)
            return;
        const now = this.ctx.currentTime;
        // Noise burst for explosion
        const noiseBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.3, this.ctx.sampleRate);
        const noiseData = noiseBuffer.getChannelData(0);
        for (let i = 0; i < noiseData.length; i++) {
            noiseData[i] = Math.random() * 2 - 1;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'lowpass';
        noiseFilter.frequency.setValueAtTime(1000, now);
        noiseFilter.frequency.exponentialRampToValueAtTime(100, now + 0.3);
        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.6, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(this.sfxGain);
        noise.start(now);
        noise.stop(now + 0.3);
        // Low frequency thump
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.2);
        const oscGain = this.ctx.createGain();
        oscGain.gain.setValueAtTime(0.7, now);
        oscGain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.connect(oscGain);
        oscGain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.2);
    }
    // Hit sound - metallic clang
    playHit() {
        if (!this.ctx || !this.sfxGain)
            return;
        const now = this.ctx.currentTime;
        // High metallic ping
        const osc1 = this.ctx.createOscillator();
        osc1.type = 'square';
        osc1.frequency.setValueAtTime(800, now);
        osc1.frequency.exponentialRampToValueAtTime(200, now + 0.15);
        const osc1Gain = this.ctx.createGain();
        osc1Gain.gain.setValueAtTime(0.4, now);
        osc1Gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc1.connect(osc1Gain);
        osc1Gain.connect(this.sfxGain);
        osc1.start(now);
        osc1.stop(now + 0.15);
        // Noise crunch
        const noiseBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.1, this.ctx.sampleRate);
        const noiseData = noiseBuffer.getChannelData(0);
        for (let i = 0; i < noiseData.length; i++) {
            noiseData[i] = Math.random() * 2 - 1;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'highpass';
        noiseFilter.frequency.value = 2000;
        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.3, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(this.sfxGain);
        noise.start(now);
        noise.stop(now + 0.1);
    }
    // Power-up pickup sound - ascending arpeggio
    playPowerUp() {
        if (!this.ctx || !this.sfxGain)
            return;
        const now = this.ctx.currentTime;
        const notes = [262, 330, 392, 523]; // C4, E4, G4, C5
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            osc.type = 'square';
            osc.frequency.value = freq;
            const oscGain = this.ctx.createGain();
            const startTime = now + i * 0.07;
            oscGain.gain.setValueAtTime(0, startTime);
            oscGain.gain.linearRampToValueAtTime(0.25, startTime + 0.02);
            oscGain.gain.linearRampToValueAtTime(0, startTime + 0.12);
            osc.connect(oscGain);
            oscGain.connect(this.sfxGain);
            osc.start(startTime);
            osc.stop(startTime + 0.12);
        });
    }
    // Explosion sound - big boom for ship death
    playExplosion() {
        if (!this.ctx || !this.sfxGain)
            return;
        const now = this.ctx.currentTime;
        // Multiple noise bursts
        for (let j = 0; j < 3; j++) {
            const startTime = now + j * 0.1;
            const noiseBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.5, this.ctx.sampleRate);
            const noiseData = noiseBuffer.getChannelData(0);
            for (let i = 0; i < noiseData.length; i++) {
                noiseData[i] = Math.random() * 2 - 1;
            }
            const noise = this.ctx.createBufferSource();
            noise.buffer = noiseBuffer;
            const noiseFilter = this.ctx.createBiquadFilter();
            noiseFilter.type = 'lowpass';
            noiseFilter.frequency.setValueAtTime(800 - j * 200, startTime);
            noiseFilter.frequency.exponentialRampToValueAtTime(50, startTime + 0.5);
            const noiseGain = this.ctx.createGain();
            noiseGain.gain.setValueAtTime(0.5, startTime);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.5);
            noise.connect(noiseFilter);
            noiseFilter.connect(noiseGain);
            noiseGain.connect(this.sfxGain);
            noise.start(startTime);
            noise.stop(startTime + 0.5);
        }
        // Deep bass rumble
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(80, now);
        osc.frequency.exponentialRampToValueAtTime(20, now + 0.6);
        const oscGain = this.ctx.createGain();
        oscGain.gain.setValueAtTime(0.6, now);
        oscGain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
        osc.connect(oscGain);
        oscGain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.6);
    }
    // Game over fanfare
    playGameOver() {
        if (!this.ctx || !this.sfxGain)
            return;
        this.stopMusic();
        const now = this.ctx.currentTime;
        // Descending sad notes
        const notes = [392, 330, 262, 196]; // G4, E4, C4, G3
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            osc.type = 'square';
            osc.frequency.value = freq;
            const oscGain = this.ctx.createGain();
            const startTime = now + i * 0.3;
            oscGain.gain.setValueAtTime(0, startTime);
            oscGain.gain.linearRampToValueAtTime(0.3, startTime + 0.05);
            oscGain.gain.setValueAtTime(0.3, startTime + 0.25);
            oscGain.gain.linearRampToValueAtTime(0, startTime + 0.35);
            osc.connect(oscGain);
            oscGain.connect(this.sfxGain);
            osc.start(startTime);
            osc.stop(startTime + 0.35);
        });
    }
}
// Global sound manager
const soundManager = new SoundManager();
class Game {
    constructor(canvas) {
        this.canvas = canvas;
        const ctx = canvas.getContext('2d');
        if (!ctx)
            throw new Error('Could not get canvas context');
        this.ctx = ctx;
        // Disable image smoothing for pixel art look
        this.ctx.imageSmoothingEnabled = false;
        this.keys = {};
        this.projectiles = [];
        this.powerUps = [];
        this.particles = [];
        this.debris = [];
        this.powerUpSpawnTimer = 180;
        this.gameOver = false;
        this.winner = 0;
        this.waterOffset = 0;
        this.soundInitialized = false;
        // Menu state
        this.gameState = 'menu';
        this.menuSelection = 0;
        this.menuBlink = 0;
        // Co-op state
        this.boss = null;
        this.enemies = [];
        this.enemyProjectiles = [];
        this.score = 0;
        this.coopVictory = false;
        this.waveNumber = 1;
        this.waveEnemiesRemaining = 0;
        this.waveInProgress = false;
        this.waveStartTimer = 0;
        this.bossWave = 10; // Boss appears on wave 10
        // Lives
        this.player1Lives = 5;
        this.player2Lives = 5;
        this.respawnTimer1 = 0;
        this.respawnTimer2 = 0;
        // Upgrades
        this.upgradeMultishot = 0;
        this.upgradeDamage = 0;
        this.upgradeSpeed = 0;
        this.upgradeDurability = 0;
        // Initialize ships - spread them out more for larger map
        this.player1 = new Ship(150, this.canvas.height / 2, 1);
        this.player2 = new Ship(this.canvas.width - 150, this.canvas.height / 2, 2);
        // Set up input handlers
        window.addEventListener('keydown', (e) => {
            // Initialize sound on first keypress (browsers require user interaction)
            if (!this.soundInitialized) {
                soundManager.init();
                this.soundInitialized = true;
            }
            this.keys[e.code] = true;
            this.keys[e.key] = true;
            // Menu navigation
            if (this.gameState === 'menu') {
                if (e.code === 'ArrowUp' || e.code === 'KeyW') {
                    this.menuSelection = (this.menuSelection + 1) % 2;
                    soundManager.playPowerUp();
                }
                if (e.code === 'ArrowDown' || e.code === 'KeyS') {
                    this.menuSelection = (this.menuSelection + 1) % 2;
                    soundManager.playPowerUp();
                }
                if (e.code === 'Enter' || e.code === 'Space') {
                    this.startGame(this.menuSelection === 0 ? 'pvp' : 'coop');
                }
            }
            // Prevent scrolling with arrow keys and space
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key) ||
                ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
                e.preventDefault();
            }
        });
        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
            this.keys[e.key] = false;
        });
    }
    startGame(mode) {
        this.gameState = mode;
        this.gameOver = false;
        this.winner = 0;
        this.coopVictory = false;
        this.projectiles = [];
        this.powerUps = [];
        this.particles = [];
        this.enemies = [];
        this.enemyProjectiles = [];
        this.score = 0;
        this.waveNumber = 1;
        if (mode === 'pvp') {
            // PvP mode - players on opposite sides
            this.player1 = new Ship(150, this.canvas.height / 2, 1);
            this.player2 = new Ship(this.canvas.width - 150, this.canvas.height / 2, 2);
            this.debris = [];
            this.spawnDebris();
            this.boss = null;
        }
        else if (mode === 'coop') {
            // Co-op mode - players at bottom, fighting upward
            this.player1 = new Ship(this.canvas.width / 2 - 100, this.canvas.height - 100, 1);
            this.player2 = new Ship(this.canvas.width / 2 + 100, this.canvas.height - 100, 2);
            this.player1.angle = -Math.PI / 2; // Face up
            this.player2.angle = -Math.PI / 2;
            this.debris = [];
            // Reset lives
            this.player1Lives = 5;
            this.player2Lives = 5;
            this.respawnTimer1 = 0;
            this.respawnTimer2 = 0;
            // Reset upgrades
            this.upgradeMultishot = 0;
            this.upgradeDamage = 0;
            this.upgradeSpeed = 0;
            this.upgradeDurability = 0;
            // Apply initial upgrades to players
            this.applyUpgradesToPlayer(this.player1);
            this.applyUpgradesToPlayer(this.player2);
            // Wave system - no boss at start
            this.boss = null;
            this.waveInProgress = false;
            this.waveStartTimer = 120; // 2 second delay before first wave
            this.waveEnemiesRemaining = 0;
        }
        soundManager.startMusic();
    }
    applyUpgradesToPlayer(player) {
        // Base stats
        const baseHealth = 100;
        const baseDamage = 15;
        const baseSpeed = 1.6;
        // Apply durability upgrade (each level adds 50 health)
        player.maxHealth = baseHealth + this.upgradeDurability * 50;
        player.health = player.maxHealth;
        // Apply damage upgrade (each level adds 5 damage)
        player.baseDamage = baseDamage + this.upgradeDamage * 5;
        player.damage = player.baseDamage;
        // Apply speed upgrade (each level adds 0.2 speed)
        player.baseMaxSpeed = baseSpeed + this.upgradeSpeed * 0.2;
        player.maxSpeed = player.baseMaxSpeed;
        // Apply multishot (levels 1-2 = normal, 3+ = multishot always on)
        if (this.upgradeMultishot >= 3) {
            player.multishot = true;
            player.multishotTime = 999999; // Permanent
        }
    }
    spawnWave() {
        // Calculate wave difficulty
        const wave = this.waveNumber;
        // Number of enemies scales with wave
        let numEnemies = Math.min(2 + Math.floor(wave * 0.8), 12);
        // Health multiplier - early waves are very weak (one-shot kills)
        // Wave 1: 0.3x, Wave 5: 0.7x, Wave 10: 1.2x
        const healthMultiplier = 0.3 + (wave - 1) * 0.1;
        // Determine which enemy types are available based on wave
        const availableTypes = ['rusher'];
        if (wave >= 2)
            availableTypes.push('rusher'); // More rushers
        if (wave >= 3)
            availableTypes.push('shooter');
        if (wave >= 4)
            availableTypes.push('mine');
        if (wave >= 5)
            availableTypes.push('torpedo');
        if (wave >= 7)
            availableTypes.push('spiral');
        if (wave >= 8)
            availableTypes.push('bomber');
        // Spawn enemies
        for (let i = 0; i < numEnemies; i++) {
            const type = availableTypes[Math.floor(Math.random() * availableTypes.length)];
            const side = Math.random() < 0.5 ? -30 : this.canvas.width + 30;
            const y = 50 + Math.random() * 300;
            this.enemies.push(new Enemy(side, y, type, healthMultiplier));
        }
        this.waveEnemiesRemaining = numEnemies;
        this.waveInProgress = true;
    }
    grantUpgrade() {
        // Grant a random upgrade after completing a wave
        const upgrades = ['multishot', 'damage', 'speed', 'durability'];
        const choice = upgrades[Math.floor(Math.random() * upgrades.length)];
        switch (choice) {
            case 'multishot':
                if (this.upgradeMultishot < 5) {
                    this.upgradeMultishot++;
                    this.createExplosion(this.canvas.width / 2, this.canvas.height / 2, 20, ['#aa44ff', '#ff44ff']);
                }
                break;
            case 'damage':
                if (this.upgradeDamage < 5) {
                    this.upgradeDamage++;
                    this.createExplosion(this.canvas.width / 2, this.canvas.height / 2, 20, ['#ff8800', '#ffaa00']);
                }
                break;
            case 'speed':
                if (this.upgradeSpeed < 5) {
                    this.upgradeSpeed++;
                    this.createExplosion(this.canvas.width / 2, this.canvas.height / 2, 20, ['#ffff00', '#ffffaa']);
                }
                break;
            case 'durability':
                if (this.upgradeDurability < 5) {
                    this.upgradeDurability++;
                    this.createExplosion(this.canvas.width / 2, this.canvas.height / 2, 20, ['#44ff44', '#88ff88']);
                }
                break;
        }
        // Apply upgrades to alive players
        if (!this.player1.dead)
            this.applyUpgradesToPlayer(this.player1);
        if (!this.player2.dead)
            this.applyUpgradesToPlayer(this.player2);
        soundManager.playPowerUp();
    }
    respawnPlayer(player, playerNum) {
        const x = playerNum === 1 ? this.canvas.width / 2 - 100 : this.canvas.width / 2 + 100;
        const y = this.canvas.height - 100;
        player.x = x;
        player.y = y;
        player.vx = 0;
        player.vy = 0;
        player.angle = -Math.PI / 2;
        player.angularVelocity = 0;
        player.dead = false;
        player.throttle = 0;
        player.fireCooldown = 60;
        // Apply current upgrades
        this.applyUpgradesToPlayer(player);
        // Brief invulnerability effect
        this.createExplosion(x, y, 15, ['#ffffff', '#aaffaa', '#aaaaff']);
    }
    spawnPowerUp() {
        const types = ['health', 'speed', 'damage', 'multishot'];
        const type = types[Math.floor(Math.random() * types.length)];
        let x, y;
        if (this.gameState === 'coop') {
            // In co-op, spawn in lower 2/3 of screen
            x = 80 + Math.random() * (this.canvas.width - 160);
            y = this.canvas.height * 0.4 + Math.random() * (this.canvas.height * 0.5);
        }
        else {
            x = 80 + Math.random() * (this.canvas.width - 160);
            y = 80 + Math.random() * (this.canvas.height - 160);
        }
        this.powerUps.push(new PowerUp(x, y, type));
    }
    spawnDebris() {
        const debrisTypes = ['rock', 'wreckage', 'barrel'];
        const numDebris = 8 + Math.floor(Math.random() * 5); // 8-12 pieces
        for (let i = 0; i < numDebris; i++) {
            const type = debrisTypes[Math.floor(Math.random() * debrisTypes.length)];
            // Keep debris away from spawn points
            let x, y;
            let attempts = 0;
            do {
                x = 100 + Math.random() * (this.canvas.width - 200);
                y = 100 + Math.random() * (this.canvas.height - 200);
                attempts++;
            } while (attempts < 20 &&
                ((Math.abs(x - 150) < 150 && Math.abs(y - this.canvas.height / 2) < 100) ||
                    (Math.abs(x - (this.canvas.width - 150)) < 150 && Math.abs(y - this.canvas.height / 2) < 100)));
            this.debris.push(new Debris(x, y, type));
        }
    }
    createExplosion(x, y, count, colors) {
        for (let i = 0; i < count; i++) {
            const color = colors[Math.floor(Math.random() * colors.length)];
            this.particles.push(new Particle(x, y, color));
        }
    }
    checkCollisions() {
        // Check projectile-ship collisions
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const proj = this.projectiles[i];
            // Check collision with player 1
            if (proj.owner !== 1 && !this.player1.dead) {
                const dx = proj.x - this.player1.x;
                const dy = proj.y - this.player1.y;
                if (Math.sqrt(dx * dx + dy * dy) < 25) {
                    this.player1.takeDamage(proj.damage);
                    this.createExplosion(proj.x, proj.y, 8, ['#ff4400', '#ff8800', '#ffaa00']);
                    soundManager.playHit();
                    this.projectiles.splice(i, 1);
                    continue;
                }
            }
            // Check collision with player 2
            if (proj.owner !== 2 && !this.player2.dead) {
                const dx = proj.x - this.player2.x;
                const dy = proj.y - this.player2.y;
                if (Math.sqrt(dx * dx + dy * dy) < 25) {
                    this.player2.takeDamage(proj.damage);
                    this.createExplosion(proj.x, proj.y, 8, ['#ff4400', '#ff8800', '#ffaa00']);
                    soundManager.playHit();
                    this.projectiles.splice(i, 1);
                    continue;
                }
            }
            // Check projectile-debris collisions
            for (const debris of this.debris) {
                const dx = proj.x - debris.x;
                const dy = proj.y - debris.y;
                if (Math.sqrt(dx * dx + dy * dy) < debris.getCollisionRadius() + 8) {
                    this.createExplosion(proj.x, proj.y, 5, ['#888888', '#666666', '#444444']);
                    this.projectiles.splice(i, 1);
                    break;
                }
            }
        }
        // Check power-up collisions
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const powerUp = this.powerUps[i];
            // Check collision with player 1
            if (!this.player1.dead) {
                const dx = powerUp.x - this.player1.x;
                const dy = powerUp.y - this.player1.y;
                if (Math.sqrt(dx * dx + dy * dy) < 30) {
                    this.player1.applyPowerUp(powerUp.type);
                    this.createExplosion(powerUp.x, powerUp.y, 10, ['#ffffff', '#ffff00', '#00ff00']);
                    soundManager.playPowerUp();
                    this.powerUps.splice(i, 1);
                    continue;
                }
            }
            // Check collision with player 2
            if (!this.player2.dead) {
                const dx = powerUp.x - this.player2.x;
                const dy = powerUp.y - this.player2.y;
                if (Math.sqrt(dx * dx + dy * dy) < 30) {
                    this.player2.applyPowerUp(powerUp.type);
                    this.createExplosion(powerUp.x, powerUp.y, 10, ['#ffffff', '#ffff00', '#00ff00']);
                    soundManager.playPowerUp();
                    this.powerUps.splice(i, 1);
                    continue;
                }
            }
        }
        // Check ship-to-ship collision
        if (!this.player1.dead && !this.player2.dead) {
            const dx = this.player1.x - this.player2.x;
            const dy = this.player1.y - this.player2.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const collisionDist = 45; // Ship collision radius
            if (dist < collisionDist) {
                // Severe damage to both ships
                const collisionDamage = 35;
                this.player1.takeDamage(collisionDamage);
                this.player2.takeDamage(collisionDamage);
                // Explosion at collision point
                const midX = (this.player1.x + this.player2.x) / 2;
                const midY = (this.player1.y + this.player2.y) / 2;
                this.createExplosion(midX, midY, 20, ['#ff4400', '#ff8800', '#ffaa00', '#ffffff']);
                soundManager.playHit();
                // Push ships apart
                const pushForce = 3;
                const nx = dx / dist;
                const ny = dy / dist;
                this.player1.vx += nx * pushForce;
                this.player1.vy += ny * pushForce;
                this.player2.vx -= nx * pushForce;
                this.player2.vy -= ny * pushForce;
                // Separate them immediately to prevent repeated collisions
                const overlap = collisionDist - dist;
                this.player1.x += nx * overlap / 2;
                this.player1.y += ny * overlap / 2;
                this.player2.x -= nx * overlap / 2;
                this.player2.y -= ny * overlap / 2;
            }
        }
        // Check ship-debris collisions
        for (const debris of this.debris) {
            const collisionRadius = debris.getCollisionRadius() + 25;
            // Player 1
            if (!this.player1.dead) {
                const dx = this.player1.x - debris.x;
                const dy = this.player1.y - debris.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < collisionRadius) {
                    this.player1.takeDamage(20);
                    this.createExplosion((this.player1.x + debris.x) / 2, (this.player1.y + debris.y) / 2, 10, ['#ff4400', '#888888', '#666666']);
                    soundManager.playHit();
                    // Push ship away from debris
                    const pushForce = 2.5;
                    const nx = dx / dist;
                    const ny = dy / dist;
                    this.player1.vx += nx * pushForce;
                    this.player1.vy += ny * pushForce;
                    // Separate
                    const overlap = collisionRadius - dist;
                    this.player1.x += nx * overlap;
                    this.player1.y += ny * overlap;
                }
            }
            // Player 2
            if (!this.player2.dead) {
                const dx = this.player2.x - debris.x;
                const dy = this.player2.y - debris.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < collisionRadius) {
                    this.player2.takeDamage(20);
                    this.createExplosion((this.player2.x + debris.x) / 2, (this.player2.y + debris.y) / 2, 10, ['#ff4400', '#888888', '#666666']);
                    soundManager.playHit();
                    // Push ship away from debris
                    const pushForce = 2.5;
                    const nx = dx / dist;
                    const ny = dy / dist;
                    this.player2.vx += nx * pushForce;
                    this.player2.vy += ny * pushForce;
                    // Separate
                    const overlap = collisionRadius - dist;
                    this.player2.x += nx * overlap;
                    this.player2.y += ny * overlap;
                }
            }
        }
    }
    update() {
        // Update water animation always
        this.waterOffset += 0.5;
        if (this.waterOffset >= 16)
            this.waterOffset = 0;
        this.menuBlink++;
        // Menu state - just animate
        if (this.gameState === 'menu') {
            return;
        }
        if (this.gameOver)
            return;
        // Update ships
        const p1Projectiles = this.player1.update(this.keys, this.canvas.width, this.canvas.height);
        const p2Projectiles = this.player2.update(this.keys, this.canvas.width, this.canvas.height);
        this.projectiles.push(...p1Projectiles, ...p2Projectiles);
        // Update projectiles
        this.projectiles = this.projectiles.filter((p) => p.update(this.canvas.width, this.canvas.height));
        // Update power-ups
        this.powerUps = this.powerUps.filter((p) => p.update());
        // Update particles
        this.particles = this.particles.filter((p) => p.update());
        // Update debris (rotation)
        for (const debris of this.debris) {
            debris.update();
        }
        // Spawn power-ups
        this.powerUpSpawnTimer--;
        if (this.powerUpSpawnTimer <= 0) {
            this.spawnPowerUp();
            this.powerUpSpawnTimer = this.gameState === 'coop' ? 240 + Math.random() * 120 : 180 + Math.random() * 120;
        }
        // Mode-specific updates
        if (this.gameState === 'pvp') {
            this.updatePvP();
        }
        else if (this.gameState === 'coop') {
            this.updateCoop();
        }
    }
    updatePvP() {
        // Check collisions
        this.checkCollisions();
        // Check for game over
        if (this.player1.dead && this.winner === 0) {
            this.gameOver = true;
            this.winner = 2;
            this.createExplosion(this.player1.x, this.player1.y, 50, ['#ff4400', '#ff8800', '#ffaa00', '#ffff00']);
            soundManager.playExplosion();
            setTimeout(() => soundManager.playGameOver(), 600);
        }
        if (this.player2.dead && this.winner === 0) {
            this.gameOver = true;
            this.winner = 1;
            this.createExplosion(this.player2.x, this.player2.y, 50, ['#ff4400', '#ff8800', '#ffaa00', '#ffff00']);
            soundManager.playExplosion();
            setTimeout(() => soundManager.playGameOver(), 600);
        }
    }
    updateCoop() {
        const players = [this.player1, this.player2];
        const alivePlayers = players.filter(p => !p.dead);
        // Handle respawn timers
        if (this.player1.dead && this.player1Lives > 0) {
            this.respawnTimer1--;
            if (this.respawnTimer1 <= 0) {
                this.player1Lives--;
                this.respawnPlayer(this.player1, 1);
            }
        }
        if (this.player2.dead && this.player2Lives > 0) {
            this.respawnTimer2--;
            if (this.respawnTimer2 <= 0) {
                this.player2Lives--;
                this.respawnPlayer(this.player2, 2);
            }
        }
        // Track when players die to start respawn timer
        if (this.player1.dead && this.respawnTimer1 <= 0 && this.player1Lives > 0) {
            this.respawnTimer1 = 120; // 2 seconds
            this.createExplosion(this.player1.x, this.player1.y, 30, ['#ff4400', '#ff8800', '#ffaa00']);
            soundManager.playExplosion();
        }
        if (this.player2.dead && this.respawnTimer2 <= 0 && this.player2Lives > 0) {
            this.respawnTimer2 = 120;
            this.createExplosion(this.player2.x, this.player2.y, 30, ['#ff4400', '#ff8800', '#ffaa00']);
            soundManager.playExplosion();
        }
        // Wave management
        if (!this.waveInProgress) {
            this.waveStartTimer--;
            if (this.waveStartTimer <= 0) {
                // Check if it's boss wave
                if (this.waveNumber >= this.bossWave && !this.boss) {
                    this.boss = new Boss(this.canvas.width);
                    soundManager.playExplosion();
                }
                else if (!this.boss) {
                    this.spawnWave();
                }
            }
        }
        else {
            // Check if wave is complete (all enemies dead)
            const aliveEnemies = this.enemies.filter(e => !e.dead).length;
            if (aliveEnemies === 0 && !this.boss) {
                this.waveInProgress = false;
                this.waveNumber++;
                this.score += this.waveNumber * 100; // Wave completion bonus
                // Grant upgrade every wave
                this.grantUpgrade();
                // Heal players slightly between waves
                if (!this.player1.dead) {
                    this.player1.health = Math.min(this.player1.maxHealth, this.player1.health + 20);
                }
                if (!this.player2.dead) {
                    this.player2.health = Math.min(this.player2.maxHealth, this.player2.health + 20);
                }
                // Delay before next wave
                this.waveStartTimer = 180; // 3 seconds between waves
            }
        }
        // Update boss
        if (this.boss && !this.boss.dead) {
            const bossResult = this.boss.update(alivePlayers, this.canvas.width, this.canvas.height);
            this.enemyProjectiles.push(...bossResult.projectiles);
            this.enemies.push(...bossResult.enemies);
        }
        // Update enemies
        for (const enemy of this.enemies) {
            if (!enemy.dead) {
                const enemyProjectiles = enemy.update(alivePlayers, this.canvas.width, this.canvas.height);
                this.enemyProjectiles.push(...enemyProjectiles);
            }
        }
        this.enemies = this.enemies.filter(e => !e.dead);
        // Update enemy projectiles
        this.enemyProjectiles = this.enemyProjectiles.filter(p => p.update());
        // Check player projectiles hitting enemies
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const proj = this.projectiles[i];
            // Check boss
            if (this.boss && !this.boss.dead) {
                const dx = proj.x - this.boss.x;
                const dy = proj.y - this.boss.y;
                if (Math.sqrt(dx * dx + dy * dy) < 70) {
                    this.boss.takeDamage(proj.damage);
                    this.createExplosion(proj.x, proj.y, 5, ['#00ff00', '#88ff88']);
                    this.score += 10;
                    this.projectiles.splice(i, 1);
                    soundManager.playHit();
                    continue;
                }
            }
            // Check enemies
            for (const enemy of this.enemies) {
                if (!enemy.dead) {
                    const dx = proj.x - enemy.x;
                    const dy = proj.y - enemy.y;
                    const hitRadius = enemy.type === 'mine' ? 15 : 20;
                    if (Math.sqrt(dx * dx + dy * dy) < hitRadius) {
                        enemy.takeDamage(proj.damage);
                        this.createExplosion(proj.x, proj.y, 5, ['#ff4400', '#ff8800']);
                        if (enemy.dead) {
                            this.waveEnemiesRemaining--;
                            this.score += enemy.scoreValue;
                            this.createExplosion(enemy.x, enemy.y, 15, ['#ff4400', '#ff8800', '#ffaa00']);
                            soundManager.playExplosion();
                            // Mine explosion damages nearby
                            if (enemy.type === 'mine') {
                                for (const p of alivePlayers) {
                                    const pd = Math.sqrt((p.x - enemy.x) ** 2 + (p.y - enemy.y) ** 2);
                                    if (pd < 80) {
                                        p.takeDamage(20);
                                    }
                                }
                            }
                        }
                        this.projectiles.splice(i, 1);
                        soundManager.playHit();
                        break;
                    }
                }
            }
        }
        // Check enemy projectiles hitting players
        for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
            const proj = this.enemyProjectiles[i];
            for (const player of alivePlayers) {
                const dx = proj.x - player.x;
                const dy = proj.y - player.y;
                if (Math.sqrt(dx * dx + dy * dy) < 25) {
                    player.takeDamage(proj.damage);
                    this.createExplosion(proj.x, proj.y, 8, ['#ff4400', '#ff8800']);
                    soundManager.playHit();
                    this.enemyProjectiles.splice(i, 1);
                    break;
                }
            }
        }
        // Check enemy-player collisions (ramming)
        for (const enemy of this.enemies) {
            if (enemy.dead)
                continue;
            for (const player of alivePlayers) {
                const dx = player.x - enemy.x;
                const dy = player.y - enemy.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 35) {
                    player.takeDamage(enemy.damage);
                    enemy.takeDamage(50);
                    this.createExplosion((player.x + enemy.x) / 2, (player.y + enemy.y) / 2, 12, ['#ff4400', '#ff8800']);
                    soundManager.playHit();
                    // Push apart
                    const nx = dx / dist;
                    const ny = dy / dist;
                    player.vx += nx * 3;
                    player.vy += ny * 3;
                    if (enemy.dead) {
                        this.waveEnemiesRemaining--;
                        this.score += enemy.scoreValue;
                        soundManager.playExplosion();
                    }
                }
            }
        }
        // Check power-up collisions in co-op
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const powerUp = this.powerUps[i];
            for (const player of alivePlayers) {
                const dx = powerUp.x - player.x;
                const dy = powerUp.y - player.y;
                if (Math.sqrt(dx * dx + dy * dy) < 30) {
                    player.applyPowerUp(powerUp.type);
                    this.createExplosion(powerUp.x, powerUp.y, 10, ['#ffffff', '#ffff00', '#00ff00']);
                    soundManager.playPowerUp();
                    this.powerUps.splice(i, 1);
                    break;
                }
            }
        }
        // Check game over - both players dead AND no lives left
        const totalLives = this.player1Lives + this.player2Lives;
        const bothDead = this.player1.dead && this.player2.dead;
        if (bothDead && totalLives === 0 && !this.gameOver) {
            this.gameOver = true;
            this.coopVictory = false;
            setTimeout(() => soundManager.playGameOver(), 600);
        }
        // Check victory
        if (this.boss && this.boss.dead && !this.gameOver) {
            this.gameOver = true;
            this.coopVictory = true;
            this.score += 5000; // Boss kill bonus
            // Victory explosion
            for (let i = 0; i < 10; i++) {
                setTimeout(() => {
                    this.createExplosion(this.boss.x + (Math.random() - 0.5) * 150, this.boss.y + (Math.random() - 0.5) * 100, 30, ['#ff4400', '#ff8800', '#ffaa00', '#ffff00', '#ffffff']);
                    soundManager.playExplosion();
                }, i * 200);
            }
        }
    }
    drawWater() {
        // Base water color
        this.ctx.fillStyle = '#1a5276';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        // Animated wave pattern
        this.ctx.fillStyle = '#2471a3';
        for (let y = 0; y < this.canvas.height; y += 16) {
            for (let x = 0; x < this.canvas.width; x += 32) {
                const offsetX = ((y / 16) % 2) * 16;
                const waveX = x + offsetX + Math.floor(this.waterOffset);
                this.ctx.fillRect(waveX % this.canvas.width, y, 16, 8);
            }
        }
        // Lighter wave highlights
        this.ctx.fillStyle = '#3498db';
        for (let y = 8; y < this.canvas.height; y += 32) {
            for (let x = 0; x < this.canvas.width; x += 64) {
                const offsetX = ((y / 32) % 2) * 32;
                const waveX = x + offsetX - Math.floor(this.waterOffset * 0.5);
                this.ctx.fillRect(((waveX % this.canvas.width) + this.canvas.width) % this.canvas.width, y, 8, 4);
            }
        }
    }
    drawUI() {
        // Player labels
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '16px monospace';
        // Player 1 info
        this.ctx.fillStyle = '#ff6666';
        this.ctx.fillText('P1: WASD + Shift', 10, 25);
        // Player 2 info
        this.ctx.fillStyle = '#6666ff';
        this.ctx.fillText('P2: Arrows + Space', this.canvas.width - 170, 25);
        // Power-up legend
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '12px monospace';
        this.ctx.fillText('Power-ups:', 10, this.canvas.height - 50);
        this.ctx.fillStyle = '#ff4444';
        this.ctx.fillText('+  Health', 10, this.canvas.height - 35);
        this.ctx.fillStyle = '#ffff00';
        this.ctx.fillText('*  Speed', 90, this.canvas.height - 35);
        this.ctx.fillStyle = '#ff8800';
        this.ctx.fillText('!  Damage', 160, this.canvas.height - 35);
        this.ctx.fillStyle = '#aa44ff';
        this.ctx.fillText(':: Multishot', 240, this.canvas.height - 35);
    }
    drawGameOver() {
        // Darken screen
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        // Game Over text
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 48px monospace';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('GAME OVER', this.canvas.width / 2, this.canvas.height / 2 - 40);
        // Winner text
        const winnerColor = this.winner === 1 ? '#ff6666' : '#6666ff';
        this.ctx.fillStyle = winnerColor;
        this.ctx.font = 'bold 32px monospace';
        this.ctx.fillText(`PLAYER ${this.winner} WINS!`, this.canvas.width / 2, this.canvas.height / 2 + 20);
        // Restart instruction
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '20px monospace';
        this.ctx.fillText('Press R to restart', this.canvas.width / 2, this.canvas.height / 2 + 70);
        this.ctx.textAlign = 'left';
    }
    draw() {
        // Draw water background
        this.drawWater();
        // Menu screen
        if (this.gameState === 'menu') {
            this.drawMenu();
            return;
        }
        // Draw debris (PvP only)
        for (const debris of this.debris) {
            debris.draw(this.ctx);
        }
        // Draw power-ups
        for (const powerUp of this.powerUps) {
            powerUp.draw(this.ctx);
        }
        // Co-op specific drawing
        if (this.gameState === 'coop') {
            // Draw enemies
            for (const enemy of this.enemies) {
                enemy.draw(this.ctx);
            }
            // Draw boss
            if (this.boss) {
                this.boss.draw(this.ctx);
            }
            // Draw enemy projectiles
            for (const proj of this.enemyProjectiles) {
                proj.draw(this.ctx);
            }
        }
        // Draw ships
        this.player1.draw(this.ctx);
        this.player2.draw(this.ctx);
        // Draw projectiles
        for (const projectile of this.projectiles) {
            projectile.draw(this.ctx);
        }
        // Draw particles
        for (const particle of this.particles) {
            particle.draw(this.ctx);
        }
        // Draw UI
        if (this.gameState === 'coop') {
            this.drawCoopUI();
        }
        else {
            this.drawUI();
        }
        // Draw game over screen
        if (this.gameOver) {
            if (this.gameState === 'coop') {
                this.drawCoopGameOver();
            }
            else {
                this.drawGameOver();
            }
        }
    }
    drawMenu() {
        const ctx = this.ctx;
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        // Darken water
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        // Title with shadow
        ctx.textAlign = 'center';
        ctx.font = 'bold 72px monospace';
        // Shadow
        ctx.fillStyle = '#003344';
        ctx.fillText('NAVAL COMBAT', centerX + 4, 150 + 4);
        // Main title
        ctx.fillStyle = '#44dddd';
        ctx.fillText('NAVAL COMBAT', centerX, 150);
        // Subtitle
        ctx.font = '24px monospace';
        ctx.fillStyle = '#88aaaa';
        ctx.fillText('Battle on the High Seas', centerX, 195);
        // Animated ships decoration
        const shipY = 260;
        const shipOffset = Math.sin(this.menuBlink / 30) * 20;
        // Left ship (red)
        ctx.save();
        ctx.translate(centerX - 150 + shipOffset, shipY);
        ctx.rotate(Math.PI / 6);
        ctx.fillStyle = '#cc4444';
        ctx.fillRect(-20, -10, 40, 20);
        ctx.fillRect(16, -8, 12, 16);
        ctx.fillStyle = '#ffaaaa';
        ctx.fillRect(-16, -6, 28, 12);
        ctx.restore();
        // Right ship (gold/yellow)
        ctx.save();
        ctx.translate(centerX + 150 - shipOffset, shipY);
        ctx.rotate(-Math.PI / 6);
        ctx.fillStyle = '#ccaa22';
        ctx.fillRect(-20, -10, 40, 20);
        ctx.fillRect(16, -8, 12, 16);
        ctx.fillStyle = '#ffdd66';
        ctx.fillRect(-16, -6, 28, 12);
        ctx.restore();
        // VS or COOP text in middle
        ctx.font = 'bold 32px monospace';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('VS', centerX, shipY + 10);
        // Menu options
        const options = [
            { text: 'HEAD TO HEAD', desc: 'Player vs Player Battle' },
            { text: 'CO-OP vs BOSS', desc: 'Team Up Against THE KRAKEN!' }
        ];
        const menuStartY = 380;
        const menuSpacing = 90;
        for (let i = 0; i < options.length; i++) {
            const y = menuStartY + i * menuSpacing;
            const isSelected = this.menuSelection === i;
            const blink = Math.floor(this.menuBlink / 15) % 2 === 0;
            // Selection box
            if (isSelected) {
                ctx.fillStyle = blink ? '#446688' : '#335577';
                ctx.fillRect(centerX - 220, y - 35, 440, 70);
                ctx.strokeStyle = '#88ccff';
                ctx.lineWidth = 3;
                ctx.strokeRect(centerX - 220, y - 35, 440, 70);
                // Arrows
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 24px monospace';
                ctx.fillText('>', centerX - 200, y + 8);
                ctx.fillText('<', centerX + 200, y + 8);
            }
            // Option text
            ctx.font = 'bold 28px monospace';
            ctx.fillStyle = isSelected ? '#ffffff' : '#888888';
            ctx.fillText(options[i].text, centerX, y);
            // Description
            ctx.font = '16px monospace';
            ctx.fillStyle = isSelected ? '#aaddff' : '#666666';
            ctx.fillText(options[i].desc, centerX, y + 25);
        }
        // Instructions
        ctx.font = '18px monospace';
        ctx.fillStyle = '#666666';
        ctx.fillText('Use W/S or Arrow Keys to select', centerX, this.canvas.height - 80);
        ctx.fillStyle = '#888888';
        ctx.fillText('Press ENTER or SPACE to start', centerX, this.canvas.height - 55);
        // Credits
        ctx.font = '14px monospace';
        ctx.fillStyle = '#444444';
        ctx.fillText('Press any key to enable sound', centerX, this.canvas.height - 20);
        ctx.textAlign = 'left';
    }
    drawCoopUI() {
        const ctx = this.ctx;
        // Wave info (top center, only if no boss)
        if (!this.boss) {
            ctx.textAlign = 'center';
            ctx.font = 'bold 28px monospace';
            if (this.waveInProgress) {
                ctx.fillStyle = '#ffffff';
                ctx.fillText(`WAVE ${this.waveNumber}`, this.canvas.width / 2, 55);
                ctx.font = '16px monospace';
                ctx.fillStyle = '#ff6666';
                ctx.fillText(`Enemies: ${this.enemies.filter(e => !e.dead).length}`, this.canvas.width / 2, 80);
            }
            else {
                // Between waves
                const nextWave = this.waveNumber >= this.bossWave ? 'BOSS INCOMING!' : `WAVE ${this.waveNumber}`;
                ctx.fillStyle = Math.floor(this.menuBlink / 10) % 2 === 0 ? '#ffff00' : '#ffaa00';
                ctx.fillText(nextWave, this.canvas.width / 2, 55);
                ctx.font = '16px monospace';
                ctx.fillStyle = '#88ff88';
                ctx.fillText('Get Ready...', this.canvas.width / 2, 80);
            }
            ctx.textAlign = 'left';
        }
        // Score (top left)
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px monospace';
        ctx.fillText(`SCORE: ${this.score}`, 20, 30);
        // Lives (below score)
        ctx.font = '14px monospace';
        ctx.fillStyle = '#ff6666';
        ctx.fillText(`P1 Lives: ${'♥'.repeat(this.player1Lives)}${'♡'.repeat(Math.max(0, 5 - this.player1Lives))}`, 20, 55);
        ctx.fillStyle = '#ffcc44';
        ctx.fillText(`P2 Lives: ${'♥'.repeat(this.player2Lives)}${'♡'.repeat(Math.max(0, 5 - this.player2Lives))}`, 20, 75);
        // Upgrades (top right)
        ctx.textAlign = 'right';
        ctx.font = '12px monospace';
        const upgradeX = this.canvas.width - 20;
        ctx.fillStyle = '#aa44ff';
        ctx.fillText(`Multishot: ${'■'.repeat(this.upgradeMultishot)}${'□'.repeat(5 - this.upgradeMultishot)}`, upgradeX, 30);
        ctx.fillStyle = '#ff8800';
        ctx.fillText(`Damage:    ${'■'.repeat(this.upgradeDamage)}${'□'.repeat(5 - this.upgradeDamage)}`, upgradeX, 48);
        ctx.fillStyle = '#ffff00';
        ctx.fillText(`Speed:     ${'■'.repeat(this.upgradeSpeed)}${'□'.repeat(5 - this.upgradeSpeed)}`, upgradeX, 66);
        ctx.fillStyle = '#44ff44';
        ctx.fillText(`Durability:${'■'.repeat(this.upgradeDurability)}${'□'.repeat(5 - this.upgradeDurability)}`, upgradeX, 84);
        ctx.textAlign = 'left';
        // Player health bars at bottom
        const barWidth = 180;
        const barHeight = 20;
        const barY = this.canvas.height - 35;
        // Player 1 health (bottom left)
        ctx.fillStyle = '#ff6666';
        ctx.font = 'bold 14px monospace';
        ctx.fillText('P1', 20, barY + 5);
        ctx.fillStyle = '#330000';
        ctx.fillRect(50, barY - 10, barWidth, barHeight);
        if (!this.player1.dead) {
            const p1Health = this.player1.health / this.player1.maxHealth;
            ctx.fillStyle = p1Health > 0.5 ? '#00cc00' : p1Health > 0.25 ? '#cccc00' : '#cc0000';
            ctx.fillRect(50, barY - 10, barWidth * p1Health, barHeight);
            ctx.fillStyle = '#ffffff';
            ctx.font = '12px monospace';
            ctx.fillText(`${Math.ceil(this.player1.health)}/${this.player1.maxHealth}`, 55, barY + 4);
        }
        else if (this.player1Lives > 0) {
            ctx.fillStyle = '#ffaa00';
            ctx.font = 'bold 12px monospace';
            const respawnSec = Math.ceil(this.respawnTimer1 / 60);
            ctx.fillText(`Respawning in ${respawnSec}...`, 55, barY + 4);
        }
        else {
            ctx.fillStyle = '#ff0000';
            ctx.font = 'bold 12px monospace';
            ctx.fillText('SUNK!', 55, barY + 4);
        }
        // Player 2 health (bottom right)
        const p2BarX = this.canvas.width - 20 - barWidth;
        ctx.fillStyle = '#ffcc44';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'right';
        ctx.fillText('P2', this.canvas.width - barWidth - 30, barY + 5);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#330000';
        ctx.fillRect(p2BarX, barY - 10, barWidth, barHeight);
        if (!this.player2.dead) {
            const p2Health = this.player2.health / this.player2.maxHealth;
            ctx.fillStyle = p2Health > 0.5 ? '#00cc00' : p2Health > 0.25 ? '#cccc00' : '#cc0000';
            ctx.fillRect(p2BarX, barY - 10, barWidth * p2Health, barHeight);
            ctx.fillStyle = '#ffffff';
            ctx.font = '12px monospace';
            ctx.fillText(`${Math.ceil(this.player2.health)}/${this.player2.maxHealth}`, p2BarX + 5, barY + 4);
        }
        else if (this.player2Lives > 0) {
            ctx.fillStyle = '#ffaa00';
            ctx.font = 'bold 12px monospace';
            const respawnSec = Math.ceil(this.respawnTimer2 / 60);
            ctx.fillText(`Respawning in ${respawnSec}...`, p2BarX + 5, barY + 4);
        }
        else {
            ctx.fillStyle = '#ff0000';
            ctx.font = 'bold 12px monospace';
            ctx.fillText('SUNK!', p2BarX + 5, barY + 4);
        }
    }
    drawCoopGameOver() {
        const ctx = this.ctx;
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        // Darken screen
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.textAlign = 'center';
        if (this.coopVictory) {
            // Victory!
            ctx.font = 'bold 64px monospace';
            ctx.fillStyle = '#ffdd00';
            ctx.fillText('VICTORY!', centerX, centerY - 60);
            ctx.font = 'bold 32px monospace';
            ctx.fillStyle = '#88ff88';
            ctx.fillText('THE KRAKEN HAS BEEN DEFEATED!', centerX, centerY);
            ctx.font = '24px monospace';
            ctx.fillStyle = '#ffffff';
            ctx.fillText(`Final Score: ${this.score}`, centerX, centerY + 50);
            // Rank
            let rank = 'Cabin Boy';
            if (this.score > 3000)
                rank = 'Deckhand';
            if (this.score > 5000)
                rank = 'Sailor';
            if (this.score > 7000)
                rank = 'First Mate';
            if (this.score > 9000)
                rank = 'Captain';
            if (this.score > 12000)
                rank = 'Admiral';
            if (this.score > 15000)
                rank = 'LEGENDARY PIRATE';
            ctx.fillStyle = '#ffaa00';
            ctx.fillText(`Rank: ${rank}`, centerX, centerY + 85);
        }
        else {
            // Defeat
            ctx.font = 'bold 64px monospace';
            ctx.fillStyle = '#ff4444';
            ctx.fillText('DEFEATED', centerX, centerY - 60);
            ctx.font = 'bold 28px monospace';
            ctx.fillStyle = '#888888';
            ctx.fillText('The Kraken claims another crew...', centerX, centerY);
            ctx.font = '24px monospace';
            ctx.fillStyle = '#ffffff';
            ctx.fillText(`Score: ${this.score}`, centerX, centerY + 50);
            // Boss health remaining
            if (this.boss) {
                const bossPercent = Math.floor((this.boss.health / this.boss.maxHealth) * 100);
                ctx.fillStyle = '#ff6666';
                ctx.fillText(`Kraken Health Remaining: ${bossPercent}%`, centerX, centerY + 85);
            }
        }
        // Restart instruction
        ctx.font = '20px monospace';
        ctx.fillStyle = '#888888';
        ctx.fillText('Press R to return to menu', centerX, centerY + 140);
        ctx.textAlign = 'left';
    }
    restart() {
        // Return to menu
        this.gameState = 'menu';
        this.menuSelection = 0;
        this.gameOver = false;
        this.winner = 0;
        this.coopVictory = false;
        this.projectiles = [];
        this.powerUps = [];
        this.particles = [];
        this.debris = [];
        this.enemies = [];
        this.enemyProjectiles = [];
        this.boss = null;
        this.score = 0;
        // Restart music for menu
        soundManager.currentNoteIndex = 0;
        soundManager.nextNoteTime = 0;
        soundManager.startMusic();
    }
    run() {
        // Handle restart/menu
        window.addEventListener('keydown', (e) => {
            if (e.key === 'r' || e.key === 'R') {
                if (this.gameOver) {
                    this.restart();
                }
            }
            // ESC to return to menu
            if (e.key === 'Escape' && this.gameState !== 'menu') {
                this.restart();
            }
        });
        const gameLoop = () => {
            this.update();
            this.draw();
            requestAnimationFrame(gameLoop);
        };
        gameLoop();
    }
}
// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    if (canvas) {
        const game = new Game(canvas);
        game.run();
    }
});
export { Game };
