# VelvetCall — Serverless P2P Bingo & Housie

<p align="center">
  <strong>A 100% free, zero-backend, peer-to-peer multiplayer Bingo (1–25) and Housie / Tambola (1–99) web app built with React, Vite, Tailwind CSS, and PeerJS (WebRTC).</strong>
</p>

<p align="center">
  <a href="https://balugbalu.github.io/WebRTC/">
    <img src="https://img.shields.io/badge/▶%20Play%20Game-Live%20on%20GitHub%20Pages-10B981?style=for-the-badge" alt="Play Game Live on GitHub Pages" />
  </a>
  <a href="https://github.com/balugbalu/WebRTC">
    <img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github" alt="GitHub Repository" />
  </a>
  <img src="https://img.shields.io/badge/WebRTC-PeerJS%20P2P-F59E0B?style=for-the-badge" alt="WebRTC PeerJS" />
  <img src="https://img.shields.io/badge/Backend-Zero%20Servers-0EA5E9?style=for-the-badge" alt="Zero Backend" />
</p>

### Quick Links
- **Play Game (GitHub Pages):** [https://balugbalu.github.io/WebRTC/](https://balugbalu.github.io/WebRTC/)
- **GitHub Repository:** [https://github.com/balugbalu/WebRTC](https://github.com/balugbalu/WebRTC)

---

## Why VelvetCall?

Most online Bingo and Tambola apps require paid servers, user accounts, or third-party databases. **VelvetCall** runs **100% in the browser** and can be hosted for free on **GitHub Pages**:

- **Zero Backend & Zero Database:** The Room Creator's browser acts as the authoritative WebRTC host over PeerJS DataChannels.
- **Zero API Keys:** No `.env` secrets or external REST APIs needed at runtime.
- **Cryptographically Fair:** Uses `crypto.getRandomValues` for ticket generation, shuffling, and blind Housie draws.
- **Liquid Glass & Tactile UI:** Dark-mode-first obsidian glassmorphism (`#0B0F19`), spring animations, Web Audio synthesized sound effects, and confetti celebrations.

---

## Game Modes & Rules

### 1. Bingo · 25 Numbers (`2–4 Players`)
- **Ticket:** `5×5` grid containing unique random numbers from `1` to `25`.
- **Single-Ticket Rotating Selection:** Players take turns in round-robin order. On your turn, simply tap any uncalled number directly on your `5×5` ticket to call, broadcast, and stamp it.
- **Winning Patterns:**
  - **Horizontal Line** (any Row)
  - **Vertical Line** (any Column)
  - **Diagonal Line** (either Diagonal)
  - **5 Straight Lines (BINGO)**
  - **Four Corners**
  - **Full House** (all 25 numbers)

### 2. Housie / Tambola · 99 Numbers (`2–100 Players`)
- **Ticket:** Classic `3×9` grid with **15 numbers** (5 numbers and 4 blanks per row, sorted ascending top-to-bottom across ranges `1–10`, `11–20`, …, `81–99`).
- **Blind Host Draw:** Only the Host can trigger number draws using `"Draw Random Number (1–99)"` or enable the **Auto-Draw Timer** (`Off`, `5s`, `8s`, `12s`). Neither the Host nor any player can preview the next number before it is revealed.
- **Winning Patterns:**
  - **Early Five** (any 5 numbers on the ticket)
  - **Top Line**
  - **Middle Line**
  - **Bottom Line**
  - **Full House** (all 15 numbers)

---

## Key Features

- **Public & Private Rooms:**
  - **Public Room:** Generates a 6-character Room ID and a one-click Shareable Invite Link (`?room=XYZ123`) that pre-fills the Join screen automatically.
  - **Private Room:** Generates a 6-character Room ID **plus** a 4-digit secret Access Key enforced by the Host before accepting peers.
- **Capacity & Start Validation:** Blocks joins above mode limits (`4` for Bingo; `100` for Housie) and disables **Start Game** until at least `2` connected players are in the lobby.
- **Pre-Game Ticket Shuffling:** Players can preview and shuffle fresh mathematically valid tickets as many times as they like before the Host starts the match.
- **Manual Daubing & Auto-Daub:** Tap called numbers on your ticket to stamp them (uncalled numbers are protected), or toggle **Auto-Daub** for hands-free stamping.
- **Authoritative Claim Verification:** Clicking **CLAIM WIN!** sends your claim to the Host, who validates the pattern against the authoritative `calledNumbers` pool before broadcasting the Winner Banner + Confetti to everyone in the room.
- **Mobile-First Thumb Zone:** Responsive Bento Grid lobby and a compact sticky bottom bar on mobile keeping **Auto-Daub** and **CLAIM WIN!** within easy thumb reach.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | React 19 + TypeScript |
| **Build Tool** | Vite 8 (`base: './'` configured for GitHub Pages) |
| **Styling** | Tailwind CSS v4 |
| **P2P Networking** | PeerJS (WebRTC DataChannels + public STUN servers) |
| **Animations** | Motion (`motion/react`) + `canvas-confetti` |
| **Icons & Audio** | Lucide React + Web Audio API synthesizer |

---

## Project Structure

```text
├── index.html                    # Entry HTML, OpenGraph metadata & Google Fonts
├── vite.config.ts                # Vite config with `base: './'` for GitHub Pages
└── src/
    ├── App.tsx                   # Top-level game phase & toast/modal orchestration
    ├── index.css                 # Tailwind v4 theme & Liquid Glass utilities
    ├── types/game.ts             # Game modes, tickets, patterns & P2P protocol types
    ├── utils/
    │   ├── tickets.ts            # Ticket generators, crypto draws & pattern evaluators
    │   └── sound.ts              # Zero-asset Web Audio API tactile sound effects
    ├── hooks/
    │   └── usePeerRoom.ts        # PeerJS Host & Client WebRTC state machine
    └── components/
        ├── Header.tsx            # 3-zone top bar with Sound toggle & Leave action
        ├── EntryScreen.tsx       # Display Name, Create Room & Join Room tabs
        ├── LobbyBento.tsx        # Bento Grid lobby, invite link, roster & shuffle
        ├── GameArena.tsx         # Active gameplay layout & mobile thumb-zone bar
        ├── CallerArena.tsx       # Current number spotlight, turn banner & blind draw
        ├── BingoTicket.tsx       # Interactive 5x5 Bingo ticket (pick + daub)
        ├── HousieTicket.tsx      # Classic 3x9 Housie ticket
        └── WinnerModal.tsx       # Verified winner celebration & Play Again modal
```

---

## Local Development

```bash
# 1. Clone the repository
git clone https://github.com/balugbalu/WebRTC.git
cd WebRTC

# 2. Install dependencies
npm install

# 3. Start the dev server (runs on port 3000)
npm run dev

# 4. Type-check and build for production
npm run lint
npm run build
```

---

## Deploying to GitHub Pages

`vite.config.ts` is already pre-configured with `base: './'`, and `.github/workflows/deploy.yml` is included so the static output in `dist/` deploys straight to GitHub Pages.

1. Push this repository to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: VelvetCall P2P Bingo & Housie"
   git branch -M main
   git remote add origin https://github.com/balugbalu/WebRTC.git
   git push -u origin main
   ```
2. In your GitHub repository, open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Wait for the **Deploy to GitHub Pages** workflow (`.github/workflows/deploy.yml`) to finish.
4. Open and share your live game at **[https://balugbalu.github.io/WebRTC/](https://balugbalu.github.io/WebRTC/)**.

---

## License

Apache-2.0
