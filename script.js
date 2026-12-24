function toggleMenu() {
    const menu = document.querySelector(".menu-links");
    const icon = document.querySelector(".hamburger-icon");
    if (menu && icon) {
        menu.classList.toggle("open");
        icon.classList.toggle("open");
    }
}

document.addEventListener("DOMContentLoaded", () => {
    // Basic setups
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.innerHTML = new Date().getFullYear();

    const hrs = new Date().getHours();
    let greet = 'Good Evening';
    if (hrs < 12) greet = 'Good Morning';
    else if (hrs < 17) greet = 'Good Afternoon';
    const greetEl = document.getElementById('greetings');
    if (greetEl) greetEl.innerHTML = greet + ",";

    // Email logic
    const urlParams = new URLSearchParams(window.location.search);
    const userEmail = urlParams.get("email");
    const navLinks = document.getElementById("nav-links");

    if (userEmail && navLinks) {
        const loginLink = document.getElementById("login-link");
        if (loginLink) loginLink.remove();

        const emailItem = document.createElement("li");
        emailItem.style.color = "var(--text-secondary)";
        emailItem.textContent = decodeURIComponent(userEmail);
        navLinks.appendChild(emailItem);
    }

    // Mac/Linux Check
    const userAgent = navigator.userAgent;
    if (userAgent.indexOf('Mac') !== -1 || userAgent.indexOf('Linux') !== -1) {
        const hElements = document.getElementsByClassName('h');
        for (let element of hElements) {
            element.textContent = 'Unavailable on macOS/Linux';
        }
    }

    // Custom Cursor
    const cursor = document.querySelector('.cursor');
    document.addEventListener('mousemove', (e) => {
        if (cursor) {
            cursor.style.left = e.clientX + 'px';
            cursor.style.top = e.clientY + 'px';
        }
    });

    document.querySelectorAll('a, button, .magnetic-btn, .project-card').forEach(el => {
        el.addEventListener('mouseenter', () => {
            if (cursor) cursor.classList.add('cursor-grow');
        });
        el.addEventListener('mouseleave', () => {
            if (cursor) cursor.classList.remove('cursor-grow');
        });
    });

    // Intersection Observer for scroll reveal
    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                obs.unobserve(entry.target);
            }
        });
    }, { rootMargin: "0px 0px -50px 0px" });

    document.querySelectorAll('.project-card, .hero-content, .section-title').forEach(el => {
        el.classList.add('hidden');
        observer.observe(el);
    });

    // Dev Mode Console Logic
    const devModeBtn = document.getElementById("dev-mode-btn");
    const consoleLayer = document.getElementById("console-layer");
    const consoleInput = document.getElementById("console-input");
    const consoleOutput = document.getElementById("console-output");

    let badAppleInterval = null;
    let badAppleAudio = null;

    function getLoginMessage() {
        const d = new Date();
        const parts = d.toString().split(" ");
        return `Last login: ${parts[0]} ${parts[1]} ${parts[2]} ${parts[4]} on ttys000`;
    }
    const initialConsoleContent = `<div class="console-line">${getLoginMessage()}</div>
                                   <div class="console-line">Type 'help' to see available commands.</div>`;

    if (consoleOutput) {
        consoleOutput.innerHTML = initialConsoleContent;
    }

    if (devModeBtn && consoleLayer && consoleInput) {
        devModeBtn.addEventListener("click", (e) => {
            e.preventDefault();
            consoleLayer.classList.remove("hidden-console");
            consoleInput.focus();
        });

        consoleLayer.addEventListener("click", () => {
            consoleInput.focus();
        });

        consoleInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                const cmd = consoleInput.value.trim();
                consoleInput.value = "";

                if (cmd === "") return;

                printToConsole(`admin@akshar:~$ ${cmd}`, "");
                executeCommand(cmd.toLowerCase());
            }
        });
    }

    function printToConsole(text, className = "") {
        const line = document.createElement("div");
        line.className = `console-line ${className}`;
        line.textContent = text;
        consoleOutput.appendChild(line);
        consoleLayer.scrollTop = consoleLayer.scrollHeight;
    }

    function executeCommand(cmd) {
        switch (cmd) {
            case "help":
                printToConsole("Available commands:", "info");
                printToConsole("  help     - Show this help message");
                printToConsole("  projects - List total number of projects");
                printToConsole("  whoami   - Display bio");
                printToConsole("  clear    - Clear console output");
                printToConsole("  exit     - Exit Dev Mode");
                break;
            case "projects":
                const count = document.querySelectorAll(".project-card").length;
                printToConsole(`You have ${count} projects in your portfolio.`, "success");
                break;
            case "whoami":
                printToConsole("Akshar Pandey - Developer & Designer.", "info");
                printToConsole("Building clean, high-performance applications.");
                break;
            case "clear":
                consoleOutput.innerHTML = "";
                if (badAppleInterval) clearInterval(badAppleInterval);
                if (badAppleAudio) { badAppleAudio.pause(); badAppleAudio.currentTime = 0; }
                break;
            case "exit":
                if (badAppleInterval) clearInterval(badAppleInterval);
                if (badAppleAudio) { badAppleAudio.pause(); badAppleAudio.currentTime = 0; }
                printToConsole("Exiting Dev Mode...", "info");
                setTimeout(() => {
                    consoleLayer.classList.add("hidden-console");
                    consoleOutput.innerHTML = initialConsoleContent;
                }, 500);
                break;
            case "matrix":
                printToConsole("Wake up, Neo...", "success");
                setTimeout(() => printToConsole("The Matrix has you...", "success"), 1000);
                setTimeout(() => printToConsole("Follow the white rabbit.", "success"), 2500);
                break;
            case "bad_apple":
            case "01100010,01100001,01110000,01101100,01100101":
            case "01100010,01100001,01100100,01100001,01110000,01110000,01101100,01100101":
                setTimeout(() => {
                    playBadAppleASCII();
                }, 500);
                break;
            case "joke":
            case "jokes":
                const jokesList = [
                    "Why do programmers prefer dark mode? Because light attracts bugs! 🐛",
                    "Why did the JavaScript developer wear glasses? Because they couldn't C#! 👓",
                    "There are 10 types of people in the world: those who understand binary, and those who don't. 🤖",
                    "A SQL query walks into a bar, walks up to two tables and asks: 'Can I join you?' 🍻",
                    "Why was the computer cold? It left its Windows open! 🪟"
                ];
                printToConsole(jokesList[Math.floor(Math.random() * jokesList.length)], "info");
                break;
            case "candy":
            case "party":
                printToConsole("🍬🍭 PARTY TIME! 🎈🎉", "success");
                if (typeof launchConfetti === "function") launchConfetti();
                if (typeof playFanfare === "function") playFanfare();
                break;
            case "serious":
            case "fun":
                if (typeof applyFunMode === "function") applyFunMode(!isFunMode);
                printToConsole(isFunMode ? "🎪 Switched to Fun Mode!" : (isChristmasMode ? "🎄 Back to Christmas Mode!" : "👔 Back to Serious Mode."), "info");
                break;
            case "santa":
            case "sleigh":
                printToConsole("🎅 Ho Ho Ho! Calling Santa & Rudolph...", "success");
                setTimeout(() => {
                    if (consoleLayer) consoleLayer.classList.add("hidden-console");
                    triggerSleighFlyby(true);
                }, 550);
                break;
            case "testxmas":
            case "xmasday":
            case "dec25":
            case "previewxmas":
            case "christmastime":
                printToConsole("🎄 Starting Christmas Day (Dec 25) preview + blizzard + Santa flyby!", "success");
                printToConsole("Tip: Reopen Dev Mode and type 'resetxmas' (or refresh) to return to today.", "info");
                setTimeout(() => {
                    if (consoleLayer) consoleLayer.classList.add("hidden-console");
                    testChristmas();
                }, 650);
                break;
            case "testxmas off":
            case "resetxmas":
                resetChristmas();
                printToConsole("🔄 Restored real-time date countdown & normal snowfall.", "info");
                break;
            case "track":
            case "tracksanta":
            case "tracker":
                printToConsole("📍 Opening Santa Tracker radar...", "success");
                setTimeout(() => {
                    if (consoleLayer) consoleLayer.classList.add("hidden-console");
                    openSantaTracker();
                }, 450);
                break;
            case "jingle":
            case "bells":
                printToConsole("🔔 Playing Jingle Bells music box...", "info");
                toggleJingleBells(true);
                break;
            case "snow":
            case "blizzard":
            case "letitsnow":
                const snowOn = makeItSnow();
                printToConsole(snowOn ? "❄️ North Pole Blizzard ON! Closing console so you can enjoy the snow..." : "🌨️ Gentle snowfall restored.", "info");
                if (snowOn) {
                    setTimeout(() => {
                        if (consoleLayer) consoleLayer.classList.add("hidden-console");
                    }, 650);
                }
                break;
            case "xmas":
            case "christmas":
            case "holiday":
                if (!isChristmasEventWindow() && !isChristmasMode) {
                    isFunMode = false;
                    isChristmasMode = true;
                    isChristmasDayPreview = true;
                    applyVisualState(false);
                    printToConsole("🎄 Outside Dec 21–27 — started manual Christmas preview! Run 'resetxmas' to return.", "success");
                } else {
                    isFunMode = false;
                    isChristmasMode = !isChristmasMode;
                    if (!isChristmasMode) isChristmasDayPreview = false;
                    if (isChristmasEventWindow()) {
                        localStorage.setItem(getXmasYearKey(), isChristmasMode ? "on" : "off");
                    }
                    applyVisualState(false);
                    printToConsole(isChristmasMode ? "🎄 Merry Christmas mode ON!" : "🌑 Switched to Classic Dark mode.", "success");
                }
                break;
            case "cookies":
            case "milk":
                printToConsole("🥛🍪 Santa says THANK YOU! You're officially on the NICE list! ⭐", "success");
                playGiftPop();
                launchChristmasConfetti();
                break;
            default:
                printToConsole(`Command not found: ${cmd}`, "error");
        }
    }

    async function playBadAppleASCII() {
        const artContainer = document.createElement("pre");
        artContainer.style.color = "#00ff00";
        artContainer.style.fontFamily = "monospace";
        artContainer.style.lineHeight = "1.2";
        artContainer.style.letterSpacing = "1.5ch";
        artContainer.style.fontSize = "6px";
        artContainer.style.marginTop = "10px";
        consoleOutput.appendChild(artContainer);
        consoleLayer.scrollTop = consoleLayer.scrollHeight;

        try {
            const response = await fetch("data.txt");
            if (!response.ok) throw new Error("Could not load data.txt");
            const strin = await response.text();

            // Decode RLE Data
            let splitStuff = strin.split("m");
            let smol = [];
            for (let i = 0; i < splitStuff.length; i++) {
                if (splitStuff[i].trim() === "") continue;
                let arr = splitStuff[i].split(",");
                smol.push(arr);
            }

            for (let i = 0; i < smol.length; i++) {
                if (i > 0) {
                    smol[i].shift();
                } else if (smol.length > 0 && smol[0].length > 0) {
                    smol[0][0] = 0;
                }
                for (let j = 0; j < smol[i].length; j++) {
                    smol[i][j] = parseInt(smol[i][j]);
                }
            }

            let data = smol;
            let one = "+";
            let two = "&";
            let actualFrames = [];

            for (let j = 0; j < data.length; j++) {
                let tempFrame = "";
                let frameData = data[j];
                let x = 1;
                for (let i = 1; i <= frameData.length; i += 2) {
                    if (isNaN(frameData[i - 1]) || isNaN(frameData[i])) continue;
                    for (let c = 0; c < frameData[i]; c++) {
                        if (frameData[i - 1] == 255) {
                            tempFrame += one;
                        } else {
                            tempFrame += two;
                        }
                        x++;
                        if (x == 100) {
                            x = 1;
                            tempFrame += "\n";
                        }
                    }
                }
                if (tempFrame.trim() !== "") {
                    actualFrames.push(tempFrame);
                }
            }

            console.log(`Loaded ${actualFrames.length} frames. Playing...`, "success");

            if (badAppleInterval) clearInterval(badAppleInterval);
            if (badAppleAudio) { badAppleAudio.pause(); badAppleAudio.currentTime = 0; }

            badAppleAudio = new Audio("badApple.m4a");
            badAppleAudio.play().catch(e => printToConsole("Audio play failed: " + e.message, "error"));

            let frame = 0;
            badAppleInterval = setInterval(() => {
                if (frame >= actualFrames.length) {
                    clearInterval(badAppleInterval);
                    if (badAppleAudio) badAppleAudio.pause();
                    printToConsole("Bad Apple playback finished.", "info");
                    return;
                }

                // Approximate frame ranges for the choruses (the "best parts") at 12.4 FPS
                // Chorus 1: ~1:18 to ~1:45 (frames 950 to 1350)
                // Chorus 2: ~2:38 to ~3:05 (frames 1900 to 2350)
                const isBestPart = (frame > 950 && frame < 1350) || (frame > 1900 && frame < 2350);

                if (isBestPart) {
                    // Cycle through vibrant colors during the chorus
                    artContainer.style.color = `hsl(${(frame * 5) % 360}, 100%, 50%)`;
                } else {
                    // Default neon green for the rest of the song
                    artContainer.style.color = "#00ff00";
                }

                artContainer.textContent = actualFrames[frame];
                frame++;
            }, 1000 / 12.4); // 12.4 FPS

        } catch (e) {
            printToConsole("Error loading or parsing Bad Apple data: " + e.message, "error");
        }
    }

    // Why So Serious, Holiday & Sound Button Setup
    const seriousBtn = document.getElementById("why-so-serious-btn");
    if (seriousBtn) {
        seriousBtn.addEventListener("click", () => {
            applyFunMode(!isFunMode);
        });
    }

    const holidayBtn = document.getElementById("holiday-toggle-btn");
    if (holidayBtn) {
        holidayBtn.addEventListener("click", () => {
            if (!isChristmasEventWindow() && !isChristmasDayPreview) return;
            isFunMode = false;
            localStorage.setItem("portfolio_mode", "serious");
            isChristmasMode = !isChristmasMode;
            if (isChristmasEventWindow()) {
                localStorage.setItem(getXmasYearKey(), isChristmasMode ? "on" : "off");
            }
            applyVisualState(false);
            if (isChristmasMode) {
                playSleighBells();
                showHolidayToast("🎄 Merry Christmas mode activated!");
            } else {
                playWhoosh();
                stopJingleBells();
            }
        });
    }

    const sleighBtn = document.getElementById("santa-sleigh-btn");
    if (sleighBtn) {
        sleighBtn.addEventListener("click", () => triggerSleighFlyby(true));
    }

    const doodleScene = document.getElementById("doodle-scene");
    if (doodleScene) {
        doodleScene.addEventListener("click", () => triggerSleighFlyby(true));
        doodleScene.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                triggerSleighFlyby(true);
            }
        });
    }

    const trackBtn = document.getElementById("track-santa-btn");
    if (trackBtn) {
        trackBtn.addEventListener("click", () => {
            openSantaTracker();
            playTinyBell();
        });
    }

    const trackerCloseBtn = document.getElementById("tracker-close-btn");
    const trackerBackdrop = document.getElementById("tracker-backdrop");
    const trackerRefreshBtn = document.getElementById("tracker-refresh-btn");
    const trackerFlybyBtn = document.getElementById("tracker-flyby-btn");
    if (trackerCloseBtn) trackerCloseBtn.addEventListener("click", closeSantaTracker);
    if (trackerBackdrop) trackerBackdrop.addEventListener("click", closeSantaTracker);
    if (trackerRefreshBtn) trackerRefreshBtn.addEventListener("click", () => fetchAllSantaFeeds(true));
    if (trackerFlybyBtn) {
        trackerFlybyBtn.addEventListener("click", () => {
            closeSantaTracker();
            triggerSleighFlyby(true);
        });
    }
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeSantaTracker();
    });

    const countdownPill = document.getElementById("santa-countdown-pill");
    const statusLine = document.getElementById("santa-status-line");
    if (countdownPill) {
        countdownPill.addEventListener("click", () => {
            cycleSantaStatus();
            playTinyBell();
        });
    }
    if (statusLine) {
        statusLine.addEventListener("click", () => {
            cycleSantaStatus();
            playTinyBell();
        });
    }

    const soundBtn = document.getElementById("sound-toggle-btn");
    const soundIcon = document.getElementById("sound-icon");
    if (soundBtn && soundIcon) {
        soundIcon.textContent = soundEnabled ? "🔊" : "🔇";
        soundBtn.addEventListener("click", () => {
            soundEnabled = !soundEnabled;
            localStorage.setItem("portfolio_sound", soundEnabled ? "true" : "false");
            soundIcon.textContent = soundEnabled ? "🔊" : "🔇";
            soundBtn.title = soundEnabled ? "Sound Effects: ON" : "Sound Effects: OFF";
            if (!soundEnabled) {
                stopJingleBells();
            } else {
                playPop();
            }
        });
    }

    // Track gentle mouse X position for snowfall wind drift
    document.addEventListener("mousemove", (e) => {
        mouseWindTarget = ((e.clientX / Math.max(window.innerWidth, 1)) - 0.5) * 1.4;
    });

    // Sparkle cursor trail in fun mode
    let lastSparkleTime = 0;
    document.addEventListener("mousemove", (e) => {
        if (!isFunMode) return;
        const now = Date.now();
        if (now - lastSparkleTime > 45) {
            lastSparkleTime = now;
            spawnSparkle(e.clientX, e.clientY);
        }
    });

    // Click anywhere on empty space in fun mode to drop a sticker
    document.addEventListener("click", (e) => {
        if (!isFunMode) return;
        if (e.target.closest("a, button, input, #console-layer, .project-card, .social-media")) return;
        spawnClickSticker(e.clientX, e.clientY);
        playPop();
    });

    // Click sound on cards and buttons in fun mode
    document.addEventListener("click", (e) => {
        if (!isFunMode) return;
        if (e.target.closest(".project-card, .shiny-cta, .hero-cta, .social-media a, .nav-links a")) {
            playBoing();
        }
    });

    // Build twinkling navbar fairy lights garland
    buildChristmasLights();
    let lightsResizeTimer = null;
    window.addEventListener("resize", () => {
        clearTimeout(lightsResizeTimer);
        lightsResizeTimer = setTimeout(buildChristmasLights, 180);
    });

    // Initial holiday state resolution: event runs Dec 21–27 only (every year)
    const nowDate = new Date();
    const inEventWindow = isChristmasEventWindow(nowDate);
    const xmasYearKey = getXmasYearKey(nowDate);

    if (inEventWindow) {
        const savedYearXmas = localStorage.getItem(xmasYearKey);
        isChristmasMode = savedYearXmas !== "off";
        // First load during this year's Dec 21–27 window: prioritize the Christmas theme
        if (savedYearXmas === null) {
            localStorage.setItem(xmasYearKey, "on");
            localStorage.setItem("portfolio_mode", "serious");
            isFunMode = false;
        } else {
            isFunMode = localStorage.getItem("portfolio_mode") === "fun";
        }
    } else {
        // Strictly OFF outside Dec 21–27 regardless of past localStorage
        isChristmasMode = false;
        isFunMode = localStorage.getItem("portfolio_mode") === "fun";
    }

    applyVisualState(true);

    // Start live Santa Tracker countdown & dispatch rotation (active only when event is ON)
    if (inEventWindow) {
        updateChristmasCountdown();
    }
    setInterval(() => {
        if (isChristmasMode && !isFunMode) updateChristmasCountdown();
    }, 1000);
    setInterval(() => {
        if (isChristmasMode && !isFunMode) cycleSantaStatus();
    }, 6500);

    // Trigger an automatic gentle silent sleigh flyby shortly after load, then periodically
    setTimeout(() => {
        if (isChristmasMode && !isFunMode && !document.hidden) {
            triggerSleighFlyby(false);
        }
    }, 3800);
    setInterval(() => {
        if (isChristmasMode && !isFunMode && !document.hidden) {
            triggerSleighFlyby(false);
        }
    }, 55000);

    // Background Canvas Effect
    initCanvas();

    // Hidden helpers for the Browser DevTools Console tab
    window.testChristmas = testChristmas;
    window.previewChristmas = testChristmas;
    window.christmasDay = testChristmas;
    window.makeItSnow = makeItSnow;
    window.resetChristmas = resetChristmas;
    window.trackSanta = openSantaTracker;
    window.santaFlyby = () => triggerSleighFlyby(true);
});

// ===================================================
// AUDIO SYSTEM (Web Audio API Synthesizer)
// ===================================================
let soundEnabled = localStorage.getItem("portfolio_sound") !== "false";
let audioCtx = null;

function getAudioContext() {
    if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) audioCtx = new AudioContextClass();
    }
    if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume();
    }
    return audioCtx;
}

function playFanfare() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
    notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t = ctx.currentTime + idx * 0.08;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.4);
    });
}

function playBoing() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(750, now + 0.13);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.3);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
}

function playPop() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(700 + Math.random() * 400, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.07);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
}

function playWhoosh() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(550, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.25);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
}

// ===================================================
// CONFETTI ENGINE
// ===================================================
function launchConfetti(originX, originY) {
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#ff007f", "#ffbe0b", "#fb5607", "#ff006e", "#8338ec", "#3a86ff", "#06d6a0"];
    const shapes = ["rect", "circle", "emoji"];
    const emojis = ["🎈", "⭐", "🍭", "🎉", "🍕", "👾", "✨", "🦄"];

    let particles = [];
    const count = 130;
    const startX = originX !== undefined ? originX : window.innerWidth / 2;
    const startY = originY !== undefined ? originY : window.innerHeight / 3;

    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const velocity = Math.random() * 14 + 4;
        particles.push({
            x: startX,
            y: startY,
            vx: Math.cos(angle) * velocity,
            vy: Math.sin(angle) * velocity - 4,
            size: Math.random() * 12 + 6,
            color: colors[Math.floor(Math.random() * colors.length)],
            shape: shapes[Math.floor(Math.random() * shapes.length)],
            emoji: emojis[Math.floor(Math.random() * emojis.length)],
            rotation: Math.random() * 360,
            rotationSpeed: (Math.random() - 0.5) * 12,
            opacity: 1,
            gravity: 0.25
        });
    }

    let animId;
    function render() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let alive = false;
        particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.gravity;
            p.vx *= 0.98;
            p.rotation += p.rotationSpeed;
            p.opacity -= 0.009;

            if (p.opacity > 0) {
                alive = true;
                ctx.save();
                ctx.globalAlpha = Math.max(0, p.opacity);
                ctx.translate(p.x, p.y);
                ctx.rotate((p.rotation * Math.PI) / 180);

                if (p.shape === "rect") {
                    ctx.fillStyle = p.color;
                    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
                } else if (p.shape === "circle") {
                    ctx.fillStyle = p.color;
                    ctx.beginPath();
                    ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
                    ctx.fill();
                } else if (p.shape === "emoji") {
                    ctx.font = `${p.size * 1.4}px sans-serif`;
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.fillText(p.emoji, 0, 0);
                }
                ctx.restore();
            }
        });

        if (alive) {
            animId = requestAnimationFrame(render);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            cancelAnimationFrame(animId);
        }
    }
    render();
}

// ===================================================
// SPARKLE & STICKER STAMP PARTICLES
// ===================================================
function spawnSparkle(x, y) {
    const sparkle = document.createElement("div");
    sparkle.className = "fun-sparkle";
    const items = ["✨", "⭐", "🌟", "🎈", "🍭", "💖", "⚡"];
    sparkle.textContent = items[Math.floor(Math.random() * items.length)];
    sparkle.style.left = x + "px";
    sparkle.style.top = y + "px";
    document.body.appendChild(sparkle);
    setTimeout(() => sparkle.remove(), 750);
}

function spawnClickSticker(x, y) {
    const sticker = document.createElement("div");
    sticker.className = "click-sticker";
    const stickers = ["⭐", "🍕", "🎈", "🦄", "🚀", "🍭", "🍩", "🌈", "🍦", "🎉", "👾", "🧸"];
    sticker.textContent = stickers[Math.floor(Math.random() * stickers.length)];
    sticker.style.left = x + "px";
    sticker.style.top = y + "px";
    document.body.appendChild(sticker);
    setTimeout(() => sticker.remove(), 3500);
}

// ===================================================
// FUN MODE & CHRISTMAS THEME STATE MACHINE
// ===================================================
let isFunMode = false;
let isChristmasMode = false;
let isChristmasDayPreview = false;
let isBlizzard = false;
let mouseWindTarget = 0;
let jingleTimer = null;
let sleighActive = false;

function isChristmasEventWindow(date = new Date()) {
    return date.getMonth() === 11 && date.getDate() >= 21 && date.getDate() <= 27;
}

function getXmasYearKey(date = new Date()) {
    return `portfolio_xmas_${date.getFullYear()}`;
}

const stickerBank = ["🎮", "👾", "🚀", "⭐", "🍕", "🍭", "🎨", "🔥", "💎", "🎉", "🏆", "🍩", "🦄", "🌈", "🎈", "🍦"];

const santaDispatches = [
    "North Pole Dispatch: Checking the Nice List twice...",
    "Rudolph's nose brightness: 100% calibrated! ✨",
    "Sleigh cargo: 140+ cool projects & 2B wrapped gifts!",
    "Milk & cookies radar: Warm chocolate chip detected 🍪",
    "Elves status: Final ribbon bows in progress 🎀",
    "Weather report: Crisp northern lights & cozy snow ❄️",
    "Flight clearance: Approved by North Pole ATC 🛫"
];
let santaDispatchIndex = 0;

function cycleSantaStatus() {
    const statusText = document.getElementById("santa-status-text");
    if (!statusText) return;
    santaDispatchIndex = (santaDispatchIndex + 1) % santaDispatches.length;
    statusText.textContent = santaDispatches[santaDispatchIndex];
}

function getChristmasGreeting() {
    if (isChristmasDayPreview) return "Merry Christmas!";
    const now = new Date();
    const month = now.getMonth();
    const day = now.getDate();
    if (month === 11 && day === 24) return "Merry Christmas Eve,";
    if (month === 11 && day === 25) return "Merry Christmas!";
    if (month === 11 && day > 25) return "Happy Holidays,";
    return "Season's Greetings,";
}

function updateChristmasCountdown() {
    const el = document.getElementById("santa-countdown-text");
    if (!el) return;
    if (isChristmasDayPreview) {
        el.textContent = "🎁 It's Christmas Day! Merry Christmas!";
        return;
    }
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const day = now.getDate();

    if (month === 11 && day === 25) {
        el.textContent = "🎁 It's Christmas Day! Merry Christmas!";
        return;
    }
    if (month === 11 && day > 25) {
        el.textContent = "🎉 Merry Christmas & Happy New Year!";
        return;
    }

    const target = new Date(year, 11, 25, 0, 0, 0);
    const diff = target - now;
    if (diff <= 0) {
        el.textContent = "🎁 It's Christmas Day! Merry Christmas!";
        return;
    }
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hrs = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);
    const pad = (n) => String(n).padStart(2, "0");

    if (days === 0) {
        el.textContent = `🎅 Santa arrives in ${pad(hrs)}h ${pad(mins)}m ${pad(secs)}s`;
    } else {
        el.textContent = `🎄 ${days}d ${pad(hrs)}h ${pad(mins)}m until Christmas`;
    }
}

function buildChristmasLights() {
    const container = document.getElementById("christmas-lights");
    if (!container) return;
    const count = Math.max(12, Math.min(34, Math.floor(window.innerWidth / 58)));
    const palette = [
        { c: "#ff4d5a", g: "rgba(255, 77, 90, 0.72)" },
        { c: "#ffd166", g: "rgba(255, 209, 102, 0.78)" },
        { c: "#2ee59d", g: "rgba(46, 229, 157, 0.72)" },
        { c: "#67d4ff", g: "rgba(103, 212, 255, 0.72)" },
        { c: "#ff9f43", g: "rgba(255, 159, 67, 0.72)" }
    ];
    let html = "";
    for (let i = 0; i < count; i++) {
        const p = palette[i % palette.length];
        const cordLen = 5 + Math.round(Math.sin((i / Math.max(count - 1, 1)) * Math.PI * 5) * 4 + 4);
        const dur = (1.6 + (i % 4) * 0.45).toFixed(2);
        const delay = ((i * 0.27) % 2.4).toFixed(2);
        html += `<div class="xmas-bulb-wrap" style="--cord-len:${cordLen}px; animation-delay:${delay}s;">
            <span class="xmas-bulb-cap"></span>
            <span class="xmas-bulb" style="--bulb-color:${p.c}; --bulb-glow:${p.g}; --twinkle-dur:${dur}s; --twinkle-delay:${delay}s;"></span>
        </div>`;
    }
    container.innerHTML = html;
}

function testChristmas() {
    isFunMode = false;
    isChristmasMode = true;
    isChristmasDayPreview = true;
    isBlizzard = true;

    applyVisualState(true);
    updateChristmasCountdown();

    const statusText = document.getElementById("santa-status-text");
    if (statusText) {
        statusText.textContent = "🎄 Christmas Day LIVE: Santa is delivering gifts worldwide! 🎁";
    }

    // Scroll smoothly to the hero so the preview is front and center
    if (window.scrollY > 120) {
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    launchChristmasConfetti(window.innerWidth / 2, window.innerHeight * 0.28);
    triggerSleighFlyby(true);
    setTimeout(() => spawnParachuteGift(36), 1400);
    setTimeout(() => spawnParachuteGift(66), 3100);
    if (soundEnabled) toggleJingleBells(true);
    showHolidayToast("🎄 Christmas Day Preview + Heavy Snow ON! Run resetChristmas() to reset.");

    console.log("🎄 Christmas Day preview active! Heavy snow, Santa flyby, confetti & gifts launched. Run resetChristmas() to go back to today.");
    return "Merry Christmas! 🎅❄️";
}

function makeItSnow(enable) {
    const nextState = typeof enable === "boolean" ? enable : !isBlizzard;
    isBlizzard = nextState;

    if (isBlizzard && !isChristmasMode && !isFunMode) {
        showHolidayToast("❄️ Let it snow! Blizzard active.");
    } else if (isBlizzard && isFunMode) {
        isFunMode = false;
        isChristmasMode = true;
        applyVisualState(true);
        showHolidayToast("❄️ Switched to Christmas blizzard!");
    } else {
        showHolidayToast(isBlizzard ? "❄️ Heavy snow blizzard ON!" : "🌨️ Gentle snowfall restored.");
    }

    console.log(isBlizzard ? "❄️ Heavy snow blizzard ON! Run makeItSnow(false) to slow it down." : "🌨️ Snow slowed back to gentle flakes.");
    return isBlizzard;
}

function resetChristmas() {
    isChristmasDayPreview = false;
    isBlizzard = false;
    const inWindow = isChristmasEventWindow();
    isChristmasMode = inWindow && localStorage.getItem(getXmasYearKey()) !== "off";
    stopJingleBells();
    applyVisualState(true);
    if (isChristmasMode) updateChristmasCountdown();
    const statusText = document.getElementById("santa-status-text");
    if (statusText) statusText.textContent = santaDispatches[0];
    showHolidayToast(inWindow ? "🔄 Restored real-time Holiday view & gentle snow." : "🔄 Returned to standard portfolio.");
    console.log(inWindow ? "🔄 Christmas Day preview cleared — back to real-time date & normal snow." : "🔄 Outside Dec 21–27 — returned to standard portfolio.");
    return "Reset complete.";
}

function applyFunMode(enable, isInit = false) {
    isFunMode = enable;
    localStorage.setItem("portfolio_mode", enable ? "fun" : "serious");
    applyVisualState(isInit);
}

function applyVisualState(isInit = false) {
    const inEventOrPreview = isChristmasEventWindow() || isChristmasDayPreview;
    document.body.classList.toggle("christmas-event-active", inEventOrPreview);

    const btn = document.getElementById("why-so-serious-btn");
    const holidayBtn = document.getElementById("holiday-toggle-btn");
    const holidayIcon = document.getElementById("holiday-icon");
    const banner = document.getElementById("fun-banner");

    const brandLogo = document.getElementById("brand-logo");
    const navAbout = document.getElementById("nav-about");
    const navProjects = document.getElementById("nav-projects");
    const navContact = document.getElementById("nav-contact");
    const devModeLink = document.querySelector("#dev-mode-btn a");
    const heroBadge = document.getElementById("hero-badge");
    const greetings = document.getElementById("greetings");
    const heroTitle = document.getElementById("hero-title");
    const heroSubtitle = document.getElementById("hero-subtitle");
    const heroCta = document.getElementById("hero-cta");
    const projectsTitle = document.getElementById("projects-title");
    const contactText = document.getElementById("contact-text");
    const footerText = document.getElementById("footer-text");
    const year = new Date().getFullYear();

    // Ensure original CTA text is captured before any theme modifies it
    document.querySelectorAll(".project-card .shiny-cta").forEach((cta) => {
        if (!cta.dataset.origText) cta.dataset.origText = cta.textContent;
    });

    if (isFunMode) {
        closeSantaTracker();
        document.body.classList.remove("christmas-mode");
        document.body.classList.add("fun-mode");
        document.title = "Akshar's Fun Zone! 🎪";
        stopJingleBells();

        if (!isInit) {
            document.body.classList.add("rumble");
            setTimeout(() => document.body.classList.remove("rumble"), 450);
            playFanfare();
            if (btn) {
                const rect = btn.getBoundingClientRect();
                launchConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2);
            } else {
                launchConfetti();
            }
            if (banner) {
                banner.classList.add("show");
                setTimeout(() => banner.classList.remove("show"), 2200);
            }
        }

        if (btn) {
            btn.innerHTML = `<span class="btn-icon">👔</span><span class="btn-text">Back to Serious</span>`;
            btn.setAttribute("title", "Aww, back to normal mode?");
        }
        if (holidayBtn && holidayIcon) {
            holidayIcon.textContent = "🎄";
            holidayBtn.title = "Switch to Christmas Santa Mode!";
        }

        if (brandLogo) brandLogo.textContent = "✨ Akshar's Fun Zone 🎪";
        if (navAbout) navAbout.textContent = "Me! 🙋‍♂️";
        if (navProjects) navProjects.textContent = "Toy Box 🕹️";
        if (navContact) navContact.textContent = "Say Hi! 📬";
        if (devModeLink) devModeLink.textContent = "Secret Lab 🧪";
        if (heroBadge) heroBadge.textContent = "🎮 Chief Fun Officer & Game Maker 🎨";
        if (greetings) greetings.textContent = "YOOOO WHATS UP! 👋";
        if (heroTitle) heroTitle.textContent = "I'm Akshar! 🌟";
        if (heroSubtitle) heroSubtitle.textContent = "Welcome to my crazy digital playground! Building games, making cool apps, eating snacks & creating pure magic. 🍕🕹️";
        if (heroCta) heroCta.textContent = "🛝 DIVE INTO THE TOY BOX!";
        if (projectsTitle) projectsTitle.textContent = "🎒 The Ultimate Arcade (140+ Projects!) 🕹️";
        if (contactText) contactText.textContent = "Wanna build a treehouse together? Or just talk? 🏰";
        if (footerText) footerText.innerHTML = `© <span id="year">${year}</span> Akshar Pandey. Powered by 100% juice boxes, curiosity & glitter! ✨🎈`;

        document.querySelectorAll(".project-card").forEach((card, idx) => {
            if (!card.dataset.sticker) {
                card.dataset.sticker = stickerBank[idx % stickerBank.length];
            }
            const cta = card.querySelector(".shiny-cta");
            if (cta) {
                const orig = cta.dataset.origText || "";
                if (orig.includes("Policy")) cta.textContent = "Read Rules! 📜";
                else if (orig.includes("🔒")) cta.textContent = "Sneak In! 🕵️";
                else cta.textContent = "Play Now! 🚀";
            }
        });
    } else if (isChristmasMode) {
        document.body.classList.remove("fun-mode");
        document.body.classList.add("christmas-mode");
        document.title = "Akshar Pandey | Merry Christmas! 🎄";

        if (btn) {
            btn.innerHTML = `<span class="btn-icon">🤡</span><span class="btn-text">Why So Serious?</span>`;
            btn.setAttribute("title", "Transform into fun kid mode!");
        }
        if (holidayBtn && holidayIcon) {
            holidayIcon.textContent = "🎄";
            holidayBtn.title = "Christmas Theme: ON (Click for Classic Dark)";
        }

        if (brandLogo) brandLogo.textContent = "Akshar Pandey";
        if (navAbout) navAbout.textContent = "Workshop";
        if (navProjects) navProjects.textContent = "Gifts";
        if (navContact) navContact.textContent = "Wishlist";
        if (devModeLink) devModeLink.textContent = "Dev Mode";
        if (heroBadge) heroBadge.textContent = "🎅 North Pole Edition • Dev & Designer";
        if (greetings) greetings.textContent = getChristmasGreeting();
        if (heroTitle) heroTitle.textContent = "I'm Akshar Pandey";
        if (heroSubtitle) heroSubtitle.textContent = "Wishing you a cozy, magical Christmas! Explore 140+ handcrafted apps, games & holiday experiments straight from my coding workshop. 🎁";
        if (heroCta) heroCta.textContent = "Unwrap My Work 🎁";
        if (projectsTitle) projectsTitle.textContent = "Santa's Workshop of Works";
        if (contactText) contactText.textContent = "Send a holiday wish — or let's build something magical together!";
        if (footerText) footerText.innerHTML = `© <span id="year">${year}</span> Akshar Pandey. Merry Christmas &amp; Happy Holidays! 🎄☃️`;

        document.querySelectorAll(".project-card").forEach((card) => {
            card.removeAttribute("data-sticker");
            const cta = card.querySelector(".shiny-cta");
            if (cta) {
                const orig = cta.dataset.origText || "";
                if (orig.includes("Policy")) cta.textContent = "Read Rules 📜";
                else if (orig.includes("🔒")) cta.textContent = "Nice List Only 🔒";
                else cta.textContent = "Unwrap Gift 🎁";
            }
        });
    } else {
        closeSantaTracker();
        document.body.classList.remove("fun-mode", "christmas-mode");
        document.title = "Akshar Pandey | Developer";
        stopJingleBells();

        if (!isInit) {
            playWhoosh();
        }

        if (btn) {
            btn.innerHTML = `<span class="btn-icon">🤡</span><span class="btn-text">Why So Serious?</span>`;
            btn.setAttribute("title", "Transform into fun kid mode!");
        }
        if (holidayBtn && holidayIcon) {
            holidayIcon.textContent = "❄️";
            holidayBtn.title = "Christmas Theme: OFF (Click to turn ON!)";
        }

        if (brandLogo) brandLogo.textContent = "Akshar Pandey";
        if (navAbout) navAbout.textContent = "About";
        if (navProjects) navProjects.textContent = "Projects";
        if (navContact) navContact.textContent = "Contact";
        if (devModeLink) devModeLink.textContent = "Dev Mode";
        if (heroBadge) heroBadge.textContent = "Developer & Designer";

        const hrs = new Date().getHours();
        let greet = 'Good Evening';
        if (hrs < 12) greet = 'Good Morning';
        else if (hrs < 17) greet = 'Good Afternoon';
        if (greetings) greetings.textContent = greet + ",";

        if (heroTitle) heroTitle.textContent = "I'm Akshar Pandey";
        if (heroSubtitle) heroSubtitle.textContent = "Building clean, high-performance applications and digital experiences with a touch of magic.";
        if (heroCta) heroCta.textContent = "View My Work";
        if (projectsTitle) projectsTitle.textContent = "Selected Works";
        if (contactText) contactText.textContent = "Let's work together.";
        if (footerText) footerText.innerHTML = `© <span id="year">${year}</span> Akshar Pandey. All rights reserved.`;

        document.querySelectorAll(".project-card").forEach((card) => {
            card.removeAttribute("data-sticker");
            const cta = card.querySelector(".shiny-cta");
            if (cta && cta.dataset.origText) {
                cta.textContent = cta.dataset.origText;
            }
        });
    }
}

// ===================================================
// FESTIVE AUDIO (Sleigh Bells, Jingle Bells & Chimes)
// ===================================================
function playTinyBell() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1318.5, 1975.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.04);
        gain.gain.setValueAtTime(0.08, now + i * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.04);
        osc.stop(now + i * 0.04 + 0.48);
    });
}

function playSleighBells() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Sparkling metallic jingle bell shakes
    for (let burst = 0; burst < 4; burst++) {
        const t = now + burst * 0.22;
        [2093, 2637, 3136, 3520].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(freq + Math.random() * 60, t + idx * 0.015);
            gain.gain.setValueAtTime(0.045, t + idx * 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.18 + idx * 0.02);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t + idx * 0.015);
            osc.stop(t + 0.22 + idx * 0.02);
        });
    }
}

function playGiftPop() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const notes = [587.33, 783.99, 987.77, 1174.66];
    notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t = ctx.currentTime + i * 0.055;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.38);
    });
}

function stopJingleBells() {
    if (jingleTimer) {
        clearTimeout(jingleTimer);
        jingleTimer = null;
    }
    const jingleBtn = document.getElementById("jingle-btn");
    if (jingleBtn) jingleBtn.classList.remove("playing");
}

function toggleJingleBells(forcePlay = false) {
    const jingleBtn = document.getElementById("jingle-btn");
    if (jingleTimer && !forcePlay) {
        stopJingleBells();
        return;
    }
    if (!soundEnabled) {
        showHolidayToast("🔇 Unmute the speaker icon to hear Jingle Bells!");
        return;
    }
    stopJingleBells();
    const ctx = getAudioContext();
    if (!ctx) return;

    // Classic Jingle Bells chorus notes (frequency, duration in seconds)
    const melody = [
        [659.25, 0.22], [659.25, 0.22], [659.25, 0.44],
        [659.25, 0.22], [659.25, 0.22], [659.25, 0.44],
        [659.25, 0.22], [783.99, 0.22], [523.25, 0.32], [587.33, 0.14], [659.25, 0.72],
        [698.46, 0.22], [698.46, 0.22], [698.46, 0.32], [698.46, 0.14],
        [698.46, 0.22], [659.25, 0.22], [659.25, 0.22], [659.25, 0.14], [659.25, 0.14],
        [659.25, 0.22], [587.33, 0.22], [587.33, 0.22], [659.25, 0.22], [587.33, 0.42], [783.99, 0.56]
    ];

    if (jingleBtn) jingleBtn.classList.add("playing");
    showHolidayToast("🎵 Jingle bells, jingle bells...");

    let step = 0;
    function nextNote() {
        if (step >= melody.length || !soundEnabled) {
            stopJingleBells();
            return;
        }
        const [freq, dur] = melody[step++];
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime;
        osc.type = "triangle";
        overtone.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        overtone.frequency.setValueAtTime(freq * 2, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur * 1.15);
        osc.connect(gain);
        overtone.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        overtone.start(t);
        osc.stop(t + dur * 1.2);
        overtone.stop(t + dur * 1.2);
        jingleTimer = setTimeout(nextNote, dur * 1000);
    }
    nextNote();
}

// ===================================================
// INTERACTIVE SANTA SLEIGH FLYBY & PARACHUTING GIFTS
// ===================================================
function launchChristmasConfetti(originX, originY) {
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#e63946", "#ffd166", "#2ee59d", "#ffffff", "#67d4ff"];
    const emojis = ["🎄", "⭐", "🎁", "❄️", "🍪", "✨"];
    const startX = originX !== undefined ? originX : window.innerWidth / 2;
    const startY = originY !== undefined ? originY : window.innerHeight / 2;
    const particles = [];

    for (let i = 0; i < 60; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 10 + 3;
        particles.push({
            x: startX,
            y: startY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 3,
            size: Math.random() * 9 + 5,
            color: colors[i % colors.length],
            emoji: i % 5 === 0 ? emojis[i % emojis.length] : null,
            rot: Math.random() * 360,
            rotSpeed: (Math.random() - 0.5) * 10,
            opacity: 1
        });
    }

    function frame() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let alive = false;
        particles.forEach((p) => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.22;
            p.vx *= 0.985;
            p.rot += p.rotSpeed;
            p.opacity -= 0.014;
            if (p.opacity > 0) {
                alive = true;
                ctx.save();
                ctx.globalAlpha = Math.max(0, p.opacity);
                ctx.translate(p.x, p.y);
                ctx.rotate((p.rot * Math.PI) / 180);
                if (p.emoji) {
                    ctx.font = `${p.size * 1.9}px sans-serif`;
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.fillText(p.emoji, 0, 0);
                } else {
                    ctx.fillStyle = p.color;
                    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
                }
                ctx.restore();
            }
        });
        if (alive) requestAnimationFrame(frame);
        else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    frame();
}

const giftMessages = [
    "🍪 Milk & cookies delivered to Santa!",
    "⭐ Confirmed: You made the NICE list!",
    "🦌 Rudolph says: Merry Christmas!",
    "🎁 Unwrapped bonus holiday joy!",
    "☕ Hot cocoa & marshmallows unlocked!",
    "✨ Wishing you an awesome 2027!"
];

function showHolidayToast(msg) {
    const layer = document.getElementById("gift-toast-layer");
    if (!layer) return;
    const toast = document.createElement("div");
    toast.className = "gift-toast";
    toast.textContent = msg;
    layer.appendChild(toast);
    setTimeout(() => toast.remove(), 3300);
}

function spawnParachuteGift(leftPercent) {
    const layer = document.getElementById("sky-sleigh-layer");
    if (!layer || !isChristmasMode || isFunMode) return;
    const gift = document.createElement("div");
    gift.className = "falling-gift";
    gift.style.left = `${leftPercent}vw`;
    gift.style.top = "18vh";
    gift.title = "Click to unwrap!";
    const icons = ["🎁", "🎀", "🧸", "🍪"];
    gift.innerHTML = `<div class="gift-chute"></div><div class="gift-lines"></div><div class="gift-box-icon">${icons[Math.floor(Math.random() * icons.length)]}</div>`;
    gift.addEventListener("click", (e) => {
        e.stopPropagation();
        playGiftPop();
        launchChristmasConfetti(e.clientX, e.clientY);
        showHolidayToast(giftMessages[Math.floor(Math.random() * giftMessages.length)]);
        gift.remove();
    });
    layer.appendChild(gift);
    setTimeout(() => gift.remove(), 7600);
}

function triggerSleighFlyby(withSound = true) {
    const layer = document.getElementById("sky-sleigh-layer");
    if (!layer || !isChristmasMode || isFunMode) return;
    if (withSound) playSleighBells();

    if (sleighActive) {
        spawnParachuteGift(20 + Math.random() * 60);
        return;
    }
    sleighActive = true;

    const sleigh = document.createElement("div");
    sleigh.className = "sky-sleigh-runner";
    sleigh.innerHTML = `
      <svg viewBox="0 0 540 130" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Stardust trail -->
        <path d="M12 86 Q60 98 110 74" stroke="#ffd166" stroke-width="3.5" stroke-dasharray="4 8" stroke-linecap="round" opacity="0.85"/>
        <path d="M24 100 Q72 108 116 86" stroke="#ffffff" stroke-width="2" stroke-dasharray="2 10" stroke-linecap="round" opacity="0.7"/>
        <!-- Reins -->
        <path d="M180 72 Q226 84 292 58 Q336 48 378 46 Q424 41 466 34" stroke="#ffd166" stroke-width="2" stroke-linecap="round"/>
        <!-- Sleigh & Santa -->
        <g transform="translate(86, 34)">
          <rect x="20" y="18" width="22" height="20" rx="3" fill="#2ee59d" stroke="#091729" stroke-width="1.2"/>
          <path d="M31 18V38M20 28H42" stroke="#ffd166" stroke-width="2.5"/>
          <rect x="10" y="26" width="18" height="16" rx="2" fill="#ffd166" stroke="#091729" stroke-width="1.2"/>
          <path d="M19 26V42" stroke="#e63946" stroke-width="2.4"/>
          <ellipse cx="66" cy="30" rx="13" ry="14" fill="#e63946"/>
          <rect x="54" y="31" width="24" height="5" rx="2" fill="#1f2937"/>
          <rect x="63" y="30.5" width="6" height="6" rx="1" fill="#ffd166"/>
          <path d="M57 24 C49 18, 45 11, 42 7" stroke="#e63946" stroke-width="7" stroke-linecap="round"/>
          <circle cx="41" cy="6" r="4" fill="#fffdf7"/>
          <circle cx="68" cy="15" r="9" fill="#fbd1b7"/>
          <path d="M59 17 C59 28, 78 29, 78 17 C73 19, 65 19, 59 17 Z" fill="#fffdf7"/>
          <circle cx="72" cy="14" r="1.4" fill="#1f2937"/>
          <path d="M59 12 C61 0, 74 -1, 77 9 Z" fill="#e63946"/>
          <circle cx="51" cy="14" r="3.4" fill="#fffdf7"/>
          <rect x="58" y="10" width="20" height="4.5" rx="2.2" fill="#fffdf7"/>
          <path d="M4 34 C6 52, 18 58, 42 58 L80 58 C94 58, 100 48, 99 34 C95 36, 88 36, 83 31 L74 40 L14 40 C11 35, 9 29, 4 34 Z" fill="#e63946" stroke="#7a0b15" stroke-width="1.5"/>
          <path d="M8 38 C20 38, 28 43, 42 43 L80 43 C88 43, 94 37, 97 34" stroke="#ffd166" stroke-width="2.5"/>
          <path d="M0 64 L82 64 C96 64, 106 54, 106 42" stroke="#ffd166" stroke-width="4" stroke-linecap="round" fill="none"/>
          <path d="M22 57 L18 64 M64 57 L68 64" stroke="#f4b942" stroke-width="3.2" stroke-linecap="round"/>
        </g>
        <!-- Reindeer 1 -->
        <g transform="translate(248, 42)">
          <path d="M14 28 L3 40 M18 30 L10 42 M36 26 L48 34 M40 28 L52 40" stroke="#7c4a26" stroke-width="4" stroke-linecap="round"/>
          <ellipse cx="28" cy="24" rx="18" ry="10" fill="#9c6239" transform="rotate(-12 28 24)"/>
          <circle cx="9" cy="23" r="3.4" fill="#fffdf7"/>
          <path d="M39 18 L46 5 L56 7 L55 14 L46 20 Z" fill="#9c6239"/>
          <ellipse cx="53" cy="8" rx="7.5" ry="5" fill="#9c6239"/>
          <path d="M50 4 L46 -6 M52 3 L55 -7 M54 -2 L60 -4" stroke="#5c361a" stroke-width="2" stroke-linecap="round"/>
          <path d="M40 14 Q45 18 50 16" stroke="#e63946" stroke-width="2.8" fill="none"/>
          <circle cx="46" cy="18.5" r="2.2" fill="#ffd166"/>
          <circle cx="55" cy="7.2" r="1.2" fill="#1f2937"/>
        </g>
        <!-- Reindeer 2 -->
        <g transform="translate(334, 30)">
          <path d="M14 28 L3 40 M18 30 L10 42 M36 26 L48 34 M40 28 L52 40" stroke="#6f4020" stroke-width="4" stroke-linecap="round"/>
          <ellipse cx="28" cy="24" rx="18" ry="10" fill="#8b552e" transform="rotate(-12 28 24)"/>
          <circle cx="9" cy="23" r="3.4" fill="#fffdf7"/>
          <path d="M39 18 L46 5 L56 7 L55 14 L46 20 Z" fill="#8b552e"/>
          <ellipse cx="53" cy="8" rx="7.5" ry="5" fill="#8b552e"/>
          <path d="M50 4 L46 -6 M52 3 L55 -7 M54 -2 L60 -4" stroke="#4d2b13" stroke-width="2" stroke-linecap="round"/>
          <path d="M40 14 Q45 18 50 16" stroke="#e63946" stroke-width="2.8" fill="none"/>
          <circle cx="46" cy="18.5" r="2.2" fill="#ffd166"/>
          <circle cx="55" cy="7.2" r="1.2" fill="#1f2937"/>
        </g>
        <!-- Rudolph -->
        <g transform="translate(422, 18)">
          <path d="M14 28 L3 40 M18 30 L10 42 M36 26 L48 34 M40 28 L52 40" stroke="#7c4a26" stroke-width="4" stroke-linecap="round"/>
          <ellipse cx="28" cy="24" rx="19" ry="11" fill="#a8683a" transform="rotate(-12 28 24)"/>
          <circle cx="9" cy="23" r="3.8" fill="#fffdf7"/>
          <path d="M39 18 L47 4 L58 6 L57 14 L46 20 Z" fill="#a8683a"/>
          <ellipse cx="54" cy="8" rx="8" ry="5.5" fill="#a8683a"/>
          <path d="M50 3 L45 -8 M53 2 L56 -9 M55 -2 L61 -5" stroke="#5c361a" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M40 14 Q45 18 50 16" stroke="#2ee59d" stroke-width="3" fill="none"/>
          <circle cx="46" cy="18.5" r="2.4" fill="#ffd166"/>
          <circle cx="56" cy="7.2" r="1.3" fill="#1f2937"/>
          <circle cx="63" cy="8.5" r="10" fill="#ff2a4b" opacity="0.45"/>
          <circle cx="63" cy="8.5" r="3.6" fill="#ff2a4b"/>
          <circle cx="62" cy="7.5" r="1.1" fill="#ffd6de"/>
        </g>
      </svg>
    `;
    layer.appendChild(sleigh);

    // Drop 3 clickable parachuting gifts across the sky!
    setTimeout(() => spawnParachuteGift(22), 2300);
    setTimeout(() => spawnParachuteGift(52), 4300);
    setTimeout(() => spawnParachuteGift(78), 6100);

    if (withSound) {
        showHolidayToast("🎅 Ho Ho Ho! Click the parachuting gifts!");
    }

    setTimeout(() => {
        sleigh.remove();
        sleighActive = false;
    }, 9200);
}

// ===================================================
// LIVE MULTI-SOURCE SANTA TRACKER MODAL
// Browser-CORS-friendly real feeds:
//   - Google Santa Tracker API + Firebase route JSON
//   - Open-Meteo live weather at Santa's coordinates
//   - Where The ISS At? live orbital station position
//   - NOAA SWPC planetary Kp-index (Aurora Borealis)
// ===================================================
const GOOGLE_SANTA_INFO_BASE = "https://santa-api.appspot.com/info?client=web&language=en&fingerprint=&routeOffset=0&streamOffset=0";
const GOOGLE_SANTA_ROUTE_LATEST = "https://firebasestorage.googleapis.com/v0/b/santa-tracker-firebase.appspot.com/o/route%2Fsanta_en.json?alt=media";
const ISS_LIVE_URL = "https://api.wheretheiss.at/v1/satellites/25544";
const NOAA_KP_URL = "https://services.swpc.noaa.gov/json/planetary_k_index_1m.json";

let trackerUpdateTimer = null;
let trackerPollTimer = null;
let trackerIsOpen = false;
let trackerFetching = false;

const liveTrackerState = {
    googleInfo: null,
    serverClockOffsetMs: 0,
    destinations: [],
    staleRouteYearSeen: null,
    weather: null,
    weatherCoordsKey: null,
    iss: null,
    auroraKp: null,
    lastSync: null,
    feeds: {
        google: { state: "idle", label: "Checking…" },
        weather: { state: "idle", label: "Checking…" },
        iss: { state: "idle", label: "Checking…" },
        aurora: { state: "idle", label: "Checking…" }
    }
};

            function escapeTrackerText(str) {
                return String(str ?? "")
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")
                    .replace(/"/g, "&quot;");
    }

    function latLngToSvg(lat, lng) {
        const x = Math.max(0, Math.min(900, (lng + 180) * 2.5));
        const y = Math.max(0, Math.min(420, (90 - lat) * 2.8));
        return { x, y };
    }

    function wmoWeatherLabel(code) {
        if (code === 0) return "Clear sky";
        if (code <= 3) return "Partly cloudy";
        if (code === 45 || code === 48) return "Freezing fog";
        if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "Rain / sleet";
        if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "Snowfall ❄️";
        if (code >= 95) return "Stormy";
        return "Polar air";
    }

    function formatDurationShort(ms) {
        const totalSec = Math.max(0, Math.floor(ms / 1000));
        const h = Math.floor(totalSec / 3600);
        const m = Math.floor((totalSec % 3600) / 60);
        const s = totalSec % 60;
        if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h ${m}m`;
        return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
    }

    async function fetchJsonWithTimeout(url, timeoutMs = 7000) {
        const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
        try {
            const res = await fetch(url, {
                method: "GET",
                mode: "cors",
                cache: "no-store",
                signal: controller ? controller.signal : undefined
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return await res.json();
        } finally {
            if (timer) clearTimeout(timer);
        }
        }

        function setFeedPill(id, state, label) {
            liveTrackerState.feeds[id] = { state, label };
            const pill = document.getElementById(`feed-${id}`);
            const text = document.getElementById(`feed-${id}-status`);
            if (pill) {
                pill.classList.remove("live", "warn", "error");
                if (state === "live" || state === "warn" || state === "error") {
                    pill.classList.add(state);
                }
            }
                if (text) text.textContent = label;
            }

function normalizeGoogleDestinations(rawDestinations, liveInfo = null) {
    if (!Array.isArray(rawDestinations) || rawDestinations.length === 0) return { list: [], routeYear: null, liveSynced: false };

    const parsed = rawDestinations
        .map((d) => {
            const lat = d.location ? d.location.lat : d.position ? d.position.lat : null;
            const lng = d.location ? d.location.lng : d.position ? d.position.lng : null;
            if (typeof lat !== "number" || typeof lng !== "number") return null;
            const arr = Number(d.arrival);
            const dep = Number(d.departure);
            if (!Number.isFinite(arr) || !Number.isFinite(dep)) return null;
            return {
                id: d.id || d.city || "stop",
                city: d.city || "Unknown",
                region: d.region || d.country || "",
                lat,
                lng,
                arrival: arr,
                departure: dep,
                presentsDelivered: Number(d.presentsDelivered) || 0,
                altitude: d.details && typeof d.details.altitude === "number" ? d.details.altitude : null,
                tempC: d.details && d.details.weather && typeof d.details.weather.tempC === "number" ? d.details.weather.tempC : null
            };
        })
        .filter(Boolean);

    if (parsed.length === 0) return { list: [], routeYear: null, liveSynced: false };

    // Anchor route onto Google's live takeoff + duration timestamps from /info.
    // Google's /info takeoff can sit ~1 min before the top-of-the-hour departure (e.g. 09:59:03Z vs 10:00:00Z).
    const rawTakeoff = liveInfo && Number.isFinite(Number(liveInfo.takeoff)) ? Number(liveInfo.takeoff) : null;
    const takeoff = rawTakeoff ? Math.ceil(rawTakeoff / 60000) * 60000 : null;
    const duration = liveInfo && Number.isFinite(Number(liveInfo.duration)) && Number(liveInfo.duration) > 0
        ? Number(liveInfo.duration)
        : null;

    if (takeoff && duration && parsed.length >= 2) {
        const baseStart = parsed[0].departure || parsed[0].arrival;
        const baseEnd = parsed[parsed.length - 1].departure;
        const baseSpan = Math.max(1, baseEnd - baseStart);
        parsed.forEach((s) => {
            s.arrival = takeoff + ((s.arrival - baseStart) / baseSpan) * duration;
            s.departure = takeoff + ((s.departure - baseStart) / baseSpan) * duration;
        });
        return { list: parsed, routeYear: new Date(takeoff).getUTCFullYear(), liveSynced: true };
    }

    const routeYear = new Date(parsed[0].arrival).getUTCFullYear();
    return { list: parsed, routeYear, liveSynced: false };
}

function getGoogleServerNow() {
    return Date.now() + (liveTrackerState.serverClockOffsetMs || 0);
}

function computeRealSantaPosition() {
    const list = liveTrackerState.destinations;
    const now = getGoogleServerNow();
    if (!list.length) {
        const info = liveTrackerState.googleInfo;
        const rawTakeoffMs = info && Number.isFinite(Number(info.takeoff || info.departure))
            ? Number(info.takeoff || info.departure)
            : null;
        const takeoffMs = rawTakeoffMs ? Math.ceil(rawTakeoffMs / 60000) * 60000 : null;
        return {
            phase: takeoffMs && takeoffMs > now ? "preflight" : "offline",
            source: liveTrackerState.staleRouteYearSeen ? `Awaiting ${new Date(now).getUTCFullYear()} route` : "North Pole",
            lat: 89.9,
            lng: 0,
            label: liveTrackerState.staleRouteYearSeen ? `Waiting for ${new Date(now).getUTCFullYear()} live route` : "Waiting for Google Santa API",
            nextLabel: takeoffMs && takeoffMs > now ? "Scheduled takeoff" : "North Pole Village",
            etaMs: takeoffMs && takeoffMs > now ? takeoffMs - now : null,
            presents: null,
            segIdx: -1
        };
    }

                const first = list[0];
                const last = list[list.length - 1];

                if (now < first.departure) {
                    const nextStop = list[1] || first;
                    return {
                        phase: "preflight",
                        source: "Google Santa API",
                        lat: first.lat,
                        lng: first.lng,
                        label: `${first.city}${first.region ? ", " + first.region : ""}`,
                        nextLabel: `${nextStop.city}${nextStop.region ? ", " + nextStop.region : ""}`,
                        etaMs: first.departure - now,
                        presents: 0,
                        segIdx: 0
                    };
                }

                if (now >= last.departure) {
                    return {
                        phase: "complete",
                        source: "Google Santa API",
                        lat: last.lat,
                        lng: last.lng,
                        label: `${last.city}${last.region ? ", " + last.region : ""}`,
                        nextLabel: "Mission Complete",
                        etaMs: null,
                        presents: last.presentsDelivered,
                        segIdx: list.length - 1
                    };
                }

                for (let i = 0; i < list.length; i++) {
                    const stop = list[i];
                    if (now >= stop.arrival && now <= stop.departure) {
                        const nextStop = list[i + 1] || stop;
                        return {
                            phase: "stopped",
                            source: "Google Santa API",
                            lat: stop.lat,
                            lng: stop.lng,
                            label: `${stop.city}${stop.region ? ", " + stop.region : ""}`,
                            nextLabel: `${nextStop.city}${nextStop.region ? ", " + nextStop.region : ""}`,
                            etaMs: Math.max(0, nextStop.arrival - now),
                            presents: stop.presentsDelivered,
                            segIdx: i
                        };
                    }
                    const nextStop = list[i + 1];
                    if (nextStop && now > stop.departure && now < nextStop.arrival) {
                        const frac = (now - stop.departure) / Math.max(1, nextStop.arrival - stop.departure);
                        // Shortest longitude interpolation across the antimeridian
                        let dLng = nextStop.lng - stop.lng;
                        if (dLng > 180) dLng -= 360;
                        if (dLng < -180) dLng += 360;
                        let lng = stop.lng + dLng * frac;
                        if (lng > 180) lng -= 360;
                        if (lng < -180) lng += 360;
                        const lat = stop.lat + (nextStop.lat - stop.lat) * frac;
                        const presents = Math.round(stop.presentsDelivered + (nextStop.presentsDelivered - stop.presentsDelivered) * frac);
                        return {
                            phase: "transit",
                            source: "Google Santa API",
                            lat,
                            lng,
                            label: `En route from ${stop.city}`,
                            nextLabel: `${nextStop.city}${nextStop.region ? ", " + nextStop.region : ""}`,
                            etaMs: nextStop.arrival - now,
                            presents,
                            segIdx: i
                        };
                    }
                }

                return {
                    phase: "preflight",
                    source: "Google Santa API",
                    lat: first.lat,
                    lng: first.lng,
                    label: first.city,
                    nextLabel: list[1] ? list[1].city : first.city,
                    etaMs: null,
                    presents: first.presentsDelivered,
                    segIdx: 0
                };
            }

            function buildRoutePathD(stops) {
                let d = "";
                let prevX = null;
                for (let i = 0; i < stops.length; i++) {
                    const pt = latLngToSvg(stops[i].lat, stops[i].lng);
                    if (prevX === null || Math.abs(pt.x - prevX) > 450) {
                        d += `M${pt.x.toFixed(1)},${pt.y.toFixed(1)} `;
                    } else {
                        d += `L${pt.x.toFixed(1)},${pt.y.toFixed(1)} `;
                    }
                    prevX = pt.x;
                }
                return d.trim();
            }

            function renderSantaTrackerMap() {
                const bgPath = document.getElementById("santa-route-bg");
                const activePath = document.getElementById("santa-route-active");
                const stopsGroup = document.getElementById("santa-map-stops");
                const marker = document.getElementById("santa-map-marker");
                const modeLabel = document.getElementById("tracker-mode-label");
                const locEl = document.getElementById("tracker-location");
                const coordsEl = document.getElementById("tracker-coords");
                const nextEl = document.getElementById("tracker-next-stop");
                const etaEl = document.getElementById("tracker-eta");
                const giftsEl = document.getElementById("tracker-gifts");
                const giftsSubEl = document.getElementById("tracker-gifts-sub");
                const weatherEl = document.getElementById("tracker-weather");
                const weatherSubEl = document.getElementById("tracker-weather-sub");
                const updatedEl = document.getElementById("tracker-updated");

                if (!bgPath || !activePath || !stopsGroup || !marker) return;

                const pos = computeRealSantaPosition();
                const list = liveTrackerState.destinations;

                // Route & stops from real Google Santa Tracker destinations JSON
                if (list.length > 0) {
                    bgPath.setAttribute("d", buildRoutePathD(list));
                    if (pos.phase === "preflight" || pos.phase === "offline") {
                        activePath.setAttribute("d", "");
                    } else if (pos.phase === "complete") {
                        activePath.setAttribute("d", buildRoutePathD(list));
                    } else if (pos.segIdx >= 0) {
                        const done = list.slice(0, pos.segIdx + 1).concat([{ lat: pos.lat, lng: pos.lng }]);
                        activePath.setAttribute("d", buildRoutePathD(done));
                    }

                        // Thin out markers cleanly if Google route has hundreds of stops
                        const stride = list.length > 60 ? Math.ceil(list.length / 45) : 1;
                        let dotsHtml = "";
                        for (let i = 0; i < list.length; i += stride) {
                            const stop = list[i];
                            const pt = latLngToSvg(stop.lat, stop.lng);
                            const visited = pos.phase === "complete" || (pos.segIdx >= 0 && i <= pos.segIdx && pos.phase !== "preflight");
                            const color = visited ? "#ffd166" : "rgba(255,255,255,0.45)";
                            const title = escapeTrackerText(`${stop.city}${stop.region ? ", " + stop.region : ""}`);
                            dotsHtml += `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${visited ? 3.2 : 2.1}" fill="${color}"><title>${title}</title></circle>`;
                        }
                        stopsGroup.innerHTML = dotsHtml;
                    } else {
                        bgPath.setAttribute("d", "");
                        activePath.setAttribute("d", "");
                        stopsGroup.innerHTML = "";
                    }

                        // Real-time ISS orbital position (api.wheretheiss.at)
                        const issGroup = document.getElementById("santa-map-iss");
                        if (issGroup) {
                            if (liveTrackerState.iss) {
                                const iss = liveTrackerState.iss;
                                const pt = latLngToSvg(iss.lat, iss.lng);
                                const title = escapeTrackerText(`ISS Live • ${iss.lat.toFixed(1)}°, ${iss.lng.toFixed(1)}° • Alt ${Math.round(iss.altKm)} km • ${Math.round(iss.velKmh).toLocaleString()} km/h`);
                                issGroup.innerHTML = `<g transform="translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})"><circle r="9" fill="rgba(103,212,255,0.22)" stroke="#67d4ff" stroke-width="1.2"><title>${title}</title></circle><text y="4" text-anchor="middle" font-size="11"><title>${title}</title>🛰️</text></g>`;
                            } else {
                                issGroup.innerHTML = "";
                            }
                        }

                        const markerPt = latLngToSvg(pos.lat, pos.lng);
                        const safeX = Math.max(20, Math.min(880, markerPt.x));
                        const safeY = Math.max(20, Math.min(400, markerPt.y));
                        marker.setAttribute("transform", `translate(${safeX.toFixed(1)}, ${safeY.toFixed(1)})`);

                            if (modeLabel) {
                                if (pos.phase === "radar") modeLabel.textContent = `LIVE RADAR • ${pos.source.toUpperCase()}`;
                                else if (pos.phase === "transit" || pos.phase === "stopped") modeLabel.textContent = "LIVE • IN FLIGHT";
                                else if (pos.phase === "complete") modeLabel.textContent = "ROUTE COMPLETE";
                                else if (pos.phase === "preflight") modeLabel.textContent = "PRE-FLIGHT • STANDBY";
                                else modeLabel.textContent = "FEEDS UNAVAILABLE";
                            }

                                if (locEl) locEl.textContent = pos.label;
                                if (coordsEl) coordsEl.textContent = `${pos.lat.toFixed(2)}°, ${pos.lng.toFixed(2)}° • ${pos.source}`;
                                if (nextEl) nextEl.textContent = pos.nextLabel;
                                if (etaEl) {
                                    if (pos.etaMs !== null) etaEl.textContent = `ETA: ${formatDurationShort(pos.etaMs)}`;
                                    else if (pos.phase === "complete") etaEl.textContent = "Safely back at North Pole";
                                    else if (pos.phase === "radar") etaEl.textContent = "Direct transponder fix";
                                    else etaEl.textContent = "Check feed status below";
                                }

                                if (giftsEl) {
                                    giftsEl.textContent = pos.presents !== null ? pos.presents.toLocaleString() : "Unavailable";
                                }
                                if (giftsSubEl) {
                                    if (list.length > 0) {
                                        giftsSubEl.textContent = `${list.length} stops in route JSON`;
                                    } else {
                                        giftsSubEl.textContent = "Google Santa API offline";
                                    }
                                }

                                if (weatherEl && weatherSubEl) {
                                    if (liveTrackerState.weather) {
                                        const w = liveTrackerState.weather;
                                        weatherEl.textContent = `${Math.round(w.tempC)}°C • ${wmoWeatherLabel(w.code)}`;
                                        weatherSubEl.textContent = `Wind ${Math.round(w.windKmh)} km/h (Open-Meteo)`;
                                    } else {
                                        weatherEl.textContent = liveTrackerState.feeds.weather.state === "error" ? "Unavailable" : "Loading…";
                                        weatherSubEl.textContent = "Open-Meteo live";
                                    }
                                }

                                if (updatedEl) {
                                    updatedEl.textContent = liveTrackerState.lastSync
                                        ? `Last sync: ${liveTrackerState.lastSync.toLocaleTimeString()}`
                                        : "Last sync: --";
                                }
                            }

async function fetchGoogleSantaFeed() {
    setFeedPill("google", "idle", "Fetching latest…");
    const cacheBust = Date.now();
    const candidateUrls = [];
    let liveInfo = null;
    liveTrackerState.staleRouteYearSeen = null;

    try {
        const info = await fetchJsonWithTimeout(`${GOOGLE_SANTA_INFO_BASE}&_=${cacheBust}`, 6500);
        liveInfo = info;
        liveTrackerState.googleInfo = info;

        if (info && Number.isFinite(Number(info.now))) {
            liveTrackerState.serverClockOffsetMs = Number(info.now) - Date.now();
        }

        const currentYear = new Date(getGoogleServerNow()).getUTCFullYear();

        if (info && Array.isArray(info.destinations) && info.destinations.length > 0) {
            const { list, routeYear, liveSynced } = normalizeGoogleDestinations(info.destinations, info);
            if (list.length > 0 && (liveSynced || routeYear === currentYear)) {
                liveTrackerState.destinations = list;
                setFeedPill("google", "live", `LIVE (${currentYear} • ${list.length} stops)`);
                return;
            }
            if (routeYear) liveTrackerState.staleRouteYearSeen = routeYear;
        }

        // Google returns `info.route` as an array of signed Firebase URLs!
        if (info && Array.isArray(info.route)) {
            info.route.forEach((u) => {
                if (typeof u === "string" && u.startsWith("http")) candidateUrls.push(u);
            });
        } else if (info && typeof info.route === "string" && info.route.startsWith("http")) {
            candidateUrls.push(info.route);
        }
        if (info && typeof info.routeUrl === "string" && info.routeUrl.startsWith("http")) {
            candidateUrls.push(info.routeUrl);
        }
    } catch (e) {
        // Still try fallback URL below
    }

    const currentYear = new Date(getGoogleServerNow()).getUTCFullYear();
    candidateUrls.push(`${GOOGLE_SANTA_ROUTE_LATEST}&_=${cacheBust}`);

    let sawOlderYear = liveTrackerState.staleRouteYearSeen;
    let sawAnyResponse = false;

    for (const rawUrl of candidateUrls) {
        try {
            const routeData = await fetchJsonWithTimeout(rawUrl, 7500);
            sawAnyResponse = true;
            const raw = routeData && Array.isArray(routeData.destinations) ? routeData.destinations : [];
            const { list, routeYear, liveSynced } = normalizeGoogleDestinations(raw, liveInfo);
            if (list.length === 0) continue;
            if (liveSynced || routeYear === currentYear) {
                liveTrackerState.destinations = list;
                liveTrackerState.staleRouteYearSeen = null;
                setFeedPill("google", "live", `LIVE (${routeYear} • ${list.length} stops)`);
                return;
            }
            if (routeYear && (!sawOlderYear || routeYear > sawOlderYear)) {
                sawOlderYear = routeYear;
            }
        } catch (e) {
            // Try next URL in Google's route array
        }
    }

    // Fallback when Google returned valid live takeoff metadata without route stops
    liveTrackerState.destinations = [];
    liveTrackerState.staleRouteYearSeen = sawOlderYear;
    if (liveInfo && Number.isFinite(Number(liveInfo.takeoff))) {
        setFeedPill("google", "live", `LIVE (${new Date(Number(liveInfo.takeoff)).getUTCFullYear()} takeoff)`);
    } else if (sawOlderYear) {
        setFeedPill("google", "warn", `Waiting ${currentYear} (only ${sawOlderYear})`);
    } else if (sawAnyResponse) {
        setFeedPill("google", "warn", `Waiting ${currentYear} route`);
    } else {
        setFeedPill("google", "error", "Offline / CORS");
    }
}

                                                async function fetchWeatherAtSanta() {
                                                    const pos = computeRealSantaPosition();
                                                    const lat = Number(pos.lat.toFixed(2));
                                                    const lng = Number(pos.lng.toFixed(2));
                                                    setFeedPill("weather", "idle", "Fetching…");
                                                    try {
                                                        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,wind_speed_10m,snowfall,weather_code&timezone=UTC`;
                                                        const data = await fetchJsonWithTimeout(url, 6500);
                                                        if (!data || !data.current) throw new Error("No current weather");
                                                        liveTrackerState.weather = {
                                                            tempC: data.current.temperature_2m,
                                                            windKmh: data.current.wind_speed_10m,
                                                            snowfall: data.current.snowfall,
                                                            code: data.current.weather_code
                                                        };
                                                        liveTrackerState.weatherCoordsKey = `${lat},${lng}`;
                                                        setFeedPill("weather", "live", `LIVE (${Math.round(data.current.temperature_2m)}°C)`);
                                                    } catch (e) {
                                                        setFeedPill("weather", "error", "Unavailable");
                                                    }
                                                }

async function fetchIssLivePosition() {
    setFeedPill("iss", "idle", "Tracking…");
    try {
        const data = await fetchJsonWithTimeout(ISS_LIVE_URL, 6500);
        if (!data || typeof data.latitude !== "number" || typeof data.longitude !== "number") {
            throw new Error("Invalid ISS response");
        }
        liveTrackerState.iss = {
            lat: data.latitude,
            lng: data.longitude,
            altKm: Number(data.altitude) || 0,
            velKmh: Number(data.velocity) || 0
        };
        setFeedPill("iss", "live", `LIVE (${Math.round(liveTrackerState.iss.altKm)} km)`);
    } catch (e) {
        setFeedPill("iss", "error", "Unavailable");
    }
}

async function fetchNoaaAuroraKp() {
    setFeedPill("aurora", "idle", "Fetching…");
    try {
        const data = await fetchJsonWithTimeout(NOAA_KP_URL, 6500);
        if (!Array.isArray(data) || data.length === 0) throw new Error("Empty NOAA Kp array");
        const latest = data[data.length - 1];
        const kp = Number(latest.kp_index ?? latest.estimated_kp);
        if (!Number.isFinite(kp)) throw new Error("Invalid Kp value");
        liveTrackerState.auroraKp = kp;
        setFeedPill("aurora", "live", `LIVE (Kp ${kp.toFixed(1)})`);
    } catch (e) {
        setFeedPill("aurora", "error", "Unavailable");
    }
}

async function fetchAllSantaFeeds(manual = false) {
    if (trackerFetching) return;
    trackerFetching = true;
    const refreshBtn = document.getElementById("tracker-refresh-btn");
    if (refreshBtn) {
        refreshBtn.disabled = true;
        refreshBtn.innerHTML = "<span>↻ Refreshing…</span>";
    }

    await fetchGoogleSantaFeed();
    await Promise.allSettled([
        fetchWeatherAtSanta(),
        fetchIssLivePosition(),
        fetchNoaaAuroraKp()
    ]);

    liveTrackerState.lastSync = new Date();
    renderSantaTrackerMap();

    if (refreshBtn) {
        refreshBtn.disabled = false;
        refreshBtn.innerHTML = "<span>↻ Refresh Live Feeds</span>";
    }
    trackerFetching = false;
    if (manual) playTinyBell();
}

                                                function openSantaTracker() {
                                                    const modal = document.getElementById("santa-tracker-modal");
                                                    if (!modal) return;
                                                    if (!isChristmasMode || isFunMode) {
                                                        isFunMode = false;
                                                        isChristmasMode = true;
                                                        isChristmasDayPreview = !isChristmasEventWindow();
                                                        applyVisualState(true);
                                                    }
                                                    trackerIsOpen = true;
                                                    modal.classList.add("open");
                                                    modal.setAttribute("aria-hidden", "false");
                                                    renderSantaTrackerMap();
                                                    fetchAllSantaFeeds(false);

                                                    if (trackerUpdateTimer) clearInterval(trackerUpdateTimer);
                                                    trackerUpdateTimer = setInterval(renderSantaTrackerMap, 1000);
                                                    if (trackerPollTimer) clearInterval(trackerPollTimer);
                                                    trackerPollTimer = setInterval(() => {
                                                        if (trackerIsOpen) fetchAllSantaFeeds(false);
                                                    }, 30000);
                                                }

                                                function closeSantaTracker() {
                                                    const modal = document.getElementById("santa-tracker-modal");
                                                    if (!modal) return;
                                                    trackerIsOpen = false;
                                                    modal.classList.remove("open");
                                                    modal.setAttribute("aria-hidden", "true");
                                                    if (trackerUpdateTimer) {
                                                        clearInterval(trackerUpdateTimer);
                                                        trackerUpdateTimer = null;
                                                    }
                                                        if (trackerPollTimer) {
                                                            clearInterval(trackerPollTimer);
                                                            trackerPollTimer = null;
                                                        }
                                                    }

                                                    // ===================================================
                                                    // BACKGROUND CANVAS (Particles / Fun Bubbles / Aurora + Snowfall)
                                                    // ===================================================
                                                    function initCanvas() {
                                                        const canvas = document.getElementById("bg-canvas");
                                                        if (!canvas) return;
                                                        const ctx = canvas.getContext("2d");
                                                        const snowCanvas = document.getElementById("snow-canvas");
                                                        const snowCtx = snowCanvas ? snowCanvas.getContext("2d") : null;
                                                        let width, height;
                                                        let wind = 0;
                                                        let auroraTime = 0;

                                                        let particles = [];
                                                        let funBubbles = [];
                                                        let snowflakes = [];
                                                        let fgSnowflakes = [];
                                                        let stars = [];

                                                        function resize() {
                                                            width = canvas.width = window.innerWidth;
                                                            height = canvas.height = window.innerHeight;
                                                            if (snowCanvas) {
                                                                snowCanvas.width = width;
                                                                snowCanvas.height = height;
                                                            }
                                                            stars = [];
                                                            for (let i = 0; i < 65; i++) {
                                                                stars.push({
                                                                    x: Math.random() * width,
                                                                    y: Math.random() * height * 0.65,
                                                                    r: Math.random() * 1.6 + 0.5,
                                                                    phase: Math.random() * Math.PI * 2,
                                                                    speed: 0.015 + Math.random() * 0.025
                                                                });
                                                            }
                                                        }
                                                        window.addEventListener("resize", resize);
                                                        resize();

                                                        class Particle {
                                                            constructor() {
                                                                this.x = Math.random() * width;
                                                                this.y = Math.random() * height;
                                                                this.vx = (Math.random() - 0.5) * 1.5;
                                                                this.vy = (Math.random() - 0.5) * 1.5;
                                                                this.radius = Math.random() * 2 + 1;
                                                            }
                                                            update() {
                                                                this.x += this.vx;
                                                                this.y += this.vy;
                                                                if (this.x < 0 || this.x > width) this.vx = -this.vx;
                                                                if (this.y < 0 || this.y > height) this.vy = -this.vy;
                                                            }
                                                            draw() {
                                                                ctx.beginPath();
                                                                ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                                                                ctx.fillStyle = "rgba(100, 200, 255, 0.5)";
                                                                ctx.fill();
                                                            }
                                                        }

                                                        class FunBubble {
                                                            constructor() {
                                                                this.reset(true);
                                                            }
                                                            reset(randomY = false) {
                                                                this.x = Math.random() * width;
                                                                this.y = randomY ? Math.random() * height : height + 50;
                                                                this.radius = Math.random() * 22 + 14;
                                                                this.vy = -(Math.random() * 1.2 + 0.6);
                                                                this.vx = (Math.random() - 0.5) * 0.8;
                                                                this.emoji = ["🎈", "⭐", "🍭", "🚀", "🍕", "🎮", "🦄", "🌈", "🍩", "✨", "🍦", "🧸"][Math.floor(Math.random() * 12)];
                                                                this.color = [
                                                                    "rgba(255, 112, 166, 0.3)",
                                                                    "rgba(112, 214, 255, 0.3)",
                                                                    "rgba(255, 209, 102, 0.3)",
                                                                    "rgba(6, 214, 160, 0.3)",
                                                                    "rgba(160, 196, 255, 0.3)"
                                                                ][Math.floor(Math.random() * 5)];
                                                                this.wobble = Math.random() * Math.PI * 2;
                                                            }
                                                            update() {
                                                                this.wobble += 0.03;
                                                                this.x += this.vx + Math.sin(this.wobble) * 0.6;
                                                                this.y += this.vy;
                                                                if (this.y < -50) {
                                                                    this.reset();
                                                                }
                                                            }
                                                            draw() {
                                                                ctx.save();
                                                                ctx.beginPath();
                                                                ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                                                                ctx.fillStyle = this.color;
                                                                ctx.fill();
                                                                ctx.lineWidth = 2;
                                                                ctx.strokeStyle = "rgba(0, 24, 88, 0.25)";
                                                                ctx.stroke();

                                                                ctx.beginPath();
                                                                ctx.arc(this.x - this.radius * 0.35, this.y - this.radius * 0.35, this.radius * 0.22, 0, Math.PI * 2);
                                                                ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
                                                                ctx.fill();

                                                                ctx.font = `${Math.floor(this.radius * 1.05)}px sans-serif`;
                                                                ctx.textAlign = "center";
                                                                ctx.textBaseline = "middle";
                                                                ctx.fillText(this.emoji, this.x, this.y + 2);
                                                                ctx.restore();
                                                            }
                                                        }

                                                        class Snowflake {
                                                            constructor() {
                                                                this.reset(true);
                                                            }
                                                            reset(randomY = false) {
                                                                this.depth = Math.random(); // 0 = far, 1 = close
                                                                this.x = Math.random() * width;
                                                                this.y = randomY ? Math.random() * height : -20;
                                                                this.radius = 1 + this.depth * 3.4;
                                                                this.vy = 0.55 + this.depth * 1.45;
                                                                this.drift = Math.random() * Math.PI * 2;
                                                                this.driftSpeed = 0.01 + Math.random() * 0.02;
                                                                this.opacity = 0.28 + this.depth * 0.64;
                                                                this.isCrystal = this.depth > 0.88 && Math.random() > 0.35;
                                                                this.rot = Math.random() * Math.PI * 2;
                                                                this.rotSpeed = (Math.random() - 0.5) * 0.02;
                                                            }
                                                            update() {
                                                                const mult = isBlizzard ? 2.4 : 1;
                                                                this.drift += this.driftSpeed;
                                                                this.x += Math.sin(this.drift) * (0.45 + this.depth * 0.5) + wind * (0.5 + this.depth) * mult;
                                                                this.y += this.vy * mult;
                                                                this.rot += this.rotSpeed;

                                                                if (this.y > height + 24) this.reset(false);
                                                                if (this.x > width + 24) this.x = -20;
                                                                if (this.x < -24) this.x = width + 20;
                                                            }
                                                            draw(targetCtx = ctx) {
                                                                targetCtx.save();
                                                                targetCtx.globalAlpha = this.opacity;
                                                                targetCtx.translate(this.x, this.y);
                                                                if (this.isCrystal) {
                                                                    targetCtx.rotate(this.rot);
                                                                    targetCtx.strokeStyle = "#f2f8ff";
                                                                    targetCtx.lineWidth = 1.25;
                                                                    const r = this.radius * 1.9;
                                                                    for (let i = 0; i < 6; i++) {
                                                                        targetCtx.beginPath();
                                                                        targetCtx.moveTo(0, 0);
                                                                        targetCtx.lineTo(0, -r);
                                                                        targetCtx.moveTo(0, -r * 0.55);
                                                                        targetCtx.lineTo(-r * 0.25, -r * 0.78);
                                                                        targetCtx.moveTo(0, -r * 0.55);
                                                                        targetCtx.lineTo(r * 0.25, -r * 0.78);
                                                                        targetCtx.stroke();
                                                                        targetCtx.rotate(Math.PI / 3);
                                                                    }
                                                                } else {
                                                                    targetCtx.beginPath();
                                                                    targetCtx.arc(0, 0, this.radius, 0, Math.PI * 2);
                                                                    targetCtx.fillStyle = "#ffffff";
                                                                    targetCtx.fill();
                                                                }
                                                                targetCtx.restore();
                                                            }
                                                        }

                                                        for (let i = 0; i < 80; i++) particles.push(new Particle());
                                                        for (let i = 0; i < 30; i++) funBubbles.push(new FunBubble());
                                                        for (let i = 0; i < 200; i++) snowflakes.push(new Snowflake());
                                                        for (let i = 0; i < 160; i++) {
                                                            const fg = new Snowflake();
                                                            fg.depth = 0.55 + Math.random() * 0.45;
                                                            fg.radius = 1.6 + Math.random() * 3.1;
                                                            fg.opacity = 0.42 + Math.random() * 0.48;
                                                            fg.vy = 0.9 + Math.random() * 1.5;
                                                            fg.isCrystal = Math.random() > 0.8;
                                                            fgSnowflakes.push(fg);
                                                        }

                                                        function drawAurora() {
                                                            auroraTime += 0.006;
                                                            ctx.save();
                                                            const grad = ctx.createLinearGradient(0, 0, width, 0);
                                                            grad.addColorStop(0, "rgba(46, 229, 157, 0)");
                                                            grad.addColorStop(0.28, "rgba(46, 229, 157, 0.10)");
                                                            grad.addColorStop(0.55, "rgba(103, 212, 255, 0.09)");
                                                            grad.addColorStop(0.82, "rgba(167, 139, 250, 0.07)");
                                                            grad.addColorStop(1, "rgba(167, 139, 250, 0)");

                                                            ctx.fillStyle = grad;
                                                            ctx.beginPath();
                                                            ctx.moveTo(0, height * 0.24);
                                                            for (let x = 0; x <= width; x += 60) {
                                                                const y = height * 0.14 + Math.sin(x * 0.003 + auroraTime) * 34 + Math.cos(x * 0.0018 - auroraTime * 0.7) * 18;
                                                                ctx.lineTo(x, y);
                                                            }
                                                            for (let x = width; x >= 0; x -= 60) {
                                                                const y = height * 0.28 + Math.sin(x * 0.0025 + auroraTime * 0.9 + 1) * 42;
                                                                ctx.lineTo(x, y);
                                                            }
                                                            ctx.closePath();
                                                            ctx.fill();
                                                            ctx.restore();
                                                        }

                                                        function animate() {
                                                            ctx.clearRect(0, 0, width, height);
                                                            if (snowCtx) snowCtx.clearRect(0, 0, width, height);

                                                            if (isFunMode) {
                                                                funBubbles.forEach(b => {
                                                                    b.update();
                                                                    b.draw();
                                                                });
                                                            } else if (isChristmasMode) {
                                                                wind += (mouseWindTarget - wind) * 0.03;
                                                                drawAurora();

                                                                // Subtle twinkling night stars
                                                                stars.forEach(s => {
                                                                    s.phase += s.speed;
                                                                    ctx.beginPath();
                                                                    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                                                                    ctx.fillStyle = `rgba(255, 246, 214, ${0.25 + 0.55 * (0.5 + 0.5 * Math.sin(s.phase))})`;
                                                                    ctx.fill();
                                                                });

                                                                const bgLimit = isBlizzard ? snowflakes.length : 100;
                                                                for (let i = 0; i < bgLimit; i++) {
                                                                    snowflakes[i].update();
                                                                    snowflakes[i].draw(ctx);
                                                                }

                                                                if (snowCtx) {
                                                                    const fgLimit = isBlizzard ? fgSnowflakes.length : 55;
                                                                    for (let i = 0; i < fgLimit; i++) {
                                                                        fgSnowflakes[i].update();
                                                                        fgSnowflakes[i].draw(snowCtx);
                                                                    }
                                                                }
                                                            } else {
                                                                for (let i = 0; i < particles.length; i++) {
                                                                    for (let j = i; j < particles.length; j++) {
                                                                        let dx = particles[i].x - particles[j].x;
                                                                        let dy = particles[i].y - particles[j].y;
                                                                        let dist = Math.sqrt(dx * dx + dy * dy);
                                                                        if (dist < 120) {
                                                                            ctx.beginPath();
                                                                            ctx.moveTo(particles[i].x, particles[i].y);
                                                                            ctx.lineTo(particles[j].x, particles[j].y);
                                                                            ctx.strokeStyle = `rgba(100, 200, 255, ${1 - dist / 120})`;
                                                                            ctx.lineWidth = 0.5;
                                                                            ctx.stroke();
                                                                        }
                                                                    }
                                                                }
                                                                particles.forEach(p => {
                                                                    p.update();
                                                                    p.draw();
                                                                });
                                                                if (isBlizzard && snowCtx) {
                                                                    wind += (mouseWindTarget - wind) * 0.03;
                                                                    for (let i = 0; i < fgSnowflakes.length; i++) {
                                                                        fgSnowflakes[i].update();
                                                                        fgSnowflakes[i].draw(snowCtx);
                                                                    }
                                                                }
                                                            }

                                                            requestAnimationFrame(animate);
                                                        }
                                                        animate();
                                                    }