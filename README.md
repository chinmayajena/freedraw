# Quick Draw - AI Drawing Recognition Game

A fun drawing game where you draw prompts and AI tries to recognize them in real-time! Built with Next.js, Tailwind CSS, and OpenAI GPT-4 Vision. Features real-time voice feedback and a non-blocking timer system.

## Features

- 🎨 **Interactive Drawing Canvas** - Touch and mouse support with smooth drawing experience
- ⏱️ **Non-blocking Timer** - Web Worker-based countdown timer that never freezes
- 🤖 **AI-Powered Recognition** - Real-time drawing analysis using OpenAI GPT-4o-mini Vision
- 🔊 **Voice Feedback** - OpenAI TTS provides real-time audio feedback as you draw
- ⏸️ **Smart Pause** - Timer automatically pauses when AI recognizes your drawing
- 📊 **Detailed Results** - See what the AI thought you drew with confidence scores
- 🎯 **Multiple Rounds** - Play multiple rounds with different prompts
- 📱 **Responsive Design** - Works beautifully on desktop and mobile devices
- 🎨 **Modern UI** - Beautiful gradient design with shadcn/ui components

## Getting Started

### Prerequisites

- Node.js 18+ installed
- OpenAI API key ([Get one here](https://platform.openai.com/api-keys))

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd quickdraw
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env.local` file in the root directory:
```
OPENAI_API_KEY=your_actual_api_key_here
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## How to Play

1. Click "Let's Draw!" to start the game
2. You'll be given a prompt to draw (e.g., "bicycle", "cat", "house")
3. Draw the prompt on the canvas within 20 seconds
4. The AI analyzes your drawing in real-time and provides voice feedback
5. When the AI recognizes your drawing, the timer pauses automatically
6. View your results and see what the AI thought you drew
7. Complete multiple rounds to see your final score!

## Tech Stack

- **Next.js 16** - React framework with App Router
- **TypeScript** - Type safety throughout
- **Tailwind CSS** - Utility-first styling
- **shadcn/ui** - Beautiful, accessible UI components
- **OpenAI API** - AI recognition (GPT-4o-mini Vision) and Text-to-Speech (TTS-1)
- **Web Workers** - Non-blocking timer execution

## Project Structure

```
quickdraw/
├── app/
│   ├── api/                          # API Routes
│   │   ├── recognize/
│   │   │   └── route.ts              # Drawing recognition endpoint (GPT-4o-mini)
│   │   └── tts/
│   │       └── route.ts              # Text-to-speech endpoint (TTS-1)
│   ├── components/                   # React Components
│   │   ├── DrawingCanvas.tsx         # Drawing canvas with touch/mouse support
│   │   ├── GameScreen.tsx            # Main game logic and state management
│   │   └── Timer.tsx                 # Timer component with Web Worker support
│   ├── types/
│   │   └── game.ts                   # TypeScript type definitions
│   ├── page.tsx                      # Main page component
│   ├── layout.tsx                    # Root layout
│   └── globals.css                   # Global styles and Tailwind config
├── components/
│   └── ui/                           # shadcn/ui components
│       ├── badge.tsx
│       ├── button.tsx
│       └── card.tsx
├── lib/
│   └── utils.ts                      # Utility functions (cn, etc.)
├── public/
│   └── timerWorker.js                # Web Worker for countdown timer
├── package.json
├── tsconfig.json
├── next.config.ts
└── README.md
```

## Component Details

### DrawingCanvas Component
**Location:** `app/components/DrawingCanvas.tsx`

A responsive canvas component for drawing with mouse and touch support.

**Features:**
- Smooth drawing using `requestAnimationFrame`
- Automatic image scaling for better AI recognition
- Throttled image data updates to prevent performance issues
- White background for optimal AI recognition
- Touch and mouse event handling
- Canvas clearing functionality

**Props:**
- `onDrawingChange: (imageData: string) => void` - Callback when drawing changes
- `disabled?: boolean` - Disable drawing interactions

**Key Implementation:**
- Uses `requestAnimationFrame` for smooth drawing
- Scales up small drawings to minimum 256x256px for better AI recognition
- Throttles image data updates using `scheduler.postTask` or `requestIdleCallback`
- Exports drawings as base64 PNG data URLs

### GameScreen Component
**Location:** `app/components/GameScreen.tsx`

The main game logic component that orchestrates the entire game flow.

**Features:**
- Game state management (waiting, drawing, recognizing, result, finished)
- Real-time drawing recognition every 3 seconds
- Voice feedback using OpenAI TTS
- Timer integration with pause/resume
- Round management and scoring
- Prompt selection from a pool of 50+ prompts

**State Management:**
- `gameState`: Current game phase
- `currentPrompt`: The prompt to draw
- `timeLeft`: Remaining time in seconds
- `rounds`: Array of completed rounds
- `currentDrawing`: Base64 image data of current drawing
- `isRecognized`: Whether the drawing was recognized
- `isTimerPaused`: Timer pause state

**Key Functions:**
- `startRound()`: Initializes a new round with a random prompt
- `recognizeDrawing()`: Sends drawing to AI for recognition
- `speakText()`: Generates and plays voice feedback
- `handleTimerTick()`: Updates timer display
- `handleTimeUp()`: Handles timer expiration

**Real-time Recognition:**
- Checks drawing every 3 seconds while drawing
- Uses `scheduler.postTask` for non-blocking API calls
- Provides live voice feedback with AI's guesses
- Automatically pauses timer when drawing is recognized (60%+ confidence)

### Timer Component
**Location:** `app/components/Timer.tsx`

A countdown timer component that runs in a Web Worker to prevent main thread blocking.

**Features:**
- Web Worker-based timer (runs in separate thread)
- Automatic fallback to main thread timer if worker fails
- Accurate timing using `performance.now()`
- Pause/resume functionality
- Non-blocking updates to main thread

**Props:**
- `initialTime: number` - Starting time in seconds (default: 20)
- `isPaused: boolean` - Whether timer is paused
- `onTimeUp: () => void` - Callback when time expires
- `onTick?: (timeLeft: number) => void` - Callback on each second tick

**Implementation:**
- Attempts to use Web Worker first for maximum performance
- Falls back to main thread timer with `performance.now()` if worker unavailable
- Uses refs to store callbacks and prevent unnecessary re-renders
- Sends immediate update on start to ensure UI is correct

## Worker Details

### Timer Worker
**Location:** `public/timerWorker.js`

A Web Worker that handles countdown timer logic completely independently of the main thread.

**Purpose:**
- Ensures timer accuracy even when main thread is blocked
- Prevents timer from freezing during heavy operations (drawing, API calls)
- Uses `performance.now()` for high-precision timing

**Commands:**
- `start` - Start/reset timer with initial time and pause state
- `pause` - Pause the timer (stops counting time)
- `resume` - Resume the timer (continues from where it paused)
- `stop` - Stop the timer completely
- `getTime` - Get current time remaining

**Messages Sent:**
- `tick` - Sent every second with current `timeLeft`
- `timeup` - Sent when timer reaches 0

**Key Features:**
- Tracks paused time accurately using `performance.now()`
- Sends updates only when the displayed second changes
- Handles pause/resume state correctly
- Runs at 100ms intervals for smooth updates

**Example Usage:**
```javascript
// In Timer component
worker.postMessage({
  command: 'start',
  data: { initialTime: 20, isPaused: false }
});

worker.onmessage = (e) => {
  if (e.data.type === 'tick') {
    updateUI(e.data.timeLeft);
  }
};
```

## API Routes

### `/api/recognize`
**Location:** `app/api/recognize/route.ts`

Recognizes drawings using OpenAI's GPT-4o-mini Vision model.

**Method:** `POST`

**Request Body:**
```json
{
  "imageData": "data:image/png;base64,...",
  "prompt": "cat"
}
```

**Response:**
```json
{
  "recognized": true,
  "confidence": 85,
  "alternatives": ["kitten", "feline"],
  "reasoning": "Identified as: cat. Matches the prompt."
}
```

**Implementation:**
- Uses `gpt-4o-mini` model for cost-effectiveness
- Two-step process: identify drawing, then match against prompt
- Fuzzy matching for flexible recognition
- Returns confidence score (0-100)
- Optimized with `detail: 'low'` and reduced `max_tokens`

**Cost Optimization:**
- Uses cheapest vision model (`gpt-4o-mini`)
- Low detail image processing
- Minimal token usage (150 max_tokens)

### `/api/tts`
**Location:** `app/api/tts/route.ts`

Generates speech audio using OpenAI's Text-to-Speech API.

**Method:** `POST`

**Request Body:**
```json
{
  "text": "Draw a cat",
  "voice": "nova"
}
```

**Response:**
```json
{
  "audio": "data:audio/mp3;base64,...",
  "text": "Draw a cat"
}
```

**Available Voices:**
- `alloy` (default)
- `echo`
- `fable`
- `onyx`
- `nova` (used for game feedback)
- `shimmer`

**Implementation:**
- Uses `tts-1` model
- Returns base64-encoded MP3 audio
- Includes logging for debugging
- Handles errors gracefully

## Environment Variables

- `OPENAI_API_KEY` - Your OpenAI API key (required)

Create a `.env.local` file in the root directory:
```
OPENAI_API_KEY=sk-your-api-key-here
```

## Performance Optimizations

1. **Web Worker Timer** - Timer runs in separate thread, never blocks UI
2. **Throttled Updates** - Drawing updates are throttled to prevent excessive API calls
3. **Non-blocking API Calls** - Uses `scheduler.postTask` for background processing
4. **Image Optimization** - Automatic scaling for small drawings, optimized quality
5. **Cost-Effective Models** - Uses `gpt-4o-mini` instead of `gpt-4o` for recognition
6. **Efficient Rendering** - Uses React refs and callbacks to minimize re-renders

## Browser Compatibility

- **Web Workers**: Required for optimal timer performance (fallback available)
- **Canvas API**: Required for drawing functionality
- **Performance API**: Used for accurate timing
- **Scheduler API**: Optional (fallback to setTimeout available)

## Development

### Running in Development Mode
```bash
npm run dev
```

### Building for Production
```bash
npm run build
npm start
```

### Linting
```bash
npm run lint
```

## License

MIT
