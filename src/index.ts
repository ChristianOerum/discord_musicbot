import 'dotenv/config';
import { Client, GatewayIntentBits, Collection, Events } from 'discord.js';
import { readdirSync, existsSync } from 'fs';
import { join, dirname, delimiter } from 'path';
import { homedir } from 'os';
import { Command } from './types';
import { MusicQueue } from './music/MusicQueue';

// Add ffmpeg-static to PATH so @discordjs/voice can find it
const ffmpegPath: string | null = require('ffmpeg-static');
if (ffmpegPath) {
  process.env['PATH'] = `${dirname(ffmpegPath)}${delimiter}${process.env['PATH']}`;
}

// Ensure yt-dlp can find the Deno JS runtime (needed for high-quality YouTube
// formats). WinGet installs a shim here that may not be on this process's PATH.
const denoLinkDir = join(
  process.env['LOCALAPPDATA'] ?? join(homedir(), 'AppData', 'Local'),
  'Microsoft',
  'WinGet',
  'Links'
);
if (existsSync(join(denoLinkDir, 'deno.exe'))) {
  process.env['PATH'] = `${denoLinkDir}${delimiter}${process.env['PATH']}`;
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
  ],
});

client.commands = new Collection<string, Command>();
client.musicQueues = new Collection<string, MusicQueue>();

// Load all commands from the commands directory
const commandsPath = join(__dirname, 'commands');
const commandFiles = readdirSync(commandsPath).filter(f => f.endsWith('.ts') || f.endsWith('.js'));

for (const file of commandFiles) {
  const filePath = join(commandsPath, file);
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require(filePath);
  const command: Command = mod.default ?? mod;
  client.commands.set(command.data.name, command);
}

client.once(Events.ClientReady, readyClient => {
  console.log(`✅ Logged in as ${readyClient.user.tag}`);
  console.log(`📋 Loaded ${client.commands.size} command(s)`);
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);

  if (!command) {
    await interaction.reply({ content: '❌ Unknown command.', ephemeral: true });
    return;
  }

  try {
    await command.execute(interaction, client as Parameters<Command['execute']>[1]);
  } catch (error) {
    console.error(`Error executing command "${interaction.commandName}":`, error);
    const msg = '❌ An error occurred while executing that command.';
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(msg).catch(console.error);
    } else {
      await interaction.reply({ content: msg, ephemeral: true }).catch(console.error);
    }
  }
});

const token = process.env['DISCORD_TOKEN'];
if (!token) {
  console.error('❌ DISCORD_TOKEN is not set in your .env file.');
  process.exit(1);
}

client.login(token);
