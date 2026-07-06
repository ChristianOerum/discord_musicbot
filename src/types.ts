import {
  SlashCommandBuilder,
  SlashCommandOptionsOnlyBuilder,
  ChatInputCommandInteraction,
  Client,
} from 'discord.js';
import { MusicQueue } from './music/MusicQueue';

export interface Command {
  data: SlashCommandBuilder | SlashCommandOptionsOnlyBuilder;
  execute: (
    interaction: ChatInputCommandInteraction,
    client: Client & { commands: Map<string, Command>; musicQueues: Map<string, MusicQueue> }
  ) => Promise<void>;
}

declare module 'discord.js' {
  interface Client {
    commands: Map<string, Command>;
    musicQueues: Map<string, MusicQueue>;
  }
}
