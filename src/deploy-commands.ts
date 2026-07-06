import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { readdirSync } from 'fs';
import { join } from 'path';
import { Command } from './types';

const token = process.env['DISCORD_TOKEN'];
const clientId = process.env['CLIENT_ID'];
const guildId = process.env['GUILD_ID'];

if (!token || !clientId) {
  console.error('❌ DISCORD_TOKEN and CLIENT_ID must be set in your .env file.');
  process.exit(1);
}

const commandsPath = join(__dirname, 'commands');
const commandFiles = readdirSync(commandsPath).filter(f => f.endsWith('.ts') || f.endsWith('.js'));

const commands: object[] = [];

for (const file of commandFiles) {
  const filePath = join(commandsPath, file);
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require(filePath);
  const command: Command = mod.default ?? mod;
  commands.push(command.data.toJSON());
}

const rest = new REST().setToken(token);

(async () => {
  try {
    console.log(`📤 Registering ${commands.length} slash command(s)...`);

    if (guildId) {
      // Guild commands update instantly — great for development
      await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
      console.log(`✅ Registered commands to guild ${guildId} (instant update).`);
    } else {
      // Global commands can take up to 1 hour to propagate
      await rest.put(Routes.applicationCommands(clientId), { body: commands });
      console.log('✅ Registered global slash commands (may take up to 1 hour to appear).');
    }
  } catch (error) {
    console.error('❌ Failed to register commands:', error);
    process.exit(1);
  }
})();
