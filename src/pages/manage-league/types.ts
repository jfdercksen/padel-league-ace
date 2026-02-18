// Helper functions for date formatting
export const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-GB'); // dd/mm/yyyy format for display
};

// Format date for input fields (yyyy-MM-dd)
export const formatDateForInput = (dateString: string) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toISOString().split('T')[0]; // yyyy-MM-dd format for input fields
};

// Shared interfaces
export interface League {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: string;
  registration_deadline?: string;
  max_teams_per_division?: number;
  match_format?: string;
  entry_fee?: number;
  currency?: string;
  is_approved?: boolean;
}

export interface Team {
  id: string;
  name: string;
  player1: {
    id: string;
    full_name: string;
    email?: string;
  };
  player2?: {
    id: string;
    full_name: string;
    email?: string;
  };
  division?: {
    id: string;
    name: string;
  };
  registrations?: {
    id: string;
    status: string;
    team_id: string;
    division_id: string;
  }[];
}

export interface Division {
  id: string;
  name: string;
  level: number;
}

export interface Profile {
  id: string;
  full_name: string;
  email?: string;
}