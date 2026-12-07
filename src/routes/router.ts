import { Router } from 'express';
import controller from '../controllers/controller.ts'
import multer from 'multer';

const route = Router();
const storage = multer.memoryStorage();
const upload = multer({ storage });

route.post('/api/createUser', controller.createUser);
route.post('/api/loginUser', controller.loginUser);
route.post('/api/logoutUser', controller.logoutUser);
route.post('/api/uploadFile', upload.single('file'), controller.uploadFile);
route.post('/api/forgotPassword', controller.forgotPassword);
route.post('/api/verifyResetToken', controller.verifyResetToken);
route.post('/api/business/create', upload.single('logo'), controller.createBusiness);

route.get('/api/checkIfLogged', controller.checkIfLogged);
route.get('/api/verifyEmail/:hashedToken', controller.verifyEmail);
route.get('/api/getUserData', controller.getUserData);
route.get('/api/business/hasBusiness', controller.hasBusiness);
route.get('/api/business/dashboard', controller.businessDashboard);
route.get('/api/business/search', controller.searchBusinesses);

route.put('/api/updateUserNames', controller.updateUserNames);
route.put('/api/resetPassword', controller.resetPassword);
route.put('/api/resetPasswordWithToken', controller.resetPasswordWithToken);

export default route;