# StandbyKW

Size whole-house standby generators with NEC 702 load math, AC LRA starting surge, natural gas vs. propane derating, and 200A transfer switch specs.

**Live Web App:** [https://standbykw.com/](https://standbykw.com/)

## Key Highlights
- **Free & Browser-First**: Runs directly in the browser with zero signup required.
- **Fast Edge Delivery**: Built with Astro static generation and Cloudflare Workers.
- **Read-Only MCP Server**: Exposes a public Streamable HTTP Model Context Protocol endpoint at `https://standbykw.com/mcp` (server card: `https://standbykw.com/mcp/server-card`).
- **Multilingual Coverage**: Includes localized routes (`/ja/`, `/de/`, `/fr/`).

## Local Development
```bash
npm install
npm run dev
npm run build
```

## Configuration
Copy `wrangler.toml` / `wrangler.jsonc` placeholders (`YOUR_CLOUDFLARE_ACCOUNT_ID`, `YOUR_D1_DATABASE_ID`) to your own Cloudflare account before deploying.

---
Website: https://standbykw.com/
