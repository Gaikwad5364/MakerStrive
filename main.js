import { gsap } from 'gsap';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';

gsap.registerPlugin(ScrollToPlugin);

const video = document.getElementById('intro-video');
const audio = document.getElementById('intro-audio');
const enterBtn = document.querySelector('.enter-btn');
const container = document.querySelector('.content-container');

// Section definitions: Natural 10s Duration (Rate 1.0)
// Timing: 2s, 3s, 3s, 2s
const sections = [
    { id: 1, start: 0, end: 2, textId: '#text-1', duration: 2000 },
    { id: 2, start: 2, end: 5, textId: '#text-2', duration: 3000 },
    { id: 3, start: 5, end: 8, textId: '#text-3', duration: 3000 },
    { id: 4, start: 8, end: 10, textId: '.enter-container', duration: 2000 }
];

let currentSection = -1;
let lastSectionTriggered = -1;
let isTransitioning = false;
let autoScrollEnabled = true;
let videoPlaybackMonitor = null;
let manualScrollTimeout = null;

console.log('Continuous Video-Audio Flow Mode Initialized');

// ... [Keep scrollToSection function exactly as is] ... (omitted for brevity, handled by tool's context matching if careful, but replace_file_content needs contiguous block. I will just replace the top variable declaration and init since that's where changes are needed, and add the sync function separately to avoid huge replacements)

// Helper: Sync Audio to Video (Master-Slave)
function syncAudioToVideo() {
    audio.currentTime = video.currentTime;
    // Only play if video is playing
    if (!video.paused) {
        audio.play().catch(e => console.warn("Audio play failed (waiting for interaction):", e));
    } else {
        audio.pause();
    }
}

// ... existing code ...


// Smoothly scroll to a section
function scrollToSection(sectionIndex) {
    if (sectionIndex < 0 || sectionIndex >= sections.length || isTransitioning) return;

    const targetY = sectionIndex * window.innerHeight;

    isTransitioning = true;
    gsap.to(container, {
        scrollTo: { y: targetY },
        duration: 0.8,
        ease: "power2.inOut",
        onComplete: () => {
            isTransitioning = false;
        }
    });
}

// Activate section UI (text fade in/out)
function activateSection(sectionIndex) {
    if (currentSection === sectionIndex) return;

    const prevIndex = currentSection;
    currentSection = sectionIndex;
    const section = sections[sectionIndex];

    console.log(`Section ${sectionIndex + 1} Active | Auto: ${autoScrollEnabled}`);

    // Handle button glow on last section
    if (sectionIndex === 3) {
        enterBtn.classList.add('glowing');
    } else {
        enterBtn.classList.remove('glowing');
    }

    // Text animations - fade out previous, fade in current
    if (prevIndex !== -1 && prevIndex < sections.length) {
        gsap.to(sections[prevIndex].textId, { opacity: 0, y: -20, duration: 0.3 });
    }

    gsap.fromTo(section.textId,
        { opacity: 0, y: 30, scale: 0.95 },
        { opacity: 1, y: 0, scale: 1, duration: 0.6, delay: 0.1, ease: "power2.out" }
    );
}

// Monitor video playback and trigger section changes based on video time
function startVideoSyncedFlow() {
    videoPlaybackMonitor = setInterval(() => {
        if (!autoScrollEnabled) return;

        const currentTime = video.currentTime;

        // Determine which section we should be in based on video time
        let targetSection = -1;
        for (let i = 0; i < sections.length; i++) {
            if (currentTime >= sections[i].start && currentTime < sections[i].end) {
                targetSection = i;
                break;
            }
        }

        // Handle video end (section 4 active during last 2 seconds)
        if (currentTime >= 8 && currentTime < 10) {
            targetSection = 3;
        }

        // If we've moved to a new section, scroll to it
        if (targetSection !== -1 && targetSection !== lastSectionTriggered) {
            lastSectionTriggered = targetSection;
            scrollToSection(targetSection);

            // If we've reached the final section, stop everything
            if (targetSection === 3) {
                autoScrollEnabled = false;
                clearInterval(videoPlaybackMonitor);
                videoPlaybackMonitor = null;
                console.log('🎯 Reached final section - Auto-scroll stopped');
            }
        }

        // Stop video exactly at the end (10s)
        if (currentTime >= video.duration - 0.1 || currentTime >= 9.95) {
            video.pause();
            autoScrollEnabled = false;
            if (videoPlaybackMonitor) {
                clearInterval(videoPlaybackMonitor);
                videoPlaybackMonitor = null;
            }
            console.log('✋ Video completed - Experience ended');
        }
    }, 100); // Check every 100ms
}

// Handle manual scroll - sync video to section instantly
// Handle manual scroll - sync video only on manual interaction
function handleScroll() {
    const scrollTop = container.scrollTop;
    const sectionHeight = window.innerHeight;
    const index = Math.round(scrollTop / sectionHeight);

    // Only process if index changed
    if (index >= 0 && index < sections.length && index !== currentSection) {

        // Detect if this is a manual scroll or auto-scroll
        // If autoScrollEnabled is true and we're just moving to the next sequential section, 
        // DON'T force seek - let video flow naturally.
        const isSequential = (index === currentSection + 1) && autoScrollEnabled;

        if (!isSequential) {
            // This is likely a manual jump or a backward scroll

            if (index < currentSection) {
                // Scrolled BACKWARD
                autoScrollEnabled = false;
                if (videoPlaybackMonitor) {
                    clearInterval(videoPlaybackMonitor);
                    videoPlaybackMonitor = null;
                }
                console.log('⬇️ Swipe DOWN - Auto-scroll PAUSED');
            } else if (index > currentSection) {
                // Scrolled FORWARD manually (skipped a section or dragged fast)
                autoScrollEnabled = true;
                if (videoPlaybackMonitor) {
                    clearInterval(videoPlaybackMonitor);
                }
                startVideoSyncedFlow();
                console.log('⬆️ Swipe UP - Resyncing Flow');
            }

            // FORCE SEEK only on manual/non-sequential jumps
            if (Math.abs(video.currentTime - sections[index].start) > 0.5) {
                video.currentTime = sections[index].start;
            }
        }

        // Always update text animations
        activateSection(index);

        // Ensure playback continues
        if (video.paused && !(index === 3 && video.currentTime >= 9.9)) {
            video.play();
        }
    }

    clearTimeout(manualScrollTimeout);
    manualScrollTimeout = setTimeout(() => {
        if (currentSection < 3 && video.paused) {
            video.play();
        } else if (currentSection === 3 && video.currentTime < 9.9 && video.paused) {
            video.play();
        }
    }, 200);
}

// Initialize immediately on load
// Boot Sequence State
let isBooting = true;
let audioEnabled = false;

// Initialize Boot Sequence
function init() {
    // 1. Initial State: Video Paused & Hidden
    video.currentTime = 0;
    video.loop = false;
    video.playbackRate = 1.0;
    video.muted = true;
    video.pause(); // Ensure NO video plays

    // Hide the main content container initially (Scene 2)
    gsap.set(container, { opacity: 0 });
    gsap.set('.video-container', { opacity: 0 }); // Explicitly hide video wrapper

    // Setup Audio
    audio.currentTime = 0;
    audio.loop = false;
    audio.playbackRate = 1.0;
    audio.volume = 1.0;

    // 2. Run Loader Animation immediately
    runSystemLoader();

    // 3. User Interaction Handlers
    document.getElementById('btn-audio').addEventListener('click', () => launchExperience(true));
    document.getElementById('btn-silent').addEventListener('click', () => launchExperience(false));
}

// Phase 1: Loader Animation
function runSystemLoader() {
    const bar = document.querySelector('.loader-bar');
    const percentTxt = document.getElementById('load-percent');
    const loaderView = document.getElementById('loader-view');
    const interactView = document.getElementById('interaction-view');

    let progress = 0;
    const duration = 3000; // 3s loading time (slightly faster system feel)
    const interval = 30;
    const step = 100 / (duration / interval);

    const timer = setInterval(() => {
        progress += step;
        if (progress >= 100) {
            progress = 100;
            clearInterval(timer);

            // Transition to Phase 2 (Status Panel)
            gsap.to(loaderView, {
                opacity: 0, duration: 0.4, onComplete: () => {
                    loaderView.style.display = 'none';
                    interactView.style.display = 'flex';
                    gsap.to(interactView, { opacity: 1, duration: 0.6 });
                }
            });
        }

        bar.style.width = `${progress}%`;
        percentTxt.innerText = Math.round(progress);
    }, interval);
}

// Phase 3: Launch Full Experience
function launchExperience(enableAudio) {
    if (!isBooting) return;
    isBooting = false;
    audioEnabled = enableAudio;

    // Smooth transition: Fade out System UI -> Fade in Video
    const bootOverlay = document.getElementById('boot-sequence');

    // 1. Fade out System Interface
    gsap.to(bootOverlay, {
        opacity: 0,
        duration: 1.2,
        ease: "power2.inOut",
        onComplete: () => {
            bootOverlay.style.display = 'none';
        }
    });

    // 2. Fade in Content (Video + Slides)
    // Slight delay to ensure smooth cross-dissolve feel
    gsap.to('.video-container', { opacity: 1, duration: 2.0, delay: 0.2 });
    gsap.to(container, { opacity: 1, duration: 2.0, delay: 0.2 });

    // 3. Start Media
    video.currentTime = 0;
    audio.currentTime = 0;

    // Setup Audio State
    if (audioEnabled) {
        video.muted = false;
        audio.play().catch(e => console.warn("Audio start failed", e));
    } else {
        video.muted = true;
    }

    // Start Video (Scene 2 starts now)
    video.play();

    // Initialize Master System logic
    initMasterSystem();
}

// Core Logic Wrapper
function initMasterSystem() {
    // --- Master-Slave Synchronization ---

    // 1. Sync Play/Pause
    video.addEventListener('play', () => {
        if (audioEnabled) audio.play();
    });
    video.addEventListener('pause', () => {
        if (audioEnabled) audio.pause();
    });

    // 2. Sync Time
    video.addEventListener('seeking', () => {
        if (audioEnabled) audio.currentTime = video.currentTime;
    });

    // 3. Drift Correction
    video.addEventListener('timeupdate', () => {
        if (audioEnabled && Math.abs(audio.currentTime - video.currentTime) > 0.3) {
            audio.currentTime = video.currentTime;
        }

        // Safety check for end of video
        if (video.currentTime >= video.duration - 0.1) {
            video.pause();
            if (audioEnabled) audio.pause();
            video.currentTime = video.duration;
            autoScrollEnabled = false;
            if (videoPlaybackMonitor) {
                clearInterval(videoPlaybackMonitor);
                videoPlaybackMonitor = null;
            }
        }
    });

    // End Handler
    video.addEventListener('ended', () => {
        video.pause();
        if (audioEnabled) audio.pause();
        video.currentTime = video.duration;
        autoScrollEnabled = false;
        if (videoPlaybackMonitor) {
            clearInterval(videoPlaybackMonitor);
            videoPlaybackMonitor = null;
        }
        console.log('🎬 Experience ended naturally');
    });

    // Start at section 0
    activateSection(0);

    // Begin Auto-Flow
    startVideoSyncedFlow();

    // Listen for manual scrolls
    container.addEventListener('scroll', handleScroll);
}


// Start immediately when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// Enter website navigation
enterBtn.addEventListener('click', () => {
    gsap.to('#app', {
        opacity: 0,
        duration: 0.8,
        onComplete: () => window.location.href = '/home'
    });
});
