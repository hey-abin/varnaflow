export interface Project {
  id: string;
  name: string;
  ownerId: string;
  canvasData: string;
  thumbnail: string;
  createdAt: string;
  updatedAt: string;
  collaborators: string[];
}

export interface Font {
  id: string;
  family: string;
  url: string;
  format: 'ttf' | 'otf' | 'woff' | 'woff2';
  uploadedBy: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  role: 'admin' | 'user';
}

export type ElementType = 'text' | 'image' | 'rect' | 'circle' | 'path';
