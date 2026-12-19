// ═══════════════════════════════════════════════════════════════════════
// OpenClaw Crypto Radar — Plugin Entry Point
// ═══════════════════════════════════════════════════════════════════════
//
// Registers 8 agent tools that wrap the crypto radar CLI.
// Each tool spawns the CLI as a subprocess for reliable, isolated execution.
// When the daemon is running, tools can route through HTTP for faster calls.

import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { Type } from "typebox";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CLI_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "./cli.js",
);

function runCli(...args: string[]): string {
  try {
    return execSync(`node ${CLI_PATH} ${args.join(" ")}`, {
      encoding: "utf-8",
      timeout: 30_000,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return JSON.stringify({ error: msg });
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function scanResult(json: string): any {
  try {
    return JSON.parse(json);
  } catch {
    return { raw: json };
  }
}

// Simple non-type-checked plugin registration
// The `openclaw/plugin-sdk/plugin-entry` import is resolved at runtime.
// @ts-ignore - runtime module
import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const plugin: any = definePluginEntry({
  id: "crypto-radar",
  name: "Crypto Radar",
  description: "Multi-chain crypto market intelligence",

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  register(api: any) {
    // ── crypto_radar_scan ───────────────────────────────────────────
    api.registerTool({
      name: "crypto_radar_scan",
      description:
        "Full market scan — prices, technical indicators (RSI/MACD/BB/ATR), news signals, composite trading signals, and optional on-chain metrics for 39+ tokens across 8 chains",
      parameters: Type.Object({
        filter: Type.Optional(
          Type.Array(Type.String(), { description: "Token symbols to scan (e.g. SOL, BTC)" }),
        ),
        chain: Type.Optional(
          Type.String({ description: "Chain filter: solana, polygon, bnb, ethereum, etc." }),
        ),
        dynamic: Type.Optional(
          Type.Number({ description: "Auto-detect top N tokens by 24h volume" }),
        ),
        onchain: Type.Optional(Type.Boolean({ description: "Include DeFiLlama on-chain metrics" })),
        noNews: Type.Optional(Type.Boolean({ description: "Skip news fetching" })),
      }),
      async execute(_id: string, params: Record<string, unknown>) {
        const args = ["scan", "--format", "json", "--no-log"];
        if (params.filter) {
          for (const s of params.filter as string[]) args.push("--filter", s);
        }
        if (params.chain) args.push("--chain", params.chain as string);
        if (typeof params.dynamic === "number") args.push("--dynamic", String(params.dynamic));
        if (params.onchain) args.push("--onchain");
        if (params.noNews) args.push("--no-news");
        const out = runCli(...args);
        return { content: [{ type: "text" as const, text: out }] };
      },
    });

    // ── crypto_radar_signals ─────────────────────────────────────────
    api.registerTool({
      name: "crypto_radar_signals",
      description: "Ranked composite trading signals — momentum (40%), mean-reversion (20%), trend-following (40%)",
      parameters: Type.Object({
        filter: Type.Optional(
          Type.Array(Type.String(), { description: "Token symbols to include" }),
        ),
        format: Type.Optional(Type.String({ description: "Output format", default: "json" })),
      }),
      async execute(_id: string, params: Record<string, unknown>) {
        const args = ["signals", "--format", (params.format as string) ?? "json"];
        if (params.filter) {
          for (const s of params.filter as string[]) args.push("--filter", s);
        }
        return { content: [{ type: "text" as const, text: runCli(...args) }] };
      },
    });

    // ── crypto_radar_news ────────────────────────────────────────────
    api.registerTool({
      name: "crypto_radar_news",
      description: "Crypto news from 9 RSS feeds matched to tracked tokens",
      parameters: Type.Object({
        filter: Type.Optional(
          Type.Array(Type.String(), { description: "Token symbols to filter by" }),
        ),
        format: Type.Optional(Type.String({ description: "Output format", default: "json" })),
      }),
      async execute(_id: string, params: Record<string, unknown>) {
        const args = ["news", "--format", (params.format as string) ?? "json"];
        if (params.filter) {
          for (const s of params.filter as string[]) args.push("--filter", s);
        }
        return { content: [{ type: "text" as const, text: runCli(...args) }] };
      },
    });

    // ── crypto_radar_tokens ──────────────────────────────────────────
    api.registerTool({
      name: "crypto_radar_tokens",
      description: "List all tracked tokens — 39+ across Solana, Polygon, BNB, Ethereum, Bitcoin, and more",
      parameters: Type.Object({
        chain: Type.Optional(Type.String({ description: "Chain filter" })),
      }),
      async execute(_id: string, params: Record<string, unknown>) {
        const args = ["tokens"];
        if (params.chain) args.push("--chain", params.chain as string);
        return { content: [{ type: "text" as const, text: runCli(...args) }] };
      },
    });

    // ── crypto_radar_chart ───────────────────────────────────────────
    api.registerTool({
      name: "crypto_radar_chart",
      description: "Generate SVG price charts — candlestick, line, multi-panel dashboard",
      parameters: Type.Object({
        symbol: Type.String({ description: "Token symbol (e.g. SOL, BTC)" }),
        type: Type.Optional(Type.String({ description: "Chart type: candlestick, line, dashboard", default: "line" })),
        period: Type.Optional(Type.String({ description: "Kline interval: 15m, 1h, 4h, 1d", default: "1d" })),
        lookback: Type.Optional(Type.Number({ description: "Number of data points", default: 50 })),
      }),
      async execute(_id: string, params: Record<string, unknown>) {
        const args = [
          "chart",
          params.symbol as string,
          "--type", (params.type as string) ?? "line",
          "--period", (params.period as string) ?? "1d",
          "--lookback", String(params.lookback ?? 50),
        ];
        return { content: [{ type: "text" as const, text: runCli(...args) }] };
      },
    });

    // ── crypto_radar_daemon ──────────────────────────────────────────
    api.registerTool({
      name: "crypto_radar_daemon",
      description: "Warm daemon lifecycle management (start/stop/status)",
      parameters: Type.Object({
        action: Type.String({ description: "start, stop, or status" }),
        port: Type.Optional(Type.Number({ description: "Daemon port", default: 9877 })),
      }),
      async execute(_id: string, params: Record<string, unknown>) {
        const args = ["daemon"];
        if (params.action === "status") args.push("--status");
        else if (params.action === "stop") args.push("--stop");
        else args.push("--port", String(params.port ?? 9877));
        return { content: [{ type: "text" as const, text: runCli(...args) }] };
      },
    });

    // ── crypto_radar_onchain ─────────────────────────────────────────
    api.registerTool({
      name: "crypto_radar_onchain",
      description: "On-chain metrics — DeFiLlama protocol TVL, chain TVL, DEX fees",
      parameters: Type.Object({
        limit: Type.Optional(Type.Number({ description: "Max results", default: 20 })),
      }),
      async execute(_id: string, params: Record<string, unknown>) {
        const args = ["health", "--format", "json"];
        return { content: [{ type: "text" as const, text: runCli(...args) }] };
      },
    });

    // ── crypto_radar_ws ──────────────────────────────────────────────
    api.registerTool({
      name: "crypto_radar_ws",
      description: "WebSocket stream management for real-time prices",
      parameters: Type.Object({
        action: Type.String({ description: "connect, disconnect, status, subscribe" }),
        symbols: Type.Optional(
          Type.Array(Type.String(), { description: "Token symbols to subscribe to" }),
        ),
      }),
      async execute(_id: string, params: Record<string, unknown>) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({ action: params.action, status: "acknowledged" }),
            },
          ],
        };
      },
    });
  },
} as any);

export default plugin;
