# Fantasy Football Draft Advisor

A desktop app to help you make smarter fantasy football draft decisions in real-time.

## Features

- **Keeper Management**: Set and manage your keeper players
- **Live Player Tracking**: Remove players from the available list as they're drafted
- **Smart Recommendations**: Get real-time draft recommendations based on ADP and position value
- **Draft Board**: Track all your drafted picks in order
- **Live Updates**: Everything updates instantly as you mark players as drafted or unavailable

## Setup Instructions

### Prerequisites

You need Node.js installed. If you don't have it, install it from [nodejs.org](https://nodejs.org/).

For **MacBook Neo (Apple Silicon)**, download the **"macOS (Apple Silicon)"** version.

### Installation

1. Navigate to the project directory:
   ```bash
   cd ~/Desktop/fantasy-draft-advisor
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

   You may also need to install `concurrently` and `wait-on` for development:
   ```bash
   npm install --save-dev concurrently wait-on
   ```

3. Start the app:
   ```bash
   npm start
   ```

This will open the Electron app with the React dev server running in the background.

## Building for Distribution

To create a standalone app:

```bash
npm run build
```

This creates an executable file in the `dist/` folder.

## Project Structure

- `/src` - React components and app logic
- `/public` - Electron main process and static assets
- `/src/components` - UI components (KeeperManager, PlayerRemover, DraftRecommendations, DraftBoard)
- `/src/data` - Player rankings and data files

## How to Use

1. **Add Keepers**: Select players you're keeping from the dropdown in the Keeper Manager panel
2. **Remove Players**: Search and remove players who have been drafted by other teams
3. **View Recommendations**: Check the top recommendations on the right side
4. **Mark Drafted**: Click "Draft" to add players to your draft board
5. **Track Progress**: See your drafted picks and remaining player count

## Next Steps

- Add more players to `/src/data/players.json`
- Import real NFL player data from fantasy sports APIs
- Add team management (track all 12 teams in your league)
- Add mock draft simulation
- Add injury alerts and player news updates
