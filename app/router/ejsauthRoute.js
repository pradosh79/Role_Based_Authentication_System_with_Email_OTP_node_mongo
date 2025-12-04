
const express= require('express');
const EjsAuthController = require('../controller/EjsAuthController');
const AuthCheckEjs = require('../middleware/Auth');



const router=express.Router()


router.get('/user/register',EjsAuthController.registerViews)
router.post('/user/register/crteate',EjsAuthController.registerCreate)

//router.get('/user/verifyEmail',EjsAuthController.verifyEmail)

router.get('/user/login',EjsAuthController.loginViews)
router.post('/user/login/create',EjsAuthController.loginCreate)

router.post('/user/verifyEmail',EjsAuthController.verifyEmail)


router.get('/user/logout',AuthCheckEjs,EjsAuthController.userLogout)
router.get('/user/dashboard',AuthCheckEjs,EjsAuthController.userDashboard)

router.get('/user/reset-password', EjsAuthController.resetPasswordView);

router.post('/reset-password-link', EjsAuthController.resetPasswordLink);
router.post('/reset-password/:id/:token', EjsAuthController.resetPassword);

//auth protected route
router.post('/update-password', AuthCheckEjs, EjsAuthController.updatePassword)





module.exports = router;