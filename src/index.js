
import 'dotenv/config';

import {
  Client,
  GatewayIntentBits,
  Events,
  REST,
  Routes,
  SlashCommandBuilder
} from 'discord.js';

import { generateResponse } from './services/aiService.js';

import {
  deleteConversationHistory
} from './database/conversationRepository.js';

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;

if (!token) {
  throw new Error('DISCORD_TOKEN não encontrado no .env');
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// Definição dos comandos slash.
const commands = [
  new SlashCommandBuilder()
    .setName('limpar-memoria')
    .setDescription('Apaga seu histórico de conversa com o Suco de Rato67.')
    .toJSON()
];

// Registra os comandos no servidor.
async function registerCommands() {
  if (!clientId || !guildId) {
    console.warn('CLIENT_ID ou GUILD_ID não configurado. Comandos slash não registrados.');
    return;
  }

  const rest = new REST({ version: '10' }).setToken(token);

  await rest.put(
    Routes.applicationGuildCommands(clientId, guildId),
    { body: commands }
  );

  console.log('🐀 Comandos slash registrados!');
}

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`🐀 ${readyClient.user.tag} está online!`);
  console.log('🥤 Suco de Rato67 está pronto!');

  try {
    await registerCommands();
  } catch (error) {
    console.error('Erro ao registrar comandos:', error);
  }
});

// Trata os comandos slash.
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'limpar-memoria') {
    try {
      const deletedMessages = deleteConversationHistory(
        interaction.guildId,
        interaction.user.id
      );

      await interaction.reply({
        content: deletedMessages > 0
          ? `Apaguei ${deletedMessages} mensagens da nossa conversa. Minha memória está zerada!`
          : 'Não encontrei nenhuma conversa sua para apagar.',
        ephemeral: true
      });

    } catch (error) {
      console.error('Erro ao limpar memória:', error);

      await interaction.reply({
        content: 'Não consegui limpar sua memória. Meu cérebro de rato deu problema.',
        ephemeral: true
      });
    }
  }
});

// Trata mensagens com menção ao bot.
client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;

  if (!client.user || !message.mentions.has(client.user)) return;

  const question = message.content
    .replace(new RegExp(`<@!?${client.user.id}>`, 'g'), '')
    .trim();

  if (!question) {
    return message.reply('Fala comigo, meu consagrado! 🐀');
  }

  try {
    await message.channel.sendTyping();

    const answer = await generateResponse(
      message.author.id,
      message.guildId,
      question
    );

    await message.reply({
      content: answer.slice(0, 2000),
      allowedMentions: { repliedUser: false }
    });

  } catch (error) {
    console.error('Erro ao gerar resposta:', error);

    await message.reply(
      'Deu ruim aqui, meu consagrado. Meu cérebro de rato travou. 🐀'
    );
  }
});

client.login(token).catch((error) => {
  console.error('Erro ao conectar com Discord:', error);
});
