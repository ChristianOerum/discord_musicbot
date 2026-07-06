import { SlashCommandBuilder } from 'discord.js';
import { Command } from '../types';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('pause')
    .setDescription('Pause the currently playing song'),

  async execute(interaction, client) {
    if (!interaction.guildId) {
      await interaction.reply('❌ This command can only be used in a server.');
      return;
    }

    const queue = client.musicQueues.get(interaction.guildId);

    if (!queue || !queue.currentTrack) {
      await interaction.reply('❌ Nothing is currently playing.');
      return;
    }

    if (queue.isPaused) {
      await interaction.reply('⏸ Playback is already paused. Use `/resume` to continue.');
      return;
    }

    queue.pause();
    await interaction.reply(`⏸ Paused **${queue.currentTrack.title}**.`);
  },
};

export default command;
