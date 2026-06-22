/**
 * Audio Manager - Handles all sound effects and music
 * Uses Web Audio API for precise control and low latency
 */
class AudioManager {
    constructor() {
        this.ctx = null;
        this.initialized = false;
        this.sounds = {};
        this.music = null;
        this.musicVolume = 0.4;
        this.sfxVolume = 0.6;
        this.masterVolume = 0.8;
        this.currentMusic = null;
    }

    async init() {
        if (this.initialized) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.initialized = true;
            await this.loadAllSounds();
        } catch (e) {
            console.warn('Web Audio API not available:', e);
        }
    }

    async loadSound(name, url) {
        try {
            const response = await fetch(url);
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
            this.sounds[name] = audioBuffer;
            return audioBuffer;
        } catch (e) {
            console.warn(`Failed to load sound: ${name}`, e);
            return null;
        }
    }

    async loadAllSounds() {
        const soundList = [
            ['textBlip', 'assets/audio/text-blip.mp3'],
            ['ambientCrowd', 'assets/audio/ambient-crowd.mp3'],
            ['clapping', 'assets/audio/clapping.mp3'],
            ['lullaby', 'assets/audio/lullaby.mp3'],
            ['happyBirthday', 'assets/audio/happy-birthday.mp3'],
            ['candleBlow', 'assets/audio/candle-blow.mp3'],
            ['lightCig', 'assets/audio/light-cig.mp3'],
        ];

        const promises = soundList.map(([name, url]) => this.loadSound(name, url));
        await Promise.all(promises);
    }

    play(name, options = {}) {
        if (!this.initialized || !this.sounds[name]) return null;

        const source = this.ctx.createBufferSource();
        source.buffer = this.sounds[name];

        const gainNode = this.ctx.createGain();
        const volume = (options.volume || 1) * this.sfxVolume * this.masterVolume;
        gainNode.gain.setValueAtTime(volume, this.ctx.currentTime);

        if (options.fadeIn) {
            gainNode.gain.setValueAtTime(0, this.ctx.currentTime);
            gainNode.gain.linearRampToValueAtTime(volume, this.ctx.currentTime + options.fadeIn);
        }

        if (options.fadeOut) {
            gainNode.gain.linearRampToValueAtTime(0, this.ctx.currentTime + options.fadeOut);
        }

        source.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        source.loop = options.loop || false;
        source.start(0);

        return { source, gainNode };
    }

    playMusic(name, options = {}) {
        if (this.currentMusic) {
            this.stopMusic();
        }

        const volume = options.volume !== undefined ? options.volume : this.musicVolume;
        this.currentMusic = this.play(name, {
            ...options,
            loop: true,
            volume: volume / this.sfxVolume
        });
    }

    stopMusic() {
        if (this.currentMusic) {
            try {
                this.currentMusic.source.stop();
            } catch (e) {}
            this.currentMusic = null;
        }
    }

    fadeOutMusic(duration = 2) {
        if (!this.currentMusic) return;
        const gain = this.currentMusic.gainNode;
        const currentVol = gain.gain.value;
        gain.gain.cancelScheduledValues(this.ctx.currentTime);
        gain.gain.setValueAtTime(currentVol, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + duration);
        
        setTimeout(() => {
            this.stopMusic();
        }, duration * 1000);
    }

    stopAll() {
        this.stopMusic();
    }

    // Generate a retro text blip using oscillator (fallback)
    generateBlip() {
        if (!this.initialized) return;
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'square';
        osc.frequency.setValueAtTime(800, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(400, this.ctx.currentTime + 0.05);
        
        gain.gain.setValueAtTime(0.1 * this.sfxVolume * this.masterVolume, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.start(this.ctx.currentTime);
        osc.stop(this.ctx.currentTime + 0.05);
    }

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }
}

// Global audio manager instance
const audioManager = new AudioManager();
