const { Client, GatewayIntentBits } = require("discord.js");
const fs = require("fs");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const PREFIX = "!";
const DATA_FILE = "./data.json";

let data = { users: {}, queue: [] };

if (fs.existsSync(DATA_FILE)) {
  data = JSON.parse(fs.readFileSync(DATA_FILE));
}

function save() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

client.on("ready", () => {
  console.log("✅ Bot online");
});

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).split(" ");
  const cmd = args.shift().toLowerCase();
  const id = message.author.id;

  if (!data.users[id]) data.users[id] = { saldo: 1000, wins: 0, losses: 0 };

  if (cmd === "saldo") {
    return message.reply(`💰 Saldo: ${data.users[id].saldo}`);
  }

  if (cmd === "apostar") {
    const valor = parseInt(args[0]);
    if (!valor || valor <= 0) return message.reply("Valor inválido.");
    if (data.users[id].saldo < valor) return message.reply("Saldo insuficiente.");
    data.users[id].saldo -= valor;
    data.queue.push({ id, valor });
    save();
    return message.reply(`🎲 Aposta de ${valor} registrada.`);
  }

  if (cmd === "fila") {
    if (!data.queue.length) return message.reply("Fila vazia.");
    return message.reply(
      data.queue.map((q, i) => `${i+1}. <@${q.id}> - ${q.valor}`).join("\n")
    );
  }

  if (cmd === "resultado") {
    if (!message.member.roles.cache.some(r => r.name === "Mediador"))
      return message.reply("Somente mediador.");

    const vencedor = message.mentions.users.first();
    if (!vencedor) return message.reply("Marque o vencedor.");

    data.queue.forEach(q => {
      if (q.id === vencedor.id) {
        data.users[q.id].saldo += q.valor * 2;
        data.users[q.id].wins++;
      } else {
        data.users[q.id].losses++;
      }
    });

    data.queue = [];
    save();
    return message.reply(`🏆 Vitória de ${vencedor.username}`);
  }

  if (cmd === "rank") {
    const rank = Object.entries(data.users)
      .sort((a,b)=>b[1].wins - a[1].wins)
      .slice(0,5)
      .map((u,i)=>`${i+1}. <@${u[0]}> - ${u[1].wins} wins`)
      .join("\n");

    return message.reply(rank || "Sem ranking.");
  }
});

client.login(process.env.TOKEN);
