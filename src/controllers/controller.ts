import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import query from '../database/queries.ts'
import passport from '../server/passport.ts';
import mailer from './mailer.ts'
import generateToken from './generateToken.ts'
import {cloudinary} from './cloudinary.ts'
import crypto from 'crypto';

async function createUser(req: Request, res: Response){
    try {
        const {name,secondName, email, password}=req.body;
        const hashedPassword=await bcrypt.hash(password, 12);

        const {hashedToken, expires}: {hashedToken: string, expires: string}=generateToken();

        await query.createUser(email, hashedPassword, name, secondName, hashedToken, expires);

        mailer.sendVerificationEmail(email, hashedToken);
        
        return res.status(201).json({
            message: 'User created successfully'
        });
        
    } catch (error: any) {
        console.error('Error creating user: ', error); {
        return res.status(error.code === '23505' ? 409 : 500).json({
            message: `This email address already exist!`
        })
    }
        
    }
}

function loginUser(req: Request, res: Response, next: Function) {
    passport.authenticate('local', (error: any, user: any, info: any) => {
        if (error) {
            return next(error);
        }

        if (!user) {
            return res.status(401).json({
                message: info?.message || 'Invalid email or password',
                code: info?.code
            });
        }

        req.logIn(user, (error) => {
            if (error) {
                return next(error);
            }

            return res.status(200).json({
                message: 'Login successful',
                user: {
                    id: user.id,
                    email: user.email,
                    firstName: user.first_name,
                    secondName: user.second_name
                }
            });
        });

    })(req, res, next);
}

async function checkIfLogged(req: Request, res: Response){    
    if (req.user) {        
        return res.status(200).json({
            userId: req.user
        });
    }

    return res.status(401).json({
        message: 'Not logged in'
    });
}

async function logoutUser(req: Request, res: Response){
    req.logout((error) => {
        if (error) {
            return res.status(500).json({
                message: 'Logout failed'
            });
        }

        return res.status(200).json({
            message: 'Logged out successfully'
        });
    });
}

async function verifyEmail(req: Request<{hashedToken: string}>, res: Response){
    try {
        const {hashedToken}=req.params;

        const result=await query.verifyEmail(hashedToken);

        if (result.rowCount === 0) {
            return res.status(400).json({
                message: 'Invalid or expired verification link.'
            });
        }

        return res.status(200).json({
            message: 'Email successfully verified!'
        });
        
    } catch (error) {
        console.error(error); {
            return res.status(500).json({
                message: `Internal server error`
            })
        }
    }
}

async function getUserData(req: Request, res: Response){
    try {
        if (!req.isAuthenticated()) {
            return res.status(401).json({
                message: 'Not logged in'
            });
        }
        const result=await query.getUserData(req.user.id, 'id');

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        return res.status(200).json({
            user: result.rows[0]
        });
        
    } catch (error) {
        console.error(error); {
            return res.status(500).json({
                message: `Internal server error`
            })
        }
    }
}

async function uploadFile(req: Request, res: Response){
    try {
    if (!req.isAuthenticated()) {
        return res.status(401).json({
            message: 'Not logged in'
        });
    }
    const file=req.file;
    const base64 = `data:${file!.mimetype};base64,${file!.buffer.toString('base64')}`;
    const result=await cloudinary.uploader.upload(base64,{
      folder: 'booker'
    });
    await query.uploadFile(result.secure_url, req.user.id);
    return res.status(200).json({message: 'Files uploaded'});

  } catch (error) {
    console.log(error);
    
      return res.status(400).json({message: error})
  }
}

async function updateUserNames(req: Request, res: Response) {
    try {
        if (!req.isAuthenticated() || !req.user) {
            return res.status(401).json({
                message: 'You must be logged in.'
            });
        }

        const { first_name, second_name } = req.body;

        if (!first_name?.trim() || !second_name?.trim()) {
            return res.status(400).json({
                message: 'Both names are required.'
            });
        }

        const result = await query.updateUserNames(first_name, second_name, req.user.id);

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: 'User not found.'
            });
        }

        return res.status(200).json({
            message: 'Names updated successfully.',
            user: result.rows[0]
        });

    } catch (error) {
        console.error('Error updating user names:', error);

        return res.status(500).json({
            message: 'Something went wrong.'
        });
    }
}

async function resetPassword(req: Request, res: Response){
    try {
        if (!req.isAuthenticated() || !req.user) {
            return res.status(401).json({
                message: 'You must be logged in.'
            });
        }

        const { currentPassword, password } = req.body;

        if (!currentPassword || !password) {
            return res.status(400).json({
                message: 'Please fill in all fields.'
            });
        }

        const result = await query.getHashedPassword(req.user.id);

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: 'User not found.'
            });
        }

        const passwordHash = result.rows[0].password_hash;

        const isCorrect = await bcrypt.compare(
            currentPassword,
            passwordHash
        );

        if (!isCorrect) {
            return res.status(400).json({
                message: 'Current password is incorrect.'
            });
        }
        if (await bcrypt.compare(password, passwordHash)) {
            return res.status(400).json({
                message: 'New password must be different from your current password.'
            });
        }

        const newPasswordHash = await bcrypt.hash(password, 10);

        await query.updateNewPassword(newPasswordHash, req.user.id);

        return res.status(200).json({
            message: 'Password changed successfully.'
        });

    } catch (error) {
        console.error('Error resetting password:', error);

        return res.status(500).json({
            message: 'Something went wrong.'
        });
    }
}

async function forgotPassword(req: Request, res: Response) {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: 'Please enter your email address.'
            });
        }

        const token = crypto.randomBytes(32).toString('hex');

        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

        const expires = new Date(Date.now() + 15 * 60 * 1000).toISOString();

        const result = await query.forgotPassword(hashedToken, expires, email);
        
        if ((result.rowCount ?? 0) > 0) {
            await mailer.sendResetPasswordEmail(email, token);
        }

        return res.status(200).json({
            message: 'If an account exists with this email address, a password reset link has been sent.'
        });

    } catch (error) {
        console.error('Error requesting password reset:', error);

        return res.status(500).json({
            message: 'Something went wrong. Please try again later.'
        });
    }
}


async function verifyResetToken(req: Request, res: Response) {
    try {
        const { token } = req.body;

        if (!token) {
            return res.status(400).json({
                message: 'Invalid or expired reset link.'
            });
        }

        const hashedToken = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex');

        const result = await query.verifyResetToken(hashedToken);

        if (result.rowCount === 0) {
            return res.status(400).json({
                message: 'Invalid or expired reset link.'
            });
        }

        return res.status(200).json({
            message: 'Reset link is valid.'
        });

    } catch (error) {
        console.error('Error verifying reset token:', error);

        return res.status(500).json({
            message: 'Something went wrong.'
        });
    }
}

async function resetPasswordWithToken(req: Request, res: Response) {
    try {
        const { token, password } = req.body;
        console.log(token,password);
        

        if (!token || !password) {
            return res.status(400).json({
                message: 'Token and new password are required.'
            });
        }

        if (
            password.length < 5 ||
            !/[A-Z]/.test(password) ||
            !/[0-9]/.test(password)
        ) {
            return res.status(400).json({
                message: 'Password must be at least 5 characters long and contain an uppercase letter and a number.'
            });
        }

        const hashedToken = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex');

        const passwordHash = await bcrypt.hash(password, 10);

        const result = await query.resetPasswordWithToken(passwordHash,hashedToken)

        if (result.rowCount === 0) {
            return res.status(400).json({
                message: 'Invalid or expired reset link.'
            });
        }

        return res.status(200).json({
            message: 'Your password has been reset successfully.'
        });

    } catch (error) {
        console.error('Error resetting password:', error);

        return res.status(500).json({
            message: 'Something went wrong.'
        });
    }
}



async function createBusiness(req: Request, res: Response) {
    try {
        if (!req.isAuthenticated() || !req.user) {
            return res.status(401).json({
                message: 'Unauthorized.'
            });
        }

        const ownerId = req.user.id;

        const { name, address, city } = req.body;

        const services = JSON.parse(req.body.services || '[]');
        const employees = JSON.parse(req.body.employees || '[]');
        const businessWorkingHours = JSON.parse(
            req.body.businessWorkingHours || '[]'
        );

        if (!name?.trim() || !address?.trim() || !city?.trim()) {
            return res.status(400).json({
                message: 'Please provide all business details.'
            });
        }

        if (
            !Array.isArray(businessWorkingHours) ||
            businessWorkingHours.length !== 7
        ) {
            return res.status(400).json({
                message: 'Business working hours must contain all seven days.'
            });
        }

        const validDays = new Set<number>();

        for (const day of businessWorkingHours) {
            if (
                !Number.isInteger(day.dayOfWeek) ||
                day.dayOfWeek < 0 ||
                day.dayOfWeek > 6 ||
                validDays.has(day.dayOfWeek) ||
                typeof day.isOpen !== 'boolean'
            ) {
                return res.status(400).json({
                    message: 'Invalid business working hours.'
                });
            }

            validDays.add(day.dayOfWeek);

            if (
                day.isOpen &&
                (
                    !day.openTime ||
                    !day.closeTime ||
                    day.openTime >= day.closeTime
                )
            ) {
                return res.status(400).json({
                    message: 'Invalid business opening or closing time.'
                });
            }
        }

        if (!businessWorkingHours.some((day: any) => day.isOpen)) {
            return res.status(400).json({
                message: 'The business must be open at least one day.'
            });
        }

        if (!Array.isArray(services) || services.length === 0) {
            return res.status(400).json({
                message: 'Please add at least one service.'
            });
        }

        if (!Array.isArray(employees)) {
            return res.status(400).json({
                message: 'Invalid employees data.'
            });
        }

        if (
            req.file &&
            !['image/png', 'image/jpeg', 'image/webp'].includes(req.file.mimetype)
        ) {
            return res.status(400).json({
                message: 'Only PNG, JPG and WEBP files are allowed.'
            });
        }

        let logoURL: string | null = null;

        if (req.file) {
            const base64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;

            const result = await cloudinary.uploader.upload(base64, {
                folder: 'booker'
            });

            logoURL = result.secure_url;
        }

        const studio = await query.createStudio(
            ownerId,
            name.trim(),
            address.trim(),
            city.trim(),
            logoURL
        );

        await query.createBusinessWorkingHours(
            studio.id,
            businessWorkingHours
        );

        const createdServices: { id: string }[] = [];

        for (const service of services) {
            if (
                !service.name?.trim() ||
                !Number.isInteger(service.duration) ||
                service.duration <= 0 ||
                !Number.isFinite(service.price) ||
                service.price < 0
            ) {
                return res.status(400).json({
                    message: 'Invalid service details.'
                });
            }

            const createdService = await query.createServices(
                studio.id,
                service.name.trim(),
                service.duration,
                service.price
            );

            createdServices.push(createdService.rows[0]);
        }

        for (const employee of employees) {
            if (!employee.name?.trim()) {
                return res.status(400).json({
                    message: 'Every employee must have a name.'
                });
            }

            if (
                !Array.isArray(employee.workingHours) ||
                employee.workingHours.length === 0
            ) {
                return res.status(400).json({
                    message: `Employee ${employee.name} must have at least one working day.`
                });
            }

            if (!Array.isArray(employee.serviceIndexes)) {
                return res.status(400).json({
                    message: 'Invalid employee service assignment.'
                });
            }

            if (
                employee.serviceIndexes.some((index: number) =>
                    !Number.isInteger(index) ||
                    index < 0 ||
                    index >= createdServices.length
                )
            ) {
                return res.status(400).json({
                    message: 'Invalid employee service assignment.'
                });
            }

            const staff = await query.createStaff(
                studio.id,
                employee.name.trim(),
                employee.email || null
            );

            const staffId = staff.rows[0].id;

            await query.createWorkingHours(
                staffId,
                employee.workingHours
            );

            const serviceIds = employee.serviceIndexes.map(
                (index: number) => createdServices[index].id
            );

            if (serviceIds.length > 0) {
                await query.assignServicesToStaff(
                    staffId,
                    serviceIds
                );
            }
        }

        return res.status(201).json({
            message: 'Business created successfully.',
            studio
        });

    } catch (error) {
        console.error('Error creating business:', error);

        return res.status(500).json({
            message: 'Could not create business.'
        });
    }
}

async function hasBusiness(req: Request, res: Response) {
    if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({ message: 'Not logged in.' });
    }

    const result = await query.hasBusiness(req.user.id)

    return res.status(200).json({
        hasBusiness: result.rows[0].has_business
    });
}

async function businessDashboard(req: Request, res: Response) {
    try {
        if (!req.isAuthenticated() || !req.user) {
            return res.status(401).json({
                message: 'You must be logged in.'
            });
        }

        const studioResult = await query.getOwnedStudio(req.user.id);

        if (studioResult.rowCount === 0) {
            return res.status(404).json({
                message: 'Business not found.'
            });
        }

        const studioId = studioResult.rows[0].id;

        const [stats, appointments, clients] = await Promise.all([
            query.getDashboardStats(studioId),
            query.getUpcomingAppointments(studioId),
            query.getRecentClients(studioId)
        ]);

        return res.status(200).json({
            business_id: studioId,
            business_name: studioResult.rows[0].name,
            todays_appointments: Number(stats.rows[0].todays_appointments),
            upcoming_appointments: Number(stats.rows[0].upcoming_appointments),
            total_clients: Number(stats.rows[0].total_clients),
            appointments: appointments.rows,
            recent_clients: clients.rows,
            logo_url: studioResult.rows[0].logo_url,
            booking_interval: studioResult.rows[0].booking_interval
        });

    } catch (error) {
        console.error('Error loading business dashboard:', error);

        return res.status(500).json({
            message: 'Could not load business dashboard.'
        });
    }
}

async function searchBusinesses(req: Request, res: Response) {
    try {
        const { q } = req.query;

        if (typeof q !== 'string' || !q.trim()) {
            return res.status(400).json({
                message: 'Search term is required.'
            });
        }

        const result = await query.searchBusinesses(q.trim());

        return res.status(200).json({
            businesses: result.rows
        });
    } catch (error) {
        console.error('Error searching businesses:', error);

        return res.status(500).json({
            message: 'Could not search businesses.'
        });
    }
}

async function updateBusinessLogo(req: Request, res: Response) {
    try {
        if (!req.isAuthenticated() || !req.user) {
            return res.status(401).json({
                message: 'You must be logged in.'
            });
        }

        if (!req.file) {
            return res.status(400).json({
                message: 'Please select an image.'
            });
        }

        if (!['image/png', 'image/jpeg', 'image/webp'].includes(req.file.mimetype)) {
            return res.status(400).json({
                message: 'Only PNG, JPG and WEBP files are allowed.'
            });
        }

        const base64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;

        const result = await cloudinary.uploader.upload(base64, {
            folder: 'booker'
        });

        const updated = await query.updateBusinessLogo(
            req.user.id,
            result.secure_url
        );

        if (updated.rowCount === 0) {
            return res.status(404).json({
                message: 'Business not found.'
            });
        }

        return res.status(200).json({
            message: 'Business logo updated successfully.',
            logo_url: updated.rows[0].logo_url
        });

    } catch (error) {
        console.error('Error updating business logo:', error);

        return res.status(500).json({
            message: 'Could not update business logo.'
        });
    }
}

async function getBusinessDetails(req: Request<{ id: string }>, res: Response) {
    try {
        const { id } = req.params;

        const business = await query.getBusinessById(id);

        if (business.rows.length === 0) {
            return res.status(404).json({
                message: 'Business not found.'
            });
        }

        const [services, employees] = await Promise.all([
            query.getBusinessServices(id),
            query.getBusinessEmployees(id)
        ]);

        return res.status(200).json({
            business: business.rows[0],
            services: services.rows,
            employees: employees.rows
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: 'Could not load business details.'
        });
    }
}


async function getBusinessAvailability(req: Request<{ id: string }>, res: Response) {
    try {
        const { id } = req.params;
        const { date, serviceId, staffId } = req.query;

        if (!date || !serviceId) {
            return res.status(400).json({
                message: 'Date and service are required.'
            });
        }

        function timeToMinutes(time: string) {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
}

function minutesToTime(minutes: number) {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return `${String(hours).padStart(2, '0')}:${String(remainingMinutes).padStart(2, '0')}`;
}

        const result = await query.getBusinessAvailability(
            id,
            String(serviceId),
            String(date),
            staffId ? String(staffId) : null
        );

        if (result.rows.length === 0) {
            return res.json({ slots: [] });
        }

        const staffIds = [...new Set(
            result.rows.map((row: any) => row.staff_id)
        )];

        const appointmentsResult = await query.getAppointmentsForDate(
            staffIds,
            String(date)
        );

        const slots = [];

        for (const employee of result.rows) {
            const workStart = timeToMinutes(employee.start_time);
            const workEnd = timeToMinutes(employee.end_time);
            const duration = Number(employee.duration_minutes);
            const interval = Number(employee.booking_interval);

            const employeeAppointments = appointmentsResult.rows.filter(
                (appointment: any) => appointment.staff_id === employee.staff_id
            );

            for (
                let start = workStart;
                start + duration <= workEnd;
                start += interval
            ) {
                const end = start + duration;

                const overlaps = employeeAppointments.some((appointment: any) => {
                    const appointmentStart = timeToMinutes(appointment.start_time);
                    const appointmentEnd = timeToMinutes(appointment.end_time);

                    return start < appointmentEnd && end > appointmentStart;
                });

                if (!overlaps) {
                    slots.push({
                        staff_id: employee.staff_id,
                        employee_name: employee.employee_name,
                        start_time: minutesToTime(start)
                    });
                }
            }
        }

        slots.sort((a, b) => a.start_time.localeCompare(b.start_time));

        return res.json({ slots });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: 'Could not load available appointments.'
        });
    }
}

async function updateBookingInterval(req: Request, res: Response) {
    try {
        if (!req.isAuthenticated() || !req.user) {
            return res.status(401).json({
                message: 'You must be logged in.'
            });
        }

        const { bookingInterval } = req.body;

        const allowedIntervals = [5, 10, 15, 30, 45, 60, 90, 120];

        if (!allowedIntervals.includes(bookingInterval)) {
            return res.status(400).json({
                message: 'Invalid booking interval.'
            });
        }

        const result = await query.updateBookingInterval(
            req.user.id,
            bookingInterval
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: 'Business not found.'
            });
        }

        return res.status(200).json({
            message: 'Booking interval updated successfully.',
            booking_interval: result.rows[0].booking_interval
        });
    } catch (error) {
        console.error('Error updating booking interval:', error);

        return res.status(500).json({
            message: 'Could not update booking interval.'
        });
    }
}

async function getBusinessEmployees(req: Request, res: Response) {
    try {
        const studio = await query.getOwnedStudio(req.user!.id);

        if (studio.rows.length === 0) {
            return res.status(404).json({ message: 'Business not found.' });
        }

        const studioId = studio.rows[0].id;

        const employees = await query.getBusinessEmployees(studioId);
        const services = await query.getEmployeeServices(studioId);
        const availableServices = await query.getBusinessServices(studioId);

        const employeesWithServices = employees.rows.map((employee) => ({
            ...employee,
            services: services.rows
                .filter((service) => service.staff_id === employee.id)
                .map((service) => ({
                    id: service.id,
                    name: service.name
                }))
        }));

        return res.status(200).json({
            employees: employeesWithServices,
            availableServices: availableServices.rows
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: 'Could not load employees.'
        });
    }
}

async function updateEmployeeServices(req: Request, res: Response) {
    try {

        if (!req.isAuthenticated() || !req.user) {
            return res.status(401).json({
                message: 'You must be logged in.'
            });
        }

        const { employeeId, serviceIds } = req.body;

        await query.updateEmployeeServices(employeeId, serviceIds);

        return res.status(200).json({
            message: 'Services updated successfully.'
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: 'Could not update services.'
        });
    }
}

async function addEmployee(req: Request, res: Response) {
    try {
        const { name, email, workingHours } = req.body;

        if (!name || !email || !Array.isArray(workingHours) || workingHours.length === 0) {
            return res.status(400).json({
                message: 'Name, email and working hours are required.'
            });
        }

        const studio = await query.getOwnedStudio(req.user!.id);

        if (studio.rows.length === 0) {
            return res.status(404).json({
                message: 'Business not found.'
            });
        }

        const employee = await query.createStaff(
            studio.rows[0].id,
            name,
            email
        );

        const staffId = employee.rows[0].id;

        await query.createWorkingHours(
            staffId,
            workingHours
        );

        return res.status(201).json({
            message: 'Employee added successfully.'
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: 'Could not add employee.'
        });
    }
}

async function getEmployee(req: Request<{ id: string }>, res: Response) {
    try {
        if (!req.isAuthenticated() || !req.user) {
            return res.status(401).json({ message: 'Not authenticated.' });
        }

        const result = await query.getEmployeeDetails(
            req.params.id,
            req.user.id
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Employee not found.' });
        }

        return res.status(200).json({
            employee: {
                name: result.rows[0].name,
                email: result.rows[0].email,
                services: result.rows[0].services,
                workingHours: result.rows[0].workingHours
            },
            availableServices: result.rows[0].availableServices
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Could not load employee.' });
    }
}

async function updateEmployee(req: Request<{ id: string }>, res: Response) {
    try {
        if (!req.isAuthenticated() || !req.user) {
            return res.status(401).json({ message: 'Not authenticated.' });
        }

        const { serviceIds, workingHours } = req.body;

        if (!Array.isArray(serviceIds) || !Array.isArray(workingHours)) {
            return res.status(400).json({ message: 'Invalid employee data.' });
        }

        const result = await query.updateEmployeeDetails(
            req.params.id,
            req.user.id,
            serviceIds,
            workingHours
        );

        if (!result) {
            return res.status(404).json({ message: 'Employee not found.' });
        }

        return res.status(200).json({
            message: 'Employee updated successfully.'
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Could not update employee.' });
    }
}

async function removeEmployee(req: Request<{ id: string }>, res: Response) {
    try {
        if (!req.isAuthenticated() || !req.user) {
            return res.status(401).json({
                message: 'Not authenticated.'
            });
        }

        const result = await query.removeEmployee(
            req.params.id,
            req.user.id
        );

        if ((result.rowCount ?? 0) === 0) {
            return res.status(404).json({
                message: 'Employee not found.'
            });
        }

        return res.status(200).json({
            message: 'Employee removed successfully.'
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: 'Could not remove employee.'
        });
    }
}

async function getBusinessServices(req: Request, res: Response) {
    try {
        if (!req.isAuthenticated() || !req.user) {
            return res.status(401).json({
                message: 'Not authenticated.'
            });
        }

        const result = await query.getBusinessServicesByOwner(req.user.id);

        return res.status(200).json({
            services: result.rows
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: 'Could not load services.'
        });
    }
}

async function addBusinessService(req: Request, res: Response) {
    try {
        if (!req.isAuthenticated() || !req.user) {
            return res.status(401).json({
                message: 'Not authenticated.'
            });
        }

        const { name, duration_minutes, price } = req.body;

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            !Number.isInteger(Number(duration_minutes)) ||
            Number(duration_minutes) <= 0 ||
            !Number.isFinite(Number(price)) ||
            Number(price) < 0
        ) {
            return res.status(400).json({
                message: 'Please provide valid service details.'
            });
        }

        const result = await query.addBusinessService(
            req.user.id,
            name.trim(),
            Number(duration_minutes),
            Number(price)
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Business not found.'
            });
        }

        return res.status(201).json({
            message: 'Service added successfully.',
            service: result.rows[0]
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: 'Could not add service.'
        });
    }
}

async function deleteBusinessService(req: Request<{ id: string }>, res: Response) {
    try {
        if (!req.isAuthenticated() || !req.user) {
            return res.status(401).json({
                message: 'Not authenticated.'
            });
        }

        const result = await query.deleteBusinessService(
            req.params.id,
            req.user.id
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: 'Service not found.'
            });
        }

        return res.status(200).json({
            message: 'Service deleted successfully.'
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: 'Could not delete service.'
        });
    }
}


async function updateBusinessService(
    req: Request<{ id: string }>,
    res: Response
) {
    try {
        if (!req.isAuthenticated() || !req.user) {
            return res.status(401).json({
                message: 'Not authenticated.'
            });
        }

        const { duration_minutes, price } = req.body;

        if (
            !Number.isInteger(Number(duration_minutes)) ||
            Number(duration_minutes) <= 0 ||
            !Number.isFinite(Number(price)) ||
            Number(price) < 0
        ) {
            return res.status(400).json({
                message: 'Please provide a valid duration and price.'
            });
        }

        const result = await query.updateBusinessService(
            req.params.id,
            req.user.id,
            Number(duration_minutes),
            Number(price)
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Service not found.'
            });
        }

        return res.status(200).json({
            message: 'Service updated successfully.',
            service: result.rows[0]
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: 'Could not update service.'
        });
    }
}


export async function getWorkingHours(req: Request, res: Response) {
    try {
        const ownerId = req.user?.id;

        if (!ownerId) {
            return res.status(401).json({
                message: 'Unauthorized.'
            });
        }

        const result = await query.getBusinessWorkingHours(ownerId);

        return res.status(200).json({
            workingHours: result.rows
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: 'Could not load working hours.'
        });
    }
}

async function updateBusinessWorkingHours(req: Request, res: Response) {
    try {
        if (!req.isAuthenticated()) {
            return res.status(401).json({
                message: 'Unauthorized.'
            });
        }

        const ownerId = req.user.id;
        const { workingHours } = req.body;

        if (
            !Array.isArray(workingHours) ||
            workingHours.length !== 7
        ) {
            return res.status(400).json({
                message: 'Working hours must contain all seven days.'
            });
        }

        const validDays = new Set<number>();

        for (const day of workingHours) {
            if (
                !Number.isInteger(day.dayOfWeek) ||
                day.dayOfWeek < 0 ||
                day.dayOfWeek > 6 ||
                validDays.has(day.dayOfWeek) ||
                typeof day.isOpen !== 'boolean'
            ) {
                return res.status(400).json({
                    message: 'Invalid working hours.'
                });
            }

            validDays.add(day.dayOfWeek);

            if (day.isOpen) {
                const validTime = (time: unknown) =>
                    typeof time === 'string' &&
                    /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

                if (
                    !validTime(day.openTime) ||
                    !validTime(day.closeTime) ||
                    day.openTime >= day.closeTime
                ) {
                    return res.status(400).json({
                        message: 'Invalid opening or closing time.'
                    });
                }
            }
        }

        if (!workingHours.some(day => day.isOpen)) {
            return res.status(400).json({
                message: 'The business must be open at least one day.'
            });
        }

        const updated = await query.updateBusinessWorkingHours(
            ownerId,
            workingHours
        );

        if (!updated) {
            return res.status(404).json({
                message: 'Business not found.'
            });
        }

        return res.status(200).json({
            message: 'Business working hours updated successfully.'
        });

    } catch (error) {
        console.error('Error updating business working hours:', error);

        return res.status(500).json({
            message: 'Could not update business working hours.'
        });
    }
}

async function createAppointment(req: Request, res: Response) {
    if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({ message: 'Please log in to book an appointment.' });
    }

    try {
        const { studioId, serviceId, staffId, date, startTime } = req.body;

        if (!studioId || !serviceId || !staffId || !date || !startTime) {
            return res.status(400).json({ message: 'Missing appointment details.' });
        }

        const availability = await query.getBusinessAvailability(
            studioId,
            serviceId,
            date,
            staffId
        );

        const employee = availability.rows[0];

        if (!employee) {
            return res.status(400).json({ message: 'This employee is not available for this service.' });
        }

        const toMinutes = (time: string) => {
            const [hours, minutes] = time.split(':').map(Number);
            return hours * 60 + minutes;
        };

        const start = toMinutes(startTime);
        const end = start + Number(employee.duration_minutes);

        if (
            start < toMinutes(employee.start_time) ||
            end > toMinutes(employee.end_time)
        ) {
            return res.status(400).json({ message: 'Selected time is outside working hours.' });
        }

        const endTime = `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`;

        const details = await query.getAppointmentDetails(studioId, serviceId, staffId);
        const appointment = details.rows[0];

        if (!appointment) {
            return res.status(400).json({ message: 'Invalid appointment details.' });
        }

        const result = await query.createAppointment(
            req.user.id,
            studioId,
            serviceId,
            staffId,
            `${date} ${startTime}`,
            `${date} ${endTime}`,
            appointment.price
        );

        try {
            await mailer.sendAppointmentConfirmationEmail(
                req.user.email,
                `${req.user.first_name} ${req.user.second_name}`,
                appointment.business_name,
                appointment.service_name,
                appointment.employee_name,
                date,
                startTime,
                endTime,
                appointment.price
            );
        } catch (emailError) {
            console.error('Appointment email failed:', emailError);
        }

        return res.status(201).json({
            message: 'Appointment booked successfully.',
            appointment: result.rows[0]
        });

    } catch (error: any) {
        if (error.code === '23P01') {
            return res.status(409).json({ message: 'This time slot has already been booked.' });
        }

        console.error('Create appointment error:', error);
        return res.status(500).json({ message: 'Could not create appointment.' });
    }
}



export default {createUser, createAppointment, updateBusinessWorkingHours, getWorkingHours, updateBusinessService, deleteBusinessService, addBusinessService, getBusinessServices, updateEmployee, removeEmployee, getEmployee, addEmployee, getBusinessEmployees, updateEmployeeServices,  updateBookingInterval, getBusinessAvailability, getBusinessDetails, updateBusinessLogo, searchBusinesses, businessDashboard, hasBusiness, resetPasswordWithToken, createBusiness, verifyResetToken, forgotPassword, resetPassword, loginUser, checkIfLogged, logoutUser, verifyEmail, getUserData, uploadFile, updateUserNames}