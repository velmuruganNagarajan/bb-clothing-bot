# Discord Bot Project

A modern Discord bot built with Discord.js v14, featuring slash commands, event handlers, and a clean project structure.

## Features

- 🎯 Slash commands support
- 📁 Organized command and event structure
- 🔧 Easy to extend and customize
- 🚀 Modern ES6+ JavaScript with modules
- ⚡ Hot reload support for development

## Prerequisites

- Node.js 18.0.0 or higher
- A Discord bot token (get one from [Discord Developer Portal](https://discord.com/developers/applications))

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create a `.env` file:**
   ```bash
   cp .env.example .env
   ```

3. **Fill in your `.env` file:**
   ```
   DISCORD_TOKEN=your_bot_token_here
   CLIENT_ID=your_client_id_here
   GUILD_ID=your_guild_id_here (optional, for testing)
   ```

4. **Deploy slash commands:**
   ```bash
   node deploy-commands.js
   ```

5. **Start the bot:**
   ```bash
   npm start
   ```

   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

## Project Structure

```
.
├── commands/          # Slash command files
│   ├── ping.js
│   └── info.js
├── events/           # Event handler files
│   ├── ready.js
│   └── interactionCreate.js
├── index.js          # Main bot file
├── deploy-commands.js # Command deployment script
├── config.js         # Configuration file
├── package.json
└── README.md
```

## Creating New Commands

1. Create a new file in the `commands/` directory
2. Export a default object with `data` and `execute` properties:

```javascript
import { SlashCommandBuilder } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('commandname')
    .setDescription('Command description'),
  async execute(interaction) {
    await interaction.reply('Hello!');
  },
};
```

3. Run `node deploy-commands.js` to deploy the new command

## Creating New Events

1. Create a new file in the `events/` directory
2. Export a default object with `name`, `once` (optional), and `execute`:

```javascript
import { Events } from 'discord.js';

export default {
  name: Events.MessageCreate,
  execute(message) {
    // Your event logic here
  },
};
```

## Affiliate Admin Commands

All three commands call the BB Clothings API (`BASE_URL`, default `https://api.bigandbroz.com`).
Like the other commands they need no special Discord permission; access is limited only by `AFFILIATE_CHANNEL`
(adjust per role in Server Settings → Integrations).

Optional `.env` keys:

```
AFFILIATE_CHANNEL=<channel id>   # restrict affiliate commands to one channel
SITE_URL=https://bigandbroz.com  # used to build referral links
```

| Command | What it does |
|---|---|
| `/affiliate list [status] [search] [page]` | List affiliates with clicks / orders |
| `/affiliate get id` | Details, referral link, payout details, stats |
| `/affiliate create commission-type commission-value [name email \| user-id] [code] [phone] [upi-id] [status] [notes]` | Create an affiliate (ACTIVE by default) |
| `/affiliate update id [status] [commission-type] [commission-value] [code] [name] [email] [phone] [notes]` | Change any field |
| `/affiliate approve id [commission-value]` | Approve an application (→ ACTIVE) |
| `/affiliate reject id [notes]` | Reject an application (→ REJECTED) |
| `/affiliate-commission list [status] [affiliate-id] [page]` | List commissions |
| `/affiliate-commission approve id [notes]` | Approve one (order must be DELIVERED) |
| `/affiliate-commission cancel id [notes]` | Cancel one (not once PAID) |
| `/affiliate-commission approve-eligible [affiliate-id] [min-days]` | Bulk-approve delivered orders past the return window (default 7 days) |
| `/affiliate-payout create affiliate-id [method] [commission-ids] [notes]` | Bundle approved commissions into a PENDING payout |
| `/affiliate-payout list [status] [affiliate-id] [page]` | List payouts (pending ones show UPI/bank details) |
| `/affiliate-payout paid id [reference] [method] [notes]` | Mark paid (commissions → PAID) |
| `/affiliate-payout cancel id [notes]` | Cancel a pending payout (commissions → APPROVED) |

Weekly routine: `/affiliate list status:PENDING` → approve/reject → `/affiliate-commission approve-eligible`
→ `/affiliate-payout create` per affiliate → pay → `/affiliate-payout paid`.

## Getting Your Bot Token

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Create a new application
3. Go to the "Bot" section
4. Click "Add Bot"
5. Copy the token and paste it in your `.env` file
6. Enable the following intents in the Bot section:
   - Server Members Intent
   - Message Content Intent

## Inviting Your Bot

1. Go to the "OAuth2" > "URL Generator" section
2. Select scopes: `bot` and `applications.commands`
3. Select bot permissions as needed
4. Copy the generated URL and open it in your browser to invite the bot

## License

MIT
