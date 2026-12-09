
export interface UserResponse {
    user: {
        preferred_username: string;
        email: string;
    }
}

export interface ApiRequestOptions extends RequestInit {
    headers?: HeadersInit;
}
