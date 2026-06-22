/**
 * Game Engine - Main controller using PixiJS for rendering
 * Manages state machine, sprite rendering, and act transitions
 */
class Game {
    constructor() {
        this.app = null;
        this.currentAct = 0;
        this.story = null;
        this.sprites = {};
        this.background = null;
        this.candleFlickerInterval = null;
        this.isRunning = false;
        this.gameContainer = document.getElementById('game-container');
    }

    async init() {
        // Initialize PixiJS
        this.app = new PIXI.Application({
            width: window.innerWidth,
            height: window.innerHeight,
            backgroundAlpha: 0, // Transparent so CSS background shows through
            resolution: window.devicePixelRatio || 1,
            autoDensity: true,
            antialias: false,
        });

        // Set pixel art rendering mode
        PIXI.BaseTexture.defaultOptions.scaleMode = PIXI.SCALE_MODES.NEAREST;

        document.getElementById('game-container').appendChild(this.app.view);

        // Handle resize
        window.addEventListener('resize', () => this.onResize());

        // Initialize audio
        await audioManager.init();

        // Initialize story acts
        this.story = new StoryActs(this);

        // Update loading
        this.updateLoading(30);

        // Preload all textures (best effort - may fail on file://)
        await this.preloadTextures();

        this.updateLoading(70);

        // Set up click to resume audio context
        document.addEventListener('click', () => {
            audioManager.resume();
        }, { once: true });

        this.updateLoading(100);

        // Hide loading screen
        setTimeout(() => {
            document.getElementById('loading-screen').classList.add('hidden');
            this.start();
        }, 500);
    }

    async preloadTextures() {
        const assets = [
            'assets/images/room-bg.jpg',
            'assets/images/bedroom-bg.jpg',
            'assets/images/joe.png',
            'assets/images/joe-smoking.png',
            'assets/images/cake-lit.png',
            'assets/images/cake-sliced.png',
            'assets/images/white-paw.png',
            'assets/images/paw-knife.png',
            'assets/images/paw-plate.png',
            'assets/images/paw-empty-plate.png',
            'assets/images/paw-juice.png',
            'assets/images/gift-box.png',
            'assets/images/necklace.png',
            'assets/images/orange-juice.png',
            'assets/images/hands-cake.png',
            'assets/images/moon.png',
            'assets/images/plate-cake.png',
        ];

        const promises = assets.map(url => 
            PIXI.Assets.load(url).catch(e => {
                console.warn(`Failed to load: ${url} (expected on file:// protocol)`);
                return null;
            })
        );

        await Promise.all(promises);
    }

    updateLoading(percent) {
        const progress = document.querySelector('.loading-progress');
        if (progress) {
            progress.style.width = percent + '%';
        }
    }

    onResize() {
        if (!this.app) return;
        this.app.renderer.resize(window.innerWidth, window.innerHeight);
        
        // Reposition all sprites
        for (const key in this.sprites) {
            const sprite = this.sprites[key];
            if (sprite._originalPos) {
                sprite.x = window.innerWidth * sprite._originalPos.x;
                sprite.y = window.innerHeight * sprite._originalPos.y;
            }
        }

        // Resize background
        if (this.background) {
            this.fitBackground(this.background);
        }
    }

    fitBackground(sprite) {
        if (!sprite.texture || !sprite.texture.valid) return;
        
        const screenRatio = window.innerWidth / window.innerHeight;
        const texRatio = sprite.texture.width / sprite.texture.height;

        if (screenRatio > texRatio) {
            sprite.width = window.innerWidth;
            sprite.height = window.innerWidth / texRatio;
        } else {
            sprite.height = window.innerHeight;
            sprite.width = window.innerHeight * texRatio;
        }

        sprite.x = window.innerWidth / 2;
        sprite.y = window.innerHeight / 2;
        sprite.anchor.set(0.5);
    }

    setBackground(imageName, alpha = 1) {
        // Remove old background
        if (this.background) {
            this.app.stage.removeChild(this.background);
            this.background = null;
        }

        try {
            const texture = PIXI.Texture.from(`assets/images/${imageName}`);
            this.background = new PIXI.Sprite(texture);
            this.background.alpha = alpha;
            this.fitBackground(this.background);
            
            // Insert at bottom of stage
            if (this.app.stage.children.length > 0) {
                this.app.stage.addChildAt(this.background, 0);
            } else {
                this.app.stage.addChild(this.background);
            }
        } catch (e) {
            console.warn('Failed to set background:', e);
        }
    }

    setBackgroundClass(className) {
        // Remove old classes
        this.gameContainer.classList.remove(
            'act1-room', 'act2-dark', 'act3-cake', 'act5-bedroom'
        );
        // Add new class
        if (className) {
            this.gameContainer.classList.add(className);
        }
    }

    showSprite(imageName, xPercent, yPercent, scalePercent) {
        try {
            const texture = PIXI.Texture.from(`assets/images/${imageName}`);
            
            // Check if texture loaded
            if (!texture.valid && !texture.baseTexture.resource) {
                console.warn(`Texture not available: ${imageName}`);
                return null;
            }

            const sprite = new PIXI.Sprite(texture);
            
            sprite.anchor.set(0.5);
            sprite.x = window.innerWidth * xPercent;
            sprite.y = window.innerHeight * yPercent;
            sprite._originalPos = { x: xPercent, y: yPercent };
            
            // Calculate scale to match screen percentage
            const baseSize = Math.min(window.innerWidth, window.innerHeight);
            const targetSize = baseSize * scalePercent;
            const texWidth = texture.width || 256;
            const texHeight = texture.height || 256;
            const maxDim = Math.max(texWidth, texHeight);
            sprite.scale.set(targetSize / maxDim);
            
            sprite.alpha = 0;
            
            // Store reference
            this.sprites[imageName] = sprite;
            this.app.stage.addChild(sprite);

            // Fade in
            let fadeProgress = 0;
            const fadeIn = () => {
                fadeProgress += 0.05;
                sprite.alpha = Math.min(fadeProgress, 1);
                if (fadeProgress < 1) {
                    requestAnimationFrame(fadeIn);
                }
            };
            fadeIn();

            return sprite;
        } catch (e) {
            console.warn(`Failed to show sprite: ${imageName}`, e);
            return null;
        }
    }

    hideSprite(imageName) {
        const sprite = this.sprites[imageName];
        if (!sprite) return Promise.resolve();

        return new Promise((resolve) => {
            let fadeProgress = 1;
            const fadeOut = () => {
                fadeProgress -= 0.08;
                sprite.alpha = Math.max(fadeProgress, 0);
                if (fadeProgress > 0) {
                    requestAnimationFrame(fadeOut);
                } else {
                    this.app.stage.removeChild(sprite);
                    delete this.sprites[imageName];
                    resolve();
                }
            };
            fadeOut();
        });
    }

    clearSprites() {
        for (const key in this.sprites) {
            this.app.stage.removeChild(this.sprites[key]);
        }
        this.sprites = {};
    }

    applyBlur(shouldBlur) {
        const canvas = this.app.view;
        if (!canvas) return;
        if (shouldBlur) {
            canvas.style.filter = 'blur(4px)';
            canvas.style.transition = 'filter 1s';
            // Also blur the CSS background
            this.gameContainer.style.filter = 'blur(4px)';
            this.gameContainer.style.transition = 'filter 1s';
        } else {
            canvas.style.filter = 'blur(0px)';
            this.gameContainer.style.filter = 'blur(0px)';
        }
    }

    startCandleFlicker() {
        const glow = document.getElementById('candle-glow');
        
        this.candleFlickerInterval = setInterval(() => {
            const intensity = 0.12 + Math.random() * 0.06;
            glow.style.background = `radial-gradient(
                circle at 50% 60%,
                rgba(255, ${180 + Math.floor(Math.random() * 40)}, ${40 + Math.floor(Math.random() * 20)}, ${intensity}) 0%,
                rgba(255, ${120 + Math.floor(Math.random() * 30)}, ${30 + Math.floor(Math.random() * 15)}, ${intensity * 0.5}) 25%,
                transparent 60%
            )`;
        }, 100);
    }

    stopCandleFlicker() {
        if (this.candleFlickerInterval) {
            clearInterval(this.candleFlickerInterval);
            this.candleFlickerInterval = null;
        }
    }

    shakeSprite(imageName, duration) {
        const sprite = this.sprites[imageName];
        if (!sprite) return;

        const startX = sprite.x;
        const startTime = Date.now();

        const shake = () => {
            const elapsed = Date.now() - startTime;
            if (elapsed < duration) {
                sprite.x = startX + (Math.random() - 0.5) * 6;
                requestAnimationFrame(shake);
            } else {
                sprite.x = startX;
            }
        };
        shake();
    }

    async start() {
        this.isRunning = true;
        
        // Check for test mode via URL parameter
        const urlParams = new URLSearchParams(window.location.search);
        const testMode = urlParams.has('test');
        const startAct = parseInt(urlParams.get('act')) || 1;
        
        if (testMode) {
            console.log('TEST MODE: Starting at act', startAct);
            this.currentAct = startAct;
        } else {
            // Always start at Act I (the story will check time and skip countdown if needed)
            this.currentAct = 1;
        }

        await this.runCurrentAct();
    }

    async transitionToAct(actNumber) {
        this.currentAct = actNumber;
        await this.wait(500);
        await this.runCurrentAct();
    }

    async runCurrentAct() {
        try {
            switch (this.currentAct) {
                case 1:
                    await this.story.actI();
                    break;
                case 2:
                    await this.story.actII();
                    break;
                case 3:
                    await this.story.actIII();
                    break;
                case 4:
                    await this.story.actIV();
                    break;
                case 5:
                    await this.story.actV();
                    break;
                default:
                    console.log('Story complete');
                    break;
            }
        } catch (error) {
            console.error('Act error:', error);
        }
    }

    wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// ===== INITIALIZATION =====
let game;

document.addEventListener('DOMContentLoaded', () => {
    game = new Game();
    game.init();
});
