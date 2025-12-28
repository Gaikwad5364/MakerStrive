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
// Initialize immediately on load
function init() {
    // Setup Video
    video.currentTime = 0;
    video.loop = false;
    video.playbackRate = 1.0; // Natural Speed (10s video = 10s duration)

    // Setup Audio
    audio.currentTime = 0;
    audio.loop = false;
    audio.playbackRate = 1.0; // Match video rate
    audio.volume = 1.0;

    // --- Master-Slave Synchronization ---

    // 1. Sync Play/Pause
    video.addEventListener('play', () => {
        audio.play().catch(e => console.log('Audio play pending interaction'));
    });
    video.addEventListener('pause', () => {
        audio.pause();
    });

    // 2. Sync Time (Seek/Scrub)
    video.addEventListener('seeking', () => {
        audio.currentTime = video.currentTime;
    });

    // 3. Periodic Drift Correction (optional, but good for long videos)
    video.addEventListener('timeupdate', () => {
        if (Math.abs(audio.currentTime - video.currentTime) > 0.3) {
            audio.currentTime = video.currentTime;
        }

        // Safety check for end of video
        if (video.currentTime >= video.duration - 0.1) {
            video.pause();
            audio.pause(); // Ensure audio stops too
            video.currentTime = video.duration;
            autoScrollEnabled = false;
            if (videoPlaybackMonitor) {
                clearInterval(videoPlaybackMonitor);
                videoPlaybackMonitor = null;
            }
        }
    });

    // Prevent video/audio from looping back to start
    video.addEventListener('ended', () => {
        video.pause();
        audio.pause();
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

    // Attempt autoplay
    video.play().then(() => {
        console.log('Video autoplaying successfully');
        startVideoSyncedFlow();
        // Try audio too (might fail if no interaction)
        audio.play().catch(() => console.log('Audio waiting for interaction...'));
    }).catch(err => {
        console.warn('Autoplay blocked, attempting workaround:', err);
        // Fallback: wait for interaction
        const startOnInteraction = () => {
            video.play().then(() => {
                audio.play(); // Should work now on interaction
                startVideoSyncedFlow();
                document.removeEventListener('click', startOnInteraction);
                document.removeEventListener('touchstart', startOnInteraction);
                document.removeEventListener('scroll', startOnInteraction);
            });
        };
        document.addEventListener('click', startOnInteraction);
        document.addEventListener('touchstart', startOnInteraction);
        document.addEventListener('scroll', startOnInteraction);
    });

    // Global interaction listener to unmute/start audio if it failed initially
    const enableAudio = () => {
        if (audio.paused && !video.paused) {
            audio.play();
        }
        document.removeEventListener('click', enableAudio);
    };
    document.addEventListener('click', enableAudio);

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
