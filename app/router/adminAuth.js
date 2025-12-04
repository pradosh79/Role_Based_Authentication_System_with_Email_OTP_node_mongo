
const express= require('express');
const AdminController = require('../controller/AdminController');
const AuthCheckAdmin = require('../middleware/adminAuthCheck');



const router=express.Router()


router.get('/',AdminController.login)
router.post('/login/create',AdminController.loginCreate)
router.get('/logout',AdminController.adminLogout)
router.get('/dashboard',AuthCheckAdmin,AdminController.dashboard)





module.exports = router;