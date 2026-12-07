export function validateForm(
    firstName: string,
    lastName: string,
    email: string,
    password: string,
    repeatPassword: string
) {
    return {
        firstName: [
            !firstName || /^[a-zA-Z]+$/.test(firstName)
                ? ''
                : 'First name should contain only letters',
        ],

        lastName: [
            !lastName || /^[a-zA-Z]+$/.test(lastName)
                ? ''
                : 'Last name should contain only letters',
        ],

        email: [
            !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
                ? ''
                : 'Enter a valid email address',
        ],

        password: [
            password && password.length < 5
                ? 'Password must contain at least 5 characters'
                : '',
            password && !/[A-Z]/.test(password)
                ? 'Password must contain at least one capital letter'
                : '',
            password && !/[0-9]/.test(password)
                ? 'Password must contain at least one number'
                : ''
        ],

        repeatPassword: [
            !repeatPassword
                ? ''
                : repeatPassword !== password
                    ? 'Passwords do not match'
                    : ''
        ]
    };
}


export function validateNewPassword(
    password: string,
    repeatPassword: string
) {
    return {
        password: [
            password && password.length < 5
                ? 'Password must contain at least 5 characters'
                : '',
            password && !/[A-Z]/.test(password)
                ? 'Password must contain at least one capital letter'
                : '',
            password && !/[0-9]/.test(password)
                ? 'Password must contain at least one number'
                : ''
        ],

        repeatPassword: [
            !repeatPassword
                ? ''
                : repeatPassword !== password
                    ? 'Passwords do not match'
                    : ''
        ]
    };
}