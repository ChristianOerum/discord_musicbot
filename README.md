# Discord Music Bot

A Discord music bot written in **TypeScript / Node.js** using `discord.js` v14 and `play-dl`. Search and play any song by name — no YouTube API key required.

---

## Commands

| Command | Description |
|---|---|
| `/play <song name>` | Search YouTube and play a song (or add it to the queue) |
| `/skip` | Skip the currently playing song |
| `/stop` | Stop playback, clear the queue, and leave the voice channel |
| `/pause` | Pause the current song |
| `/resume` | Resume a paused song |
| `/queue` | Show the current queue |
| `/nowplaying` | Show details about the song currently playing |
| `/help` | Show all available commands |

---

## Prerequisites

- **[Node.js](https://nodejs.org/) v18 or later** — download the LTS version
- A **Discord account** and a server where you have Admin permissions

---

## 1. Create the Discord Bot

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications)
2. Click **New Application** → give it a name → **Create**
3. Go to the **Bot** tab on the left → click **Add Bot**
4. Under **Token**, click **Reset Token** then **Copy** — this is your `DISCORD_TOKEN`
5. Scroll down to **Privileged Gateway Intents** and enable:
   - **Server Members Intent**
   - **Message Content Intent**
6. Go to **OAuth2 → General** and copy the **Client ID** — this is your `CLIENT_ID`

### Invite the bot to your server

1. Go to **OAuth2 → URL Generator**
2. Check **Scopes**: `bot`, `applications.commands`
3. Check **Bot Permissions**: `Connect`, `Speak`, `Send Messages`, `Read Message History`, `Use Slash Commands`
4. Copy the generated URL, open it in a browser, and add the bot to your server

---

## 2. Installation

```powershell
# Navigate to the project folder
cd "C:\Users\Christian\Documents\GitHub\discord music bot"

# Install dependencies
npm install
```

---

## 3. Configure the Bot

Copy the example env file and fill it in:

```powershell
Copy-Item .env.example .env
notepad .env
```

Fill in your `.env` file:

```env
DISCORD_TOKEN=your_bot_token_here
CLIENT_ID=your_application_id_here
GUILD_ID=your_server_id_here
```

> **How to get your Guild ID:** In Discord, go to **Settings → Advanced** and enable **Developer Mode**. Then right-click your server name and click **Copy Server ID**.

---

## 4. Register Slash Commands

Run this **once** (or whenever you add/change commands):

```powershell
npm run deploy
```

Commands registered with a `GUILD_ID` appear **instantly**. If you leave `GUILD_ID` blank, global commands take up to 1 hour to propagate.

---

## 5. Run the Bot

```powershell
npm run dev
```

You should see:
```
✅ Logged in as YourBot#1234
📋 Loaded 7 command(s)
```

Join a voice channel in your Discord server and type `/play` followed by any song name!

---

## Hosting on Your Windows PC

### Option A — Keep it simple (terminal stays open)

Just leave the PowerShell window running with `npm run dev`. The bot is online as long as your PC is on and the terminal is open.

### Option B — Run in background with PM2 (recommended)

[PM2](https://pm2.keymetrics.io/) keeps the bot running in the background and auto-restarts it if it crashes.

**One-time setup:**

```powershell
# Build the TypeScript source
npm run build

# Install PM2 globally
npm install -g pm2

# Start the bot with PM2
pm2 start dist/index.js --name "music-bot"

# Save the process list so it restores after reboots
pm2 save

# Optional: auto-start PM2 on Windows login
# Run the command PM2 outputs and follow its instructions
pm2 startup
```

**Useful PM2 commands:**

```powershell
pm2 list             # See running bots
pm2 logs music-bot   # View live logs
pm2 restart music-bot
pm2 stop music-bot
pm2 delete music-bot
```

### Option C — Run as a Windows Service (always on, even before login)

```powershell
npm run build
npm install -g node-windows

# Then follow node-windows docs to register a service
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `DISCORD_TOKEN is not set` | Make sure `.env` exists (copy from `.env.example`) |
| Slash commands don't appear | Run `npm run deploy` again; if no `GUILD_ID`, wait up to 1 hour |
| Bot joins but no sound | Make sure you are in a voice channel; check bot has `Connect` and `Speak` permissions |
| `No results found` | Try a more specific search query or include the artist name |
| Playback errors on some songs | Some videos are age-restricted or region-locked; try a different version of the song |
