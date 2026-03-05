export interface LoginFormValues {
  email: string;
  password: string;
}

export interface CreateClubFormValues {
  name: string;
  city: string;
  country: string;
  timezone: string;
  totalCourts: number;
}

export interface AddWalkInFormValues {
  playerId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

export interface ImportPreviewRow {
  [key: string]: string;
}
