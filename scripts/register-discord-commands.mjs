#!/usr/bin/env node
// Discord Slash Command 登録スクリプト (enz-esthe 用)
// Usage:
//   DISCORD_APP_ID=... DISCORD_BOT_TOKEN=... [DISCORD_GUILD_ID=...] node scripts/register-discord-commands.mjs

const APP_ID = process.env.DISCORD_APP_ID;
const BOT_TOKEN = process.env.DISCORD_BOT_TOKEN;
const GUILD_ID = process.env.DISCORD_GUILD_ID;

if (!APP_ID || !BOT_TOKEN) {
  console.error("✗ DISCORD_APP_ID と DISCORD_BOT_TOKEN を設定してください");
  process.exit(1);
}

const commands = [
  {
    name: "claude",
    description: "enz-esthe-system に Claude Code 編集指示を送る (Mac OFFでもOK)",
    options: [
      {
        name: "prompt",
        description: "編集してほしい内容を自然言語で",
        type: 3, // STRING
        required: true,
        max_length: 1500,
      },
    ],
  },
];

const url = GUILD_ID
  ? `https://discord.com/api/v10/applications/${APP_ID}/guilds/${GUILD_ID}/commands`
  : `https://discord.com/api/v10/applications/${APP_ID}/commands`;

const res = await fetch(url, {
  method: "PUT",
  headers: {
    Authorization: `Bot ${BOT_TOKEN}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify(commands),
});

const data = await res.json();

if (res.ok) {
  console.log(`✓ ${data.length}個のコマンド登録完了 ${GUILD_ID ? `→ guild ${GUILD_ID}` : "→ global"}`);
  for (const c of data) console.log(`  - /${c.name}`);
} else {
  console.error("✗ 登録失敗:");
  console.error(JSON.stringify(data, null, 2));
  process.exit(1);
}
