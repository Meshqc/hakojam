import { goalsFor, isPlumbing, says } from './goals.ts'
import type { Project } from './types'

/**
 * The map of the wall: broad categories, each with specific topics. Everything is a rule, so nothing is filed by hand.
 * `tags` are GitHub topics (the robot searches for the first one), `words` are looked for in the project's own
 * description, and `not` rules out known lookalikes. Parts for programmers go where `parts` is set;
 * elsewhere they need the topic's own label as well, and in a `strict` category they never count.
 */
export type Topic = { name: string; tags: string[]; words?: RegExp; not?: RegExp }
export type Category = { name: string; parts?: boolean; strict?: boolean; topics: Topic[] }

export const CATEGORIES: Category[] = [
  { name: 'Design & video', topics: [
    { name: 'Drawing & whiteboards', tags: ['drawing', 'whiteboard', 'digital-painting', 'excalidraw'], words: /\b(whiteboards?|drawing (app|tool|program)|digital painting|sketch(ing)? (app|tool)|infinite canvas|hand-drawn)\b/i },
    { name: 'Photo editing', tags: ['photo-editor', 'image-editor', 'image-processing', 'background-removal', 'upscaling'], words: /\b(photo|image) (editor|editing|upscal\w+|compress\w+|optimi[sz]\w+)\b|\b(remove|background) (image )?(backgrounds?|remov\w+)\b|\bphotoshop\b/i },
    { name: 'Video editing', tags: ['video-editor', 'video-editing', 'video-generation', 'ai-video', 'subtitles', 'text-to-video'], words: /\b(video (editor|editing|generat\w+|production)|(edit|make|create|clone|remake)( \w+){0,3} videos?|short videos|capcut)\b/i },
    { name: 'Screen recording & screenshots', tags: ['screen-recorder', 'screenshot', 'screen-capture', 'screenshots'], words: /\b(screen ?(record\w*|captur\w*|shots?|cast\w*)|demo videos?)\b/i },
    { name: 'Animation & motion', tags: ['animation', 'motion-graphics', 'motion', '2d-animation'], words: /\b(animated? (mockups?|videos?|films?)|animation (tool|software|editor|studio)|motion graphics|animate)\b/i },
    { name: '3D models & printing', tags: ['3d-printing', '3d-modeling', 'cad', 'blender', '3d-models', 'image-to-3d', '3d-generation', 'modeling'], words: /\b(3d (model\w*|print\w*|creation|assets?|mockups?)|parametric|cad|slicer|voxel)\b/i, not: /\bgames?\b/i },
    { name: 'AI pictures', tags: ['image-generation', 'stable-diffusion', 'text-to-image', 'comfyui', 'ai-art'], words: /\b(image generat\w+|generat\w+ (images|pictures|art)|text[- ]to[- ]image|stable diffusion)\b/i },
    { name: 'App & website design', tags: ['design-tools', 'prototyping', 'ui-design', 'mockup', 'figma', 'wireframe'], words: /\b(figma|prototyping|mockups?|wireframes?|design tool|interface design|app store screenshots?)\b/i },
    { name: 'Fonts, icons & colors', tags: ['fonts', 'icons', 'typeface', 'font', 'svg-icons', 'color-palette', 'colors', 'wallpaper'], words: /\b(fonts?|typefaces?|icon (set|pack|library)|(svg|open[- ]source|free) icons|icons for|colou?r (picker|palettes?|gradients?)|gradients|wallpapers?)\b/i },
    { name: 'Pixel & code art', tags: ['generative-art', 'pixel-art', 'creative-coding', 'procedural-generation', 'ascii-art'], words: /\b(generative art|pixel art|creative coding|ascii art|procedural(ly)? generat\w+)\b/i },
  ] },
  { name: 'Music & audio', topics: [
    { name: 'Music players', tags: ['music-player', 'audio-player', 'subsonic', 'navidrome', 'music-streaming'], words: /\b(music (player|streaming|app|client|server)|audio player|play (your )?music|streaming music)\b/i },
    { name: 'Spotify, YouTube & Apple Music', tags: ['spotify', 'youtube-music', 'apple-music', 'spotify-api'], words: /\b(spotify|youtube music|apple music|netease)\b/i },
    { name: 'Make music', tags: ['music-production', 'daw', 'synthesizer', 'midi', 'music-generation', 'ai-music', 'vst', 'sheet-music'], words: /\b(synthesi[sz]ers?|digital audio workstation|daw|midi|music (production|generation|notation|maker|creation)|(make|create|compose|write) music|sheet music|singing|drum machine)\b/i },
    { name: 'Voice & speech', tags: ['text-to-speech', 'speech-to-text', 'tts', 'transcription', 'whisper', 'voice-cloning', 'dictation', 'speech-recognition'], words: /\b(text[- ]to[- ]speech|speech[- ](to[- ]text|recognition)|voice (clon\w+|typing|dictation|assistant)|transcri(be|bes|ption|bing)|dictation|tts)\b/i },
    { name: 'Lyrics & sound tools', tags: ['lyrics', 'audio-editor', 'equalizer', 'audio-processing', 'flac'], words: /\b(lyrics|equali[sz]er|audio (editor|utility|converter)|volume (control|mixer)|album art|sound effects?|multiroom)\b/i },
  ] },
  { name: 'Watch & read', topics: [
    { name: 'Movies & TV', tags: ['media-server', 'jellyfin', 'iptv', 'movies', 'plex', 'tv', 'anime'], words: /\b(movies?|tv (shows?|series|channels?)|media (server|center|centre)|iptv|your own netflix|anime|jellyfin|plex|live tv)\b/i },
    { name: 'Video players', tags: ['video-player', 'media-player', 'mpv'], words: /\b(video|media) player\b/i },
    { name: 'Save videos & music', tags: ['youtube-downloader', 'downloader', 'yt-dlp', 'video-downloader', 'download-manager'], words: /\b(download (videos?|your|music|songs|from)|(video|music|youtube|download) (downloader|manager)|downloader|save what you love)\b/i },
    { name: 'Books & comics', tags: ['ebook-reader', 'epub', 'manga', 'comics', 'ebooks', 'audiobook', 'calibre'], words: /\b(e-?books?|epub|manga|comics?|audiobooks?|book reader|reading (app|server))\b/i },
    { name: 'News & feeds', tags: ['rss-reader', 'rss', 'news', 'podcast', 'hacker-news', 'read-it-later'], words: /\b(rss|feed reader|news (reader|aggregator|app)|podcasts?|read[- ]it[- ]later)\b/i },
    { name: 'Photo albums', tags: ['photos', 'photo-gallery', 'google-photos', 'photo-management', 'gallery'], words: /\b(photo (library|gallery|galleries|management|albums?|backup)|google photos|photos app|your photos)\b/i },
  ] },
  { name: 'Notes & planning', topics: [
    { name: 'Notes & journals', tags: ['note-taking', 'notes', 'obsidian', 'notes-app', 'journal', 'markdown-editor', 'notion'], words: /\b(note[- ]?taking|notes? app|notes|notion|journal(ing)?|diary|obsidian|markdown editor|writing app)\b/i, not: /\brelease notes\b/i },
    { name: 'To-dos & habits', tags: ['todo', 'habit-tracker', 'task-manager', 'todolist', 'todoapp', 'pomodoro'], words: /\b(to-?dos?( list)?|habits?|task (manager|management|list)|pomodoro|reminders?)\b/i },
    { name: 'Calendars & time', tags: ['calendar', 'time-tracker', 'time-tracking', 'scheduling'], words: /\b(calendars?|time[- ]track\w+|appointments?|meeting scheduling|scheduling (tool|infrastructure)|calendly)\b/i },
    { name: 'Projects & boards', tags: ['project-management', 'kanban', 'issue-tracker', 'trello'], words: /\b(project management|kanban|trello|jira|linear alternative|asana|project tracking)\b/i },
    { name: 'Diagrams & mind maps', tags: ['diagrams', 'mindmap', 'flowchart', 'mind-map', 'diagram', 'mermaid'], words: /\b(diagrams?|mind ?-?maps?|flow ?charts?)\b/i },
    { name: 'Wikis & second brains', tags: ['knowledge-base', 'second-brain', 'wiki', 'personal-knowledge-management', 'pkm'], words: /\b(knowledge (base|management)|second brain|wikis?)\b/i },
    { name: 'Bookmarks & clipboard', tags: ['bookmark-manager', 'clipboard-manager', 'bookmarks', 'clipboard'], words: /\b(bookmarks?|bookmarking|clipboard)\b/i },
    { name: 'Documents, PDFs & office', tags: ['pdf', 'office', 'spreadsheet', 'ocr', 'document-management', 'pdf-viewer', 'word-processor'], words: /\b(pdfs?|spreadsheets?|office suite|documents? (editor|management|signing)|docusign|word processor|ocr|scanned|presentations?|slides)\b/i, not: /\b(pentest\w*|security)\b|安全评估/i },
  ] },
  { name: 'Home & everyday', topics: [
    { name: 'Smart home & cameras', tags: ['home-automation', 'smart-home', 'home-assistant', 'ip-camera'], words: /\b(smart home|home (automation|assistant|security)|ip cameras?|nvr)\b/i },
    { name: 'Home servers', tags: ['homelab', 'home-server', 'nas'], words: /\b(home ?(lab|server|cloud)|nas|raspberry pi|server dashboard|personal cloud)\b/i },
    { name: 'Food & recipes', tags: ['recipes', 'cooking', 'meal-planning', 'grocery'], words: /\b(recipes?|cooking|meal plan\w*|grocer(y|ies)|kitchen)\b/i, not: /\b(claude|agents?|llms?)\b/i },
    { name: 'Fitness & health', tags: ['fitness', 'health', 'workout', 'nutrition', 'sleep', 'running'], words: /\b(workouts?|fitness|gym|exercises in|calorie|nutrition|health (tracker|records?|data)|healthcare|medical records?)\b/i, not: /\b(monitoring|status page|uptime|database|figures|neural)\b/i },
    { name: 'Travel & maps', tags: ['travel', 'maps', 'openstreetmap', 'trip-planner', 'gps', 'navigation'], words: /\b(travel\w*|trips?|openstreetmap|offline maps?|hiking|flight (track\w+|radar)|location (history|tracking)|map app)\b/i, not: /\bgames?\b/i },
    { name: 'Family & community', tags: ['genealogy', 'family-tree', 'family', 'forum', 'dating', 'fediverse', 'mastodon'], words: /\b(famil(y|ies)|genealogy|forums?|communit(y|ies) platform|discourse|mastodon|fediverse|social network)\b/i, not: /\b(typeface|font|agents?|llm)\b/i },
  ] },
  { name: 'Money & business', topics: [
    { name: 'Budgets & spending', tags: ['personal-finance', 'budgeting', 'expense-tracker', 'budget', 'subscriptions'], words: /\b(personal financ\w+|budget(s|ing)?|expenses?|net worth|split bills|subscription tracker)\b/i, not: /\btravel\b/i },
    { name: 'Stocks & crypto', tags: ['stock-market', 'trading', 'investing', 'cryptocurrency', 'algorithmic-trading', 'quant', 'bitcoin', 'stocks'], words: /\b(stock (market|analysis|prices?)|stocks|trading (agents?|bot|platform|system|os)|invest(ing|ments?|ors?)|portfolio (analytics|tracker)|bitcoin|crypto(currency)?|quants)\b/i, not: /\bgames?\b/i },
    { name: 'Customers & support', tags: ['crm', 'helpdesk', 'customer-support', 'live-chat', 'sales'], words: /\b(crm|customers? (support|service|relationship|feedback|engagement)|help ?desk|live[- ]chat|sales)\b/i },
    { name: 'Online shops', tags: ['ecommerce', 'e-commerce', 'point-of-sale', 'online-store', 'storefront', 'shopify', 'commerce'], words: /\b(e-?commerce|online (shop|store)s?|storefronts?|point of sale|shopify)\b/i },
    { name: 'Invoices & payments', tags: ['invoicing', 'payments', 'accounting', 'billing', 'invoice', 'erp', 'stripe'], words: /\b(invoic(es?|ing)|accounting|billing|payroll|payments|erp)\b/i, not: /\b(llm|ai) gateway\b/i },
    { name: 'Marketing & social posts', tags: ['marketing', 'marketing-automation', 'seo', 'email-marketing', 'newsletter', 'social-media-management'], words: /\b(marketing|seo|social media (scheduling|management|posts?|content)|newsletters?|mailing list|viral)\b/i },
    { name: 'Forms & surveys', tags: ['form-builder', 'survey', 'forms', 'typeform'], words: /\b(form builder|surveys?|typeform|google forms|polls)\b/i },
    { name: 'Websites & blogs', tags: ['cms', 'website-builder', 'blog', 'landing-page', 'static-site-generator', 'headless-cms', 'portfolio'], words: /\b(cms|content management|website builder|blog(ging)?( platform)?|landing pages?|build (websites?|a website)|publishing platform|portfolio (site|website))\b/i },
    { name: 'Team chat & video calls', tags: ['video-conferencing', 'messaging'], words: /\b(team (chat|messaging|collaboration)|video (calls?|conferenc\w+)|slack|messaging (app|platform)|zoom alternative|messenger)\b/i },
  ] },
  { name: 'Learn & discover', parts: true, topics: [
    { name: 'Languages & flashcards', tags: ['language-learning', 'flashcards', 'spaced-repetition', 'dictionary', 'translator'], words: /\b(flashcards?|language learning|learn (a |new )?languages?|spaced repetition|dictionary|translators?|translate (text|anything|documents|any))\b/i, not: /\b(translation layer|compiler)\b/i },
    { name: 'Lessons & tutors', tags: ['education', 'e-learning', 'learning', 'teaching', 'ai-tutor', 'edtech'], words: /\b(educational?|students?|teachers?|classrooms?|tutor(ing|s)?|lessons|teach(es|ing)|courses?)\b/i, not: /\b(racing|golf)\b/i },
    { name: 'Space & nature', tags: ['astronomy', 'space', 'climate', 'satellite', 'weather-app'], words: /\b(astronomy|planetarium|solar system|satellites?|climate|weather|evolution game|space (exploration|flight|sim\w*)|planets?)\b/i },
    { name: 'Math & science tools', tags: ['mathematics', 'science', 'physics', 'scientific-computing', 'scientific-visualization', 'bioinformatics', 'neuroscience', 'chemistry'], words: /\b(mathemati\w+|bioinformatics|genom\w+|neuro(science|imaging)|electroencephalography|chemistry|molecul\w+|proteins?|scientific (analysis|visuali[sz]ation|computing|\/)|scientifically|for science)\b/i, not: /\bgames?\b|\bgame engine\b|\b3d (engine|graphics)\b|\bBevy\b/i },
    { name: 'Explain & visualize', tags: ['visual-explanations', 'algorithm-visualizations'], words: /\b(explain(s|er|ed)?|visual explan\w+|interactive (diagram|map|globe|atlas|visuali\w+)|see how|physics simulat\w+|simulator)\b/i, not: /\b(ios|iphone|android|flight) simulator\b|\bcharts?\b|\bsupport(s|ing)?\b/i },
    { name: 'Research & reading helpers', tags: ['research', 'deep-research', 'notebooklm', 'arxiv', 'academic', 'papers'], words: /\b(deep research|research(er)? (agent|assistant|papers?)|papers|notebooklm|citations?|academic)\b/i },
  ] },
  { name: 'Games', topics: [
    { name: 'Strategy & building', tags: ['strategy-game', 'rts', 'city-builder', 'tower-defense', 'tycoon', 'simulation-game', '4x'], words: /\b(strategy|tycoon|tower defen[sc]e|rts|civ(ilization)? \w+|city[- ]build\w*|factory|age of empires|automation game)\b/i },
    { name: 'Action & racing', tags: ['fps', 'racing', 'shooter', 'platformer', 'arcade', 'racing-game'], words: /\b(shooter|fps|racing|platformer|arcade|doom|quake|combat|action game)\b/i },
    { name: 'Role-playing & survival', tags: ['roguelike', 'rpg', 'survival', 'mmorpg', 'dungeon', 'text-adventure'], words: /\b(roguelike|rpg|role[- ]playing|survival|mmorpg|dungeon|adventure)\b/i },
    { name: 'Puzzles, cards & boards', tags: ['puzzle-game', 'chess', 'puzzle', 'board-game', 'card-game', 'sudoku', 'tabletop'], words: /\b(puzzles?|chess|board games?|card games?|sudoku|tabletop|2048|poker|solitaire|wordle)\b/i },
    { name: 'Classic consoles', tags: ['emulator', 'emulation', 'retrogaming', 'nintendo', 'playstation', 'retroarch', 'rom'], words: /\b((console|nintendo|playstation|game ?boy|xbox|multi-system)( \w+)? emulat\w+|playstation \d|video game emulation|rom manager|retro (video )?games?)\b/i, not: /\b(terminal|local|aws|windows userspace|android) emulator\b/i },
    { name: 'Minecraft', tags: ['minecraft', 'minecraft-launcher', 'minecraft-mod', 'minecraft-server'], words: /\b(minecraft|voxel game)\b/i },
    { name: 'Music & party games', tags: ['rhythm-game', 'multiplayer', 'party-game', 'multiplayer-game'], words: /\b(rhythm|multiplayer (game|online)|party games?|play with friends)\b/i, not: /\b(engine|backend|server for)\b/i },
    { name: 'Launchers & mods', tags: ['game-launcher', 'modding', 'steam', 'mod-manager', 'steam-deck'], words: /\b(game (launcher|library|manager)|mods?( manager)?|modding|steam deck)\b/i },
    { name: 'Pets & playful things', tags: ['virtual-pet', 'desktop-pet', 'sandbox-game'], words: /\b((desktop|virtual) pets?|just for fun|falling[- ]sand|toy\b|playful|brings fun)\b/i },
  ] },
  { name: 'Data & charts', strict: true, topics: [
    { name: 'Dashboards & reports', tags: ['business-intelligence', 'dashboard', 'bi', 'analytics', 'reporting'], words: /\b(business intelligence|dashboards?|reporting tool|bi tool|data apps?)\b/i },
    { name: 'Website visitors', tags: ['web-analytics', 'google-analytics', 'product-analytics'], words: /\b(web(site)? analytics|google analytics|product analytics|session replay|heatmaps?)\b/i },
    { name: 'Explore a dataset', tags: ['data-analysis', 'data-exploration', 'data-science', 'jupyter', 'statistics', 'notebook'], words: /\b(data (analysis|exploration|science|analytics|scientists?)|explore (your )?data|datasets?|jupyter|statistics)\b/i },
    { name: 'Make a chart', tags: ['data-visualization', 'charts', 'chart', 'plotting'], words: /\b(charts?|data visuali[sz]ation|plots?|plotting|graphs?|visuali[sz](e|ing) (your )?data)\b/i },
    { name: 'Tables & no-code databases', tags: ['airtable', 'no-code-database', 'spreadsheet', 'database-gui'], words: /\b(airtable|spreadsheets?|no-?code database|database (gui|client|manager|management)|sql client)\b/i },
    { name: 'Maps & places', tags: ['gis', 'geospatial', 'maps', 'mapping', 'leaflet'], words: /\b(geospatial|gis|mapping|interactive maps?|globe)\b/i },
    { name: 'Collect from the web', tags: ['web-scraping', 'crawler', 'scraper', 'osint', 'web-scraper'], words: /\b(web ?scrap\w+|scrap(er|ing)|crawl(er|ing)|osint|web data|extract data|hunt down)\b/i },
  ] },
  { name: 'AI helpers', parts: true, topics: [
    { name: 'Chat assistants', tags: ['chatbot', 'ai-assistant', 'chatgpt', 'ai-chat', 'personal-assistant'], words: /\b(chat(gpt|bot)s?( |-)?(style|alternative|interface|client|ui)?|(ai|personal) assistant|ai companion|chat interface)\b/i, not: /\b(claude code|codex|coding)\b/i },
    { name: 'AI on your own computer', tags: ['local-llm', 'ollama', 'local-ai', 'llama-cpp', 'mlx', 'localllm'], words: /\b(run (\w+ ){0,3}(models?|llms?|ai)( \w+){0,3} (locally|on your)|local(ly)?[- ](run(ning)? )?(llms?|ai|models?)|ollama|on your own (machine|hardware|computer)|llama\.cpp)\b/i },
    { name: 'Coding partners', tags: ['coding-agent', 'ai-coding'], words: /\b(coding (agents?|assistant)|claude code|codex|pair programm\w+|vibe[- ]coding|ai (code editor|coding))\b/i },
    { name: 'Skills for coding agents', tags: ['agent-skills', 'claude-skills', 'claude-code-skills', 'claude-code-plugin'], words: /\b(agent skills?|skills? (for|to|that)|claude (code )?skills?)\b/i },
    { name: 'Build your own agents', tags: ['multi-agent', 'agent-framework', 'langchain', 'agent-orchestration'], words: /\b(agent (framework|engineering|platform|orchestration|harness)|build(ing)? (\w+ ){0,3}agents|multi-agent|fleet of|agents? team)\b/i },
    { name: 'Ask your documents', tags: ['rag', 'knowledge-graph', 'retrieval-augmented-generation', 'vector-database', 'semantic-search', 'embeddings'], words: /\b(rag|retrieval[- ]augmented|vector (database|search)|knowledge graph|semantic search|chat with (your )?(documents?|files|pdfs?)|ask your)\b/i },
    { name: 'Memory & context', tags: ['memory', 'context-engineering', 'agent-memory', 'ai-memory'], words: /\b((persistent|long-term|agent|ai) memory|memory (for|layer|system)|context (engineering|window|compression))\b/i },
    { name: 'Automate steps', tags: ['workflow-automation', 'automation', 'browser-automation', 'no-code', 'low-code', 'rpa', 'computer-use'], words: /\b(automat(e|es|ing|ions?)|zapier|no-?code|low-?code|computer[- ]use|visual workflows?)\b/i, not: /\b(home automation|tower defense|games?|smart home)\b/i },
    { name: 'Connect AI to apps', tags: ['mcp-server', 'model-context-protocol', 'mcp-servers'], words: /\b(mcp|model context protocol)\b/i },
    { name: 'Train & run models', tags: ['machine-learning', 'deep-learning', 'pytorch', 'fine-tuning', 'computer-vision', 'inference', 'tensorflow'], words: /\b(machine learning|deep learning|neural networks?|fine-?tun\w+|inference|train(ing)? (models?|your))\b/i },
  ] },
  { name: 'Computer & privacy', topics: [
    { name: 'Mac helpers', tags: ['macos-app', 'menubar', 'menubar-app'], words: /\b((for|on) (your )?mac(os)?|macos (app|utility|menu ?bar)|menu ?bar|notch|dock)\b/i, not: /\b(windows|linux|ios)\b/i },
    { name: 'Windows helpers', tags: ['windows-11', 'windows-10', 'taskbar', 'windows-app'], words: /\b((for|on) windows|windows (10|11|taskbar|utility|desktop)|taskbar)\b/i, not: /\b(macos|mac|linux|playstation|games?)\b/i },
    { name: 'Launchers & window managers', tags: ['launcher', 'window-manager', 'tiling-window-manager', 'raycast'], words: /\b((app|application) launcher|quick launcher|spotlight|raycast|window (manager|management|switcher|tiling)|tiling|alt-tab)\b/i, not: /\bgames?\b|\bminecraft\b/i },
    { name: 'Files & sharing', tags: ['file-sharing', 'file-manager', 'file-sync', 'file-transfer', 'airdrop', 'cloud-storage', 'p2p'], words: /\b(file (sharing|manager|explorer|transfer|sync\w*|converter|storage)|shar(e|ing) files|airdrop|send files|sync files|cloud storage|convert( \w+)? (files|formats?))\b/i },
    { name: 'Backup & clean-up', tags: ['backup', 'cleaner', 'disk-usage', 'uninstaller', 'disk-cleanup'], words: /\b(backups?|clean(er|ing| up)( your)?|uninstall\w*|disk (space|usage)|free up)\b/i, not: /\b(phone backup|photos|clean and)\b/i },
    { name: 'Remote control', tags: ['remote-desktop', 'remote-control', 'vnc', 'rdp', 'screen-sharing', 'scrcpy'], words: /\b(remote (desktop|control|access)|control your (android|phone|computer|mac)|teamviewer|screen (sharing|mirroring)|kvm)\b/i },
    { name: 'Passwords & security', tags: ['password-manager', 'encryption', '2fa', 'cybersecurity', 'vulnerability-scanner'], words: /\b(passwords?|two-factor|2fa|encrypt(ed|ion)|malware|antivirus|vulnerabilit\w+|authenticator)\b/i },
    { name: 'Private browsing & VPN', tags: ['browser', 'vpn', 'adblock', 'ad-blocker', 'tor', 'wireguard'], words: /\b(web browser|private (browser|search)|ad[- ]?block\w*|vpn|tor|wireguard|anonym\w+|tracker blocker)\b/i },
    { name: 'Make it look nice', tags: ['theme', 'themes', 'ricing', 'widgets', 'dotfiles', 'live-wallpaper'], words: /\b(themes?|rice|widgets?|dotfiles|live wallpapers?|customi[sz]e your (desktop|taskbar|mac))\b/i },
  ] },
  { name: 'Build software', parts: true, topics: [
    { name: 'Website building blocks', tags: ['ui-components', 'component-library', 'react-components', 'design-system', 'css-framework', 'ui-library'], words: /\b((ui|react|vue|web|copy-paste) components?|component library|css framework|design system|ui (kit|library))\b/i },
    { name: 'Web frameworks', tags: ['web-framework', 'framework'], words: /\b(web framework|(react|vue|javascript|php|css) framework|full-?stack framework|static site generator|library for web)\b/i, not: /\b(game|agent)\b/i },
    { name: 'Game engines', tags: ['game-engine', 'game-development', 'gamedev', 'godot', 'bevy', 'unity'], words: /\b(game (engine|development|framework|dev)|level editor|(2d|3d) (game )?engine|games? programming)\b/i },
    { name: 'Chart & map parts', tags: ['charting-library', 'charts', 'd3', 'plotting', 'data-visualization'], words: /\b(chart(s|ing)? (library|components?)|charts for|plotting library|visuali[sz]ation library|data visuali[sz]ation)\b/i },
    { name: '3D & graphics', tags: ['webgl', 'threejs', 'graphics', 'rendering', 'vulkan', 'shaders', 'opengl', 'webgpu'], words: /\b(webgl|three\.?js|webgpu|vulkan|opengl|shaders?|render(er|ing) engine)\b/i, not: /\bterminal\b/i },
    { name: 'Code editors', tags: ['code-editor', 'ide', 'vscode', 'neovim', 'text-editor', 'vim'], words: /\b(code editor|text editor|ide|vs ?code|neovim|vim)\b/i },
    { name: 'Terminals & command line', tags: ['terminal', 'terminal-emulator', 'tui', 'zsh'], words: /\b(terminal( emulator)?|command[- ]line|shell|zsh|tui)\b/i },
    { name: 'Databases', tags: ['database', 'sql', 'database-gui', 'orm'], words: /\b(databases?|postgres(ql)?|sqlite|mysql|sql (server|client|editor)|orm)\b/i },
    { name: 'App backends & APIs', tags: ['backend', 'api-client', 'baas', 'graphql', 'rest-api', 'authentication'], words: /\b(backend|api (client|platform|gateway|testing|development)|postman|firebase|supabase|graphql|user authentication)\b/i },
    { name: 'Phone & desktop apps', tags: ['mobile-development', 'cross-platform-ui', 'gui-framework', 'ui-framework'], words: /\b(react native|cross-platform (gui|ui|apps?|desktop apps)|build (desktop|mobile|native)( \w+)? apps?|gui (library|toolkit|framework)|expo|ui toolkit)\b/i },
    { name: 'Hosting & monitoring', tags: ['devops', 'monitoring', 'kubernetes', 'observability', 'deployment', 'paas', 'uptime'], words: /\b(deploy(ment|ing)?|monitoring|observability|status page|uptime|kubernetes|docker|containers?|heroku|vercel alternative|devops)\b/i },
    { name: 'Testing & fixing', tags: ['testing', 'debugging', 'playwright', 'reverse-engineering', 'debugger', 'linter', 'profiler'], words: /\b(test(ing)? (framework|tool|automation)|debug(ger|ging)|end-to-end test\w*|linter|profiler|reverse engineer\w*)\b/i },
    { name: 'Git & teamwork', tags: ['git', 'git-client', 'code-review', 'version-control'], words: /\b(git (client|gui|server|hosting|worktrees?|interface)|code review|pull requests?|version control|github (profile|contributions?|actions))\b/i },
    { name: 'Programming languages', tags: ['programming-language', 'compiler', 'language', 'interpreter', 'runtime'], words: /\b(programming language|compiler|interpreter|javascript runtime|scripting language)\b/i },
  ] },
]

export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name)

/** Words people use for what they want, that projects don't use about themselves. Only for matching a typed idea. */
const HINTS: Record<string, string> = {
  'Drawing & whiteboards': 'draw sketch doodle paint art brainstorm', 'Photo editing': 'photo picture retouch crop edit', 'Video editing': 'video film clip vlog youtube reel tiktok edit',
  'Screen recording & screenshots': 'record screen tutorial demo', 'Animation & motion': 'animate cartoon', '3D models & printing': '3d print printer sculpt furniture model', 'AI pictures': 'picture poster art generate',
  'App & website design': 'design logo poster layout', 'Fonts, icons & colors': 'font logo color wallpaper', 'Make music': 'song beat track band piano guitar music compose sing', 'Voice & speech': 'podcast voice narrate interview subtitles dictate',
  'Music players': 'music listen party', 'Movies & TV': 'movie film watch show cinema', 'Books & comics': 'book read novel comic', 'News & feeds': 'news blog podcast read', 'Photo albums': 'photo memories album family pictures',
  'Notes & journals': 'note journal diary write remember novel', 'To-dos & habits': 'habit focus productive procrastinate routine task organize', 'Calendars & time': 'schedule appointment meeting calendar time', 'Projects & boards': 'team project organize',
  'Diagrams & mind maps': 'brainstorm diagram explain', 'Wikis & second brains': 'remember knowledge organize', 'Documents, PDFs & office': 'document pdf sign scan paperwork presentation resume', 'Smart home & cameras': 'home lights camera house',
  'Home servers': 'server old computer laptop', 'Food & recipes': 'cook dinner meal food recipe grocery', 'Fitness & health': 'fit exercise gym health sleep weight run', 'Travel & maps': 'trip travel holiday vacation road hike map',
  'Budgets & spending': 'money budget save spend bills', 'Stocks & crypto': 'invest stock money', 'Customers & support': 'customer client business', 'Online shops': 'shop sell store business', 'Invoices & payments': 'invoice freelance paid client business',
  'Marketing & social posts': 'promote audience instagram marketing business', 'Forms & surveys': 'survey form rsvp poll wedding', 'Websites & blogs': 'website blog portfolio wedding page online publish', 'Languages & flashcards': 'language spanish french japanese vocabulary exam study',
  'Lessons & tutors': 'learn study teach kids school exam', 'Space & nature': 'space star planet nature earth', 'Math & science tools': 'math science experiment', 'Explain & visualize': 'explain understand learn', 'Research & reading helpers': 'research paper thesis essay study',
  'Pets & playful things': 'pet fun cute bored play kid', 'Puzzles, cards & boards': 'puzzle chess bored play kid family', 'Music & party games': 'party bored play',
  'Strategy & building': 'play game bored', 'Action & racing': 'play game bored', 'Role-playing & survival': 'play game bored', 'Classic consoles': 'play old games childhood nostalgia', 'Make a chart': 'chart graph data', 'Explore a dataset': 'data', 'Chat assistants': 'ask chat assistant',
  'AI on your own computer': 'ai private offline', 'Automate steps': 'automate repetitive boring', 'Make it look nice': 'desktop pretty customize aesthetic', 'Files & sharing': 'file folder tidy send share', 'Backup & clean-up': 'clean tidy space slow backup',
  'Passwords & security': 'password safe secure hack', 'Private browsing & VPN': 'private ads tracking', 'Remote control': 'remote phone', 'Game engines': 'game', 'Phone & desktop apps': 'app',
}
export const wordsFor = (t: Topic) => `${t.name} ${t.tags.join(' ').replace(/-/g, ' ')} ${HINTS[t.name] ?? ''}`.toLowerCase()

/** `topic` is empty when a project belongs to the category but to none of its topics. */
export type Place = { category: string; topic: string }

/** Some projects carry every label there is; labels alone stop counting once they point to more topics than this. */
const MOST_BY_LABEL = 3
/** Says outright that it is something to build with. */
const A_PART = /\b(library|framework|sdk|components?|boilerplate|template|starter|bindings?|api|wrapper|for developers)\b/i

export function placesFor(p: Project): Place[] {
  const text = says(p), forBuilders = isPlumbing(p), forPlay = goalsFor(p).includes('Play')
  const isGame = !p.categories && goalsFor(p)[0] === 'Play'
  const sure: Place[] = [], guesses: Place[] = []
  for (const c of CATEGORIES) {
    if (p.categories && !p.categories.includes(c.name)) continue // whoever posted it knows best
    const doubt = forBuilders && !c.parts
    if (doubt && (c.strict || A_PART.test(text)) && !p.categories) continue
    if (c.name === 'Games' && !forPlay && !p.categories) continue // "strategy" and "survival" mean other things elsewhere
    if (isGame && !['Games', 'Learn & discover', 'Build software'].includes(c.name)) continue // a voxel game is not a 3D tool
    const before = sure.length
    for (const t of c.topics) {
      if (t.not?.test(text)) continue
      const labels = p.topics.filter((x) => t.tags.includes(x)).length
      if (doubt && !labels) continue
      if (t.words?.test(text) || labels > 1) sure.push({ category: c.name, topic: t.name })
      else if (labels && !doubt) guesses.push({ category: c.name, topic: t.name })
    }
    if (sure.length === before && (p.categories || c.name === 'Games')) sure.push({ category: c.name, topic: '' })
  }
  return guesses.length > MOST_BY_LABEL ? sure : [...sure, ...guesses]
}
