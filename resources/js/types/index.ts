export interface User {
    id: number;
    name: string;
    email: string;
    email_verified_at: string | null;
    is_admin: boolean;
    created_at: string;
    updated_at: string;
}

export interface GeneratedEmail {
    id: number;
    user_id: number;
    email_address: string;
    local_part: string;
    is_active: boolean;
    expires_at: string | null;
    created_at: string;
    updated_at: string;
    received_emails_count?: number;
    unread_count?: number;
}

export interface ReceivedEmail {
    id: number;
    generated_email_id: number;
    message_id: string | null;
    from_address: string;
    from_name: string | null;
    subject: string | null;
    body_html: string | null;
    body_text: string | null;
    received_at: string;
    is_read: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface Paginator<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    next_page_url: string | null;
    prev_page_url: string | null;
}

export interface SharedProps {
    name?: string;
    status?: string | null;
    auth?: {
        user: User | null;
    };
    [key: string]: unknown;
}
