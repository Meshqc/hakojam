import type { Project } from './types'

/**
 * What a project is for, in broad strokes. Visitors browse by the categories in topics.ts; these goals only make sure
 * that Mixed and Surprise me take turns between different kinds of projects. Everything is a rule, nothing is picked by hand.
 */
type Rule = { topics: string[]; words: RegExp }

export const GOALS = {
  'Make art, music or video': {
    topics: ['design-tools', 'video-editor', 'music-production', 'drawing', 'photo-editor', 'creative-coding', 'generative-art', 'synthesizer', 'daw', 'animation', 'pixel-art', 'image-editor', 'video-editing', 'screen-recorder', 'graphic-design', 'illustration', 'font', 'typeface', 'fonts', 'cad', '3d-printing', 'modeling', 'midi', 'music-generation', 'text-to-video', 'text-to-image', 'image-generation', 'ai-video', 'ai-music', 'video-generation', 'photography', 'stable-diffusion', 'whiteboard', 'mockup', 'design', 'prototyping', '3d', 'comfyui', 'svg-editor', 'wallpaper', 'audio-editor', 'podcast'],
    words: /\b(video edit(or|ing)|edit videos?|photo edit(or|ing)|image edit(or|ing)|drawing|illustrations?|pixel art|synthesi[sz]er|(make|create|generate|compose) (\w+ )?(music|songs|videos?|art|animations?)|(music|video|image) generation|typeface|animated? videos?|screen record(er|ing)|design(ing)? (tool|and prototyping)|prototyping|motion graphics|singing|sheet music|whiteboard|3d (model|creation|print)\w*|digital audio|wallpapers?|level editor)\b/i,
  },
  'Watch, listen or read': {
    topics: ['media-server', 'music-player', 'ebook-reader', 'rss-reader', 'video-player', 'podcast-player', 'iptv', 'manga-reader', 'jellyfin', 'spotify', 'mp3', 'subsonic', 'audiobook', 'epub', 'comics', 'manga', 'rss', 'anime', 'player', 'lyrics', 'youtube-music', 'media-player', 'youtube-downloader', 'streaming', 'music-streaming', 'tv', 'photos'],
    words: /\b(music player|music streaming|media (server|player|center)|video player|youtube (music|client|downloader)|e-?books?|audiobooks?|podcasts?|rss|feed reader|manga|comics?|lyrics|spotify|movies|stream your|photo (library|gallery|management))\b/i,
  },
  'Learn something': {
    topics: ['education', 'e-learning', 'flashcards', 'language-learning', 'learning', 'astronomy', 'mathematics', 'science', 'anatomy', 'physics', 'simulation', 'teaching', 'typing', 'spaced-repetition', 'history', 'chemistry', 'biology', 'geography', 'maps', 'math', 'planetarium', 'tutor', 'ai-tutor', 'visual-explanations', 'dictionary'],
    words: /\b(education(al)?|students?|teach(es|ers?|ing)?|classrooms?|flashcards?|spaced repetition|language learning|tutor(ing|s)?\b(?!ials?)|astronomy|planetarium|physics simulat\w+|explore (the|how)|explain(s|er|ed)|interactive (map|globe|atlas)|dictionary|typing (test|practice))\b/i,
  },
  'Organize my life': {
    topics: ['note-taking', 'todo', 'calendar', 'habit-tracker', 'recipes', 'time-tracker', 'personal-knowledge-management', 'travel', 'health', 'notes', 'notes-app', 'pomodoro', 'todolist', 'todoapp', 'task-manager', 'knowledge-base', 'second-brain', 'pkm', 'bookmarks', 'bookmark-manager', 'kanban', 'planner', 'reminders', 'fitness', 'mindmap', 'mind-map', 'password-manager', 'time-tracking', 'obsidian', 'diary', 'journal', 'clipboard-manager', 'file-manager', 'photo-management', 'cooking', 'family'],
    words: /\b(notes?( |-)?(taking|app)?|to-?do( list)?s?|calendar|habits?|recipes?|meal plan\w*|planner|reminders?|bookmarks?|knowledge base|second brain|time track\w+|pomodoro|journal|password manager|workouts?|exercises|fitness|travel|mind ?maps?|clipboard manager|file manager|personal wiki|focus)\b/i,
  },
  'Manage money': {
    topics: ['personal-finance', 'budgeting', 'expense-tracker', 'portfolio-tracker', 'investing', 'stock-market', 'finance', 'trading', 'budget', 'wealth-management', 'stocks', 'fintech', 'cryptocurrency', 'bitcoin', 'crypto', 'accounting', 'quant', 'algorithmic-trading', 'trading-bot', 'subscriptions'],
    words: /\b(personal finances?|budget(s|ing)?|expenses?|net worth|investments?|investing|stock (market|analysis|prices?)|stocks|trading|portfolio (tracker|management)|split bills|bitcoin|crypto(currency)?|hedge fund|financial)\b/i,
  },
  'Run a business': {
    topics: ['crm', 'ecommerce', 'invoicing', 'erp', 'helpdesk', 'point-of-sale', 'project-management', 'email-marketing', 'scheduling', 'invoice', 'accounting', 'customer-support', 'marketing', 'e-commerce', 'survey', 'forms', 'form-builder', 'hr', 'booking', 'website-builder', 'cms', 'newsletter', 'sales', 'seo', 'landing-page', 'live-chat', 'digital-signature', 'social-media-management', 'online-store', 'inventory-management', 'team-collaboration', 'office', 'spreadsheet', 'small-business'],
    words: /\b(crm|invoic(es?|ing)|e-?commerce|online (shop|store)s?|storefronts?|customers? (support|service|relationship|feedback|engagement)|help ?desk|project management|newsletters?|marketing|sales|surveys?|form builder|book(ing)? (meetings|appointments|system)|scheduling tool|website builder|inventory|document signing|e-?signatures?|docusign|payroll|small business(es)?|companies|erp|team chat|slack alternative|jira|office suite)\b/i,
  },
  'Understand data': {
    topics: ['data-visualization', 'business-intelligence', 'web-analytics', 'dashboard', 'data-analysis', 'maps', 'gis', 'data-exploration', 'visualization', 'analytics', 'charts', 'data-science', 'statistics', 'notebook', 'geospatial', 'bi', 'plotting', 'spreadsheet', 'osint'],
    words: /\b(data (visuali[sz]ation|analysis|exploration|analytics)|visuali[sz](e|es|ing|ation) (your |large |big )?(data|datasets?|graphs?)|charts?|dashboards?|analytics|business intelligence|plots?|plotting|statistics|geospatial|spreadsheets?|scientific visuali[sz]ation)\b/i,
  },
  'Automate chores': {
    topics: ['home-automation', 'workflow-automation', 'automation', 'no-code', 'home-assistant', 'web-scraping', 'personal-assistant', 'homelab', 'smart-home', 'low-code', 'workflow', 'macros', 'iot', 'rpa', 'scheduler', 'ai-assistant', 'backup', 'file-sharing', 'ocr', 'transcription', 'speech-to-text', 'pdf', 'file-sync', 'downloader', 'converter', 'dictation', 'window-manager', 'chatbot'],
    words: /\b(automat(e|es|ed|ing|ion|ions)|workflows?|no-code|low-code|smart home|home (assistant|server)|personal assistant|ai assistant|web scrap(er|ing)|crawler|transcri(be|bes|ption)|dictation|backup|share files|file (sharing|transfer|converter)|convert|remote (control|desktop)|home security|cameras?|menu ?bar|utility for (mac|windows)|save what you love)\b/i,
  },
  Play: {
    topics: ['game', 'games', 'emulator', 'browser-game', 'puzzle-game', 'minecraft', 'multiplayer', 'open-source-game', 'chess', 'emulation', 'gaming', 'roguelike', 'rpg', 'strategy-game', 'puzzle', 'retro', 'steam', 'game-launcher', 'modding', 'sandbox-game', 'rhythm-game', 'simulator', 'nintendo', 'playstation', 'terraria', 'doom', 'retrogaming', 'virtual-pet'],
    words: /\b((video |rhythm |puzzle |strategy |board |card |mobile |multiplayer |open-source |browser |\w+-player |idle |platform |racing )?games?\b(?! (engine|development|framework|dev|engines))|gam(ers?|ing)|(console|nintendo|playstation|game ?boy|xbox|multi-system) (\w+ )?emulators?|playstation \d|roguelike|chess|minecraft|tycoon|desktop pet|virtual pet)\b/i,
  },
  'Build software': {
    topics: ['developer-tools', 'code-editor', 'game-engine', 'low-code', 'api-client', 'database-gui', 'terminal', 'app-builder', 'devtools', 'cli', 'ide', 'framework', 'database', 'devops', 'monitoring', 'coding-agent', 'claude-code', 'codex', 'backend', 'components', 'ui-components', 'component-library', 'design-system', 'react-components', 'css', 'git', 'docker', 'api', 'sdk', 'testing', 'programming-language', 'mcp', 'mcp-server', 'agent-skills', 'agents', 'ai-agents', 'llm', 'gamedev', 'game-development', 'library', 'react', 'kubernetes'],
    words: /\b(developers?|cod(e|ing)|programming|cli|command[- ]line|terminal|api|sdk|framework|library|components?|database|backend|deploy(ment)?|game engine|compiler|debug(ger|ging)?|boilerplate|agents?|llms?)\b/i,
  },
} satisfies Record<string, Rule>

export type Goal = keyof typeof GOALS
export const GOAL_NAMES = Object.keys(GOALS) as Goal[]

/** Projects that slipped past the rules. Add "owner/name" here and the site and the robot both leave it out. */
export const HIDDEN = new Set<string>([])

/** Parts for programmers, rather than something you open and use. */
const PLUMBING = /\b(library|libraries|framework|sdk|apis?|wrapper|plugins?|toolkit|bindings?|boilerplate|starter|template|components?|middleware|parser|compiler|runtime|driver|package|module|hooks?|renderer|shaders?|skills?|harness|engine|orm|cli|for developers|server actions|language server|protocol|coding agents?|terminal emulator|aws|graphql|pytorch|terraform|kubernetes|paas|monorepo|mono-repository|web development|programming language|css|react|vue|svelte|next\.?js|for (python|javascript|go|rust|node|php|java|swift))\b/i
const PLUMBING_TOPICS = /^(library|framework|sdk|react-components?|ui-components?|component-library|ui-library|boilerplate|starter|template|agent-skills?|claude-skills?|skills|mcp-server|npm-package|bindings|orm|middleware|parser|reactjs|react-native|ui-kit|css-framework|react-library|vue-components|codex-skill|programming-language|coding-agent|ai-coding|python-library|kubernetes|terraform|pytorch|terminal-emulators?|graphql|devops|ci|cicd|code-editor|debugger|webpack|compiler|game-engine|fine-tuning)$/

export const says = (p: Project) => [p.name.replace(/[-_.]/g, ' '), p.pitch, p.description].filter(Boolean).join('. ')
export const isPlumbing = (p: Project) => PLUMBING.test(p.pitch || p.description) || p.topics.some((t) => PLUMBING_TOPICS.test(t))

/** Best goal first. Anything made for programmers is only ever under "Build software". May be empty. */
export function goalsFor(p: Project): Goal[] {
  if (p.goals) return p.goals as Goal[] // whoever posted it knows best
  if (isPlumbing(p)) return ['Build software']
  const text = says(p)
  const found = GOAL_NAMES.map((g) => {
    const { topics, words } = GOALS[g] as Rule
    const hits = p.topics.filter((t) => topics.includes(t)).length
    // broad and easy to match, so it needs to win clearly
    return [g, Math.min(hits, 3) * 2 + (words.test(text) ? 3 : 0) - (g === 'Build software' ? 2 : 0)] as const
  }).filter(([, n]) => n >= 2)
  const best = Math.max(0, ...found.map(([, n]) => n))
  return found.filter(([, n]) => n >= best - 2).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => g)
}

/** 0 to 10: would a visitor who isn't a programmer enjoy landing on this? */
export function scoreOf(p: Project): number {
  const about = (p.pitch || p.description).trim()
  return (
    (p.cover || p.pics?.src ? 3 : 0) + // a real picture of it, not just a landing page
    (p.pics?.page ? 2 : 0) + // its website answered
    (p.pics?.embed ? 1 : 0) + // and can be tried right here
    (isPlumbing(p) ? 0 : 2) +
    (about.length >= 25 && about.length <= 160 ? 1 : 0) +
    (p.license && p.license !== 'NOASSERTION' ? 1 : 0)
  )
}
export const GOOD = 7
