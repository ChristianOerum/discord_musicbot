import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { Command } from '../types';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Show all available commands'),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(0x1db954)
      .setTitle('🎵 Music Bot Commands')
      .addFields(
        {
          name: '/play `<query>`',
          value: 'Search for a song by name or YouTube URL and play it',
        },
        {
          name: '/nowplaying',
          value: 'Show details about the currently playing song',
        },
        {
          name: '/queue',
          value: 'Show the current music queue',
        },
        {
          name: '/skip',
          value: 'Skip the currently playing song',
        },
        {
          name: '/pause',
          value: 'Pause the currently playing song',
        },
        {
          name: '/resume',
          value: 'Resume a paused song',
        },
        {
          name: '/stop',
          value: 'Stop playback, clear the queue, and leave the voice channel',
        },
        {
          name: '/help',
          value: 'Show this help message',
        },
      );

    await interaction.reply({ embeds: [embed] });
  },
};

export default command;
