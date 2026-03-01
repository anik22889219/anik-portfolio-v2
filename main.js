import './style.css'

/* ======================================================
   CUSTOM CURSOR
====================================================== */
document.addEventListener('mousemove', (e) => {
    document.body.style.setProperty('--cx', e.clientX + 'px')
    document.body.style.setProperty('--cy', e.clientY + 'px')
})

/* ======================================================
   NAV — scroll state
====================================================== */
const nav = document.getElementById('nav')
window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 60)
})

/* ======================================================
   HAMBURGER MENU
====================================================== */
const hamburger = document.getElementById('hamburger')
const mobileMenu = document.getElementById('mobileMenu')

hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active')
    mobileMenu.classList.toggle('open')
    document.body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : ''
})

document.querySelectorAll('[data-close]').forEach(link => {
    link.addEventListener('click', () => {
        hamburger.classList.remove('active')
        mobileMenu.classList.remove('open')
        document.body.style.overflow = ''
    })
})

/* ======================================================
   PARTICLE CANVAS — Hero Background
====================================================== */
const canvas = document.getElementById('particleCanvas')
const ctx = canvas.getContext('2d')

let particles = []
let mouse = { x: null, y: null }

function resizeCanvas() {
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
}
resizeCanvas()
window.addEventListener('resize', resizeCanvas)

document.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX
    mouse.y = e.clientY
})

class Particle {
    constructor() {
        this.reset()
    }
    reset() {
        this.x = Math.random() * canvas.width
        this.y = Math.random() * canvas.height
        this.size = Math.random() * 1.5 + 0.5
        this.speedX = (Math.random() - 0.5) * 0.4
        this.speedY = (Math.random() - 0.5) * 0.4
        this.opacity = Math.random() * 0.5 + 0.1
    }
    update() {
        // Slight mouse attraction
        if (mouse.x) {
            const dx = mouse.x - this.x
            const dy = mouse.y - this.y
            const dist = Math.sqrt(dx * dx + dy * dy)
            if (dist < 150) {
                this.x += dx * 0.002
                this.y += dy * 0.002
            }
        }
        this.x += this.speedX
        this.y += this.speedY

        if (this.x < 0 || this.x > canvas.width) this.speedX *= -1
        if (this.y < 0 || this.y > canvas.height) this.speedY *= -1
    }
    draw() {
        ctx.beginPath()
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255,255,255,${this.opacity})`
        ctx.fill()
    }
}

function initParticles(count = 80) {
    particles = []
    for (let i = 0; i < count; i++) particles.push(new Particle())
}

function drawConnections() {
    for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
            const dx = particles[i].x - particles[j].x
            const dy = particles[i].y - particles[j].y
            const dist = Math.sqrt(dx * dx + dy * dy)
            if (dist < 100) {
                ctx.beginPath()
                ctx.moveTo(particles[i].x, particles[i].y)
                ctx.lineTo(particles[j].x, particles[j].y)
                ctx.strokeStyle = `rgba(255,255,0,${0.08 * (1 - dist / 100)})`
                ctx.lineWidth = 0.5
                ctx.stroke()
            }
        }
    }
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    particles.forEach(p => { p.update(); p.draw() })
    drawConnections()
    requestAnimationFrame(animateParticles)
}

initParticles()
animateParticles()

/* ======================================================
   IMAGE SEQUENCE — scroll-linked portrait animation
====================================================== */
const FRAME_COUNT = 240
const portrait = document.querySelector('#anik-portrait')
const seqContainer = document.getElementById('seqContainer')

const frameUrl = (i) => `/anik-photo/ezgif-frame-${String(i).padStart(3, '0')}.jpg`

// Preload all frames
const frames = []
const preloadChunk = (start, end) => {
    for (let i = start; i <= end; i++) {
        const img = new Image()
        img.src = frameUrl(i)
        frames[i] = img
    }
}
// Load first 30 immediately, then rest in background
preloadChunk(1, 30)
setTimeout(() => preloadChunk(31, FRAME_COUNT), 500)

let currentFrame = 1
let rafPending = false

function updatePortraitFrame() {
    const aboutSection = document.getElementById('about')
    if (!aboutSection) return

    const rect = aboutSection.getBoundingClientRect()
    const sectionHeight = aboutSection.offsetHeight
    const viewH = window.innerHeight

    // Progress: 0 when section enters view bottom, 1 when it leaves top
    const progress = Math.max(0, Math.min(1,
        (-rect.top + viewH * 0.3) / (sectionHeight * 0.7)
    ))

    const targetFrame = Math.max(1, Math.min(FRAME_COUNT, Math.round(progress * (FRAME_COUNT - 1)) + 1))

    if (targetFrame !== currentFrame && frames[targetFrame] && frames[targetFrame].complete) {
        portrait.src = frames[targetFrame].src
        currentFrame = targetFrame
    }
}

/* ======================================================
   HORIZONTAL SCROLL — sticky projects section
====================================================== */
const horizontalTrack = document.getElementById('horizontalTrack')
const horizontalItems = document.getElementById('horizontalItems')
const bgTitle = document.getElementById('bgTitle')

function updateHorizontalScroll() {
    if (!horizontalTrack || !horizontalItems) return

    const rect = horizontalTrack.getBoundingClientRect()
    const trackH = horizontalTrack.offsetHeight
    const viewH = window.innerHeight

    // Progress: 0 when top is at top, 1 when bottom is at bottom
    let progress = -rect.top / (trackH - viewH)
    progress = Math.max(0, Math.min(1, progress))

    const maxDelta = horizontalItems.scrollWidth - window.innerWidth
    const xPos = -progress * maxDelta
    horizontalItems.style.transform = `translateX(${xPos}px)`

    // Parallax background title
    if (bgTitle) {
        bgTitle.style.transform = `translateY(-50%) translateX(${xPos * 0.4}px)`
    }
}

window.addEventListener('scroll', () => {
    if (!rafPending) {
        rafPending = true
        requestAnimationFrame(() => {
            updatePortraitFrame()
            updateHorizontalScroll()
            rafPending = false
        })
    }
}, { passive: true })

/* ======================================================
   SCROLL REVEAL — IntersectionObserver
====================================================== */
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible')
        }
    })
}, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' })

document.querySelectorAll('.reveal-up').forEach(el => {
    revealObserver.observe(el)
})

/* ======================================================
   SKILLS COLUMNS — pause on scroll into view
   Columns use CSS animation; JS controls speed based
   on how fast user scrolls for a parallax feel
====================================================== */
const colUp = document.querySelectorAll('.col-scroll-up')
const colDown = document.querySelectorAll('.col-scroll-down')

let lastScrollY = window.scrollY
let scrollVelocity = 0

window.addEventListener('scroll', () => {
    scrollVelocity = Math.abs(window.scrollY - lastScrollY)
    lastScrollY = window.scrollY

    // Speed up columns when scrolling fast
    const speed = Math.max(18 - scrollVelocity * 0.15, 6)
    colUp.forEach(el => el.style.animationDuration = `${speed}s`)
    colDown.forEach(el => el.style.animationDuration = `${speed}s`)
}, { passive: true })
