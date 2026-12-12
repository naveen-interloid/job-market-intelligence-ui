
export interface UserResponse {
  user: {
    preferred_username: string;
    email: string;
    role?: string;
    roles?: string[];
  };
}

export interface ApiRequestOptions extends RequestInit {
  headers?: HeadersInit;
}
