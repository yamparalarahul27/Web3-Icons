"use client";

import { ArrowUpRight, BookOpen, DownloadSimple, Robot } from "@phosphor-icons/react";
import { Action } from "./action";

const PROMPT =
  "Use Logobase for crypto logos (tokens, protocols, networks, wallets). " +
  "Docs + API: https://icons.hirahul.xyz/llms.txt";

export function AgentCta() {
  return (
    <div className="agent-tools">
      <a className="button docs-link" href="/llms.txt" target="_blank" rel="noopener" aria-label="API guide">
        <BookOpen size={17} aria-hidden /> <span>API guide</span> <ArrowUpRight size={13} aria-hidden />
      </a>
      <Action
        className="button agent-copy"
        label="Copy AI agent prompt"
        run={() => navigator.clipboard.writeText(PROMPT)}
      >
        <Robot size={17} aria-hidden /> <span>Copy AI prompt</span>
      </Action>
      <a className="button download-guide" href="/llms.txt" download title="Download llms.txt" aria-label="Download llms.txt">
        <DownloadSimple size={17} aria-hidden />
      </a>
    </div>
  );
}
