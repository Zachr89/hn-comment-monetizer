# hn-comment-monetizer

Turn your HN and Reddit comments into a monetizable content stream.

## What is this?

A Chrome extension that automatically detects your insightful comments, publishes them to your blog with one click, and tracks which comments drive real traffic and revenue. Built for people who already spend time writing valuable comments online but don't capture any value from that effort.

## Features

- **Smart comment detection** — Identifies comments >200 characters likely to drive traffic
- **One-click publishing** — Export comments to your blog with auto-formatting
- **Analytics funnel** — Track comment → traffic → revenue pipeline in real-time
- **AI-powered suggestions** — Recommends which comments could become courses, products, or paid content
- **Weekly digest** — Email summary of your most monetizable comments
- **Freemium model** — 5 exports/month free, $12/mo for unlimited + advanced analytics
- **Affiliate integration** — Auto-inject relevant affiliate links into published content

## Quick Start

### Installation

1. Clone the repository
```bash
git clone https://github.com/yourusername/hn-comment-monetizer.git
cd hn-comment-monetizer
```

2. Install dependencies
```bash
npm install
```

3. Set up environment variables
```bash
cp server/.env.example server/.env
# Fill in your Stripe keys and database credentials
```

4. Load the extension in Chrome
```bash
npm run dev
# Navigate to chrome://extensions
# Enable "Developer mode"
# Click "Load unpacked" and select the dist/ folder
```

5. Start the backend server
```bash
cd server
npm install
node index.js
```

## Usage

### Publishing a Comment

1. Visit any HN or Reddit thread
2. Hover over a comment you want to monetize
3. Click the extension icon and select "Export to blog"
4. Review the formatted output and publish

### Tracking Performance

Open the analytics dashboard in the extension popup to see:
- Comments published this month
- Traffic generated per comment
- Revenue attribution
- Engagement metrics

### AI Suggestions

Check your weekly digest email for AI-generated ideas like:
- "This comment on cloud costs could be a $49 guide"
- "Your AWS optimization thread has 3 product ideas"

## Tech Stack

- **Extension Framework**: [Plasmo](https://www.plasmo.com/) — React-based Chrome extension toolkit
- **Frontend**: React + TypeScript
- **Backend**: Node.js/Express
- **Database**: Supabase (PostgreSQL)
- **Payments**: Stripe
- **Deployment**: Vercel (frontend), Railway/Render (backend)
- **Analytics**: PostHog

## Environment Variables

```
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
SUPABASE_URL=
SUPABASE_ANON_KEY=
OPENAI_API_KEY=
```

See `server/.env.example` for complete setup.

## Documentation

- **[MONETIZATION.md](./MONETIZATION.md)** — Revenue model and pricing strategy
- **[OVERVIEW.md](./OVERVIEW.md)** — Architecture and technical design

## License

MIT