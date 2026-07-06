import {
  AudioPlayer,
  AudioPlayerStatus,
  AudioResource,
  StreamType,
  VoiceConnection,
  VoiceConnectionDisconnectReason,
  VoiceConnectionStatus,
  createAudioPlayer,
  createAudioResource,
  entersState,
} from '@discordjs/voice';
import { spawn, ChildProcessWithoutNullStreams } from 'child_process';
import { join, dirname } from 'path';
import { EmbedBuilder, TextChannel } from 'discord.js';

const ffmpegPath: string = require('ffmpeg-static');

function getYtDlpPath(): string {
  const pkgJson = require.resolve('yt-dlp-exec/package.json');
  const ext = process.platform === 'win32' ? '.exe' : '';
  return join(dirname(pkgJson), 'bin', `yt-dlp${ext}`);
}

export interface Track {
  title: string;
  url: string;
  duration: string;
  thumbnail: string;
  requestedBy: string;
}

export class MusicQueue {
  public readonly voiceConnection: VoiceConnection;
  public readonly audioPlayer: AudioPlayer;
  public queue: Track[] = [];
  public currentTrack: Track | null = null;
  private textChannel: TextChannel;
  private queueLock = false;
  private readyLock = false;
  private activeProcesses: ChildProcessWithoutNullStreams[] = [];

  constructor(voiceConnection: VoiceConnection, textChannel: TextChannel) {
    this.voiceConnection = voiceConnection;
    this.textChannel = textChannel;
    this.audioPlayer = createAudioPlayer();

    this.voiceConnection.on('stateChange', async (_, newState) => {
      if (newState.status === VoiceConnectionStatus.Disconnected) {
        if (
          newState.reason === VoiceConnectionDisconnectReason.WebSocketClose &&
          newState.closeCode === 4014
        ) {
          // Kicked from channel — try to reconnect
          try {
            await entersState(this.voiceConnection, VoiceConnectionStatus.Connecting, 5_000);
          } catch {
            this.voiceConnection.destroy();
          }
        } else if (this.voiceConnection.rejoinAttempts < 5) {
          await new Promise(resolve =>
            setTimeout(resolve, (this.voiceConnection.rejoinAttempts + 1) * 5_000)
          );
          this.voiceConnection.rejoin();
        } else {
          this.voiceConnection.destroy();
        }
      } else if (newState.status === VoiceConnectionStatus.Destroyed) {
        this.stop();
      } else if (
        !this.readyLock &&
        (newState.status === VoiceConnectionStatus.Connecting ||
          newState.status === VoiceConnectionStatus.Signalling)
      ) {
        this.readyLock = true;
        try {
          await entersState(this.voiceConnection, VoiceConnectionStatus.Ready, 20_000);
        } catch {
          if (this.voiceConnection.state.status !== VoiceConnectionStatus.Destroyed) {
            this.voiceConnection.destroy();
          }
        } finally {
          this.readyLock = false;
        }
      }
    });

    this.audioPlayer.on('stateChange', async (oldState, newState) => {
      if (
        newState.status === AudioPlayerStatus.Idle &&
        oldState.status !== AudioPlayerStatus.Idle
      ) {
        void this.processQueue();
      } else if (newState.status === AudioPlayerStatus.Playing && this.currentTrack) {
        const embed = new EmbedBuilder()
          .setColor(0x1db954)
          .setTitle('🎵 Now Playing')
          .setDescription(`**[${this.currentTrack.title}](${this.currentTrack.url})**`)
          .setThumbnail(this.currentTrack.thumbnail)
          .addFields(
            { name: '⏱ Duration', value: this.currentTrack.duration, inline: true },
            { name: '👤 Requested by', value: this.currentTrack.requestedBy, inline: true }
          );
        await this.textChannel.send({ embeds: [embed] }).catch(console.error);
      }
    });

    this.audioPlayer.on('error', error => {
      console.error('AudioPlayer error:', error.message);
      void this.textChannel
        .send(`❌ Error while playing: ${error.message}`)
        .catch(console.error);
      void this.processQueue();
    });

    this.voiceConnection.subscribe(this.audioPlayer);
  }

  public enqueue(track: Track): void {
    this.queue.push(track);
    void this.processQueue();
  }

  public stop(): void {
    this.queueLock = true;
    this.queue = [];
    this.currentTrack = null;
    this.audioPlayer.stop(true);
    this.killActiveProcesses();
    this.queueLock = false;
  }

  public skip(): void {
    this.audioPlayer.stop();
  }

  private killActiveProcesses(): void {
    for (const proc of this.activeProcesses) {
      if (!proc.killed) {
        proc.kill('SIGKILL');
      }
    }
    this.activeProcesses = [];
  }

  public pause(): boolean {
    return this.audioPlayer.pause();
  }

  public unpause(): boolean {
    return this.audioPlayer.unpause();
  }

  public get isPlaying(): boolean {
    return this.audioPlayer.state.status === AudioPlayerStatus.Playing;
  }

  public get isPaused(): boolean {
    return this.audioPlayer.state.status === AudioPlayerStatus.Paused;
  }

  private async processQueue(): Promise<void> {
    if (
      this.queueLock ||
      this.audioPlayer.state.status !== AudioPlayerStatus.Idle
    ) {
      return;
    }

    if (this.queue.length === 0) {
      this.currentTrack = null;
      return;
    }

    this.queueLock = true;
    const track = this.queue.shift()!;
    this.currentTrack = track;

    // Clean up any leftover processes from a previous track.
    this.killActiveProcesses();

    try {
      // Stage 1: yt-dlp downloads the best available audio to stdout.
      const ytdlp = spawn(getYtDlpPath(), [
        track.url,
        '-f', 'bestaudio/best',
        '-o', '-',
        '--quiet',
        '--no-playlist',
        '--no-part',
      ]);

      // Stage 2: FFmpeg normalizes loudness and re-encodes to Opus.
      //
      // Loudness: YouTube sources vary wildly in level and are often very
      // quiet (e.g. lofi mixes sit around -21 dB), which is why the bot
      // sounded weak/"bad". We normalize with EBU R128 `loudnorm` to a
      // streaming target of -14 LUFS with a -1.5 dBTP ceiling. Unlike
      // `dynaudnorm` (which pumps quiet passages up and down), `loudnorm`
      // applies smooth, program-wide gain, so nothing "cuts out". It runs
      // comfortably in real time (~16x) and does not stall the stream.
      //
      // Encoder: VBR libopus at 128 kbps. Opus is designed for VBR; forcing
      // CBR (`-vbr off`) actually degrades music because bits can't be
      // allocated to complex passages.
      const ffmpeg = spawn(ffmpegPath, [
        '-i', 'pipe:0',
        '-loglevel', 'error',
        '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11',
        '-ar', '48000',
        '-ac', '2',
        '-c:a', 'libopus',
        '-b:a', '128k',
        '-vbr', 'on',
        '-application', 'audio',
        '-f', 'opus',
        'pipe:1',
      ]);

      this.activeProcesses = [ytdlp, ffmpeg];

      // Pipe yt-dlp -> ffmpeg, swallowing EPIPE errors that occur on skip/stop.
      ytdlp.stdout.pipe(ffmpeg.stdin);
      ytdlp.stdout.on('error', () => { /* pipe closed early */ });
      ffmpeg.stdin.on('error', () => { /* pipe closed early */ });

      ytdlp.on('error', (err) => console.error('yt-dlp spawn error:', err));
      ffmpeg.on('error', (err) => console.error('ffmpeg spawn error:', err));
      ytdlp.stderr.on('data', (d: Buffer) => {
        const msg = d.toString().trim();
        if (msg) console.error('yt-dlp:', msg);
      });
      ffmpeg.stderr.on('data', (d: Buffer) => {
        const msg = d.toString().trim();
        if (msg) console.error('ffmpeg:', msg);
      });

      const resource: AudioResource = createAudioResource(ffmpeg.stdout, {
        inputType: StreamType.OggOpus,
      });
      this.audioPlayer.play(resource);
      this.queueLock = false;
    } catch (error) {
      console.error('Failed to stream track:', error);
      this.currentTrack = null;
      this.queueLock = false;
      await this.textChannel
        .send(`❌ Could not play **${track.title}**. Skipping...`)
        .catch(console.error);
      void this.processQueue();
    }
  }
}
