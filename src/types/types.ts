
declare global {
    namespace Express {
        interface User {
            id: string;
            email: string;
            first_name: string;
            second_name: string;
            profile_image: string;
        }
    }
}

export type LoginInfo = {
    message: string;
    code?: string;
};

export type UserData = {
    user: {
        id: string;
        email: string;
        first_name: string;
        second_name: string;
        profile_image: string;
    };
};

export type BusinessService = {
    id: string;
    name: string;
    duration_minutes: number;
    price: number;
};

export type Employee = {
    id: string;
    name: string;
    email: string;
    services: BusinessService[];
};

export type EmployeeWorkingDay = {
    dayOfWeek: number;
    label: string;
    enabled: boolean;
    startTime: string;
    endTime: string;
};

export type CreateEmployee = {
    name: string;
    email: string;
    serviceIndexes: number[];
    workingHours: EmployeeWorkingDay[];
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

export interface Business {
    id: string;
    name: string;
    address: string;
    city: string;
    logo_url: string | null;
    businessWorkingHours: {
        dayOfWeek: number;
        isOpen: boolean;
        openTime: string | null;
        closeTime: string | null;
    }[];
}

export type DashboardData = {
    todays_appointments: number;
    upcoming_appointments: number;
    total_clients: number;
    appointments: Appointment[];
    recent_clients: Client[];
    business_name: string;
    logo_url: string | null;
};

export type BusinessDetailsData = {
    business: Business;
    services: BusinessService[];
    employees: BusinessEmployee[];
};

export type BusinessEmployee = {
    id: string;
    name: string;
};

export type AvailabilitySlot = {
    start_time: string;
    staff_id: string;
    employee_name: string;
};

export type EmployeeSchedule = {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
};

export type EditEmployeeData = Employee & {
    workingHours: EmployeeSchedule[];
};

export type EditEmployeeResponse = {
    employee: EditEmployeeData;
    availableServices: BusinessService[];
};

export {};
