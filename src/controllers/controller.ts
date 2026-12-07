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
            return res.status(401).json({ message: 'You must be logged in.' });
        }

        const {
            name,
            address,
            city,
            open_time,
            close_time,
            buffer_minutes
        } = req.body;

        const employees = JSON.parse(req.body.employees);
        const services = JSON.parse(req.body.services);

        let logoUrl = null;

        if (req.file) {
            const base64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;

            const result = await cloudinary.uploader.upload(base64, {
                folder: 'booker'
            });

            logoUrl = result.secure_url;
        }

        const studio = await query.createStudio(
            req.user.id,
            name,
            address,
            city,
            open_time,
            close_time,
            Number(buffer_minutes),
            logoUrl
        );

        const studioId = studio.rows[0].id;

        for (const employee of employees) {
            await query.createStaff(studioId, employee.name, employee.email || null);
        }

        for (const service of services) {
            await query.createServices(
                studioId,
                service.name,
                service.duration,
                service.price
            );
        }

        return res.status(201).json({
            message: 'Business created successfully.'
        });

    } catch (error) {
        console.error(error);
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
            business_name: studioResult.rows[0].name,
            todays_appointments: Number(stats.rows[0].todays_appointments),
            upcoming_appointments: Number(stats.rows[0].upcoming_appointments),
            total_clients: Number(stats.rows[0].total_clients),
            appointments: appointments.rows,
            recent_clients: clients.rows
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


export default {createUser, searchBusinesses, businessDashboard, hasBusiness, resetPasswordWithToken, createBusiness, verifyResetToken, forgotPassword, resetPassword, loginUser, checkIfLogged, logoutUser, verifyEmail, getUserData, uploadFile, updateUserNames}