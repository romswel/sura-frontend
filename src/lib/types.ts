// Mirrors the shapes in sura-backend/src/lib/shape.ts. Change both together.

export type Role = 'superadmin' | 'admin' | 'employee' | 'client'

export interface User {
  id: string
  name: string
  email: string | null
  username: string | null
  role: Role
  company: string | null
  phone: string | null
  title: string | null
  bio: string | null
  tone: number
  nickname: string | null
  avatarAt: number | null
  showOnSite: boolean
  createdAt: number
}

export interface Person {
  id: string
  name: string
  role: Role
  title: string | null
  company: string | null
  tone: number
  avatarAt?: number | null
  email?: string | null
  lastSeenAt?: number | null
  projectRole?: 'client' | 'lead' | 'member'
}

export type Layout = 'shop' | 'menu' | 'booking' | 'service' | 'portfolio' | 'landing'
export interface Palette {
  bg: string
  surface: string
  text: string
  accent: string
}

export interface Template {
  id: string
  slug: string
  name: string
  category: string
  summary: string
  description: string
  layout: Layout
  palette: Palette
  font: 'sans' | 'serif' | 'mono'
  features: string[]
  pages: string[]
  tags: string[]
  priceNote: string | null
  previewUrl: string | null
  status: 'draft' | 'published'
  featured: boolean
  sort: number
  updatedAt: number
}

export interface Post {
  id: string
  slug: string
  kind: 'update' | 'announcement' | 'news'
  title: string
  summary: string
  body?: string
  version: string | null
  pinned: boolean
  status: 'draft' | 'published'
  author: string | null
  publishedAt: number | null
  updatedAt: number
}

export interface Faq {
  id: string
  question: string
  answer: string
  category: string
  sort: number
  published: boolean
}

export interface Review {
  id: string
  name: string
  business: string | null
  rating: number
  body: string
  status: 'pending' | 'approved' | 'hidden'
  featured: boolean
  reply: string | null
  projectId: string | null
  createdAt: number
}

export interface TeamMember {
  id: string
  name: string
  title: string | null
  bio: string | null
  tone: number
}

export interface Settings {
  contact: Record<
    'email' | 'phone' | 'facebook' | 'instagram' | 'tiktok' | 'address' | 'hours',
    string
  >
  site: { announcement?: string; inquiriesOpen?: boolean; currency?: string; aboutStory?: string }
  inquiry: { budgets: string[]; timelines: string[] }
}

export type InquiryStatus = 'new' | 'talking' | 'proposal' | 'won' | 'lost' | 'archived'
export interface Inquiry {
  id: string
  ref: string
  source: 'project' | 'question'
  userId: string | null
  name: string
  email: string
  phone: string | null
  businessName: string | null
  businessType: string | null
  websiteKind: string | null
  templateId: string | null
  templateName: string | null
  pages: string[]
  features: string[]
  design: { style?: string | null; colors?: string[]; references?: string[]; notes?: string | null }
  budget: string | null
  timeline: string | null
  details: string
  status: InquiryStatus
  assigneeId: string | null
  assigneeName: string | null
  followUpAt: number | null
  conversationId: string | null
  projectId: string | null
  createdAt: number
  updatedAt: number
}

export type ProjectStatus =
  'planning' | 'design' | 'building' | 'review' | 'launched' | 'on_hold' | 'cancelled'
export interface ProjectDesign {
  palette?: string[]
  fonts?: string
  style?: string
  notes?: string
  references?: string[]
  clientNotes?: string
}
export interface Project {
  id: string
  name: string
  clientId: string | null
  clientName: string | null
  clientCompany: string | null
  inquiryId: string | null
  templateId: string | null
  status: ProjectStatus
  progress: number
  summary: string
  previewUrl: string | null
  liveUrl: string | null
  design: ProjectDesign
  startDate: string | null
  dueDate: string | null
  clientChannelId: string | null
  teamChannelId: string | null
  openTasks?: number
  createdAt: number
  updatedAt: number
}

export type TaskStatus = 'todo' | 'doing' | 'review' | 'done'
export type Priority = 'low' | 'normal' | 'high' | 'urgent'
export interface Task {
  id: string
  projectId: string
  projectName?: string
  title: string
  description: string
  status: TaskStatus
  priority: Priority
  assigneeId: string | null
  assigneeName: string | null
  dueDate: string | null
  sort: number
  comments: number
  createdAt: number
  completedAt: number | null
}

export interface ScopeItem {
  id: string
  title: string
  detail: string
  area: 'page' | 'feature' | 'design' | 'content' | 'other'
  status: 'requested' | 'agreed' | 'in_progress' | 'done' | 'declined'
  requestedBy: string | null
  requestedByName: string | null
  createdAt: number
}

export interface Milestone {
  id: string
  title: string
  dueDate: string | null
  status: 'upcoming' | 'current' | 'done'
  sort: number
}

export interface Approval {
  id: string
  title: string
  detail: string
  link: string | null
  status: 'pending' | 'approved' | 'changes'
  response: string | null
  requestedByName: string | null
  respondedByName: string | null
  createdAt: number
  respondedAt: number | null
}

export interface ProjectLink {
  id: string
  title: string
  url: string
  kind: 'design' | 'document' | 'asset' | 'preview' | 'other'
  visibility: 'team' | 'client'
  addedBy: string | null
  addedByName: string | null
  createdAt: number
}

export interface VaultItem {
  id: string
  label: string
  url: string | null
  username: string | null
  visibility: 'team' | 'client'
  hasSecret: boolean
  hasNotes: boolean
  createdBy: string | null
  createdByName: string | null
  updatedAt: number
}

export interface Quote {
  id: string
  title: string
  items: { label: string; qty: number; amount: number }[]
  total: number
  currency: string
  status: 'draft' | 'sent' | 'accepted' | 'paid' | 'void'
  dueDate: string | null
  note: string
  createdAt: number
  updatedAt: number
}

export interface Activity {
  id: number
  kind: string
  text: string
  visibility: 'team' | 'client'
  actorName: string | null
  createdAt: number
  projectId?: string
  projectName?: string
}

export interface ProjectBundle {
  project: Project
  viewer: { staff: boolean; canManage: boolean }
  members: Person[]
  scope: ScopeItem[]
  milestones: Milestone[]
  approvals: Approval[]
  links: ProjectLink[]
  vault: VaultItem[]
  vaultReady: boolean
  quotes: Quote[]
  activity: Activity[]
  template: Template | null
  review: Review | null
  tasks: Task[]
}

export type ChatKind =
  'direct' | 'group' | 'project_client' | 'project_team' | 'inquiry' | 'support'
export interface ChatSummary {
  id: string
  kind: ChatKind
  title: string
  projectId: string | null
  inquiryId: string | null
  ownerId: string | null
  members: Person[]
  lastMessageAt: number
  lastBody: string | null
  lastKind: 'text' | 'system' | null
  lastSender: string | null
  unread: number
}

export interface Message {
  id: number
  kind: 'text' | 'system'
  senderId: string | null
  senderName: string | null
  senderTone: number
  senderAvatarAt?: number | null
  senderRole: Role | null
  body: string
  replyTo: { id: number; body: string; name: string | null; deleted: boolean } | null
  reactions: { emoji: string; count: number; mine: boolean; userIds: string[] }[]
  editedAt: number | null
  deleted: boolean
  createdAt: number
  rev: number
  pending?: boolean
  failed?: boolean
  clientKey?: string
}

export interface Notification {
  id: number
  kind: string
  title: string
  body: string | null
  link: string | null
  read: boolean
  createdAt: number
}

export interface Note {
  id: string
  body: string
  pinned: boolean
  authorId: string | null
  authorName: string | null
  createdAt: number
}
