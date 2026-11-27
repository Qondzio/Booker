import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import bcrypt from 'bcrypt';
import query from '../database/queries.ts';

passport.use(
    new LocalStrategy(
        {
            usernameField: 'email'
        },
        async (email, password, done) => {
            try {
                const result = await query.getUserData(email);
                const user = result.rows[0];

                if (!user || !(await bcrypt.compare(password, user.password_hash))) {
                    return done(null, false, {
                        message: 'Invalid email or password'
                    });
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