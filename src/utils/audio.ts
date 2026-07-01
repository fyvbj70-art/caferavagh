const getAudioCtx = () => {
    // Only create one AudioContext instance to deal with browser policies
    if (!(window as any).__audioCtx) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
            (window as any).__audioCtx = new AudioContextClass();
        }
    }
    return (window as any).__audioCtx;
}

export function playPouringSound() {
    const audioCtx = getAudioCtx();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    try {
        const duration = 2.5;
        const bufferSize = audioCtx.sampleRate * duration;
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            // simple brown noise to make it sound deeply soft
            data[i] = (lastOut + (0.02 * white)) / 1.02;
            lastOut = data[i];
            data[i] *= 1.5; // boost volume slightly as brown noise generates lower peaks
        }

        const noise = audioCtx.createBufferSource();
        noise.buffer = buffer;

        const bandpass = audioCtx.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.setValueAtTime(400, audioCtx.currentTime);
        bandpass.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + duration - 0.5);
        bandpass.Q.value = 1.0;

        const gainNode = audioCtx.createGain();
        gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.8, audioCtx.currentTime + 0.5);
        gainNode.gain.setValueAtTime(0.8, audioCtx.currentTime + duration - 0.5);
        gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + duration);

        noise.connect(bandpass);
        bandpass.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        noise.start();
    } catch (e) {}
}

export function playSoftChime() {
    const audioCtx = getAudioCtx();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    try {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.05);
        
        gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.15, audioCtx.currentTime + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
        
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        osc.start();
        osc.stop(audioCtx.currentTime + 0.4);
    } catch (e) {}
}

export function playSuccessSound() {
    const audioCtx = getAudioCtx();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    try {
        const createTone = (freq: number, startDelay: number) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            
            osc.type = 'sine';
            osc.frequency.value = freq;
            
            const startTime = audioCtx.currentTime + startDelay;
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.3, startTime + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.6);
            
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            
            osc.start(startTime);
            osc.stop(startTime + 1);
        };

        createTone(523.25, 0);    // C5
        createTone(659.25, 0.15); // E5
        createTone(783.99, 0.3);  // G5
        createTone(1046.50, 0.45); // C6
    } catch (e) {}
}

export function playPushNotificationSound() {
    const audioCtx = getAudioCtx();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
        try { audioCtx.resume(); } catch(e) {}
    }
    
    try {
        const createBell = (freq: number, start: number, vol: number = 0.25) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime + start);
            
            gain.gain.setValueAtTime(0, audioCtx.currentTime + start);
            gain.gain.linearRampToValueAtTime(vol, audioCtx.currentTime + start + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + start + 0.5);
            
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            
            osc.start(audioCtx.currentTime + start);
            osc.stop(audioCtx.currentTime + start + 0.55);
        };
        
        // Sweet high dual chimebell ring
        createBell(880, 0, 0.25);      // Ding A
        createBell(1318.51, 0.08, 0.18); // Ding B (harmonized)
    } catch (e) {}
}
