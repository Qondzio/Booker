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

export async function createStudio(
    ownerId: string,
    name: string,
    address: string,
    city: string,
    logoURL: string | null
) {
    const result = await pool.query(
        `INSERT INTO studios (
            owner_id,
            name,
            address,
            city,
            logo_url
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *`,
        [ownerId, name, address, city, logoURL]
    );

    return result.rows[0];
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
        `SELECT id, name, logo_url, booking_interval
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

async function assignServicesToStaff(
    staffId: string,
    serviceIds: string[]
) {
    return pool.query(
        `INSERT INTO staff_services (staff_id, service_id)
         SELECT $1, unnest($2::uuid[])`,
        [staffId, serviceIds]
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
        `SELECT
            s.id,
            s.name,
            s.address,
            s.city,
            s.logo_url,
            COALESCE(
                (
                    SELECT json_agg(
                        json_build_object(
                            'dayOfWeek', bwh.day_of_week,
                            'isOpen', bwh.is_open,
                            'openTime', TO_CHAR(bwh.open_time, 'HH24:MI'),
                            'closeTime', TO_CHAR(bwh.close_time, 'HH24:MI')
                        )
                        ORDER BY bwh.day_of_week
                    )
                    FROM business_working_hours bwh
                    WHERE bwh.studio_id = s.id
                ),
                '[]'::json
            ) AS "businessWorkingHours"
         FROM studios s
         WHERE s.name ILIKE $1
            OR s.address ILIKE $1
            OR s.city ILIKE $1
         ORDER BY s.name ASC
         LIMIT 20`,
        [`%${searchTerm}%`]
    );
}

async function updateBusinessLogo(ownerId: string, logoUrl: string) {
    return pool.query(
        `UPDATE studios
         SET logo_url = $1
         WHERE id = (
             SELECT id
             FROM studios
             WHERE owner_id = $2
             ORDER BY created_at ASC
             LIMIT 1
         )
         RETURNING logo_url`,
        [logoUrl, ownerId]
    );
}

async function getBusinessById(id: string) {
    return pool.query(
        `SELECT
            s.id,
            s.name,
            s.address,
            s.city,
            s.logo_url,
            COALESCE(
                (
                    SELECT json_agg(
                        json_build_object(
                            'dayOfWeek', bwh.day_of_week,
                            'isOpen', bwh.is_open,
                            'openTime', TO_CHAR(bwh.open_time, 'HH24:MI'),
                            'closeTime', TO_CHAR(bwh.close_time, 'HH24:MI')
                        )
                        ORDER BY bwh.day_of_week
                    )
                    FROM business_working_hours bwh
                    WHERE bwh.studio_id = s.id
                ),
                '[]'::json
            ) AS "businessWorkingHours"
         FROM studios s
         WHERE s.id = $1`,
        [id]
    );
}

async function getBusinessServices(studioId: string) {
    return pool.query(
        `SELECT id, name, duration_minutes, price
         FROM services
         WHERE studio_id = $1
         ORDER BY name`,
        [studioId]
    );
}

async function getBusinessEmployees(studioId: string) {
    return pool.query(
        `SELECT id, name
         FROM staff
         WHERE studio_id = $1
         ORDER BY name`,
        [studioId]
    );
}


async function getBusinessAvailability(
    studioId: string,
    serviceId: string,
    date: string,
    staffId: string | null
) {
    return pool.query(
        `SELECT
            st.id AS staff_id,
            st.name AS employee_name,
            s.duration_minutes,

            GREATEST(wh.start_time, bwh.open_time) AS start_time,
            LEAST(wh.end_time, bwh.close_time) AS end_time,

            studios.booking_interval

        FROM staff st

        JOIN staff_services ss ON ss.staff_id = st.id
        JOIN services s ON s.id = ss.service_id
        JOIN working_hours wh ON wh.staff_id = st.id
        JOIN studios ON studios.id = st.studio_id

        JOIN business_working_hours bwh
            ON bwh.studio_id = studios.id
            AND bwh.day_of_week = EXTRACT(DOW FROM $3::date)

        WHERE st.studio_id = $1
        AND s.id = $2
        AND ($4::uuid IS NULL OR st.id = $4)

        AND wh.day_of_week = EXTRACT(DOW FROM $3::date)
        AND bwh.is_open = TRUE

        AND GREATEST(wh.start_time, bwh.open_time)
            < LEAST(wh.end_time, bwh.close_time)

        ORDER BY st.name`,
        [studioId, serviceId, date, staffId]
    );
}

async function getAppointmentsForDate(staffIds: string[], date: string) {
    return pool.query(
        `SELECT
            staff_id,
            TO_CHAR(start_time, 'HH24:MI:SS') AS start_time,
            TO_CHAR(end_time, 'HH24:MI:SS') AS end_time
        FROM appointments
        WHERE staff_id = ANY($1::uuid[])
        AND start_time < ($2::date + INTERVAL '1 day')
        AND end_time > $2::date
        AND status IN ('pending', 'confirmed')`,
        [staffIds, date]
    );
}

async function updateBookingInterval(ownerId: string, bookingInterval: number) {
    return pool.query(
        `UPDATE studios
         SET booking_interval = $1
         WHERE owner_id = $2
         RETURNING booking_interval`,
        [bookingInterval, ownerId]
    );
}

async function getEmployeeServices(studioId: string) {
    return pool.query(
        `SELECT ss.staff_id, s.id, s.name
         FROM staff_services ss
         JOIN staff st ON st.id = ss.staff_id
         JOIN services s ON s.id = ss.service_id
         WHERE st.studio_id = $1
         ORDER BY s.name`,
        [studioId]
    );
}

async function updateEmployeeServices(staffId: string, serviceIds: string[]) {
    await pool.query(
        'DELETE FROM staff_services WHERE staff_id = $1',
        [staffId]
    );

    if (serviceIds.length > 0) {
        return pool.query(
            `INSERT INTO staff_services (staff_id, service_id)
             SELECT $1, unnest($2::uuid[])`,
            [staffId, serviceIds]
        );
    }
}

async function createWorkingHours(
    staffId: string,
    workingHours: {
        dayOfWeek: number;
        startTime: string;
        endTime: string;
    }[]
) {
    for (const day of workingHours) {
        await pool.query(
            `INSERT INTO working_hours (
                staff_id,
                day_of_week,
                start_time,
                end_time
            )
            VALUES ($1, $2, $3, $4)`,
            [
                staffId,
                day.dayOfWeek,
                day.startTime,
                day.endTime
            ]
        );
    }
}

async function getEmployeeDetails(employeeId: string, ownerId: string) {
    return pool.query(
        `SELECT
            st.name,
            st.email,
            COALESCE((
                SELECT json_agg(json_build_object(
                    'dayOfWeek', wh.day_of_week,
                    'startTime', TO_CHAR(wh.start_time, 'HH24:MI'),
                    'endTime', TO_CHAR(wh.end_time, 'HH24:MI')
                ))
                FROM working_hours wh
                WHERE wh.staff_id = st.id
            ), '[]') AS "workingHours",
            COALESCE((
                SELECT json_agg(json_build_object(
                    'id', s.id,
                    'name', s.name
                ))
                FROM staff_services ss
                JOIN services s ON s.id = ss.service_id
                WHERE ss.staff_id = st.id
            ), '[]') AS services,
            COALESCE((
                SELECT json_agg(json_build_object(
                    'id', s.id,
                    'name', s.name,
                    'duration_minutes', s.duration_minutes,
                    'price', s.price
                ))
                FROM services s
                WHERE s.studio_id = st.studio_id
            ), '[]') AS "availableServices"
        FROM staff st
        JOIN studios studio ON studio.id = st.studio_id
        WHERE st.id = $1 AND studio.owner_id = $2`,
        [employeeId, ownerId]
    );
}

async function updateEmployeeDetails(
    employeeId: string,
    ownerId: string,
    serviceIds: string[],
    workingHours: {
        dayOfWeek: number;
        startTime: string;
        endTime: string;
    }[]
) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const employee = await client.query(
            `SELECT st.id
             FROM staff st
             JOIN studios s ON s.id = st.studio_id
             WHERE st.id = $1 AND s.owner_id = $2`,
            [employeeId, ownerId]
        );

        if (employee.rows.length === 0) {
            await client.query('ROLLBACK');
            return false;
        }

        await client.query(
            'DELETE FROM staff_services WHERE staff_id = $1',
            [employeeId]
        );

        if (serviceIds.length > 0) {
            await client.query(
                `INSERT INTO staff_services (staff_id, service_id)
                 SELECT $1, unnest($2::uuid[])`,
                [employeeId, [...new Set(serviceIds)]]
            );
        }

        await client.query(
            'DELETE FROM working_hours WHERE staff_id = $1',
            [employeeId]
        );

        for (const day of workingHours) {
            await client.query(
                `INSERT INTO working_hours (staff_id, day_of_week, start_time, end_time)
                 VALUES ($1, $2, $3, $4)`,
                [employeeId, day.dayOfWeek, day.startTime, day.endTime]
            );
        }

        await client.query('COMMIT');
        return true;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

async function removeEmployee(employeeId: string, ownerId: string) {
    return pool.query(
        `DELETE FROM staff
         WHERE id = $1
         AND studio_id IN (
             SELECT id
             FROM studios
             WHERE owner_id = $2
         )
         RETURNING id`,
        [employeeId, ownerId]
    );
}

async function getBusinessServicesByOwner(ownerId: string) {
    return pool.query(
        `SELECT
            s.id,
            s.name,
            s.duration_minutes,
            s.price
         FROM services s
         JOIN studios st ON st.id = s.studio_id
         WHERE st.owner_id = $1
         ORDER BY s.name`,
        [ownerId]
    );
}

async function addBusinessService(
    ownerId: string,
    name: string,
    duration: number,
    price: number
) {
    return pool.query(
        `INSERT INTO services (studio_id, name, duration_minutes, price)
         SELECT id, $2, $3, $4
         FROM studios
         WHERE owner_id = $1
         RETURNING id, name, duration_minutes, price`,
        [ownerId, name, duration, price]
    );
}

async function deleteBusinessService(serviceId: string, ownerId: string) {
    return pool.query(
        `DELETE FROM services
         WHERE id = $1
         AND studio_id IN (
             SELECT id
             FROM studios
             WHERE owner_id = $2
         )
         RETURNING id`,
        [serviceId, ownerId]
    );
}

async function updateBusinessService(
    serviceId: string,
    ownerId: string,
    duration: number,
    price: number
) {
    return pool.query(
        `UPDATE services
         SET duration_minutes = $3,
             price = $4
         WHERE id = $1
         AND studio_id IN (
             SELECT id
             FROM studios
             WHERE owner_id = $2
         )
         RETURNING id, name, duration_minutes, price`,
        [serviceId, ownerId, duration, price]
    );
}

async function getBusinessWorkingHours(ownerId: string) {
    return pool.query(
        `SELECT
            wh.day_of_week AS "dayOfWeek",
            wh.is_open AS "isOpen",
            TO_CHAR(wh.open_time, 'HH24:MI') AS "openTime",
            TO_CHAR(wh.close_time, 'HH24:MI') AS "closeTime"
         FROM business_working_hours wh
         JOIN studios s ON s.id = wh.studio_id
         WHERE s.owner_id = $1
         ORDER BY wh.day_of_week`,
        [ownerId]
    );
}

async function createBusinessWorkingHours(
    studioId: string,
    workingHours: {
        dayOfWeek: number;
        isOpen: boolean;
        openTime: string | null;
        closeTime: string | null;
    }[]
) {
    for (const day of workingHours) {
        await pool.query(
            `INSERT INTO business_working_hours
                (studio_id, day_of_week, is_open, open_time, close_time)
             VALUES ($1, $2, $3, $4, $5)`,
            [
                studioId,
                day.dayOfWeek,
                day.isOpen,
                day.isOpen ? day.openTime : null,
                day.isOpen ? day.closeTime : null
            ]
        );
    }
}

async function updateBusinessWorkingHours(
    ownerId: string,
    workingHours: {
        dayOfWeek: number;
        isOpen: boolean;
        openTime: string | null;
        closeTime: string | null;
    }[]
) {
    return pool.query(
        `INSERT INTO business_working_hours (
            studio_id,
            day_of_week,
            is_open,
            open_time,
            close_time
        )
        SELECT
            s.id,
            day.day_of_week,
            day.is_open,
            day.open_time,
            day.close_time
        FROM studios s
        CROSS JOIN jsonb_to_recordset($2::jsonb) AS day(
            day_of_week INTEGER,
            is_open BOOLEAN,
            open_time TIME,
            close_time TIME
        )
        WHERE s.owner_id = $1
        ON CONFLICT (studio_id, day_of_week)
        DO UPDATE SET
            is_open = EXCLUDED.is_open,
            open_time = EXCLUDED.open_time,
            close_time = EXCLUDED.close_time
        RETURNING day_of_week`,
        [ownerId, JSON.stringify(workingHours.map(day => ({
            day_of_week: day.dayOfWeek,
            is_open: day.isOpen,
            open_time: day.isOpen ? day.openTime : null,
            close_time: day.isOpen ? day.closeTime : null
        })))]
    );
}



async function createAppointment(
    userId: string,
    studioId: string,
    serviceId: string,
    staffId: string,
    startTime: string,
    endTime: string,
    price: number
) {
    return pool.query(
        `INSERT INTO appointments (
            user_id,
            studio_id,
            service_id,
            staff_id,
            start_time,
            end_time,
            price,
            status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'confirmed')
        RETURNING *`,
        [
            userId,
            studioId,
            serviceId,
            staffId,
            startTime,
            endTime,
            price
        ]
    );
}

async function getAppointmentDetails(
    studioId: string,
    serviceId: string,
    staffId: string
) {
    return pool.query(
        `SELECT
            studio.name AS business_name,
            s.name AS service_name,
            s.duration_minutes,
            s.price,
            st.name AS employee_name
         FROM studios studio
         JOIN services s ON s.studio_id = studio.id
         JOIN staff st ON st.studio_id = studio.id
         JOIN staff_services ss
            ON ss.staff_id = st.id
            AND ss.service_id = s.id
         WHERE studio.id = $1
         AND s.id = $2
         AND st.id = $3`,
        [studioId, serviceId, staffId]
    );
}



export default {createUser, createAppointment, getAppointmentDetails,updateBusinessWorkingHours, getBusinessWorkingHours, createBusinessWorkingHours, updateBusinessService, deleteBusinessService, addBusinessService, getBusinessServicesByOwner, getEmployeeServices, removeEmployee, updateEmployeeDetails, getEmployeeDetails, createWorkingHours, updateEmployeeServices, getAppointmentsForDate, updateBookingInterval, assignServicesToStaff, getBusinessAvailability, getBusinessById, getBusinessEmployees, getBusinessServices, updateBusinessLogo, searchBusinesses, getOwnedStudio, getDashboardStats, getRecentClients, getUpcomingAppointments, hasBusiness, createStudio, createStaff, createServices, resetPasswordWithToken, verifyResetToken, updateNewPassword, forgotPassword, getHashedPassword, verifyEmail, getUserData, getUserById, updateVerificationToken, uploadFile,updateUserNames}