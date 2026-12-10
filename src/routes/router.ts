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
route.post('/api/business/add-employee', controller.addEmployee);
route.post('/api/business/services', controller.addBusinessService);
route.post('/api/appointments', controller.createAppointment);

route.get('/api/checkIfLogged', controller.checkIfLogged);
route.get('/api/verifyEmail/:hashedToken', controller.verifyEmail);
route.get('/api/getUserData', controller.getUserData);
route.get('/api/business/hasBusiness', controller.hasBusiness);
route.get('/api/business/dashboard', controller.businessDashboard);
route.get('/api/business/search', controller.searchBusinesses);
route.get('/api/business/employees', controller.getBusinessEmployees);
route.get('/api/business/services', controller.getBusinessServices);
route.get('/api/business/working-hours', controller.getWorkingHours)
route.get('/api/business/:id', controller.getBusinessDetails);
route.get('/api/business/:id/availability', controller.getBusinessAvailability);
route.get('/api/business/employees/:id', controller.getEmployee);


route.put('/api/updateUserNames', controller.updateUserNames);
route.put('/api/resetPassword', controller.resetPassword);
route.put('/api/resetPasswordWithToken', controller.resetPasswordWithToken);
route.put('/api/business/updateLogo', upload.single('logo'), controller.updateBusinessLogo);
route.put('/api/business/bookingInterval', controller.updateBookingInterval);
route.put('/api/business/employees/:id', controller.updateEmployee);
route.put('/api/business/services/:id', controller.updateBusinessService);
route.put('/api/business/working-hours', controller.updateBusinessWorkingHours);

route.delete('/api/business/employees/:id', controller.removeEmployee);
route.delete('/api/business/services/:id', controller.deleteBusinessService);


export default route;