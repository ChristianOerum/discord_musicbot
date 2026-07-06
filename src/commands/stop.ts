import { SlashCommandBuilder } from 'discord.js';
import { Command } from '../types';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('stop')
    .setDescription('Stop playback, clear the queue, and leave the voice channel'),

  async execute(interaction, client) {
    if (!interaction.guildId) {
      await interaction.reply('❌ This command can only be used in a server.');
      return;
    }

    const queue = client.musicQueues.get(interaction.guildId);

    if (!queue) {
      await interaction.reply('❌ The bot is not in a voice channel.');
      return;
    }

    queue.stop();
    queue.voiceConnection.destroy();
    client.musicQueues.delete(interaction.guildId);

    await interaction.reply('⏹ Stopped playback, cleared the queue, and left the voice channel.');
  },
};

export default command;
