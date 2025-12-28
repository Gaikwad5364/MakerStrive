import { gsap } from 'gsap';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';

gsap.registerPlugin(ScrollToPlugin);

const video = document.getElementById('intro-video');
const enterBtn = document.querySelector('.enter-btn');
const container = document.querySelector('.content-container');

// Section definitions: 3s, 3s, 3s, 1s
const sections = [
    { id: 1, start: 0, end: 3, textId: '#text-1', duration: 3000 },
    { id: 2, start: 3, end: 6, textId: '#text-2', duration: 3000 },
    { id: 3, start: 6, end: 9, textId: '#text-3', duration: 3000 },
    { id: 4, start: 9, end: 10, textId: '.enter-container', duration: 1000 }
];

let currentSection = -1;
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
    let lastSectionTriggered = -1;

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

        // Handle video end (section 4)
        if (currentTime >= 9 && currentTime < 10) {
            targetSection = 3;
        }

        // If we've moved to a new section, scroll to it
        if (targetSection !== -1 && targetSection !== lastSectionTriggered) {
            lastSectionTriggered = targetSection;
            scrollToSection(targetSection);
        }

        // Stop video at 10s
        if (currentTime >= 10) {
            video.pause();
            clearInterval(videoPlaybackMonitor);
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
            // Scrolled backward - pause auto-scroll
            autoScrollEnabled = false;
            console.log('Manual backward scroll - auto paused');
        } else if (index > currentSection) {
            // Scrolled forward - resume auto-scroll
            autoScrollEnabled = true;
            console.log('Manual forward scroll - auto resumed');
        }

        // Instantly sync video to this section's start time
        if (index !== currentSection) {
            video.currentTime = sections[index].start;
            activateSection(index);

            // Always play video when manually scrolling (except if at final frame)
            if (video.paused && !(index === 3 && video.currentTime >= 10)) {
                video.play();
            }
        }
    }

    // Debounce: After manual scroll stops, ensure video is playing
    clearTimeout(manualScrollTimeout);
    manualScrollTimeout = setTimeout(() => {
        if (currentSection < 3 && video.paused) {
            video.play();
        } else if (currentSection === 3 && video.currentTime < 10 && video.paused) {
            video.play();
        }
    }, 200);
}

// Initialize
function init() {
    video.currentTime = 0;
    video.loop = false;

    // Start at section 0
    activateSection(0);

    // Play video continuously
    video.play().then(() => {
        console.log('Video playing continuously');
        startVideoSyncedFlow();
    }).catch(err => {
        console.warn('Autoplay failed, waiting for interaction');
    });

    // Listen for manual scrolls
    container.addEventListener('scroll', handleScroll);
}

// Unlock interaction
const unlock = () => {
    init();
    window.removeEventListener('click', unlock);
    window.removeEventListener('touchstart', unlock);
};

// Initial setup
video.pause();
window.addEventListener('click', unlock);
window.addEventListener('touchstart', unlock);

// Enter website navigation
enterBtn.addEventListener('click', () => {
    gsap.to('#app', {
        opacity: 0,
        duration: 0.8,
        onComplete: () => window.location.href = '/home'
    });
});
