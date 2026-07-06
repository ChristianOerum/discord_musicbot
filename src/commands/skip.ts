import { SlashCommandBuilder } from 'discord.js';
import { Command } from '../types';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('skip')
    .setDescription('Skip the currently playing song'),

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

    const skipped = queue.currentTrack.title;
    queue.skip();

    await interaction.reply(`⏭ Skipped **${skipped}**.`);
  },
};

export default command;
