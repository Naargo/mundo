// pwa-kit: guide/functions/guide.ts v1
/**
 * guide.ts - the app's own guide, for its embedded agent. When someone asks
 * the agent how the app works (where a button is, what a setting does, what
 * it costs), the agent reads the guide with a tool and answers from it,
 * instead of guessing from a prompt that went stale the day a button moved.
 *
 * The guide is a Markdown file written for the agent: what the user sees and
 * can do, screen by screen (guide.example.md is the shape). Keep it current:
 * a change to what users see changes the guide in the same commit.
 *
 * Seams: the guide's text, the app's name, and the model call that runs tool
 * calls (OpenAI's tool shape; see README for one that streams).
 */

// A tool in OpenAI's chat-completions shape, with what runs when it's called.
export interface AgentTool {
  definition: { type: 'function'; function: { name: string; description: string; parameters: Record<string, unknown> } }
  run: (args: Record<string, unknown>) => Promise<string> | string
}

export const GUIDE_TOOL = 'app_guide'

export function guideTool(guide: string, app: string): AgentTool {
  return {
    definition: {
      type: 'function',
      function: {
        name: GUIDE_TOOL,
        description: `Read how the ${app} app works: its screens, buttons, menus and settings, and what each does. Call it whenever they ask about the app itself (where something is, how to do something in it, what a setting does, what it costs), and answer from it rather than from memory.`,
        parameters: { type: 'object', properties: {}, additionalProperties: false },
      },
    },
    run: () => guide,
  }
}

// The paragraph for the agent's instructions that goes with the tool.
export const guideNote = (app: string) =>
  `ABOUT THE APP:\nYou're inside ${app}, and they may ask how it works. When they ask about the app itself (where a button is, how to do something, what a setting does, what it costs), read the ${GUIDE_TOOL} tool first and answer from it, briefly, then get back to what you were doing. Don't guess about the app: what you remember of it may be out of date. You can't change anything in the app yourself; tell them where to do it. A <used tool="${GUIDE_TOOL}"/> line at the top of one of your earlier messages means you read the guide for it, so that answer stands.`

// A conversation's history keeps only what the agent said, not the tools it
// called, so next turn it can't tell an answer it looked up from one it
// guessed, and it rechecks (or "corrects" itself). Save the reply with this
// line on top; the app hides it (stripUsed) and the agent reads it.
export const usedLine = (tools: string[]) => (tools.length ? `<used tool="${[...new Set(tools)].join(' ')}"/>\n` : '')
export const stripUsed = (text: string) => text.replace(/^<used [^>]*\/>\n?/gm, '')
