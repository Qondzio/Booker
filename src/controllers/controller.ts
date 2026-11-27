import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import query from '../database/queries.ts'
import passport from '../server/passport.ts';

async function createUser(req: Request, res: Response){
    try {
        const {name,secondName, email, password}=req.body;
        const hashedPassword=await bcrypt.hash(password, 12);

        await query.createUser(name,secondName, email, hashedPassword);
        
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
                message: info.message || 'Invalid email or password'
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
            userId: req.user.id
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

export default {createUser, loginUser, checkIfLogged, logoutUser}