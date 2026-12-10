import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_ID,
        pass: process.env.EMAIL_PASSWORD
    }
});

function sendVerificationEmail(email: string, hashedToken: string){
    
    const mailOptions = {
            from: process.env.EMAIL_ID,
            to: `${email}`,
            subject: 'Boober - Verify your email',
            html: `
                <h2>Verify your Booker account</h2>
                <p>Thank you for registering with Booker!</p>
                <p>Please click the link below to verify your email address:</p>
                <a href="http://localhost:5173/verify-email/${hashedToken}">Verify my email address</a>
                <p>You will be redirected to a page confirming your email verification.</p>
                <p>This link is valid for 15 minutes. After it expires, you must request a new verification email.</p>
                <p>If you did not create a Booker account, you can safely ignore this email.</p>
            `
    };

    transporter.sendMail(mailOptions, function(error, info){
        if (error) {
            console.log(error);
        } else {
            console.log('Email sent: ' + info.response);
        }
    });
}

async function sendResetPasswordEmail(email: string, token: string) {
    const resetLink = `http://localhost:5173/resetPassword/${token}`;

    await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: 'Reset your Booker password',
        html: `
            <h2>Password reset request</h2>
            <p>You requested to reset your Booker password.</p>
            <p>Click the link below to choose a new password:</p>
            <a href="${resetLink}">Reset password</a>
            <p>This link expires in 15 minutes.</p>
            <p>If you did not request this, you can ignore this email.</p>
        `
    });
}


async function sendAppointmentConfirmationEmail(
    email: string,
    customerName: string,
    businessName: string,
    serviceName: string,
    employeeName: string,
    date: string,
    startTime: string,
    endTime: string,
    price: number
) {
    await transporter.sendMail({
        from: process.env.EMAIL_ID,
        to: email,
        subject: 'Booker - Appointment confirmation',
        html: `
            <h2>Your appointment is confirmed!</h2>
            <p>Hello ${customerName},</p>
            <p>Your appointment has been successfully booked.</p>

            <h3>Appointment details</h3>
            <p><strong>Business:</strong> ${businessName}</p>
            <p><strong>Service:</strong> ${serviceName}</p>
            <p><strong>Employee:</strong> ${employeeName}</p>
            <p><strong>Date:</strong> ${date}</p>
            <p><strong>Time:</strong> ${startTime} - ${endTime}</p>
            <p><strong>Price:</strong> ${price}</p>

            <p>Thank you for booking with Booker!</p>
        `
    });
}


export default {sendVerificationEmail, sendResetPasswordEmail, sendAppointmentConfirmationEmail}