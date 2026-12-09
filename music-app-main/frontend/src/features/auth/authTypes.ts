export type Role = 'user' | 'musician' | 'admin';

export interface Account {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: Role;
  status?: 'active' | 'suspended';
  createdAt?: string;
}

export interface Session {
  token: string;
  user: Account;
}
