import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { Command } from '../types';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('queue')
    .setDescription('Show the current music queue'),

  async execute(interaction, client) {
    if (!interaction.guildId) {
      await interaction.reply('❌ This command can only be used in a server.');
      return;
    }

    const queue = client.musicQueues.get(interaction.guildId);

    if (!queue || (!queue.currentTrack && queue.queue.length === 0)) {
      await interaction.reply('📭 The queue is empty.');
      return;
    }

    const lines: string[] = [];

    if (queue.currentTrack) {
      const status = queue.isPaused ? '⏸' : '▶️';
      lines.push(`**${status} Now Playing:**`);
      lines.push(
        `\`1.\` [${queue.currentTrack.title}](${queue.currentTrack.url}) — \`${queue.currentTrack.duration}\` — *${queue.currentTrack.requestedBy}*`
      );
    }

    if (queue.queue.length > 0) {
      lines.push('\n**Up Next:**');
      const MAX_SHOWN = 10;
      queue.queue.slice(0, MAX_SHOWN).forEach((track, i) => {
        lines.push(
          `\`${i + 2}.\` [${track.title}](${track.url}) — \`${track.duration}\` — *${track.requestedBy}*`
        );
      });
      if (queue.queue.length > MAX_SHOWN) {
        lines.push(`\n*...and ${queue.queue.length - MAX_SHOWN} more tracks*`);
      }
    }

    const embed = new EmbedBuilder()
      .setColor(0x1db954)
      .setTitle('📋 Music Queue')
      .setDescription(lines.join('\n'))
      .setFooter({ text: `${queue.queue.length + (queue.currentTrack ? 1 : 0)} track(s) total` });

    await interaction.reply({ embeds: [embed] });
  },
};

export default command;
