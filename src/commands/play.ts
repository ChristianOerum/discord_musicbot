import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  GuildMember,
  EmbedBuilder,
  TextChannel,
} from 'discord.js';
import { joinVoiceChannel } from '@discordjs/voice';
import play from 'play-dl';
import { Command } from '../types';
import { MusicQueue, Track } from '../music/MusicQueue';

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('play')
    .setDescription('Search for a song by name and play it')
    .addStringOption(option =>
      option
        .setName('query')
        .setDescription('Song name or YouTube URL')
        .setRequired(true)
    ),

  async execute(interaction, client) {
    await interaction.deferReply();

    const query = interaction.options.getString('query', true);
    const member = interaction.member as GuildMember;
    const voiceChannel = member.voice.channel;

    if (!voiceChannel) {
      await interaction.editReply('❌ You must be in a voice channel to use this command.');
      return;
    }

    if (!interaction.guildId) {
      await interaction.editReply('❌ This command can only be used in a server.');
      return;
    }

    // Search for the track
    let videoInfo;
    try {
      const results = await play.search(query, {
        source: { youtube: 'video' },
        limit: 1,
      });

      if (results.length === 0) {
        await interaction.editReply(`❌ No results found for **${query}**.`);
        return;
      }

      videoInfo = results[0];
    } catch (error) {
      console.error('Search error:', error);
      await interaction.editReply('❌ Failed to search for the song. Please try again.');
      return;
    }

    const videoUrl =
      videoInfo.url ||
      (videoInfo.id ? `https://www.youtube.com/watch?v=${videoInfo.id}` : null);

    if (!videoUrl) {
      await interaction.editReply('❌ Could not resolve a playable URL for that video.');
      return;
    }

    const track: Track = {
      title: videoInfo.title ?? 'Unknown Title',
      url: videoUrl,
      duration: videoInfo.durationInSec ? formatDuration(videoInfo.durationInSec) : 'Unknown',
      thumbnail: videoInfo.thumbnails[0]?.url ?? '',
      requestedBy: interaction.user.username,
    };

    // Get or create the music queue for this guild
    let queue = client.musicQueues.get(interaction.guildId);

    if (!queue) {
      const voiceConnection = joinVoiceChannel({
        channelId: voiceChannel.id,
        guildId: interaction.guildId,
        adapterCreator: interaction.guild!.voiceAdapterCreator,
      });

      queue = new MusicQueue(voiceConnection, interaction.channel as TextChannel);
      client.musicQueues.set(interaction.guildId, queue);

      // Clean up queue when bot disconnects
      voiceConnection.on('stateChange', (_, newState) => {
        if (
          newState.status === 'destroyed' ||
          (newState.status === 'disconnected' && queue)
        ) {
          client.musicQueues.delete(interaction.guildId!);
        }
      });
    }

    queue.enqueue(track);

    const embed = new EmbedBuilder()
      .setColor(0x1db954)
      .setTitle('✅ Added to Queue')
      .setDescription(`**[${track.title}](${track.url})**`)
      .setThumbnail(track.thumbnail)
      .addFields(
        { name: '⏱ Duration', value: track.duration, inline: true },
        { name: '📋 Position', value: `${queue.queue.length === 0 ? 'Up next' : `#${queue.queue.length}`}`, inline: true }
      );

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
