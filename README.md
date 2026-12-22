# Hostel Hustle

A 2D top-down hostel-life simulation game about the challenge of balancing academics and everyday student life.

## About the Game

Hostel Hustle puts you in the shoes of a college student trying to complete an assignment before the deadline. The challenge is that hostel life never stays quiet: you have to manage your energy, focus, mood and time while dealing with roommates, friends and unexpected situations.

The game explores a relatable student problem: sometimes completing an assignment is not the hardest part — managing everything around it is.

## Features

- **Hostel room exploration:** Move around the room and interact with different objects.
- **Study and assignment goal:** Make progress on your assignment before the timer runs out.
- **Player stats:** Manage energy, focus, mood and productivity.
- **Everyday activities:** Study, rest, eat and use your phone.
- **AI-powered roommate:** Talk to Rahul and experience dynamic, context-aware interactions powered by Gemini.
- **Unexpected situations:** Handle roommate requests, visitors and events that can interrupt your study session.
- **Choices with consequences:** Your decisions can affect your gameplay and progress.
- **End-of-game report:** Review how you spent your time and how your session went.

## Tech Stack

- React
- JavaScript
- HTML5 Canvas
- CSS
- Vite
- Gemini API
- Vercel (deployment and serverless API)

## Getting Started

### Prerequisites

- Node.js and npm
- A Gemini API key if you want to enable AI-powered roommate interactions

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/sujalgupta-40/Hostel-Hustle.git
   ```

2. Move into the project folder:

   ```bash
   cd Hostel-Hustle
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Create a local environment file named `.env.local` in the project root and add:

   ```env
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-2.0-flash
   ```

   Keep your real API key private. Do not commit `.env.local` or any file containing secrets.

5. Start the local development server:

   ```bash
   vercel dev
   ```

   This runs the app with the Vercel API route available locally. If you only want to run the frontend, you can use:

   ```bash
   npm run dev
   ```

   Note that the Vite-only command does not run the Vercel serverless API route.

## Build

To create a production build:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

## Controls

| Key | Action |
| --- | --- |
| `W`, `A`, `S`, `D` or Arrow Keys | Move |
| `E` | Interact |
| `Esc` | Cancel an interaction or pause |

## AI Roommate

Rahul's interactions use a server-side API route so the Gemini API key does not need to be exposed in the browser. If the AI service is unavailable or a request fails, the game can use local fallback events so that gameplay can continue.

## Deployment

The project can be deployed on Vercel. Add the following environment variables in the Vercel project settings:

- `GEMINI_API_KEY` — your Gemini API key
- `GEMINI_MODEL` — the Gemini model name used by the API (for example, `gemini-2.0-flash`)

Then deploy the project using the Vercel CLI:

```bash
vercel --prod
```

## What I Learned

Building Hostel Hustle gave me practical experience with browser-based game development, game state management, player interactions, API integration, debugging, GitHub and deployment. One of the main challenges was making the timer, player stats, interactions and AI-powered roommate work together without disrupting the gameplay.

## Project Goal

Hostel Hustle turns the everyday challenge of balancing studies, friends and personal needs into a playable experience.

---

**Made for LARPATHON.**
