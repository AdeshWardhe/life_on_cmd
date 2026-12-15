#!/usr/bin/env node
const readline = require("readline");

// 24-bit TrueColor Helpers
const fg = (r, g, b) => `\x1b[38;2;${r};${g};${b}m`;
const bg = (r, g, b) => `\x1b[48;2;${r};${g};${b}m`;
const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const ITALIC = "\x1b[3m";
const DIM = "\x1b[2m";

// Editorial + Arcade Space Palette
const c = {
  gold: fg(235, 179, 95),
  caramel: fg(214, 145, 98),
  cream: fg(245, 240, 230),
  sand: fg(188, 178, 164),
  sage: fg(148, 196, 152),
  sky: fg(142, 188, 224),
  rose: fg(224, 142, 148),
  teal: fg(132, 204, 198),
  // High-visibility asteroid colors so rocks stand out sharply against dark space
  rockEdge: fg(248, 152, 104),
  rockBody: fg(214, 92, 82),
  laser: fg(255, 224, 115),
  brownie: fg(226, 158, 92),
  flame: fg(245, 130, 75),
  starDim: fg(75, 82, 105),
  border: fg(115, 104, 92),
  spaceBg: bg(14, 16, 24),
  activePill: `${bg(235, 179, 95)}${fg(22, 19, 16)}${BOLD}`,
  cautionBadge: `${bg(235, 179, 95)}${fg(22, 19, 16)}${BOLD}`,
};

// Distinct Tinted Card Backgrounds per Section
const cardThemes = {
  about: { bg: bg(36, 31, 26), accent: fg(235, 179, 95), stampDim: fg(115, 90, 54) },
  resume: { bg: bg(24, 34, 31), accent: fg(148, 196, 152), stampDim: fg(74, 104, 84) },
  experience: { bg: bg(23, 35, 38), accent: fg(132, 204, 198), stampDim: fg(70, 106, 108) },
  vibe: { bg: bg(38, 28, 27), accent: fg(214, 145, 98), stampDim: fg(112, 76, 56) },
  soul: { bg: bg(33, 27, 36), accent: fg(224, 142, 148), stampDim: fg(108, 72, 82) },
  contact: { bg: bg(24, 32, 41), accent: fg(142, 188, 224), stampDim: fg(72, 98, 122) },
  secret: { bg: bg(40, 34, 22), accent: fg(242, 194, 107), stampDim: fg(122, 98, 54) },
};

function getDimensions() {
  const cols = process.stdout.columns || 120;
  const cardWidth = Math.max(84, cols - 4);
  const innerWidth = cardWidth - 6;
  return { cardWidth, innerWidth };
}

function visibleLength(str) {
  return str.replace(/\x1b\[[0-9;]*m/g, "").length;
}

function wrapAnsiLine(str, maxWidth, indent = "") {
  if (!str || visibleLength(str) <= maxWidth) return [str];
  const tokens = str.split(/(\x1b\[[0-9;]*m|\s+)/).filter(Boolean);
  const lines = [];
  let currentLine = "";
  let currentLen = 0;
  let activeCodes = "";

  for (const token of tokens) {
    if (token.startsWith("\x1b[")) {
      currentLine += token;
      activeCodes = token === RESET ? "" : activeCodes + token;
      continue;
    }
    const tokenLen = token.length;
    if (currentLen + tokenLen > maxWidth && currentLen > 0) {
      lines.push(currentLine.trimEnd() + RESET);
      currentLine = indent + activeCodes;
      currentLen = indent.length;
      if (/^\s+$/.test(token)) continue;
    }
    currentLine += token;
    currentLen += tokenLen;
  }
  if (currentLen > 0) lines.push(currentLine + RESET);
  return lines;
}

function paintCardLine(theme, innerWidth, rawContent = "") {
  const contentWithBg = rawContent.replace(/\x1b\[0m/g, `${RESET}${theme.bg}`);
  const visLen = visibleLength(contentWithBg);
  const padRight = Math.max(0, innerWidth - visLen);
  return `  ${theme.bg}   ${contentWithBg}${" ".repeat(padRight)}   ${RESET}`;
}

function getMarqueeLines(themeKey, word, offset, innerWidth) {
  const theme = cardThemes[themeKey];
  const token = `${word.toUpperCase()} · `;
  const len = token.length;
  const repeatCount = Math.ceil(innerWidth / len) + 3;
  const stream = token.repeat(repeatCount);
  const shiftA = (len - (offset % len)) % len;
  const shiftB = (len - ((offset + Math.floor(len / 2)) % len)) % len;
  const lineA = stream.slice(shiftA, shiftA + innerWidth);
  const lineB = stream.slice(shiftB, shiftB + innerWidth);

  return [
    paintCardLine(theme, innerWidth, `${theme.stampDim}${lineA}${RESET}`),
    paintCardLine(theme, innerWidth, `${theme.accent}${BOLD}${lineB}${RESET}`),
    paintCardLine(theme, innerWidth, `${theme.stampDim}${lineA}${RESET}`),
  ];
}

let marqueeTimer = null;
let activeMarquee = null;

function stopMarquee() {
  if (marqueeTimer) {
    clearInterval(marqueeTimer);
    marqueeTimer = null;
  }
  activeMarquee = null;
}

function startMarquee(themeKey, word, linesBelowMarquee, innerWidth) {
  stopMarquee();
  let tick = 0;
  activeMarquee = { themeKey, word, linesBelowMarquee, innerWidth };

  marqueeTimer = setInterval(() => {
    if (!activeMarquee || !process.stdout.isTTY) return;
    tick++;
    const lines = getMarqueeLines(themeKey, word, tick, innerWidth);
    let seq = "\x1b7";
    for (let i = 0; i < 3; i++) {
      const rowsUp = linesBelowMarquee + (3 - i);
      seq += `\x1b[${rowsUp}A\r${lines[i]}\x1b[${rowsUp}B`;
    }
    seq += "\x1b8";
    process.stdout.write(seq);
  }, 140);
}

// ============================================================================
// ENHANCED SPACE ROCKET MINI-GAME (SECTION [7] / "game")
// ============================================================================
const gameMilestones = [
  {
    badge: "01 / 05 • FIRST CONTACT",
    flirtLine:
      "Smooth flying. Careful—spending 30 seconds in my orbit causes sudden urges to schedule an interview and share warm brownies.",
    factTitle: "THE HUMAN BEHIND THE SCREEN",
    factBody:
      "I'm Adesh Wardhe (Ash)—a Cloud & Full-Stack Software Engineer from Mumbai (B.Tech IT, 2026) who builds calm, human-first software from first principles.",
  },
  {
    badge: "02 / 05 • CLOUD SHIELD ONLINE",
    flirtLine:
      "You blast through obstacles cleaner than my AWS VPC Security Groups drop bad traffic. Honestly, I'm impressed.",
    factTitle: "CLOUD, DEVOPS & INTERNSHIPS",
    factBody:
      "Cloud Computing Intern at NetTech India (AWS EC2, Linux, Docker, Kubernetes, Terraform, CI/CD) + AI/ML Intern at IBM SkillsBuild (Watson Assistant & NLP).",
  },
  {
    badge: "03 / 05 • FREQUENCY LOCKED",
    flirtLine:
      "Getting dangerously close to knowing my type: Green Day on full volume, honest conversations, and late-night ice cream runs.",
    factTitle: "POP-PUNK, DRUMS & BOURDAIN MINDSET",
    factBody:
      "Raised on American Idiot, 5SOS & The Vamps. I'm learning the drums to write relatable pop-punk songs from scratch—and living by Anthony Bourdain's rule: good food turns strangers into friends.",
  },
  {
    badge: "04 / 05 • PLOT TWIST UNLOCKED",
    flirtLine:
      "Caution: I'm actually dangerous—I train MMA AND draw black-shaded portraits. So yes, I can protect your prod servers and sketch you like a movie poster.",
    factTitle: "MMA, MONOCHROME ART & NORTH STAR",
    factBody:
      "MMA, gym, and football keep me humble and calm under pressure; monochrome sketches let me tell stories without words. Every day is about becoming a gentler, stronger human.",
  },
  {
    badge: "05 / 05 • ORBIT SECURED — MISSION COMPLETE",
    flirtLine:
      "100% Vibe Match. You conquered the asteroid belt—now stop dodging and hit call before another team snaps me up.",
    factTitle: "DIRECT LINE TO ASH",
    factBody:
      "Email: wardheadesh92@gmail.com  •  Phone: +91 9284826006  •  Portfolio: adeshwardhe.wardheadesh92.workers.dev",
  },
];

function runRocketGame() {
  return new Promise((resolve) => {
    stopMarquee();
    const { cardWidth, innerWidth } = getDimensions();
    const lanes = 11; // Taller space arena for easier dodging & clearer visuals
    const fieldWidth = Math.max(60, innerWidth - 4);
    let rocketRow = 5;
    let rocks = [];      // { col, row, height, lines }
    let beacons = [];    // { col, row }
    let brownies = [];   // { col, row }
    let lasers = [];     // { col, row }
    let explosions = []; // { col, row, ttl }
    let stars = [];
    let frame = 0;
    let score = 0;
    let unlockedCount = 0;
    let shields = 3;
    let hitFlash = 0;
    let laserCooldown = 0;

    let activeTransmission = {
      badge: "LAUNCH BRIEFING",
      flirtLine:
        "Fly with [↑ / ↓] or [W / S], blast space rocks with [Space], catch [BROWNIE] for bonus points, and fly through [◆ BEACON] to unlock who I am.",
      factTitle: "OBJECTIVE: CATCH 5 SIGNAL BEACONS",
      factBody: "Every glowing beacon reveals a piece of my story, cloud skills, and why we'd make a great team.",
    };

    for (let i = 0; i < 28; i++) {
      stars.push({
        col: Math.floor(Math.random() * fieldWidth),
        row: Math.floor(Math.random() * lanes),
        char: i % 4 === 0 ? "✦" : "·",
      });
    }

    beacons.push({ col: fieldWidth - 12, row: 4 });

    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    if (stdin.isTTY) {
      stdin.setRawMode(true);
      stdin.resume();
      stdin.setEncoding("utf8");
    }

    process.stdout.write("\x1b[?25l");

    let gameLoop = null;

    function cleanupAndExit(jumpTarget = "contact") {
      if (gameLoop) clearInterval(gameLoop);
      stdin.removeListener("data", onKey);
      if (stdin.isTTY) {
        stdin.setRawMode(Boolean(wasRaw));
      }
      process.stdout.write("\x1b[?25h");
      console.clear();
      resolve(jumpTarget);
    }

    function onKey(key) {
      if (key === "\u0003") {
        process.stdout.write("\x1b[?25h");
        process.exit(0);
      }
      if (key === "\u001b[A" || key === "w" || key === "W") {
        rocketRow = Math.max(0, rocketRow - 1);
      }
      if (key === "\u001b[B" || key === "s" || key === "S") {
        rocketRow = Math.min(lanes - 1, rocketRow + 1);
      }
      // Fire plasma laser with Spacebar or F
      if ((key === " " || key === "f" || key === "F") && laserCooldown <= 0) {
        lasers.push({ col: 11, row: rocketRow });
        laserCooldown = 2;
      }
      if (key === "q" || key === "Q") {
        cleanupAndExit("about");
      }
      if (unlockedCount >= 5 && (key === "\r" || key === "\n")) {
        cleanupAndExit("contact");
      }
    }

    stdin.on("data", onKey);

    function renderFrame() {
      const progressPct = Math.min(100, unlockedCount * 20);
      const barTotal = 18;
      const filled = Math.round((progressPct / 100) * barTotal);
      const progressBar = `${c.sage}${"█".repeat(filled)}${c.border}${"░".repeat(barTotal - filled)}${RESET}`;
      const shieldHearts = `${c.rose}${"♥ ".repeat(shields)}${c.border}${"♡ ".repeat(Math.max(0, 3 - shields))}${RESET}`;

      const hudLine = `  ${c.gold}${BOLD}STARSHIP ASH${RESET}  ${c.sand}│${RESET}  ${c.cream}Orbit:${RESET} ${progressBar} ${c.gold}${progressPct}%${RESET}  ${c.sand}│${RESET}  ${c.cream}Shields:${RESET} ${shieldHearts}  ${c.sand}│${RESET}  ${c.cream}Score:${RESET} ${c.teal}${BOLD}${score}${RESET}  ${c.sand}│${RESET}  ${DIM}${c.sand}[↑/↓] Move  [Space] Blast  [Q] Exit${RESET}`;

      const gridLines = [];
      for (let r = 0; r < lanes; r++) {
        const rowChars = Array(fieldWidth).fill(" ");
        const rowColors = Array(fieldWidth).fill("");

        // 1. Dim background stars (never obscure foreground objects)
        for (const s of stars) {
          if (s.row === r && s.col >= 0 && s.col < fieldWidth) {
            rowChars[s.col] = s.char;
            rowColors[s.col] = c.starDim;
          }
        }

        // 2. Bonus Brownies ([BROWNIE])
        for (const br of brownies) {
          if (br.row === r) {
            const tag = "[BROWNIE]";
            for (let k = 0; k < tag.length; k++) {
              const idx = br.col + k;
              if (idx >= 0 && idx < fieldWidth) {
                rowChars[idx] = tag[k];
                rowColors[idx] = `${c.brownie}${BOLD}`;
              }
            }
          }
        }

        // 3. Signal Beacons (◆ BEACON)
        for (const b of beacons) {
          if (b.row === r) {
            const tag = "◆ BEACON";
            for (let k = 0; k < tag.length; k++) {
              const idx = b.col + k;
              if (idx >= 0 && idx < fieldWidth) {
                rowChars[idx] = tag[k];
                rowColors[idx] = `${c.gold}${BOLD}`;
              }
            }
          }
        }

        // 4. High-Contrast Space Rocks (1-row and 2-row solid boulders)
        for (const rk of rocks) {
          const localRow = r - rk.row;
          if (localRow >= 0 && localRow < rk.lines.length) {
            const spr = rk.lines[localRow];
            for (let k = 0; k < spr.length; k++) {
              const idx = rk.col + k;
              if (idx >= 0 && idx < fieldWidth) {
                rowChars[idx] = spr[k];
                // Highlight the leading impact face in bright orange-gold, body in crimson-terracotta
                rowColors[idx] =
                  k <= 1 ? `${c.rockEdge}${BOLD}` : `${c.rockBody}${BOLD}`;
              }
            }
          }
        }

        // 5. Laser Bolts (───▶)
        for (const lz of lasers) {
          if (lz.row === r) {
            const bolt = "───▶";
            for (let k = 0; k < bolt.length; k++) {
              const idx = lz.col + k;
              if (idx >= 0 && idx < fieldWidth) {
                rowChars[idx] = bolt[k];
                rowColors[idx] = `${c.laser}${BOLD}`;
              }
            }
          }
        }

        // 6. Explosion Sparks (* + *)
        for (const ex of explosions) {
          if (ex.row === r) {
            const spark = ex.ttl > 2 ? "✦ * ✦" : "· + ·";
            for (let k = 0; k < spark.length; k++) {
              const idx = ex.col + k;
              if (idx >= 0 && idx < fieldWidth) {
                rowChars[idx] = spark[k];
                rowColors[idx] = `${c.gold}${BOLD}`;
              }
            }
          }
        }

        // 7. Player Rocket (=▲=>)
        if (r === rocketRow) {
          const flameChar = frame % 2 === 0 ? "≈" : "═";
          const ship = `${flameChar}=▲=>`;
          for (let k = 0; k < ship.length; k++) {
            const idx = 4 + k;
            if (idx < fieldWidth) {
              rowChars[idx] = ship[k];
              rowColors[idx] =
                hitFlash > 0
                  ? `${c.rose}${BOLD}`
                  : k === 0
                  ? `${c.flame}${BOLD}`
                  : `${c.sky}${BOLD}`;
            }
          }
        }

        let renderedRow = "";
        for (let col = 0; col < fieldWidth; col++) {
          if (rowColors[col]) {
            renderedRow += `${rowColors[col]}${rowChars[col]}${RESET}${c.spaceBg}`;
          } else {
            renderedRow += rowChars[col];
          }
        }
        gridLines.push(`  ${c.spaceBg}  ${renderedRow}  ${RESET}`);
      }

      const theme = unlockedCount >= 5 ? cardThemes.contact : cardThemes.about;
      const flirtWrapped = wrapAnsiLine(
        `${c.caramel}${ITALIC}"${activeTransmission.flirtLine}"${RESET}`,
        innerWidth
      ).map((l) => paintCardLine(theme, innerWidth, l));

      const factWrapped = wrapAnsiLine(
        `${c.cream}${activeTransmission.factBody}${RESET}`,
        innerWidth
      ).map((l) => paintCardLine(theme, innerWidth, l));

      const footerPrompt =
        unlockedCount >= 5
          ? `${c.sage}${BOLD}★ ALL 5 BEACONS UNLOCKED! Press [Enter] to view Ash's Direct Contact Card (or keep blasting rocks!) ★${RESET}`
          : `${c.sand}Fly into ${c.gold}◆ BEACON${c.sand} to unlock more about Ash (${unlockedCount}/5)  •  Press ${c.gold}[Space]${c.sand} to shatter asteroids!${RESET}`;

      const screen = [
        "",
        hudLine,
        `  ${c.border}${"─".repeat(cardWidth)}${RESET}`,
        ...gridLines,
        `  ${c.border}${"─".repeat(cardWidth)}${RESET}`,
        paintCardLine(theme, innerWidth, ""),
        paintCardLine(
          theme,
          innerWidth,
          `${theme.accent}${BOLD}[ ${activeTransmission.badge} ]  ${activeTransmission.factTitle}${RESET}`
        ),
        paintCardLine(theme, innerWidth, ""),
        ...flirtWrapped,
        paintCardLine(theme, innerWidth, ""),
        ...factWrapped,
        paintCardLine(theme, innerWidth, ""),
        paintCardLine(theme, innerWidth, footerPrompt),
        paintCardLine(theme, innerWidth, ""),
      ].join("\n");

      process.stdout.write("\x1b[H" + screen);
    }

    console.clear();

    gameLoop = setInterval(() => {
      frame++;
      if (hitFlash > 0) hitFlash--;
      if (laserCooldown > 0) laserCooldown--;

      // Move stars
      for (const s of stars) {
        s.col -= 1;
        if (s.col < 0) {
          s.col = fieldWidth - 1;
          s.row = Math.floor(Math.random() * lanes);
        }
      }

      // Move lasers right
      for (const lz of lasers) {
        lz.col += 4;
      }
      lasers = lasers.filter((lz) => lz.col < fieldWidth);

      // Move rocks left
      for (const rk of rocks) {
        rk.col -= 2;
      }
      rocks = rocks.filter((rk) => rk.col + rk.width > 0);

      // Move beacons & brownies left
      for (const b of beacons) b.col -= 2;
      beacons = beacons.filter((b) => b.col + 8 > 0);

      for (const br of brownies) br.col -= 2;
      brownies = brownies.filter((br) => br.col + 9 > 0);

      // Update explosions
      for (const ex of explosions) ex.ttl--;
      explosions = explosions.filter((ex) => ex.ttl > 0);

      // Spawn distinct 1-row and 2-row space rocks
      if (frame % 7 === 0) {
        const rockTemplates = [
          { lines: ["◀[▓▓▓▓]"], width: 7 },
          { lines: ["◀(████)"], width: 7 },
          { lines: [" ◀/███\\", " ◀\\███/"], width: 7 }, // 2-row giant boulder!
        ];
        const tpl = rockTemplates[frame % rockTemplates.length];
        const maxRow = lanes - tpl.lines.length;
        const row = Math.floor(Math.random() * (maxRow + 1));

        const overlapsBeacon = beacons.some(
          (b) => b.col > fieldWidth - 22 && Math.abs(b.row - row) <= 1
        );
        if (!overlapsBeacon) {
          rocks.push({
            col: fieldWidth - tpl.width,
            row,
            width: tpl.width,
            lines: tpl.lines,
          });
        }
      }

      // Spawn bonus brownie pickup occasionally
      if (frame % 26 === 0 && brownies.length === 0) {
        brownies.push({
          col: fieldWidth - 9,
          row: Math.floor(Math.random() * lanes),
        });
      }

      // Keep a glowing beacon active until all 5 are unlocked
      if (unlockedCount < 5 && beacons.length === 0) {
        beacons.push({
          col: fieldWidth - 8,
          row: Math.floor(Math.random() * lanes),
        });
      }

      // Laser vs Rock collision
      for (let li = lasers.length - 1; li >= 0; li--) {
        const lz = lasers[li];
        let hit = false;
        for (let ri = rocks.length - 1; ri >= 0; ri--) {
          const rk = rocks[ri];
          const inRow = lz.row >= rk.row && lz.row < rk.row + rk.lines.length;
          const inCol = lz.col + 3 >= rk.col && lz.col <= rk.col + rk.width;
          if (inRow && inCol) {
            explosions.push({ col: rk.col, row: lz.row, ttl: 4 });
            rocks.splice(ri, 1);
            score += 50;
            hit = true;
            break;
          }
        }
        if (hit) lasers.splice(li, 1);
      }

      // Rocket vs Beacon collision
      for (let i = beacons.length - 1; i >= 0; i--) {
        const b = beacons[i];
        if (b.row === rocketRow && b.col <= 9 && b.col + 8 >= 4) {
          beacons.splice(i, 1);
          score += 200;
          if (unlockedCount < 5) {
            activeTransmission = gameMilestones[unlockedCount];
            unlockedCount++;
          }
        }
      }

      // Rocket vs Brownie collision
      for (let i = brownies.length - 1; i >= 0; i--) {
        const br = brownies[i];
        if (br.row === rocketRow && br.col <= 9 && br.col + 9 >= 4) {
          brownies.splice(i, 1);
          score += 150;
          shields = Math.min(3, shields + 1);
          activeTransmission = {
            badge: "BONUS CATCH • WARM BROWNIE",
            flirtLine:
              "You caught a warm brownie! +150 pts & shields restored—clearly we already share great taste.",
            factTitle: activeTransmission.factTitle,
            factBody: activeTransmission.factBody,
          };
        }
      }

      // Rocket vs Rock collision
      for (let i = rocks.length - 1; i >= 0; i--) {
        const rk = rocks[i];
        const inRow = rocketRow >= rk.row && rocketRow < rk.row + rk.lines.length;
        const inCol = rk.col <= 8 && rk.col + rk.width - 1 >= 5;
        if (inRow && inCol) {
          explosions.push({ col: rk.col, row: rocketRow, ttl: 4 });
          rocks.splice(i, 1);
          hitFlash = 4;
          shields = Math.max(1, shields - 1);
          activeTransmission = {
            badge: "SHIELD GRAZED • STILL FLYING",
            flirtLine:
              "Whoa, close call! Good thing I'm better at cloud architecture than dodging space debris—use [Space] to blast them!",
            factTitle: activeTransmission.factTitle,
            factBody: activeTransmission.factBody,
          };
        }
      }

      renderFrame();
    }, 90);
  });
}

// ============================================================================
// ALL 6 FULL EDITORIAL PORTFOLIO SECTIONS
// ============================================================================
const sectionData = {
  about: {
    stamp: "ABOUT",
    step: "01 / 06",
    title: "ABOUT ME — CLOUD & FULL-STACK ENGINEER",
    entries: [
      {
        text: `${c.cream}Hi, I'm Adesh Wardhe (most people call me Ash). I'm a Software Engineer from Mumbai specializing in Cloud Infrastructure, DevOps workflows, and full-stack web engineering.${RESET}`,
      },
      { text: "" },
      {
        text: `${c.cream}I build from first principles—designing resilient multi-subnet AWS networks, automated deployments, and calm user interfaces that turn complex engineering into effortless tools. Outside work, I'm a curious builder fueled by music, good stories, and warm brownies.${RESET}`,
      },
      { text: "" },
      {
        text: `${c.gold}▸ Degree:${RESET}    ${c.cream}B.Tech in Information Technology, Xavier Institute of Engineering (2026)${RESET}`,
      },
      {
        text: `${c.gold}▸ Focus:${RESET}     ${c.cream}Cloud Computing (AWS, Docker, Kubernetes, Terraform) & Full-Stack Systems${RESET}`,
      },
      {
        text: `${c.gold}▸ Status:${RESET}    ${BOLD}${c.sage}OPEN TO WORK${RESET} ${c.sand}— Cloud Engineer, DevOps & Software Developer roles${RESET}`,
      },
    ],
  },

  resume: {
    stamp: "RESUME",
    step: "02 / 06",
    title: "RESUME — CLOUD, DEVOPS & ENGINEERING PROJECTS",
    entries: [
      { text: `${c.sage}${BOLD}TECHNICAL TOOLKIT${RESET}` },
      {
        text: `${c.sage}▸ Cloud & DevOps:${RESET} ${c.cream}AWS (VPC, Subnets, EC2, NAT/IGW, NACLs, Security Groups), Linux, VPS, Docker, Kubernetes, Terraform, CI/CD Pipelines${RESET}`,
        indent: "                  ",
      },
      {
        text: `${c.sage}▸ Languages:${RESET}      ${c.cream}Python, JavaScript (ES6+), C++ (DSA), SQL, Bash, HTML/CSS${RESET}`,
      },
      {
        text: `${c.sage}▸ Web & Backend:${RESET}  ${c.cream}React, Vite, Tailwind CSS, Node.js, Express, FastAPI, Flask, Socket.IO${RESET}`,
      },
      {
        text: `${c.sage}▸ Data & AI/ML:${RESET}   ${c.cream}MongoDB, SQLAlchemy, PyTorch, HuggingFace Transformers, YOLOv5, TF-IDF${RESET}`,
      },
      { text: "" },
      { text: `${c.sage}${BOLD}KEY CLOUD & SOFTWARE PROJECTS${RESET}` },
      {
        text: `${c.gold}◆ AWS Multi-Tier VPC Cloud Infrastructure${RESET}  ${c.sand}(AWS VPC, EC2, NAT Gateway, NACLs, Route Tables)${RESET}`,
      },
      {
        text: `  ${c.cream}Architected an isolated public/private subnet cloud network with custom CIDR blocks, bastion SSH tunneling, stateless Network ACLs, Security Groups, and NAT outbound routing.${RESET}`,
        indent: "  ",
      },
      { text: "" },
      {
        text: `${c.gold}◆ Days — Personal Digital Journal & Library${RESET}  ${c.sand}(React, Vite, FastAPI, SQLAlchemy)${RESET}`,
      },
      {
        text: `  ${c.cream}Engineered a calm, distraction-free digital sanctuary for long-form writing, sketches, and personal archives with clean REST APIs and zero social-algorithm noise.${RESET}`,
        indent: "  ",
      },
      { text: "" },
      {
        text: `${c.gold}◆ Mumbai Air Quality Index (AQI) Prediction${RESET}  ${c.sand}(Published Research • Hybrid GAN + GRU)${RESET}`,
      },
      {
        text: `  ${c.cream}Co-authored research combining Generative Adversarial Networks with Gated Recurrent Units to forecast urban air quality patterns across Mumbai.${RESET}`,
        indent: "  ",
      },
      { text: "" },
      {
        text: `${c.gold}◆ Distributed & Full-Stack Utilities${RESET}  ${c.sand}(Python, Flask, Socket.IO, Node.js, MongoDB)${RESET}`,
      },
      {
        text: `  ${c.cream}Built a real-time collaborative storytelling app, a TF-IDF search engine from scratch, a YOLOv5 e-waste detector, and "Brownie Bits" custom URL shortener with click analytics.${RESET}`,
        indent: "  ",
      },
    ],
  },

  experience: {
    stamp: "EXPERIENCE",
    step: "03 / 06",
    title: "EXPERIENCE — CLOUD & AI INTERNSHIPS",
    entries: [
      {
        text: `${c.teal}${BOLD}◆ Cloud Computing Intern — NetTech India${RESET}  ${c.sand}(Oct 2026 – Dec 2026)${RESET}`,
      },
      {
        text: `  ${c.cream}• Provisioned and administered Linux servers, VPS instances, and AWS EC2 workloads with secure SSH key management, firewall rules, and network troubleshooting.${RESET}`,
        indent: "    ",
      },
      {
        text: `  ${c.cream}• Containerized applications with Docker and orchestrated multi-container deployments using Kubernetes clusters and automated CI/CD delivery pipelines.${RESET}`,
        indent: "    ",
      },
      {
        text: `  ${c.cream}• Wrote declarative Infrastructure-as-Code (IaC) configurations with Terraform to spin up repeatable, version-controlled cloud environments.${RESET}`,
        indent: "    ",
      },
      { text: "" },
      {
        text: `${c.teal}${BOLD}◆ AI / ML Virtual Intern — IBM SkillsBuild & CSRBOX Foundation${RESET}  ${c.sand}(Jun 2024 – Jul 2024)${RESET}`,
      },
      {
        text: `  ${c.cream}• Designed and deployed an intelligent conversational chatbot using IBM Watson Assistant with structured intent recognition, entity extraction, and multi-turn dialog flows.${RESET}`,
        indent: "    ",
      },
      {
        text: `  ${c.cream}• Explored applied Natural Language Processing (NLP), prompt engineering patterns, and cloud-hosted AI service integration on IBM Cloud.${RESET}`,
        indent: "    ",
      },
    ],
  },

  vibe: {
    stamp: "VIBE",
    step: "04 / 06",
    title: "VIBE — MUSIC, DRUMS & FOOD PHILOSOPHY",
    entries: [
      { text: `${c.caramel}${BOLD}▸ Pop-Punk & Soundtrack${RESET}` },
      {
        text: `  ${c.cream}I grew up on Green Day's ${ITALIC}American Idiot${RESET}${c.cream}, 5 Seconds of Summer, The Vamps, and One Direction. Pop-punk taught me that raw honesty always connects deeper than polished perfection.${RESET}`,
        indent: "  ",
      },
      { text: "" },
      { text: `${c.caramel}${BOLD}▸ Why I'm Learning the Drums${RESET}` },
      {
        text: `  ${c.cream}I picked up drumming with one clear dream: to write and play honest, relatable pop-punk songs from scratch—turning everyday struggles into rhythm that lifts people up.${RESET}`,
        indent: "  ",
      },
      { text: "" },
      { text: `${c.caramel}${BOLD}▸ Food, Travel & The Bourdain Mindset${RESET}` },
      {
        text: `  ${c.cream}Inspired by Anthony Bourdain, I believe sharing a table is the fastest way to understand another human being. Whether traveling somewhere new or sharing warm brownies and ice cream after a long build, good food turns strangers into friends.${RESET}`,
        indent: "  ",
      },
    ],
  },

  soul: {
    stamp: "SOUL",
    step: "05 / 06",
    title: `SOUL — HOBBIES & WHAT SHAPED ME  ${c.cautionBadge} CAUTION: I AM ACTUALLY DANGEROUS 😂 ${RESET}`,
    entries: [
      { text: `${c.rose}${BOLD}▸ Mixed Martial Arts (MMA), Gym & Football${RESET}` },
      {
        text: `  ${c.cream}I love to train wrestling, boxing, muay-thai, BJJ (dangerous stuff BTW 😙), I train because movement reminds me I'm alive. Stepping onto the mat or the pitch strips away mental noise—teaching me humility, composure under pressure, and a quiet inner peace you can't find behind a screen.${RESET}`,
        indent: "  ",
      },
      { text: "" },
      { text: `${c.rose}${BOLD}▸ Black-Shaded Storytelling Sketches${RESET}` },
      {
        text: `  ${c.cream}When words fall short, I draw. Working strictly in monochrome light and shadow lets me capture quiet human emotions and tell whole stories in a single frame.${RESET}`,
        indent: "  ",
      },
      { text: "" },
      { text: `${c.rose}${BOLD}▸ My North Star${RESET}` },
      {
        text: `  ${c.cream}Every line of code, drumbeat, and training session is aimed at one simple goal: growing each day into a gentler, steadier, and stronger human being.${RESET}`,
        indent: "  ",
      },
    ],
  },

  contact: {
    stamp: "CONTACT",
    step: "06 / 06",
    title: "CONTACT — LINKS & DIRECT REACH",
    entries: [
      {
        text: `${c.cream}If you're hiring for Cloud, DevOps, or Software Engineering roles—or want to collaborate on something meaningful—I'd genuinely love to connect.${RESET}`,
      },
      { text: "" },
      { text: `${c.sky}▸ Email:${RESET}      ${c.cream}wardheadesh92@gmail.com${RESET}` },
      { text: `${c.sky}▸ Phone:${RESET}      ${c.cream}+91 9284826006${RESET}` },
      { text: `${c.sky}▸ Portfolio:${RESET}  ${c.cream}https://adeshwardhe.wardheadesh92.workers.dev${RESET}` },
      { text: `${c.sky}▸ LinkedIn:${RESET}   ${c.cream}https://linkedin.com/in/adeshwardhe30${RESET}` },
      { text: `${c.sky}▸ GitHub:${RESET}     ${c.cream}https://github.com/AdeshWardhe${RESET}` },
      { text: "" },
      {
        text: `${c.sand}Want to play the space rocket mini-game? Type ${c.gold}7${c.sand} (or ${c.gold}game${c.sand}). Terminal fans: try ${c.gold}ls${c.sand}.${RESET}`,
      },
    ],
  },
};

const banner = `${c.gold}${BOLD}
   █████╗ ██████╗ ███████╗███████╗██╗  ██╗    ██╗    ██╗ █████╗ ██████╗ ██████╗ ██╗  ██╗███████╗
  ██╔══██╗██╔══██╗██╔════╝██╔════╝██║  ██║    ██║    ██║██╔══██╗██╔══██╗██╔══██╗██║  ██║██╔════╝
  ███████║██║  ██║█████╗  ███████╗███████║    ██║ █╗ ██║███████║██████╔╝██║  ██║███████║█████╗  
  ██╔══██║██║  ██║██╔══╝  ╚════██║██╔══██║    ██║███╗██║██╔══██║██╔══██╗██║  ██║██╔══██║██╔══╝  
  ██║  ██║██████╔╝███████╗███████║██║  ██║    ╚███╔███╔╝██║  ██║██║  ██║██████╔╝██║  ██║███████╗
  ╚═╝  ╚═╝╚═════╝ ╚══════╝╚══════╝╚═╝  ╚═╝     ╚══╝╚══╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚═════╝ ╚═╝  ╚═╝╚══════╝
${RESET}${c.caramel}         Cloud & Full-Stack Software Engineer  •  DevOps Builder  •  Mumbai, India${RESET}`;

function renderGuideBox() {
  const { cardWidth } = getDimensions();
  const boxInner = cardWidth - 2;
  const line1 = ` ${c.cream}${BOLD}New to the terminal?${RESET}${c.cream} No worries at all.${RESET}`;
  const line2 = ` ${c.sand}Type ${c.gold}1${c.sand}–${c.gold}6${c.sand} to read each section, ${c.gold}7${c.sand} (or ${c.gold}game${c.sand}) to play the space rocket game, or press ${c.gold}Enter${c.sand} for next.${RESET}`;

  const pad1 = " ".repeat(Math.max(0, boxInner - visibleLength(line1)));
  const pad2 = " ".repeat(Math.max(0, boxInner - visibleLength(line2)));

  return `${c.border}  ┌${"─".repeat(boxInner)}┐
  │${line1}${pad1}${c.border}│
  │${line2}${pad2}${c.border}│
  └${"─".repeat(boxInner)}┘${RESET}`;
}

function renderDock(activeKey) {
  const { cardWidth } = getDimensions();
  const items = [
    { key: "about", num: "1", label: "about" },
    { key: "resume", num: "2", label: "resume" },
    { key: "experience", num: "3", label: "experience" },
    { key: "vibe", num: "4", label: "vibe" },
    { key: "soul", num: "5", label: "soul" },
    { key: "contact", num: "6", label: "contact" },
    { key: "game", num: "7", label: "rocket game" },
  ];

  const pills = items
    .map((item) => {
      if (item.key === activeKey) {
        return `${c.activePill} [${item.num}] ${item.label.toUpperCase()} ${RESET}`;
      }
      return `${c.gold}[${item.num}]${RESET} ${c.cream}${item.label}${RESET}`;
    })
    .join("  ");

  const rule = "─".repeat(cardWidth);
  return `${c.border}  ${rule}${RESET}
  ${pills}
  ${DIM}${c.sand}Shortcuts: press [Enter] for next page  •  [7] play rocket game  •  [ls] secret puzzle  •  [exit]${RESET}
${c.border}  ${rule}${RESET}`;
}

const tourOrder = ["about", "resume", "experience", "vibe", "soul", "contact"];
let currentStep = 0;

const aliases = {
  "1": "about",
  "2": "resume",
  "3": "experience",
  "4": "vibe",
  "5": "soul",
  "6": "contact",
  "7": "game",
  game: "game",
  play: "game",
  rocket: "game",
  space: "game",
  work: "resume",
  projects: "resume",
  skills: "resume",
  cloud: "resume",
  cv: "resume",
  intern: "experience",
  internship: "experience",
  internships: "experience",
  exp: "experience",
  music: "vibe",
  drums: "vibe",
  food: "vibe",
  brownies: "vibe",
  travel: "vibe",
  hobbies: "soul",
  mma: "soul",
  sketch: "soul",
  art: "soul",
  hire: "contact",
  links: "contact",
  email: "contact",
  "sudo hire-ash": "contact",
  help: "about",
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function showSection(key) {
  stopMarquee();
  const idx = tourOrder.indexOf(key);
  if (idx !== -1) currentStep = idx;

  const { innerWidth } = getDimensions();
  const data = sectionData[key];
  const theme = cardThemes[key];
  const marqueeLines = getMarqueeLines(key, data.stamp, 0, innerWidth);

  const headerText = `${theme.accent}${BOLD}[ ${data.step} ] ${data.title}${RESET}`;
  const dividerLine = `${theme.stampDim}${"─".repeat(innerWidth)}${RESET}`;

  const wrappedBodyLines = [];
  for (const entry of data.entries) {
    const wrapped = wrapAnsiLine(entry.text, innerWidth, entry.indent || "");
    for (const wLine of wrapped) {
      wrappedBodyLines.push(paintCardLine(theme, innerWidth, wLine));
    }
  }

  const belowMarquee = [
    paintCardLine(theme, innerWidth, ""),
    paintCardLine(theme, innerWidth, headerText),
    paintCardLine(theme, innerWidth, dividerLine),
    paintCardLine(theme, innerWidth, ""),
    ...wrappedBodyLines,
    paintCardLine(theme, innerWidth, ""),
  ];

  const cardOutput = [
    "",
    paintCardLine(theme, innerWidth, ""),
    ...marqueeLines,
    ...belowMarquee,
    "",
  ].join("\n");

  const dockOutput = renderDock(key);

  console.log(cardOutput);
  console.log(dockOutput);

  const linesBelowMarquee = belowMarquee.length + 6;
  startMarquee(key, data.stamp, linesBelowMarquee, innerWidth);
}

async function boot() {
  console.clear();
  for (const line of banner.split("\n")) {
    console.log(line);
    await sleep(30);
  }
  console.log("\n" + renderGuideBox());
  showSection("about");
}

async function main() {
  await boot();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: `\n  ${c.sage}adesh-portfolio${RESET} ${c.sand}(type 1-7 or press Enter for next)${RESET} ${c.gold}❯${RESET} `,
  });

  rl.prompt();

  rl.on("line", async (line) => {
    const raw = line.trim();
    const cmd = raw.toLowerCase();

    if (!cmd) {
      currentStep = (currentStep + 1) % tourOrder.length;
      showSection(tourOrder[currentStep]);
      rl.prompt();
      return;
    }

    if (cmd === "exit" || cmd === "quit") {
      stopMarquee();
      console.log(
        `\n${c.gold}  Thank you for taking the time to get to know me. Wishing you a great day ahead.${RESET}\n`
      );
      rl.close();
      process.exit(0);
    }

    if (cmd === "clear") {
      stopMarquee();
      console.clear();
      console.log(banner);
      console.log(renderDock(tourOrder[currentStep]));
      rl.prompt();
      return;
    }

    if (cmd === "ls" || cmd === "ls -la" || cmd === "ls -al") {
      stopMarquee();
      console.log(
        `\n  ${c.sand}-rw-r----- 1 ash brownie 164 Dec 15${RESET} ${c.gold}--secret-brownie--${RESET}`
      );
      console.log(
        `  ${c.sand}-rw-r--r-- 1 ash brownie  64 Dec 15${RESET} ${c.cream}about.txt  resume.txt  experience.txt  vibe.txt  soul.txt  contact.txt${RESET}\n`
      );
      console.log(renderDock(tourOrder[currentStep]));
      rl.prompt();
      return;
    }

    if (
      raw === 'cat "./--secret-brownie--"' ||
      raw === "cat './--secret-brownie--'" ||
      raw === 'cat -- "--secret-brownie--"' ||
      raw === "cat -- '--secret-brownie--'" ||
      raw === "cat ./--secret-brownie--" ||
      raw === "cat ./--secret\\ brownie--"
    ) {
      stopMarquee();
      const { innerWidth } = getDimensions();
      const theme = cardThemes.secret;
      const marqueeLines = getMarqueeLines("secret", "SECRET", 0, innerWidth);
      const msg1 = wrapAnsiLine(
        `${c.cream}"You knew how to escape leading dashes! Anyone who enjoys a good terminal puzzle and appreciates thoughtful craft is already my kind of teammate. Brownies are on me." — Ash${RESET}`,
        innerWidth
      ).map((l) => paintCardLine(theme, innerWidth, l));

      const belowMarquee = [
        paintCardLine(theme, innerWidth, ""),
        paintCardLine(theme, innerWidth, `${theme.accent}${BOLD}[ ★ ] BANDIT LEVEL PASSED${RESET}`),
        paintCardLine(theme, innerWidth, `${theme.stampDim}${"─".repeat(innerWidth)}${RESET}`),
        paintCardLine(theme, innerWidth, ""),
        ...msg1,
        paintCardLine(theme, innerWidth, ""),
      ];
      console.log(
        ["", paintCardLine(theme, innerWidth, ""), ...marqueeLines, ...belowMarquee, ""].join("\n")
      );
      console.log(renderDock(tourOrder[currentStep]));
      startMarquee("secret", "SECRET", belowMarquee.length + 6, innerWidth);
      rl.prompt();
      return;
    }

    if (raw.startsWith("cat ")) {
      const fileArg = raw.slice(4).trim().replace(/^["']|["']$/g, "");
      const baseName = fileArg.replace(/\.txt$/i, "").toLowerCase();

      if (sectionData[baseName]) {
        showSection(baseName);
        rl.prompt();
        return;
      }

      stopMarquee();
      console.log(
        `\n  ${c.rose}Hint:${RESET} ${c.cream}To open ${c.gold}--secret-brownie--${c.cream}, escape the leading dashes: ${c.gold}cat "./--secret-brownie--"${c.cream} or ${c.gold}cat -- "--secret-brownie--"${RESET}\n`
      );
      rl.prompt();
      return;
    }

    const target = sectionData[cmd] ? cmd : aliases[cmd];

    if (target === "game") {
      rl.pause();
      const dest = await runRocketGame();
      console.log(banner);
      showSection(dest);
      rl.resume();
      rl.prompt();
      return;
    }

    if (target) {
      showSection(target);
    } else {
      stopMarquee();
      console.log(
        `\n  ${c.caramel}No worries — type ${c.gold}1${c.caramel}–${c.gold}6${c.caramel} for sections, ${c.gold}7${c.caramel} (or ${c.gold}game${c.caramel}) for the rocket game, or press ${c.gold}Enter${c.caramel}.${RESET}\n`
      );
      console.log(renderDock(tourOrder[currentStep]));
    }

    rl.prompt();
  });

  rl.on("close", () => {
    stopMarquee();
    process.exit(0);
  });
}

main();