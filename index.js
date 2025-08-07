const { Client, GatewayIntentBits } = require("discord.js");
const { DisTube } = require("distube");
const { YouTubePlugin } = require("@distube/youtube");
const { SpotifyPlugin } = require("@distube/spotify");
const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Events,
  Partials,
} = require("discord.js");
require('dotenv').config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const distube = new DisTube(client, {
  plugins: [new YouTubePlugin(), new SpotifyPlugin()],
  emitNewSongOnly: false,
  savePreviousSongs: true,
  emitAddSongWhenCreatingQueue: false,
  emitAddListWhenCreatingQueue: false,
});

client.once("ready", () => {
  console.log(`🎶 Bot avviato come ${client.user.tag}`);
});

client.on("messageCreate", async (message) => {
  if (message.author.bot || !message.guild) return;

  const prefix = "!"; // Puoi cambiare il prefisso
  if (!message.content.startsWith(prefix)) return;

  const args = message.content.slice(prefix.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  // Comandi
  if (command === "play") {
    const voiceChannel = message.member.voice.channel;
    if (!voiceChannel)
      return message.reply("🔊 Devi essere in un canale vocale!");
    const query = args.join(" ");
    if (!query) return message.reply("🎵 Fornisci il nome o link del brano!");

    message.channel.send(`🔍 Cerco: **${query}**...`);

    try {
      // Se non è un URL, forza la ricerca YouTube
      let searchQuery = query;
      if (
        !query.includes("http") &&
        !query.includes("youtube.com") &&
        !query.includes("youtu.be")
      ) {
        searchQuery = `ytsearch:${query}`;
      }

await distube.play(voiceChannel, searchQuery, {
  textChannel: message.channel,
  member: message.member,
  metadata: {
    requestedBy: message.author,
  },
});

// Invia nowplaying con pulsanti
setTimeout(async () => {
  const queue = distube.getQueue(message);
  if (!queue || !queue.songs.length) return;

  const song = queue.songs[0];

const row = new ActionRowBuilder().addComponents(
  new ButtonBuilder()
    .setCustomId("previous")
    .setEmoji("⏮️")
    .setStyle(ButtonStyle.Secondary),
  new ButtonBuilder()
    .setCustomId("pause_resume")
    .setEmoji(queue.paused ? "▶️" : "⏸️")
    .setStyle(ButtonStyle.Secondary),
  new ButtonBuilder()
    .setCustomId("skip")
    .setEmoji("⏭️")
    .setStyle(ButtonStyle.Secondary),
  new ButtonBuilder()
    .setCustomId("stop")
    .setEmoji("⏹️")
    .setStyle(ButtonStyle.Danger)
);

  await message.channel.send({
    components: [row],
  });
}, 1000); // Delay per assicurarsi che la coda sia inizializzata

    } catch (error) {
      console.error("Errore nella ricerca:", error);
      if (error.errorCode === "NO_RESULT") {
        message.reply(
          `❌ Non riesco a trovare "${query}". Prova con:\n• Un titolo più preciso\n• Nome artista + titolo\n• Un link YouTube diretto`,
        );
      } else if (error.errorCode === "VOICE_CONNECT_FAILED") {
        message.reply(
          "❌ Non riesco a connettermi al canale vocale. Prova a riconnetterti e riprova!",
        );
      } else if (error.errorCode === "NOT_SUPPORTED_URL") {
        message.reply(
          `❌ URL non supportato. Prova con il nome della canzone o un link YouTube valido.`,
        );
      } else {
        message.reply(
          `❌ Errore durante la riproduzione: ${error.message || "Errore sconosciuto"}`,
        );
      }
    }
  }
if (command === "stop") {
  const queue = distube.getQueue(message);
  if (!queue) {
    return message.reply("❌ Non c'è nulla da fermare!");
  }

  distube.stop(message);

  // Lascia il canale vocale
  distube.voices.leave(message.guild);

  message.channel.send("🛑 Musica fermata e disconnesso dal canale vocale.");
}

  if (command === "skip") {
    distube.skip(message);
    message.channel.send("⏭️ Brano saltato.");
  }

  if (command === "loop") {
  const queue = distube.getQueue(message);
  if (!queue) return message.reply("❌ Non c'è musica in riproduzione!");

  const modeArg = args[0]?.toLowerCase();

  let mode;
  switch (modeArg) {
    case "song":
    case "track":
    case "brano":
      mode = 1;
      break;
    case "queue":
    case "coda":
      mode = 2;
      break;
    case "off":
    case "none":
    case "stop":
      mode = 0;
      break;
    default:
      return message.reply(
        "❗ Usa: `!loop song` per ripetere il brano, `!loop queue` per la coda, oppure `!loop off` per disattivare."
      );
  }

  const modeText = mode === 0 ? "🔁 Loop disattivato" : mode === 1 ? "🔂 Ripetizione brano attiva" : "🔁 Ripetizione coda attiva";

  distube.setRepeatMode(message, mode);
  message.channel.send(modeText);
}


  if (command === "pause") {
    const queue = distube.getQueue(message);
    if (!queue) return message.reply("❌ Non c'è musica in riproduzione!");
    if (queue.paused) return message.reply("⏸️ La musica è già in pausa!");

    distube.pause(message);
    message.channel.send("⏸️ Musica messa in pausa.");
  }

  if (command === "resume") {
    const queue = distube.getQueue(message);
    if (!queue) return message.reply("❌ Non c'è musica in riproduzione!");
    if (!queue.paused) return message.reply("▶️ La musica non è in pausa!");

    distube.resume(message);
    message.channel.send("▶️ Riproduzione ripresa.");
  }

  if (command === "search") {
    const query = args.join(" ");
    if (!query) return message.reply("🔍 Fornisci una query di ricerca!");

    try {
      const results = await distube.search(query, {
        limit: 5,
        type: "video",
      });

      if (!results || results.length === 0) {
        return message.reply(`❌ Nessun risultato trovato per: **${query}**`);
      }

      let searchMessage = `🔍 **Risultati per:** ${query}\n\n`;
      results.forEach((song, index) => {
        searchMessage += `**${index + 1}.** ${song.name}\n`;
        searchMessage += `   👤 ${song.uploader.name}\n`;
        searchMessage += `   ⏱️ ${song.formattedDuration}\n`;
        searchMessage += `   🔗 ${song.url}\n\n`;
      });

      message.channel.send(searchMessage);
    } catch (error) {
      console.error("Errore nella ricerca:", error);
      message.reply(
        `❌ Errore durante la ricerca: ${error.message || "Errore sconosciuto"}`,
      );
    }
  }
});

const AUTO_DISCONNECT_TIMEOUT = 2 * 60 * 1000; // 5 minuti
const disconnectTimeouts = new Map();
let currentMessage = null;

distube
  .on("addSong", (queue, song) => {
    const guildId = queue.textChannel.guild.id;

    // 🔄 Annulla timeout disconnessione se esiste
    if (disconnectTimeouts.has(guildId)) {
      clearTimeout(disconnectTimeouts.get(guildId));
      disconnectTimeouts.delete(guildId);
    }

    console.log(`➕ Canzone aggiunta: ${song.name}`);

    if (currentMessage) {
      currentMessage.delete().catch(err => console.log("Errore eliminazione msg:", err));
    }

    queue.textChannel.send({
      embeds: [
        {
          color: 0xFF0000,
          title: "Canzone Aggiunta alla Coda",
          description: `La canzone **${song.name}** è stata aggiunta alla coda!\nDurata: \`${song.formattedDuration}\``,
          timestamp: new Date(),
          footer: { text: "Test-ata MusicBot On Top!" },
        },
      ],
    }).then((message) => {
      currentMessage = message;
      setTimeout(() => {
        message.delete().catch(err => console.log("Errore auto-delete:", err));
        currentMessage = null;
      }, 5000);
    }).catch(console.error);
  })

  .on("playSong", (queue, song) => {
    console.log(`▶️ Riproduzione avviata: ${song.name}`);

    if (currentMessage) {
      currentMessage.delete().catch(err => console.log("Errore eliminazione msg:", err));
    }

    queue.textChannel.send({
      embeds: [
        {
          color: 0x00FF00,
          title: "Ora in Riproduzione",
          description: `**${song.name}**\nDurata: ${song.formattedDuration}`,
          timestamp: new Date(),
          footer: { text: "Test-ata MusicBot On Top!" },
        },
      ],
    }).then((message) => {
      currentMessage = message;
    }).catch(console.error);
  })

  .on("skipSong", async (queue, song) => {
    console.log(`⏭️ Canzone saltata: ${song.name}`);

    if (currentMessage) {
      currentMessage.delete().catch(err => console.log("Errore eliminazione msg:", err));
    }

    const nextSong = queue.songs[1];

    if (nextSong) {
      queue.textChannel.send({
        embeds: [
          {
            color: 0x0000FF,
            title: "Canzone Saltata",
            description: `La canzone **${song.name}** è stata saltata!\nOra in riproduzione: **${nextSong.name}**`,
            timestamp: new Date(),
            footer: { text: "Test-ata MusicBot On Top!" },
          },
        ],
      }).then((message) => {
        currentMessage = message;
        setTimeout(() => {
          message.delete().catch(err => console.log("Errore auto-delete:", err));
          currentMessage = null;
        }, 5000);
      }).catch(console.error);
    } else {
      queue.textChannel.send("⛔ Non ci sono altre canzoni da saltare!").then((message) => {
        currentMessage = message;
        setTimeout(() => {
          message.delete().catch(err => console.log("Errore auto-delete:", err));
          currentMessage = null;
        }, 5000);
      }).catch(console.error);
    }
  })

  .on("finish", (queue) => {
    const guildId = queue.textChannel.guild.id;

    const timeout = setTimeout(() => {
      if (queue.songs.length === 0 || queue.paused) {
        queue.textChannel.send("⏳ Inattività prolungata. Disconnessione dal canale vocale.");
        distube.voices.leave(queue.guild);
        disconnectTimeouts.delete(guildId);
      }
    }, AUTO_DISCONNECT_TIMEOUT);

    disconnectTimeouts.set(guildId, timeout);
  })

  .on("disconnect", (queue) => {
    const guildId = queue.textChannel.guild.id;
    if (disconnectTimeouts.has(guildId)) {
      clearTimeout(disconnectTimeouts.get(guildId));
      disconnectTimeouts.delete(guildId);
    }
  })

  .on("error", (textChannel, error) => {
    console.error("Errore DisTube:", error.message || error);
    if (textChannel && typeof textChannel.send === "function") {
      textChannel.send(`❌ Errore: ${error.message || "Errore sconosciuto"}.`);
    }
  });


client.login(process.env.TOKEN);