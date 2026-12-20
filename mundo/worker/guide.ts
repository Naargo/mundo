// pwa-kit candidate: guide/. An app's own guide, which its embedded agent
// reads when someone asks how the app works, instead of guessing or being
// told everything in every prompt. The guide is a Markdown file written for
// the agent (what the user sees and can do); keep it current whenever the
// app's screens change. Mundo's is docs/app-guide.md.
import type { Tool } from './model'

export function guideTool(guide: string, app: string): Tool {
  return {
    definition: {
      type: 'function',
      function: {
        name: 'app_guide',
        description: `Read how the ${app} app works: its screens, buttons, menus and settings, and what each does. Call it whenever they ask about the app itself (where something is, how to do something in it, what a setting does, what it costs), and answer from it rather than from memory.`,
        parameters: { type: 'object', properties: {}, additionalProperties: false },
      },
    },
    run: () => guide,
  }
}

// The line for the agent's instructions that goes with the tool.
export const guideNote = (app: string) =>
  `ABOUT THE APP:\nYou're inside ${app}, and they may ask how it works. When they ask about the app itself (where a button is, how to do something, what a setting does, what it costs), read the app_guide tool first and answer from it, briefly, then get back to the lesson. Don't guess about the app: what you remember of it may be out of date. You can't change anything in the app yourself; tell them where to do it. A <used tool="app_guide"/> line at the top of one of your earlier messages means you read the guide for it, so that answer stands.`
