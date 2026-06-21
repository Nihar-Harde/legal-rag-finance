# LexMind Frontend

A modern, accessible React frontend for the LexMind legal RAG system. Query Indian financial regulations and receive accurate, contextualized responses in multiple languages.

## Features

- **Multi-language Support**: English, Hindi, and Marathi
- **Flexible Filtering**: Filter by source (SEBI, RBI, Banking Regulation Act, PMLA)
- **User Types**: Simplified responses for general users and detailed analysis for professionals
- **Configurable Results**: Adjust top-K results (1-10)
- **Source Attribution**: View similarity scores and source excerpts
- **Beautiful Design**: Custom design system with gold/crimson/steel color palette and Playfair Display typography

## Tech Stack

- **Vite** + **React 18** - Fast build and development
- **Tailwind CSS** + Custom CSS - Responsive styling without component libraries
- **Framer Motion** - Smooth entrance animations and transitions
- **Axios** - HTTP client with 60s timeout for LLM generation

## Prerequisites

- Node.js 16+ installed
- FastAPI backend running at `http://localhost:8000`

## Installation

```bash
# Install dependencies
npm install

# Start development server (runs on http://localhost:5173)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Project Structure

```
src/
├── App.jsx                 # Main app layout and state management
├── Navbar.jsx              # Sticky navigation header
├── QueryForm.jsx           # Query input with controls
├── LoadingState.jsx        # Animated loading indicator
├── ResponsePanel.jsx       # Parent container for response cards
├── SourcesCard.jsx         # Retrieved passages with similarity scores
├── AnswerCard.jsx          # Legal analysis with mode badges
├── ChunksCard.jsx          # Collapsible source excerpts
├── DisclaimerCard.jsx      # Legal disclaimer
├── ErrorCard.jsx           # Error display
├── About.jsx               # About section with tech stack
├── useQuery.js             # Custom hook for API communication
├── apiClient.js            # Axios instance and API functions
├── globals.css             # Design system, fonts, utilities
└── index.css               # Tailwind imports
```

## Design System

### Colors (CSS Variables)
- `--ink`: #0a0a0f (primary background)
- `--parchment`: #f5f0e8 (primary text)
- `--gold`: #c9a227 (accent, borders)
- `--gold-light`: #e8c84a (secondary accent)
- `--crimson`: #8b1a1a (errors, warnings)
- `--steel`: #2a3a4a (card backgrounds)
- `--steel-light`: #3d5166 (hover states)
- `--fog`: #d4cdc0 (muted text)
- `--white`: #fdfaf5 (headings)

### Fonts
- **Playfair Display** (serif) - Headings, logo, display text
- **IBM Plex Mono** (monospace) - Labels, badges, metadata
- **IBM Plex Sans** (sans-serif) - Body text, inputs

## Backend API Contract

The frontend expects the FastAPI backend to provide:

### POST /query
```json
Request: {
  "query": string,
  "user_type": "general" | "professional",
  "source_filter": "SEBI" | "RBI" | "Banking Regulation Act" | "PMLA" | null,
  "top_k": number (default 5),
  "response_language": "en" | "hi" | "mr" | null
}

Response: {
  "query": string,
  "user_type": string,
  "response_language": string,
  "answer": string,
  "sources": [
    {
      "source": string,
      "original_file": string,
      "similarity_score": number,
      "text": string
    }
  ]
}
```

### GET /health
Returns `{ "status": "ok" }`

### GET /sources
Returns `{ "sources": ["SEBI", "RBI", "Banking Regulation Act", "PMLA"] }`

### GET /languages
Returns `{ "supported_languages": { "en": "English", "hi": "Hindi", "mr": "Marathi" } }`

## Usage

1. **Query Page**: Enter your legal question in the textarea
2. **Configure**: Select user type, source filter, language, and top-K
3. **Submit**: Click "Retrieve & Analyse"
4. **Review Results**: View answer, source passages with similarity scores, and excerpts
5. **About**: Scroll down for system information and tech stack

## Error Handling

- **404**: No relevant documents found (suggestion to broaden search)
- **400**: Invalid query parameters (shows detail from API)
- **Network**: Backend unavailable (suggests checking FastAPI)

## Animations

- **Page Load**: Staggered slide-up for hero elements
- **Response Cards**: Staggered entrance (0.15s between cards)
- **Similarity Bars**: Animated fill (0.8s ease-out)
- **Loading Text**: Cycling animation (600ms interval)
- **Hover**: Subtle scale and shadow on cards

## Development

The frontend uses Vite's HMR (Hot Module Replacement) for fast development. Changes to components automatically reflect in the browser.

```bash
npm run dev    # Start dev server
npm run lint   # Run ESLint
npm run build  # Build for production
```

## Deployment

Build the production bundle:

```bash
npm run build
```

The `dist/` folder is ready for deployment to any static hosting service.

## License

Part of the LexMind legal RAG system project.
