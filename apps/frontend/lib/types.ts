export type TaskStatus = 'PENDING' | 'ONGOING' | 'SUBMITTED' | 'COMPLETE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type BoardRole = 'OWNER' | 'ADMIN' | 'MEMBER';
export type SystemRole = 'ADMIN' | 'MEMBER';

export interface Profile {
  displayName?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  timezone?: string | null;
}

export interface UserLite {
  id: string;
  username?: string | null;
  email?: string | null;
  profile?: Profile | null;
}

export interface CurrentUser extends UserLite {
  role: SystemRole;
  emailVerified?: boolean;
}

export interface Member {
  id: string;
  role: BoardRole;
  joinedAt?: string;
  user: UserLite;
}

export interface BoardListItem {
  id: string;
  name: string;
  description?: string | null;
  color?: string | null;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  _count?: { tasks: number; members: number };
  members?: Member[];
}

export interface Task {
  id: string;
  boardId: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  position: number;
  reporterId: string;
  assigneeId?: string | null;
  dueDate?: string | null;
  labels: string[];
  createdAt: string;
  updatedAt: string;
  assignee?: UserLite | null;
  reporter?: UserLite | null;
  _count?: { comments: number; attachments: number };
}

export interface Board extends BoardListItem {
  members: Member[];
  tasks: Task[];
}

export interface CommentReaction {
  id: string;
  emoji: string;
  userId: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  taskId: string;
  authorId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  author: UserLite;
  reactions?: CommentReaction[];
}

export type NotificationType =
  | 'TASK_ASSIGNED'
  | 'TASK_COMPLETED'
  | 'TASK_MOVED'
  | 'COMMENT_ADDED'
  | 'MENTIONED'
  | 'BOARD_INVITE';

export interface Notification {
  id: string;
  type: NotificationType;
  recipientId: string;
  actorId?: string | null;
  taskId?: string | null;
  boardId?: string | null;
  message: string;
  read: boolean;
  createdAt: string;
  actor?: UserLite | null;
}

export type ActivityType =
  | 'TASK_CREATED'
  | 'TASK_UPDATED'
  | 'TASK_MOVED'
  | 'TASK_ASSIGNED'
  | 'TASK_DELETED'
  | 'COMMENT_ADDED'
  | 'COMMENT_DELETED'
  | 'MEMBER_ADDED'
  | 'MEMBER_REMOVED'
  | 'BOARD_CREATED'
  | 'BOARD_UPDATED';

export interface ActivityLog {
  id: string;
  type: ActivityType;
  boardId?: string | null;
  taskId?: string | null;
  actorId: string;
  metadata?: Record<string, any> | null;
  createdAt: string;
  actor: UserLite;
  task?: { id: string; title: string } | null;
}

export interface Attachment {
  id: string;
  taskId: string;
  uploaderId: string;
  filename: string;
  url: string;
  mimeType?: string | null;
  size?: number | null;
  createdAt: string;
  uploader: UserLite;
}

export interface DayBucket {
  date: string;
  count: number;
}

export interface MyStats {
  assigned: Record<TaskStatus, number>;
  totals: { assigned: number; reported: number; boards: number };
  dueSoon: Array<Task & { board: { id: string; name: string; color?: string | null } }>;
  completionTrend: DayBucket[];
}

export interface BoardStats {
  total: number;
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<TaskPriority, number>;
  completionTrend: DayBucket[];
}

export interface AdminStats {
  users: number;
  boards: number;
  tasks: number;
  comments: number;
  attachments: number;
  notifications: number;
}

export interface AdminUser {
  id: string;
  email: string;
  username: string | null;
  role: SystemRole;
  emailVerified: boolean;
  createdAt: string;
  profile?: { displayName: string | null; avatarUrl: string | null } | null;
  _count: { boardMemberships: number; assignedTasks: number };
}

export interface AdminBoard {
  id: string;
  name: string;
  description?: string | null;
  color?: string | null;
  createdAt: string;
  owner: { id: string; email: string; username: string | null };
  _count: { tasks: number; members: number };
}
