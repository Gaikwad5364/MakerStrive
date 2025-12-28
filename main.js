import { gsap } from 'gsap';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';

gsap.registerPlugin(ScrollToPlugin);

const video = document.getElementById('intro-video');
const enterBtn = document.querySelector('.enter-btn');
const container = document.querySelector('.content-container');

// Section definitions: Adjusted for 10s source video playing over 12s (Rate 0.833)
// Wall Time: 3s, 4s, 3s, 2s
// Media Time: 2.5s, 3.33s, 2.5s, 1.67s
const sections = [
    { id: 1, start: 0, end: 2.5, textId: '#text-1', duration: 3000 },
    { id: 2, start: 2.5, end: 5.83, textId: '#text-2', duration: 4000 },
    { id: 3, start: 5.83, end: 8.33, textId: '#text-3', duration: 3000 },
    { id: 4, start: 8.33, end: 10, textId: '.enter-container', duration: 2000 }
];

let currentSection = -1;
let lastSectionTriggered = -1;
let isTransitioning = false;
let autoScrollEnabled = true;
let videoPlaybackMonitor = null;
let manualScrollTimeout = null;

console.log('Continuous Video Flow Mode Initialized');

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

        // Handle video end (section 4 active during last segment)
        if (currentTime >= 8.33 && currentTime < 10) {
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
function handleScroll() {
    const scrollTop = container.scrollTop;
    const sectionHeight = window.innerHeight;
    const index = Math.round(scrollTop / sectionHeight);

    if (index >= 0 && index < sections.length) {
        // Detect scroll direction
        if (index < currentSection) {
            // Scrolled BACKWARD - pause auto-scroll, stop video monitoring
            autoScrollEnabled = false;
            if (videoPlaybackMonitor) {
                clearInterval(videoPlaybackMonitor);
                videoPlaybackMonitor = null;
            }
            console.log('⬇️ Swipe DOWN - Auto-scroll PAUSED, video free-running');
        } else if (index > currentSection) {
            // Scrolled FORWARD - resume auto-scroll, restart video monitoring
            autoScrollEnabled = true;
            if (videoPlaybackMonitor) {
                clearInterval(videoPlaybackMonitor);
            }
            startVideoSyncedFlow();
            console.log('⬆️ Swipe UP - Auto-scroll RESUMED, 3-4-3-2 flow active');
        }

        // Instantly sync video to this section's start time
        if (index !== currentSection) {
            video.currentTime = sections[index].start;
            activateSection(index);

            // Always play video when manually scrolling (except if at final frame)
            if (video.paused && !(index === 3 && video.currentTime >= 9.9)) {
                video.play();
            }
        }
    }

    // Debounce: After manual scroll stops, ensure video is playing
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
function init() {
    video.currentTime = 0;
    video.loop = false;
    video.playbackRate = 0.833; // Slow down 10s video to 12s (10/12 = 0.833)

    // Prevent video from looping back to start
    video.addEventListener('ended', () => {
        video.pause();
        video.currentTime = video.duration; // Stay at the very end
        autoScrollEnabled = false;
        if (videoPlaybackMonitor) {
            clearInterval(videoPlaybackMonitor);
            videoPlaybackMonitor = null;
        }
        console.log('🎬 Video ended naturally - staying paused');
    });

    // Additional safety: prevent video from going past its duration
    video.addEventListener('timeupdate', () => {
        if (video.currentTime >= video.duration - 0.1) {
            video.pause();
            video.currentTime = video.duration;
            autoScrollEnabled = false;
            if (videoPlaybackMonitor) {
                clearInterval(videoPlaybackMonitor);
                videoPlaybackMonitor = null;
            }
        }
    });

    // Start at section 0
    activateSection(0);

    // Attempt autoplay (works because video is muted)
    video.play().then(() => {
        console.log('Video autoplaying successfully');
        startVideoSyncedFlow();
    }).catch(err => {
        console.warn('Autoplay blocked, attempting workaround:', err);
        // Fallback: wait for any user interaction
        const startOnInteraction = () => {
            video.play().then(() => {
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
