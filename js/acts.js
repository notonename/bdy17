/**
 * Story Acts - All narrative sequences and interactions
 */
class StoryActs {
    constructor(game) {
        this.game = game;
        this.webhookUrl = 'https://webhook.site/f96971a5-064f-41c0-a84c-b38eebfb0802';
    }

    // Helper: Create smoke particles
    createSmokeParticles(x, y, count = 8) {
        const container = document.getElementById('smoke-container') || this.createSmokeContainer();
        for (let i = 0; i < count; i++) {
            const particle = document.createElement('div');
            particle.className = 'smoke-particle';
            particle.style.left = (x + (Math.random() - 0.5) * 40) + 'px';
            particle.style.top = y + 'px';
            particle.style.animationDelay = (Math.random() * 0.5) + 's';
            particle.style.animationDuration = (2 + Math.random() * 2) + 's';
            container.appendChild(particle);
            setTimeout(() => particle.remove(), 4000);
        }
    }

    createSmokeContainer() {
        const container = document.createElement('div');
        container.id = 'smoke-container';
        document.getElementById('ui-overlay').appendChild(container);
        return container;
    }

    // Helper: Create sparkle particles
    createSparkles(x, y, count = 12) {
        const container = document.getElementById('sparkle-container') || this.createSparkleContainer();
        for (let i = 0; i < count; i++) {
            const sparkle = document.createElement('div');
            sparkle.className = 'sparkle-particle';
            sparkle.style.left = (x + (Math.random() - 0.5) * 100) + 'px';
            sparkle.style.top = (y + (Math.random() - 0.5) * 100) + 'px';
            sparkle.style.animationDelay = (Math.random() * 1.5) + 's';
            sparkle.style.animationDuration = (1 + Math.random() * 2) + 's';
            container.appendChild(sparkle);
            setTimeout(() => sparkle.remove(), 3000);
        }
    }

    createSparkleContainer() {
        const container = document.createElement('div');
        container.id = 'sparkle-container';
        document.getElementById('ui-overlay').appendChild(container);
        return container;
    }

    // Helper: Send data to webhook
    async sendToWebhook(data) {
        try {
            const response = await fetch(this.webhookUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data),
            });
            return response.ok;
        } catch (error) {
            console.warn('Webhook error:', error);
            return false;
        }
    }

    // Helper: Show choices
    async showChoices(choices) {
        const container = document.getElementById('choices-container');
        container.innerHTML = '';
        container.classList.remove('hidden');
        
        return new Promise((resolve) => {
            choices.forEach(choice => {
                const btn = document.createElement('button');
                btn.className = 'choice-btn';
                btn.textContent = choice.text;
                btn.onclick = () => {
                    container.classList.add('hidden');
                    resolve(choice.value);
                };
                container.appendChild(btn);
            });
            
            requestAnimationFrame(() => {
                container.classList.add('visible');
            });
        });
    }

    // Helper: Show action button
    async showActionButton(text) {
        const container = document.getElementById('action-buttons');
        container.innerHTML = '';
        container.classList.remove('hidden');
        
        return new Promise((resolve) => {
            const btn = document.createElement('button');
            btn.className = 'action-btn';
            btn.textContent = text;
            btn.onclick = () => {
                container.classList.add('hidden');
                resolve();
            };
            container.appendChild(btn);
            
            requestAnimationFrame(() => {
                container.classList.add('visible');
            });
        });
    }

    // Helper: Hide action buttons
    hideActionButtons() {
        const container = document.getElementById('action-buttons');
        container.classList.add('hidden');
        container.classList.remove('visible');
    }

    // Helper: Get input from player
    async getInput(placeholder = 'Type here...') {
        const container = document.getElementById('input-container');
        const input = document.getElementById('player-input');
        const submit = document.getElementById('submit-input');
        
        input.placeholder = placeholder;
        input.value = '';
        container.classList.remove('hidden');
        
        return new Promise((resolve) => {
            const handleSubmit = () => {
                const value = input.value.trim();
                if (value) {
                    container.classList.add('hidden');
                    resolve(value);
                }
            };
            
            submit.onclick = handleSubmit;
            input.onkeydown = (e) => {
                if (e.key === 'Enter') handleSubmit();
            };
            
            requestAnimationFrame(() => {
                container.classList.add('visible');
                input.focus();
            });
        });
    }

    // Helper: Blink effect
    async blinkEffect(count = 3, speed = 800) {
        const overlay = document.getElementById('blink-overlay');
        for (let i = 0; i < count; i++) {
            overlay.style.transition = `opacity ${speed / 2}ms`;
            overlay.style.opacity = '1';
            await this.wait(speed / 2);
            overlay.style.opacity = '0';
            await this.wait(speed / 2);
        }
    }

    // Helper: Blackout
    async blackout(duration = 2000) {
        const overlay = document.getElementById('blackout-overlay');
        overlay.classList.add('active');
        await this.wait(duration);
        overlay.classList.remove('active');
    }

    wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // ==================== ACT I: WAITING ROOM ====================
    async actI() {
        console.log('Starting Act I: Waiting Room');
        this.game.setBackground('room-bg.jpg');
        this.game.setBackgroundClass('act1-room');
        this.game.applyBlur(true);
        
        // Start ambient crowd sound
        audioManager.playMusic('ambientCrowd', { volume: 0.15, fadeIn: 2 });
        
        // Check time - if it's already midnight or past, skip countdown
        const now = new Date();
        const hours = now.getHours();
        
        if (hours === 0) {
            // It's already midnight - skip countdown
            console.log('Already midnight - skipping countdown');
            await this.wait(2000);
        } else {
            // Show countdown
            const midnight = new Date();
            midnight.setHours(24, 0, 0, 0);
            const timeUntilMidnight = midnight - now;
            
            this.showCountdown(timeUntilMidnight);
            
            // Wait for midnight (or a short time for testing)
            await this.waitForMidnight();
            
            this.hideCountdown();
        }
        
        // Transition to Act II
        this.game.applyBlur(false);
        await this.game.transitionToAct(2);
    }

    showCountdown(ms) {
        const container = document.getElementById('countdown-container');
        const timer = document.getElementById('countdown-timer');
        container.classList.remove('hidden');
        
        this.countdownInterval = setInterval(() => {
            const now = new Date();
            const midnight = new Date();
            midnight.setHours(24, 0, 0, 0);
            const remaining = midnight - now;
            
            if (remaining <= 0) {
                clearInterval(this.countdownInterval);
                return;
            }
            
            const hours = Math.floor(remaining / (1000 * 60 * 60));
            const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((remaining % (1000 * 60)) / 1000);
            
            timer.textContent = 
                String(hours).padStart(2, '0') + ':' +
                String(minutes).padStart(2, '0') + ':' +
                String(seconds).padStart(2, '0');
        }, 1000);
        
        // Initial display
        const hours = Math.floor(ms / (1000 * 60 * 60));
        const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((ms % (1000 * 60)) / 1000);
        timer.textContent = 
            String(hours).padStart(2, '0') + ':' +
            String(minutes).padStart(2, '0') + ':' +
            String(seconds).padStart(2, '0');
        
        requestAnimationFrame(() => {
            container.classList.add('visible');
        });
    }

    hideCountdown() {
        const container = document.getElementById('countdown-container');
        container.classList.remove('visible');
        setTimeout(() => container.classList.add('hidden'), 500);
        if (this.countdownInterval) {
            clearInterval(this.countdownInterval);
        }
    }

    async waitForMidnight() {
        return new Promise((resolve) => {
            const check = setInterval(() => {
                const now = new Date();
                if (now.getHours() === 0 && now.getMinutes() === 0) {
                    clearInterval(check);
                    resolve();
                }
            }, 1000);
        });
    }

    // ==================== ACT II: MIDNIGHT ARRIVAL ====================
    async actII() {
        console.log('Starting Act II: Midnight Arrival');
        
        // The drop - timer vanishes, total silence
        audioManager.fadeOutMusic(1);
        this.game.setBackgroundClass('act2-dark');
        await this.wait(2000);
        
        // Blackout
        await this.blackout(3000);
        
        // Show cake being placed (hands appear)
        this.game.setBackground('room-bg.jpg', 0.3); // Darkened room
        this.game.setBackgroundClass('act3-cake');
        this.game.showSprite('hands-cake.png', 0.5, 0.6, 0.4);
        await this.wait(2000);
        
        // Hands withdraw, cake stays
        this.game.hideSprite('hands-cake.png');
        this.game.showSprite('cake-lit.png', 0.5, 0.55, 0.35);
        
        // Light candles with spark effect
        await this.wait(500);
        document.getElementById('candle-glow').classList.add('active');
        
        // Candle flicker animation
        this.game.startCandleFlicker();
        
        await this.wait(2000);
        
        // Joe appears
        this.game.showSprite('joe.png', 0.5, 0.45, 0.5);
        await this.wait(1000);
        
        // Play Happy Birthday
        audioManager.playMusic('happyBirthday', { volume: 0.4 });
        
        // Joe sings with lyrics
        const lyrics = [
            { text: "Happy birthday to you~", delay: 0 },
            { text: "Happy birthday to you~", delay: 3500 },
            { text: "Happy birthday dear Houda...", delay: 7000 },
            { text: "Happy birthday to you!", delay: 11000 },
        ];
        
        for (const line of lyrics) {
            await this.wait(line.delay - (lyrics.indexOf(line) > 0 ? lyrics[lyrics.indexOf(line) - 1].delay + 2000 : 0));
            await dialogue.say('Joe', line.text, { speed: 60 });
        }
        
        await this.wait(2000);
        dialogue.hideBox();
        
        // Fade out music
        audioManager.fadeOutMusic(2);
        await this.wait(2000);
        
        // Stop candle flicker
        document.getElementById('candle-glow').classList.remove('active');
        this.game.stopCandleFlicker();
        
        await this.game.transitionToAct(3);
    }

    // ==================== ACT III: INTERACTIVE TRADITIONS ====================
    async actIII() {
        console.log('Starting Act III: Interactive Traditions');
        
        // Part 1: Blowing the candles
        await this.blowCandles();
        
        await this.wait(1000);
        
        // Part 2: Slicing and eating the cake
        await this.sliceAndEatCake();
        
        await this.game.transitionToAct(4);
    }

    async blowCandles() {
        // Show cake with candles
        this.game.clearSprites();
        this.game.setBackground('room-bg.jpg', 0.4);
        this.game.setBackgroundClass('act3-cake');
        this.game.showSprite('cake-lit.png', 0.5, 0.55, 0.35);
        this.game.showSprite('joe.png', 0.5, 0.4, 0.45);
        
        // Candle glow
        document.getElementById('candle-glow').classList.add('active');
        this.game.startCandleFlicker();
        
        await dialogue.say('Joe', 'Make a wish, Houda!', { speed: 50 });
        
        // Get Houda's wish
        const wish = await this.getInput('Type your wish...');
        
        // Send wish to webhook
        await this.sendToWebhook({
            type: 'birthday_wish',
            from: 'Houda',
            wish: wish,
            timestamp: new Date().toISOString(),
        });
        
        dialogue.hideBox();
        await this.wait(500);
        
        // Show blow button with timeout
        let blowTimeout;
        const blowPromise = this.showActionButton('[ Blow out candles ]');
        
        // Timeout prompt
        blowTimeout = setTimeout(async () => {
            await dialogue.say('Joe', "Blow out the candles, Houda! It's your day!", { speed: 45 });
            dialogue.hideBox();
        }, 10000);
        
        await blowPromise;
        clearTimeout(blowTimeout);
        
        // Blow out animation
        audioManager.play('candleBlow', { volume: 0.5 });
        document.getElementById('candle-glow').classList.remove('active');
        this.game.stopCandleFlicker();
        
        // Replace lit cake with unlit cake
        this.game.hideSprite('cake-lit.png');
        this.game.showSprite('cake-sliced.png', 0.5, 0.55, 0.35);
        
        // Smoke particles from candles
        const rect = this.game.app.view.getBoundingClientRect();
        this.createSmokeParticles(rect.width / 2, rect.height * 0.45, 12);
        
        await this.wait(1000);
        
        // Clapping sound
        audioManager.play('clapping', { volume: 0.5 });
        
        await dialogue.say('Joe', 'Yay! Happy Birthday Houda!', { speed: 45 });
        await this.wait(1000);
        dialogue.hideBox();
    }

    async sliceAndEatCake() {
        this.game.clearSprites();
        this.game.setBackground('room-bg.jpg', 0.4);
        this.game.showSprite('cake-sliced.png', 0.5, 0.55, 0.35);
        this.game.showSprite('joe.png', 0.5, 0.4, 0.45);
        
        await this.wait(500);
        
        // Show slice button
        await this.showActionButton('[ Slice the cake ]');
        
        // White cat paw with knife enters
        this.game.showSprite('paw-knife.png', 0.3, 0.6, 0.3);
        await this.wait(800);
        
        // Slice animation (shake effect)
        this.game.shakeSprite('paw-knife.png', 300);
        await this.wait(500);
        
        // Paw exits
        this.game.hideSprite('paw-knife.png');
        await this.wait(300);
        
        await dialogue.say('Joe', 'Let me do the hard work for you.', { speed: 45 });
        dialogue.hideBox();
        
        // Show sliced cake pieces
        this.game.hideSprite('cake-sliced.png');
        await this.wait(500);
        
        // Joe hands a plate
        await dialogue.say('Joe', 'Here you go!', { speed: 45 });
        dialogue.hideBox();
        
        // Show paw with cake plate
        this.game.showSprite('paw-plate.png', 0.3, 0.65, 0.25);
        await this.wait(1500);
        
        // Show eating animation - switch to empty plate
        this.game.hideSprite('paw-plate.png');
        this.game.showSprite('paw-empty-plate.png', 0.3, 0.65, 0.25);
        await this.wait(500);
        
        // Show orange juice
        this.game.showSprite('orange-juice.png', 0.7, 0.6, 0.2);
        await this.wait(500);
        this.game.showSprite('paw-juice.png', 0.7, 0.65, 0.25);
        await this.wait(1500);
        
        // Clean up
        this.game.hideSprite('paw-empty-plate.png');
        this.game.hideSprite('paw-juice.png');
        this.game.hideSprite('orange-juice.png');
        
        await dialogue.say('Joe', 'Delicious, right?', { speed: 45 });
        await this.wait(1000);
        dialogue.hideBox();
    }

    // ==================== ACT IV: GIFT & FAREWELL ====================
    async actIV() {
        console.log('Starting Act IV: Gift & Farewell');
        
        // Part 1: The Present
        await this.thePresent();
        
        await this.wait(1000);
        
        // Part 2: The Departure
        await this.theDeparture();
        
        await this.game.transitionToAct(5);
    }

    async thePresent() {
        this.game.clearSprites();
        this.game.setBackground('room-bg.jpg', 0.5);
        this.game.showSprite('joe.png', 0.5, 0.4, 0.45);
        
        await dialogue.say('Joe', "I brought a gift for you because it's your birthday.", { speed: 45 });
        
        // Show gift box
        this.game.showSprite('gift-box.png', 0.5, 0.6, 0.3);
        await this.wait(500);
        
        dialogue.hideBox();
        
        // Present choices
        let opened = false;
        while (!opened) {
            const choice = await this.showChoices([
                { text: '[ Open Gift ]', value: 'open' },
                { text: '[ Refuse ]', value: 'refuse' },
            ]);
            
            if (choice === 'refuse') {
                await dialogue.say('Joe', "Sorry, but that's the wrong option.", { speed: 40 });
                dialogue.hideBox();
                await this.wait(500);
            } else {
                opened = true;
            }
        }
        
        // Open gift animation
        this.game.hideSprite('gift-box.png');
        await this.wait(300);
        
        // Show necklace with sparkles
        this.game.showSprite('necklace.png', 0.5, 0.5, 0.5);
        this.createSparkles(window.innerWidth / 2, window.innerHeight / 2, 20);
        
        // Show "Houda" text
        const nameDisplay = document.createElement('div');
        nameDisplay.id = 'name-text-display';
        nameDisplay.textContent = 'Houda';
        document.getElementById('ui-overlay').appendChild(nameDisplay);
        
        requestAnimationFrame(() => {
            nameDisplay.classList.add('visible');
        });
        
        await dialogue.say('Joe', 'A beautiful golden necklace... just for you.', { speed: 45 });
        await this.wait(2000);
        dialogue.hideBox();
        
        // Clean up
        this.game.hideSprite('necklace.png');
        nameDisplay.classList.remove('visible');
        setTimeout(() => nameDisplay.remove(), 1000);
    }

    async theDeparture() {
        this.game.clearSprites();
        this.game.setBackground('room-bg.jpg', 0.5);
        this.game.showSprite('joe-smoking.png', 0.5, 0.4, 0.45);
        
        // Light cigarette sound
        audioManager.play('lightCig', { volume: 0.4 });
        
        // Smoke particles from cigarette
        const rect = this.game.app.view.getBoundingClientRect();
        const smokeInterval = setInterval(() => {
            this.createSmokeParticles(rect.width * 0.55, rect.height * 0.38, 1);
        }, 800);
        
        await dialogue.say('Joe', "Sorry, I have to go, it's getting too late.", { speed: 45 });
        dialogue.hideBox();
        
        await this.wait(500);
        
        await this.showActionButton('[ Let Joe go ]');
        
        clearInterval(smokeInterval);
        
        await this.wait(500);
        
        // Final choices
        const choice = await this.showChoices([
            { text: '[ Remain in Silence ]', value: 'silence' },
            { text: '[ Tell Joe Something ]', value: 'speak' },
        ]);
        
        if (choice === 'silence') {
            // Eye blinking out
            await dialogue.say('Joe', '...', { speed: 100 });
            dialogue.hideBox();
            await this.wait(500);
            
            // 3 slow blinks
            await this.blinkEffect(3, 1000);
            
            // Loop back to calm Act I
            this.game.clearSprites();
            this.game.setBackground('room-bg.jpg', 0.6);
            await this.wait(1000);
            
            // Show calm room - then end
            await this.wait(2000);
            
        } else {
            // Tell Joe something
            const message = await this.getInput('Tell Joe something...');
            
            // Send to webhook
            await this.sendToWebhook({
                type: 'message_to_joe',
                from: 'Houda',
                message: message,
                timestamp: new Date().toISOString(),
            });
            
            await dialogue.say('Joe', '...Thank you, Houda.', { speed: 55 });
            await this.wait(1000);
            dialogue.hideBox();
            
            // 3 blinks
            await this.blinkEffect(3, 800);
        }
    }

    // ==================== ACT V: THE ENDING ====================
    async actV() {
        console.log('Starting Act V: The Ending');
        
        // Fade to black
        await this.blackout(2000);
        
        // Clear everything
        this.game.clearSprites();
        audioManager.stopAll();
        
        // Show bedroom scene
        this.game.setBackground('bedroom-bg.jpg', 1);
        this.game.setBackgroundClass('act5-bedroom');
        
        // Fade in
        await this.wait(1000);
        
        // Show moon
        this.game.showSprite('moon.png', 0.5, 0.35, 0.6);
        
        // Play lullaby
        audioManager.playMusic('lullaby', { volume: 0.35, fadeIn: 3 });
        
        await this.wait(3000);
        
        // Show ending text
        await dialogue.say('', 'The moon watches over you as you drift to sleep...', { speed: 60 });
        await this.wait(2000);
        dialogue.hideBox();
        
        await this.wait(3000);
        
        // Final fade to black
        await this.blackout(4000);
        
        // Show "The End"
        const endText = document.createElement('div');
        endText.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            font-family: 'Press Start 2P', cursive;
            font-size: 18px;
            color: #e8c97a;
            text-align: center;
            z-index: 100;
            opacity: 0;
            transition: opacity 3s;
            text-shadow: 0 0 20px rgba(232, 201, 122, 0.5);
            line-height: 2.5;
        `;
        endText.innerHTML = 'The End<br><span style="font-size: 10px; color: #888;">Happy Birthday Houda</span>';
        document.body.appendChild(endText);
        
        requestAnimationFrame(() => {
            endText.style.opacity = '1';
        });
        
        // Fade out lullaby
        audioManager.fadeOutMusic(5);
    }
}
