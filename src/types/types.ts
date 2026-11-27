declare global {
    namespace Express {
        interface User {
            id: string;
            email: string;
            first_name: string;
            second_name: string;
        }
    }
}

export {};