import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { Command } from '../types';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('nowplaying')
    .setDescription('Show details about the currently playing song'),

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

    const track = queue.currentTrack;
    const status = queue.isPaused ? '⏸ Paused' : '▶️ Playing';

    const embed = new EmbedBuilder()
      .setColor(0x1db954)
      .setTitle(`${status}`)
      .setDescription(`**[${track.title}](${track.url})**`)
      .setThumbnail(track.thumbnail)
      .addFields(
        { name: '⏱ Duration', value: track.duration, inline: true },
        { name: '👤 Requested by', value: track.requestedBy, inline: true },
        { name: '📋 Queue', value: `${queue.queue.length} track(s) remaining`, inline: true }
      );

    await interaction.reply({ embeds: [embed] });
  },
};

export default command;
