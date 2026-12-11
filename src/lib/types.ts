export type User = {
  id: number;
  name: string;
  phone?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  dealerStatus: 'none' | 'client' | 'vip';
  role?: 'user' | 'dealer' | 'admin';
};

export type Car = {
  id: number;
  ownerId: number;
  vin?: string | null;
  make: string;
  model: string;
  year: number;
  generation?: string | null;
  engine?: string | null;
  photoUrl?: string | null;
  status: 'current' | 'former';
  mileage: number;
  lastServiceAt?: string | null;
  drafts?: number;
  draftPosts?: { id: number; title: string; orderNumber?: string | null; mileage?: number | null; visitDate?: string | null }[];
  owner?: User | null;
  postsCount?: number;
  likes?: number;
  comments?: number;
  subs?: number;
  rating?: number;
  lastPostAt?: string | null;
  subscribed?: boolean;
  rank?: number;
};

export type WorkItem = { name: string; cost?: number };

export type Post = {
  id: number;
  carId?: number | null;
  authorId: number;
  author: User;
  car?: Car | null;
  isPromo?: boolean;
  status: 'draft_1c' | 'published';
  category: 'service' | 'tuning' | 'purchases' | 'other';
  title: string;
  text: string;
  photos: string[];
  tags: string[];
  mileage?: number | null;
  hideCosts: boolean;
  works: WorkItem[];
  parts: WorkItem[];
  totalCost?: number | null;
  orderNumber?: string | null;
  visitDate?: string | null;
  views: number;
  likes: number;
  liked?: boolean;
  commentsCount?: number;
  carSubs?: number;
  carSubscribed?: boolean;
  publishedAt?: string | null;
  createdAt: string;
};

export type Comment = {
  id: number;
  postId: number;
  authorId: number;
  author: Pick<User, 'id' | 'name' | 'avatarUrl' | 'dealerStatus'>;
  parentId?: number | null;
  text: string;
  createdAt: string;
};

export type Feed = 'all' | 'service' | 'tuning' | 'purchases' | 'subscriptions';
