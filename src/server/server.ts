import express from 'express';
import router from '../routes/router.ts'
import connectPgSimple from 'connect-pg-simple';
import session from 'express-session';
import pool from '../database/db.ts';
import passport from './passport.ts';
import 'dotenv/config';

const app=express();
const port= 5000;
const PgStore = connectPgSimple(session);

app.use(express.json());
app.use(session({
    store: new PgStore({
        pool,
        createTableIfMissing: true
    }),
    secret: process.env.SESSION_SECRET!,
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true,
        sameSite: 'lax'
    }
}));
app.use(passport.initialize());
app.use(passport.session());
app.use(router)

app.listen(port, ()=>{
    console.log(`Server running`);
});