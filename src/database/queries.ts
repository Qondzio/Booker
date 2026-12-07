import pool from './db.ts'

async function createUser(email: string, hashedPassword: string, name: string, secondName: string, hashedToken: string, expires: string){
    const result=await pool.query(
        `
        INSERT INTO users (email, password_hash, first_name, second_name, verification_token, verification_expires)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, email, first_name, second_name, created_at, password_hash, email_verified, verification_token, verification_expires
        `, 
    [email,hashedPassword,name,secondName, hashedToken, expires]);
    
    return result
}

async function getUserData(value: string, searchBy: 'email' | 'id'){
    return pool.query(
        `SELECT *
         FROM users
         WHERE ${searchBy === 'email' ? 'email' : 'id'} = $1`,
        [value]
    );
}

async function getUserById(id: string) {
    return await pool.query(
        `SELECT id, email, first_name, second_name, profile_image
         FROM users
         WHERE id = $1`,
        [id]
    );
}

async function verifyEmail(hashedToken: string){
    return pool.query(
        `UPDATE users
         SET email_verified = TRUE,
             verification_token = NULL,
             verification_expires = NULL
         WHERE verification_token = $1
         AND verification_expires > NOW()
         RETURNING id`,
        [hashedToken]
    );
}

async function updateVerificationToken(email: string, hashedToken: string, expires: string) {
    return pool.query(
        `UPDATE users
         SET verification_token = $2,
             verification_expires = $3,
             verification_sent_at = NOW()
         WHERE email = $1
         AND email_verified = FALSE
         AND (
             verification_sent_at IS NULL
             OR verification_sent_at < NOW() - INTERVAL '60 seconds'
         )
         RETURNING id`,
        [email, hashedToken, expires]
    );
}

async function uploadFile(url: string, id: string) {
    return pool.query(
        `UPDATE users
         SET profile_image = $1
         WHERE id = $2
         RETURNING profile_image`,
        [url, id]
    );
}

async function updateUserNames(first_name: string, second_name: string, id:string){
    return await pool.query(
            `UPDATE users
             SET first_name = $1,
                 second_name = $2
             WHERE id = $3
             RETURNING first_name, second_name`,
            [first_name.trim(), second_name.trim(), id]
        );
}

async function getHashedPassword(id: string){
    return await pool.query(
            'SELECT password_hash FROM users WHERE id = $1',
            [id]
        );
}

async function updateNewPassword(newPasswordHash: string, id: string){
    return await pool.query(
            'UPDATE users SET password_hash = $1 WHERE id = $2',
            [newPasswordHash, id]
        );
}

async function forgotPassword(hashedToken:string, expires: string, email:string){
    return await pool.query(
        `UPDATE users
            SET reset_token = $1,
                reset_expires = $2
            WHERE email = $3
            AND email_verified = TRUE
            RETURNING id`,
        [hashedToken, expires, email]
    )
}

async function verifyResetToken(hashedToken:string){
    return pool.query(
        `SELECT id
             FROM users
             WHERE reset_token = $1
             AND reset_expires > NOW()`,
            [hashedToken]
    )
}

async function resetPasswordWithToken(passwordHash:string, hashedToken:string){
    return await pool.query(
        `UPDATE users
            SET password_hash = $1,
                reset_token = NULL,
                reset_expires = NULL
            WHERE reset_token = $2
            AND reset_expires > NOW()
            RETURNING id`,
        [passwordHash, hashedToken]
    )
}

async function createStudio(ownerId: string, name: string, address: string, city: string, openTime: string, closeTime: string,bufferMinutes: number, logoURL: string | null) {
    return pool.query(
        `INSERT INTO studios (
            owner_id,
            name,
            address,
            city,
            open_time,
            close_time,
            buffer_minutes,
            logo_url
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id, name`,
        [ownerId, name, address, city, openTime, closeTime, bufferMinutes, logoURL]
    );
}

async function createStaff(studioId: string, name: string, email: string | null
) {
    return pool.query(
        `INSERT INTO staff (studio_id, name, email)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [studioId, name, email]
    );
}

async function createServices(studioId: string, name: string, duration: number, price: number
) {
    return pool.query(
        `INSERT INTO services (
            studio_id,
            name,
            duration_minutes,
            price
        )
        VALUES ($1, $2, $3, $4)
        RETURNING id`,
        [studioId, name, duration, price]
    );
}

async function hasBusiness(id: string){
    return await pool.query(
        'SELECT EXISTS (SELECT 1 FROM studios WHERE owner_id = $1) AS has_business',
        [id]
    ) 
}

async function getOwnedStudio(ownerId: string) {
    return pool.query(
        `SELECT id, name
         FROM studios
         WHERE owner_id = $1
         ORDER BY created_at ASC
         LIMIT 1`,
        [ownerId]
    );
}

async function getDashboardStats(studioId: string) {
    return pool.query(
        `SELECT
            COUNT(*) FILTER (
                WHERE start_time >= CURRENT_DATE
                AND start_time < CURRENT_DATE + INTERVAL '1 day'
                AND status != 'cancelled'
            ) AS todays_appointments,

            COUNT(*) FILTER (
                WHERE start_time >= NOW()
                AND status IN ('pending', 'confirmed')
            ) AS upcoming_appointments,

            COUNT(DISTINCT user_id) FILTER (
                WHERE status != 'cancelled'
            ) AS total_clients

         FROM appointments
         WHERE studio_id = $1`,
        [studioId]
    );
}

async function getUpcomingAppointments(studioId: string) {
    return pool.query(
        `SELECT
            a.id,
            CONCAT_WS(' ', u.first_name, u.second_name) AS client_name,
            u.email AS client_email,
            s.name AS service_name,
            st.name AS employee_name,
            a.start_time,
            a.status
         FROM appointments a
         JOIN users u ON a.user_id = u.id
         JOIN services s ON a.service_id = s.id
         JOIN staff st ON a.staff_id = st.id
         WHERE a.studio_id = $1
         AND a.start_time >= NOW()
         AND a.status IN ('pending', 'confirmed')
         ORDER BY a.start_time ASC
         LIMIT 10`,
        [studioId]
    );
}

async function getRecentClients(studioId: string) {
    return pool.query(
        `SELECT *
         FROM (
            SELECT DISTINCT ON (u.id)
                u.id,
                CONCAT_WS(' ', u.first_name, u.second_name) AS name,
                u.email,
                a.start_time AS last_appointment
            FROM appointments a
            JOIN users u ON a.user_id = u.id
            WHERE a.studio_id = $1
            AND a.status != 'cancelled'
            ORDER BY u.id, a.start_time DESC
         ) AS recent_clients
         ORDER BY last_appointment DESC
         LIMIT 8`,
        [studioId]
    );
}

async function searchBusinesses(searchTerm: string) {
    return pool.query(
        `SELECT id, name, address, city, logo_url
         FROM studios
         WHERE name ILIKE $1
         OR address ILIKE $1
         OR city ILIKE $1
         ORDER BY name ASC
         LIMIT 20`,
        [`%${searchTerm}%`]
    );
}


export default {createUser, searchBusinesses, getOwnedStudio, getDashboardStats, getRecentClients, getUpcomingAppointments, hasBusiness, createStudio, createStaff, createServices, resetPasswordWithToken, verifyResetToken, updateNewPassword, forgotPassword, getHashedPassword, verifyEmail, getUserData, getUserById, updateVerificationToken, uploadFile,updateUserNames}