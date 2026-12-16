export type Screen = 'chats' | 'status' | 'calls' | 'channels' | 'groups' | 'market' | 'social' | 'watch' | 'settings' | 'admin';

/** ---- Social network (one post, many platforms) ---- */
export type SocialPlatformId = 'x' | 'facebook' | 'instagram' | 'tiktok' | 'linkedin' | 'youtube' | 'whatsapp';

export type SocialPostStatus = 'draft' | 'scheduled' | 'publishing' | 'published' | 'partial' | 'failed';

export type SocialMediaType = 'text' | 'image' | 'video';

/** Output shape the video is rendered in when cross-posting. */
export type SocialVideoFormat = '9:16' | '16:9' | '1:1' | '4:5';

/** One platform inside a post: whether it is switched on, its own caption and last publish result. */
export interface SocialPlatformTarget {
  platformId: SocialPlatformId;
  enabled: boolean;
  /** Per-platform caption override; falls back to the shared post text when empty. */
  caption: string;
  status: SocialPostStatus;
  error?: string | null;
}

export interface SocialPost {
  id: string;
  /** The shared message sent to every enabled platform. */
  text: string;
  mediaType: SocialMediaType;
  mediaName: string | null;
  mediaUrl: string | null;
  /** Render format for video posts (9:16 vertical, 16:9 landscape, ...). */
  videoFormat: SocialVideoFormat;
  targets: SocialPlatformTarget[];
  /** ISO timestamp for planned posts; null means "publish immediately". */
  scheduledAt: string | null;
  status: SocialPostStatus;
  /** Automatically retry platforms that fail. */
  autoRetry: boolean;
  createdAt: string;
}

export interface Chat {
  id: string;
  name: string;
  avatar: string;
  lastMessage: string;
  time: string;
  unread: number;
  online: boolean;
  pinned?: boolean;
  muted?: boolean;
  isGroup?: boolean;
  members?: number;
  typing?: boolean;
  /** real-backend fields (id === conversation id) */
  otherUserId?: string;
  otherPublicKey?: JsonWebKey | null;
  /** true for the 24/7 support chat, which the server answers so it stays unencrypted */
  otherIsSupport?: boolean;
  phone?: string;
}

export interface Message {
  id: string;
  text: string;
  time: string;
  sent: boolean;
  status: 'sent' | 'delivered' | 'read';
  type?: 'text' | 'image' | 'voice' | 'video' | 'file' | 'call';
  audioDuration?: string;
  audioBars?: number[];
  /** real-backend fields */
  mediaUrl?: string | null;
  createdAt?: string;
  /** present only when type === 'call' */
  call?: { callType: 'voice' | 'video'; direction: 'incoming' | 'outgoing' | 'missed'; duration?: string };
  /** voice-note translation (only meaningful when type === 'voice') */
  translationStatus?: 'none' | 'pending' | 'ready' | 'failed';
}

export interface UserProfile {
  name: string;
  bio: string;
  phone: string;
  avatar: string;
}

export interface DbProfile {
  id: string;
  phone: string | null;
  phone_verified: boolean;
  email: string | null;
  email_verified: boolean;
  is_admin?: boolean;
  name: string;
  bio: string;
  avatar_url: string | null;
  public_key?: JsonWebKey | null;
  last_seen: string;
}

export interface SettingsPreferences {
  privacy: {
    read_receipts: boolean;
    last_seen: 'Everyone' | 'Contacts' | 'Nobody';
    disappearing_timer: 'Off' | '24h' | '7d' | '90d';
  };
  security: {
    two_factor_auth: boolean;
    biometrics_lock: boolean;
  };
  notifications: {
    sound: 'Pulse Chime' | 'Aurora' | 'Celestial Bell';
    vibrate: boolean;
    preview: boolean;
  };
  appearance: {
    wallpaper: 'default' | 'light' | 'plain';
  };
  translation: {
    mode: 'off' | 'on';
    language: string;
  };
}

export interface SettingsContact {
  conversation_id: string;
  other_id: string;
  other_name: string;
  other_phone: string | null;
  other_avatar: string | null;
  last_message_at: string;
  last_message_preview: string;
}

export interface StarredMessageItem {
  starred_at: string;
  message: DbMessage;
}

export interface StorageUsage {
  total_bytes: number;
  total_files: number;
  by_type: Record<'photos' | 'videos' | 'audio' | 'files', { bytes: number; files: number }>;
}

export interface DbMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  type: 'text' | 'image' | 'video' | 'voice' | 'file';
  body: string;
  encrypted?: boolean;
  media_url: string | null;
  media_key?: string | null;
  duration_secs: number | null;
  created_at: string;
  /** present only when type === 'voice' */
  translation_status?: 'none' | 'pending' | 'ready' | 'failed';
}

export interface StatusItem {
  id: string;
  type: 'text' | 'image';
  body: string;
  mediaUrl: string | null;
  bg: string;
  createdAt: string;
  viewed: boolean;
  viewCount?: number;
  anonymous: boolean;
  postedBy: string | null; // null when anonymous and it isn't you
}

export interface StatusGroup {
  userId: string;
  name: string;
  avatar: string;
  phone: string | null;
  isMine: boolean;
  items: StatusItem[];
  allViewed: boolean;
}

export interface GroupStatusGroup {
  groupId: string;
  name: string;
  avatar: string;
  items: StatusItem[];
  allViewed: boolean;
}

export interface ChannelStatusGroup {
  channelId: string;
  name: string;
  avatar: string;
  items: StatusItem[];
  allViewed: boolean;
}

export interface Call {
  id: string;
  otherUserId: string;
  name: string;
  avatar: string;
  time: string;
  type: 'voice' | 'video';
  direction: 'incoming' | 'outgoing' | 'missed';
  duration?: string;
  /** raw ISO timestamp, used to place the call in the chat timeline */
  createdAt: string;
}

export interface Channel {
  id: string;
  gistRoomId: string | null;
  name: string;
  avatar: string;
  description: string;
  subscribers: number;
  lastMessage: string;
  time: string;
  isSubscribed: boolean;
  isOwner: boolean;
}

export interface ChannelPost {
  id: string;
  channel_id: string;
  type: 'text' | 'image';
  body: string;
  media_url: string | null;
  created_at: string;
}

export interface AnonymousVote {
  started_by: string;
  started_at: string;
  yes: number;
  no: number;
  total_members: number;
  closes_at: string;
  my_vote: 'yes' | 'no' | null;
  open: boolean;
}

export interface Group {
  id: string;
  name: string;
  avatar_url: string | null;
  owner_id: string;
  is_owner: boolean;
  is_admin: boolean;
  member_count: number;
  is_gist_room: boolean;
  channel_id: string | null;
  last_message_at: string;
  last_message_preview: string;
  anonymous: {
    active: boolean;
    expires_at: string | null;
    vote: AnonymousVote | null;
  };
}

export interface GroupMessage extends DbMessage {
  anonymous: boolean;
}

export interface WatchSession {
  platform: 'tiktok' | 'youtube';
  videoId: string;
  url: string;
  queuedBy: string;
  playing: boolean;
  positionSecs: number;
  updatedAt: string;
}

export interface Listing {
  id: string;
  conversationId: string;
  sellerId: string;
  title: string;
  description: string;
  price: string;
  /** Machine-readable price in minor units (e.g. cents). Null when the seller hasn't set one. */
  priceCents: number | null;
  /** ISO-4217 code the listing is priced in (e.g. "USD"); always present, defaults server-side. */
  currency: string;
  photoUrl: string | null;
  createdAt: string;
}

export type OrderStatus = 'pending' | 'paid' | 'released' | 'canceled' | 'failed';

export interface Order {
  id: string;
  listingId: string;
  listingTitle: string | null;
  buyerId: string;
  sellerId: string;
  amountCents: number;
  currency: string;
  status: OrderStatus;
  /** Server-generated gateway reference; also the analytics transaction id. */
  reference: string;
  checkoutUrl: string | null;
  note: string;
  createdAt: string;
  paidAt: string | null;
  releasedAt: string | null;
  /** Escrow settlement bookkeeping — `status` is 'none' until the buyer confirms receipt. */
  payout: { status: string; note: string | null };
}

export interface AdminOverviewStats {
  totalUsers: number;
  totalConversations: number;
  totalMessages: number;
  totalChannels: number;
  totalChannelPosts: number;
  totalCalls: number;
  totalListings: number;
  totalDeviceTokens: number;
  reportedMessagesCount: number;
}

export type AdminRole = 'super_admin' | 'moderator' | 'support_agent' | 'member';

export interface AdminUserItem {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  avatar_url: string | null;
  bio: string;
  last_seen: string;
  is_suspended: boolean;
  is_banned?: boolean;
  ban_reason?: string | null;
  role?: AdminRole;
  is_admin: boolean;
  created_at: string;
}

export interface AdminChannelItem {
  id: string;
  name: string;
  description: string;
  avatar_url: string | null;
  owner_id: string | null;
  owner_name: string;
  owner_phone: string | null;
  subscribers: number;
  posts_count: number;
  has_gist_room: boolean;
  created_at: string;
}

export interface AdminReportItem {
  message_id: string;
  conversation_id: string;
  sender_id: string | null;
  sender_name: string;
  sender_phone: string | null;
  type: string;
  body: string;
  media_url: string | null;
  created_at: string;
  reports: Array<{
    reporter_name: string;
    reporter_phone: string | null;
    reason: string;
    reported_at: string;
  }>;
}

export interface AdminOverviewResponse {
  ok: boolean;
  stats: AdminOverviewStats;
  recentUsers: AdminUserItem[];
  recentChannels: Array<{
    id: string;
    name: string;
    description: string;
    avatar_url: string | null;
    owner_name: string;
    owner_phone: string | null;
    created_at: string;
  }>;
  server: {
    uptimeSeconds: number;
    nodeVersion: string;
    platform: string;
    memoryMb: number;
    heapUsedMb: number;
  };
}

export interface DemographicUser {
  id: string;
  name: string;
  phone: string;
  avatar_url?: string | null;
  role?: string;
  is_suspended?: boolean;
  is_banned?: boolean;
  last_seen?: string;
  created_at?: string;
}

export interface AdminDemographicItem {
  region: string;
  count: number;
  dial?: string;
  iso?: string;
  flag?: string;
  users?: DemographicUser[];
}

export interface AdminAnalytics {
  activeUsers24h: number;
  activeUsers7d: number;
  totalUsers: number;
  totalMessages: number;
  totalCalls: number;
  retentionRate: number;
  hourlyActivity: Array<{ hour: number; label: string; messages: number }>;
  dailyActivity: Array<{ date: string; count: number }>;
  platforms: Array<{ platform: string; count: number }>;
  demographics: AdminDemographicItem[];
}

export interface AdminSystemSettings {
  fileSharingLimitMb: number;
  voiceInputEnabled: boolean;
  callsEnabled: boolean;
  systemWelcomeMessage: string;
  maintenanceMode: boolean;
  maintenanceNotice: string;
  bannedWords: string[];
  notificationRules: {
    quietHoursStart: string;
    quietHoursEnd: string;
    allowCriticalAlerts: boolean;
  };
  updatedAt?: string;
}

export interface AdminBranding {
  appName: string;
  tagline: string;
  logoUrl: string;
  splashUrl: string;
}

export interface AdminUserActivity {
  userId: string;
  name: string;
  phone: string | null;
  email: string | null;
  role: AdminRole;
  isSuspended: boolean;
  isBanned: boolean;
  banReason: string | null;
  messagesCount: number;
  convsCount: number;
  channelsCount: number;
  reportsAgainst: number;
  lastSeen: string;
  registeredAt: string;
}

export interface AdminStaffNote {
  id: string;
  userId: string;
  author: string;
  date: string;
  text: string;
  createdAt?: string;
}
