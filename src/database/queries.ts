import pool from './db.ts'

async function createUser(name: string,secondName: string, email: string, hashedPassword: string){
    const result=await pool.query(
        `
        INSERT INTO users (email, password_hash, first_name, second_name)
        VALUES ($1, $2, $3, $4)
        RETURNING id, email, first_name, second_name, created_at
        `, 
    [email,hashedPassword,name,secondName]);
    
    return result
}

async function getUserData(email: string){
    const result=await pool.query(
        `
            SELECT * FROM users WHERE email = $1
        `,
    [email]);

    return result
}

async function getUserById(id: string) {
    return await pool.query(
        `SELECT id, email, first_name, second_name
         FROM users
         WHERE id = $1`,
        [id]
    );
}

export default {createUser, getUserData, getUserById}