import type { Project } from './types'

/** Ways to start, for people who don't have a twist of their own yet. Each works as it is. */
export const TWISTS = ['A simpler version that does one thing well', 'Something like this for my family', 'Something like this for my small business', 'The same idea in my own language']

const FREE = /^(0BSD|Unlicense|CC0-1\.0|WTFPL)$/
const CREDIT = /^(MIT|Apache-2\.0|BSD-.+|ISC|Zlib|MulanPSL-2\.0)$/
const FILES = /^(MPL|EPL)-/
const SHARE = /^(GPL|AGPL|OSL)-/

/** What a project's license lets you do with its code, in one plain sentence. Anything we don't know gets the careful answer. */
export function terms(license?: string): string {
  if (!license || license === 'NOASSERTION') return 'We don’t know this project’s license. Take the idea, but don’t copy its code unless its page on GitHub says you may.'
  if (FREE.test(license)) return `You may reuse its code however you like (${license}).`
  if (CREDIT.test(license)) return `You may reuse its code, even in something you sell, if you keep its license and copyright notice (${license}).`
  if (FILES.test(license)) return `You may reuse its code. If you change its files and share the result, share those files under the same license (${license}).`
  if (license.startsWith('LGPL-')) return `You may reuse its code, but if you share something built from it, that has to stay open under the same license. Using it as a separate library has lighter rules. Read the license first (${license}).`
  if (SHARE.test(license)) return `You may reuse its code, but if you share ${/^(AGPL|OSL)/.test(license) ? 'what you make, or put it online for others to use' : 'what you make'}, you must share your code under the same license (${license}).`
  return `Its license is ${license}. Read it before you reuse any of the code.`
}

/** One line of somebody else's text, short enough to quote. */
function quote(s: string, most = 300) {
  const line = s.replace(/\s+/g, ' ').replace(/["“”]/g, "'").trim(), chars = [...line]
  return chars.length > most ? chars.slice(0, most - 1).join('').trimEnd() + '…' : line
}

/** What to paste into an AI tool to start a project of your own, inspired by this one. */
export function promptFor(p: Project, idea: string): string {
  const what = quote(p.pitch || p.description || ''), mine = idea.trim()
  return [
    'I want to make something of my own, inspired by a project I found.',
    '',
    mine ? `My idea: ${mine}` : 'My idea: I don’t have one yet. Suggest three small twists on this project and let me pick one before you build anything.',
    '',
    `The project: ${p.name} by ${p.owner}`,
    ...(what ? [`What it does: "${what}"`] : []),
    ...(p.homepage ? [`Its website: ${p.homepage}`] : []),
    `Its code: https://github.com/${p.id}`,
    'If you can’t open these links, tell me, and work from what is written here.',
    '',
    'How to help me:',
    '- I may be new to this. Use plain words, and explain anything technical.',
    '- If something important is unclear, ask me up to three short questions first.',
    '- Start with the smallest version I can open and try today. Make it a web page, unless my idea needs something else.',
    '- Tell me exactly how to open it, and then how to put it online for free.',
    '- Give it its own name and look. Don’t copy the project’s name, logo or pictures.',
    '- Write the code fresh. If you think we should reuse some of the project’s own code, ask me first.',
    `- What I was told about its license: ${terms(p.license)}`,
    '- Tell me before we use anything that costs money, needs an account, or keeps people’s private details.',
  ].join('\n')
}
