/**
 * Dialogue System - Typewriter text effect with blip sounds
 */
class DialogueSystem {
    constructor() {
        this.box = document.getElementById('dialogue-box');
        this.nameEl = document.getElementById('dialogue-name');
        this.textEl = document.getElementById('dialogue-text');
        this.isTyping = false;
        this.typingSpeed = 45; // ms per character
        this.currentResolve = null;
        this.skipRequested = false;
    }

    showBox() {
        this.box.classList.remove('hidden');
        // Small delay to allow display:block to apply before opacity transition
        requestAnimationFrame(() => {
            this.box.classList.add('visible');
        });
    }

    hideBox() {
        this.box.classList.remove('visible');
        setTimeout(() => {
            this.box.classList.add('hidden');
        }, 300);
    }

    async say(name, text, options = {}) {
        this.showBox();
        this.nameEl.textContent = name || '';
        this.textEl.textContent = '';
        this.textEl.classList.remove('done');
        this.isTyping = true;
        this.skipRequested = false;

        const speed = options.speed || this.typingSpeed;
        const blipInterval = options.blipInterval || 3; // Play blip every N chars

        return new Promise((resolve) => {
            this.currentResolve = resolve;
            let i = 0;

            const typeChar = () => {
                if (this.skipRequested) {
                    // Show all text immediately
                    this.textEl.textContent = text;
                    this.finishTyping();
                    return;
                }

                if (i < text.length) {
                    this.textEl.textContent += text.charAt(i);
                    i++;

                    // Play blip sound
                    if (i % blipInterval === 0 && text.charAt(i - 1) !== ' ') {
                        if (audioManager.initialized && audioManager.sounds['textBlip']) {
                            audioManager.play('textBlip', { volume: 0.15 });
                        } else {
                            audioManager.generateBlip();
                        }
                    }

                    setTimeout(typeChar, speed);
                } else {
                    this.finishTyping();
                }
            };

            typeChar();
        });
    }

    finishTyping() {
        this.isTyping = false;
        this.textEl.classList.add('done');
        if (this.currentResolve) {
            this.currentResolve();
            this.currentResolve = null;
        }
    }

    skip() {
        if (this.isTyping) {
            this.skipRequested = true;
        }
    }

    isVisible() {
        return this.box.classList.contains('visible');
    }

    // Auto-hide after a delay
    async sayAndHide(name, text, options = {}) {
        await this.say(name, text, options);
        const delay = options.hideDelay || 2000;
        await this.wait(delay);
        this.hideBox();
    }

    wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Global dialogue instance
const dialogue = new DialogueSystem();

// Skip typing on click
 document.addEventListener('click', (e) => {
    if (dialogue.isTyping && !e.target.closest('#input-container') && !e.target.closest('#choices-container') && !e.target.closest('#action-buttons')) {
        dialogue.skip();
    }
});
