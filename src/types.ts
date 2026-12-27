export type Project = {
  /** "owner/name" */
  id: string
  owner: string
  name: string
  /** GitHub's description */
  description: string
  /** Human one-liner: what it does, written for people who won't read a README */
  pitch?: string
  /** The live product / website */
  homepage?: string
  stars?: number
  forks?: number
  openIssues?: number
  language?: string
  license?: string
  topics: string[]
  /** HakoJam categories (chips) */
  tags?: string[]
  /** What it helps people do, when the person who posted it said so (otherwise worked out in goals.ts) */
  goals?: string[]
  /** Categories from topics.ts, when the person who posted it chose them */
  categories?: string[]
  pushedAt?: string
  /** Cover chosen when posted (otherwise auto-picked from README / GitHub card) */
  cover?: string
  createdAt?: string
  /** The owner's number on GitHub, for their picture */
  face?: number
  /** What the robot photographed, and whether the product runs inside our frame */
  pics?: { ratio: number; page: boolean; phone: boolean; embed: boolean; at: string; src?: string }
  /** One of our hand-picked favourites (they keep it when a repo is renamed) */
  pick?: boolean
  postedBy?: string
  postedAt?: string
}

export type Comment = { id: string; author: string; text: string; at: string }

export type Issue = {
  /** Someone is assigned to it (missing if the robot hasn't checked) */
  taken?: boolean
  /** Pull requests already open for it */
  prs?: number
  number: number
  title: string
  url: string
  labels: string[]
  comments: number
  createdAt: string
}
