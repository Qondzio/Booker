import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import bcrypt from 'bcrypt';
import query from '../database/queries.ts';
import type {LoginInfo} from '../types/types.ts'
import generateToken from '../controllers/generateToken.ts'
import mailer from '../controllers/mailer.ts'

passport.use(
    new LocalStrategy(
        {
            usernameField: 'email'
        },
        async (email, password, done) => {
            try {
                const result = await query.getUserData(email, 'email');
                const user = result.rows[0];
                
                if (!user || !(await bcrypt.compare(password, user.password_hash))) {
                    return done(null, false, {
                        message: 'Invalid email or password'
                    });
                }

                if (!user.email_verified) {
                    const { hashedToken, expires } = generateToken();

                    const result = await query.updateVerificationToken(
                        email,
                        hashedToken,
                        expires
                    );

                    if (result.rowCount && result.rowCount > 0) {
                        mailer.sendVerificationEmail(email, hashedToken);
                    }

                    return done(null, false, {
                        message: (result.rowCount && result.rowCount > 0)
                            ? 'Please verify your email. A verification email has been sent.'
                            : 'Please wait 60 seconds before requesting another verification email.',
                        code: 'EMAIL_NOT_VERIFIED'
                    } as LoginInfo);
                }

                return done(null, user);

            } catch (error) {
                return done(error);
            }
        }
    )
);

passport.serializeUser((user: any, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id: string, done) => {
    try {
        const result = await query.getUserById(id);
        done(null, result.rows[0] || false);
    } catch (error) {
        done(error);
    }
});

export default passport;