import { SlashCommandBuilder } from 'discord.js';
import { Command } from '../types';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('resume')
    .setDescription('Resume a paused song'),

  async execute(interaction, client) {
    if (!interaction.guildId) {
      await interaction.reply('❌ This command can only be used in a server.');
      return;
    }

    const queue = client.musicQueues.get(interaction.guildId);

    if (!queue || !queue.currentTrack) {
      await interaction.reply('❌ Nothing is paused.');
      return;
    }

    if (!queue.isPaused) {
      await interaction.reply('▶️ Playback is already running.');
      return;
    }

    queue.unpause();
    await interaction.reply(`▶️ Resumed **${queue.currentTrack.title}**.`);
  },
};

export default command;
