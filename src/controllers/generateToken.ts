import crypto from 'crypto';

function generateToken(){
    const token = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const expires = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    return {hashedToken, expires};
}

export default generateToken;