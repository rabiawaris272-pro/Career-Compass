export type PageRoute =
  | 'careers'
  | 'skills'
  | 'results'
  | 'payment'
  | 'blog'
  | 'about'
  | 'contact';

export type CareerCategory = 'tech' | 'non-tech';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type UserRole = 'student' | 'admin';

export interface FreeResourceItem {
  title: string;
  provider: string;
  url: string;
  format: string;
}

export interface VideoLectureItem {
  title: string;
  channel: string;
  duration: string;
  youtubeId: string;
  url: string;
  summary: string;
}

export interface CareerSkill {
  skillName: string;
  level: SkillLevel;
  description: string;
  resourceUrl: string;
  resourceTitle: string;
  videoLecture: VideoLectureItem;
  position?: number;
}

export interface CareerField {
  id: string;
  name: string;
  category: CareerCategory;
  isPremium: boolean;
  description: string;
  salaryRange: string;
  skills: CareerSkill[];
  freeResources: FreeResourceItem[];
  videoLectures: VideoLectureItem[];
}

export interface PremiumTrackInfo {
  name: string;
  tagline: string;
  outcomes: string[];
  salary: string;
  priceUsd: number;
  pricePkr: number;
}

export interface UserProfile {
  fullName: string;
  degree: string;
  semester: string;
  role: UserRole;
}

export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export interface PaymentSubmission {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  careerTrack: string;
  paymentMethod: 'Bank Transfer' | 'JazzCash / EasyPaisa' | 'UPI / Wallet' | 'Card Transfer';
  transactionId: string;
  amountPaid: string;
  notes: string;
  screenshotPath: string;
  screenshotName: string;
  screenshotSignedUrl?: string;
  submittedAt: string;
  status: PaymentStatus;
}

export interface BlogArticle {
  id: string;
  title: string;
  category: 'Tech Careers' | 'Design & Marketing' | 'Interview Prep' | 'Skill Strategy';
  author: string;
  authorRole: string;
  publishedAt: string;
  readTime: string;
  excerpt: string;
  imageUrl?: string;
  imageAlt?: string;
  relatedCareerId: string;
  sections: {
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }[];
}
