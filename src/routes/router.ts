import { Router } from 'express';
import controller from '../controllers/controller.ts'

const route = Router();

route.post('/api/createUser', controller.createUser);
route.post('/api/loginUser', controller.loginUser);
route.post('/api/logoutUser', controller.logoutUser);

route.get('/api/checkIfLogged', controller.checkIfLogged);

export default route;