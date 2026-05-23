import { NextRequest, NextResponse } from "next/server";
import { verifyKey, InteractionType, InteractionResponseType } from "discord-interactions";
import { Octokit } from "@octokit/rest";

const DISCORD_PUBLIC_KEY = process.env.DISCORD_PUBLIC_KEY ?? "";
const ALLOWED_CHANNEL_ID = process.env.DISCORD_ALLOWED_CHANNEL_ID ?? "";
const GITHUB_TOKEN = process.env.GITHUB_PAT ?? "";
const GITHUB_OWNER = process.env.GITHUB_OWNER ?? "yuyanakamon-cpu";
const GITHUB_REPO = process.env.GITHUB_REPO ?? "enz-esthe-system";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type DiscordOption = { name: string; value: string };

export async function POST(req: NextRequest) {
  const signature = req.headers.get("x-signature-ed25519");
  const timestamp = req.headers.get("x-signature-timestamp");
  const body = await req.text();

  if (!signature || !timestamp) {
    return new NextResponse("Missing signature", { status: 401 });
  }

  const isValid = await verifyKey(body, signature, timestamp, DISCORD_PUBLIC_KEY);
  if (!isValid) {
    return new NextResponse("Invalid request signature", { status: 401 });
  }

  const payload = JSON.parse(body);

  // Discord endpoint verification
  if (payload.type === InteractionType.PING) {
    return NextResponse.json({ type: InteractionResponseType.PONG });
  }

  if (payload.type === InteractionType.APPLICATION_COMMAND) {
    const { name, options } = payload.data;
    const channelId: string = payload.channel_id;
    const userName: string =
      payload.member?.user?.username ?? payload.user?.username ?? "unknown";

    if (ALLOWED_CHANNEL_ID && channelId !== ALLOWED_CHANNEL_ID) {
      return NextResponse.json({
        type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
        data: {
          content: "⚠️ このチャンネルでは使えません。`#claude-dev` で実行してください。",
          flags: 64,
        },
      });
    }

    if (name === "claude") {
      const prompt = (options as DiscordOption[] | undefined)?.find(
        (o) => o.name === "prompt",
      )?.value;
      if (!prompt) {
        return NextResponse.json({
          type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
          data: { content: "❌ promptが空です。", flags: 64 },
        });
      }

      try {
        const octokit = new Octokit({ auth: GITHUB_TOKEN });
        const issue = await octokit.issues.create({
          owner: GITHUB_OWNER,
          repo: GITHUB_REPO,
          title: `[Discord] ${prompt.slice(0, 70)}${prompt.length > 70 ? "…" : ""}`,
          body: `@claude\n\n${prompt}\n\n---\n\n_Requested by **${userName}** via Discord (enz-esthe)_`,
        });

        return NextResponse.json({
          type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
          data: {
            content: [
              `✅ Issue作成 → ${issue.data.html_url}`,
              `📝 ${prompt}`,
              `⏳ Claude が作業を開始しました（通常2〜5分で PR 作成）`,
            ].join("\n"),
          },
        });
      } catch (err) {
        return NextResponse.json({
          type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
          data: { content: `❌ Issue 作成失敗: ${(err as Error).message}`, flags: 64 },
        });
      }
    }

    return NextResponse.json({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: { content: `Unknown command: ${name}`, flags: 64 },
    });
  }

  return new NextResponse("Unknown interaction type", { status: 400 });
}
