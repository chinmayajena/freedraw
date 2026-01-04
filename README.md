# Quick Draw - AI Drawing Recognition Game

A fun drawing game where you draw prompts and AI tries to recognize them! Built with Next.js, Tailwind CSS, and OpenAI GPT-4 Vision.

## Features

- 🎨 Interactive drawing canvas with touch and mouse support
- ⏱️ 20-second timer per round
- 🤖 AI-powered recognition using OpenAI GPT-4 Vision
- 📊 Results screen with detailed analysis
- 🎯 Multiple rounds with different prompts
- 📱 Responsive design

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
```bash
cp .env.local.example .env.local
```

4. Edit `.env.local` and add your OpenAI API key:
```
OPENAI_API_KEY=your_actual_api_key_here
```

5. Run the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

## How to Play

1. Click "Let's Draw!" to start the game
2. You'll be given a prompt to draw (e.g., "bicycle", "cat", "house")
3. Draw the prompt on the canvas within 20 seconds
4. The AI will analyze your drawing and determine if it matches the prompt
5. View your results and see what the AI thought you drew
6. Complete 3 rounds to see your final score!

## Tech Stack

- **Next.js 16** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **OpenAI API** - AI recognition (GPT-4 Vision)

## Project Structure

```
app/
  ├── api/
  │   └── recognize/
  │       └── route.ts       # OpenAI API integration
  ├── components/
  │   ├── DrawingCanvas.tsx  # Drawing canvas component
  │   └── GameScreen.tsx     # Main game logic
  ├── types/
  │   └── game.ts            # TypeScript types
  ├── page.tsx               # Main page
  └── globals.css            # Global styles
```

## Environment Variables

- `OPENAI_API_KEY` - Your OpenAI API key (required)

## License

MIT
