declare global {
    namespace Express {
        interface User {
            id: string;
            email: string;
            first_name: string;
            second_name: string;
            profile_image: string
        }
    }
}

export type LoginInfo= {
    message: string;
    code?: string;
}

export type UserData = {
    user: {
        id: string;
        email: string;
        first_name: string;
        second_name: string;
        profile_image: string
    }
}

export type Employee = {
    name: string;
    email: string;
};

export type Service = {
    name: string;
    duration: number;
    price: number;
};

export type Appointment = {
    id: string;
    client_name: string;
    client_email: string;
    service_name: string;
    employee_name: string;
    start_time: string;
    status: string;
};

export type Client = {
    id: string;
    name: string;
    email: string;
    last_appointment: string;
};

export type DashboardData = {
    todays_appointments: number;
    upcoming_appointments: number;
    total_clients: number;
    appointments: Appointment[];
    recent_clients: Client[];
};

export {};